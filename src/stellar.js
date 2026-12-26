// Stellar testnet layer: majority-release multisig escrow, native protocol only.
// No smart contract: the escrow is a plain Stellar account whose master key is
// disabled and whose signers are the tab participants. Moving money out needs
// `threshold` of them to sign — the organizer cannot take funds early, and a
// single participant cannot block a refund forever.
import {
  Asset,
  BASE_FEE,
  Horizon,
  Keypair,
  Memo,
  Networks,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { stroopsToXlm } from "./split.js";

export const HORIZON_TESTNET = "https://horizon-testnet.stellar.org";
export const server = new Horizon.Server(HORIZON_TESTNET);

export const newKeypair = () => Keypair.random();

/** Fund a fresh testnet account via Friendbot (free, testnet only). */
export async function fundTestnetAccount(publicKey) {
  await server.friendbot(publicKey).call();
}

export async function xlmBalance(publicKey) {
  const account = await server.loadAccount(publicKey);
  return account.balances.find((b) => b.asset_type === "native")?.balance ?? "0";
}

async function buildTx(sourcePublicKey, operations, memoText) {
  const account = await server.loadAccount(sourcePublicKey);
  let builder = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  });
  for (const op of operations) builder = builder.addOperation(op);
  if (memoText) builder = builder.addMemo(Memo.text(memoText));
  return builder.setTimeout(120).build();
}

async function submit(tx, signers) {
  for (const kp of signers) tx.sign(kp);
  const hash = Buffer.from(tx.hash()).toString("hex");
  try {
    const result = await server.submitTransaction(tx);
    return result.hash;
  } catch (err) {
    // A timeout does not mean failure: the tx may already be in a ledger.
    // Poll Horizon by hash before even thinking about resubmitting.
    for (let i = 0; i < 12; i++) {
      await new Promise((r) => setTimeout(r, 5_000));
      try {
        const found = await server.transactions().transaction(hash).call();
        if (found.successful) return hash;
        throw new Error(`transaction ${hash} failed on-chain`);
      } catch (e) {
        if (e?.response?.status !== 404 && !/Not Found/i.test(e?.message ?? "")) throw e;
      }
    }
    throw err;
  }
}

/**
 * Turn a fresh account into the tab escrow: every participant becomes a
 * weight-1 signer, medium threshold = majority, master key weight 0.
 * Signed by the escrow's own (soon-disabled) master key.
 */
export async function createEscrow(escrowKeypair, participantPublicKeys, threshold) {
  const ops = participantPublicKeys.map((pk) =>
    Operation.setOptions({ signer: { ed25519PublicKey: pk, weight: 1 } }),
  );
  ops.push(
    Operation.setOptions({
      masterWeight: 0,
      lowThreshold: 1,
      medThreshold: threshold,
      highThreshold: threshold,
    }),
  );
  const tx = await buildTx(escrowKeypair.publicKey(), ops);
  return submit(tx, [escrowKeypair]);
}

/** A participant pays their exact share into escrow, tagged with the tab memo. */
export async function payShare(payerKeypair, escrowPublicKey, shareStroops, tabId) {
  const tx = await buildTx(
    payerKeypair.publicKey(),
    [
      Operation.payment({
        destination: escrowPublicKey,
        asset: Asset.native(),
        amount: stroopsToXlm(shareStroops),
      }),
    ],
    `ORBITTAB:${tabId}`.slice(0, 28),
  );
  return submit(tx, [payerKeypair]);
}

/**
 * Move money OUT of escrow (payout to organizer, or refunds). Requires
 * `threshold` participant signatures — enforced by the Stellar protocol,
 * not by this code. payments: [{ destination, amountStroops }]
 */
export async function releaseFromEscrow(escrowPublicKey, payments, signerKeypairs, tabId) {
  const ops = payments.map((p) =>
    Operation.payment({
      destination: p.destination,
      asset: Asset.native(),
      amount: stroopsToXlm(p.amountStroops),
    }),
  );
  const tx = await buildTx(escrowPublicKey, ops, `ORBITTAB:${tabId}`.slice(0, 28));
  return submit(tx, signerKeypairs);
}
