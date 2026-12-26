// End-to-end OrbitTab demo on Stellar TESTNET (free, no real money).
// Scenario 1 "bukber-1": 90 XLM bill, 3 friends, majority-release payout.
// Scenario 2 "kopi-2":   one friend never pays -> deadline -> majority refund.
// Prints public keys + transaction hashes only. Secret keys never leave memory.
import { writeFileSync } from "node:fs";
import { Tab } from "../src/tab.js";
import { stroopsToXlm } from "../src/split.js";
import {
  createEscrow, fundTestnetAccount, newKeypair, payShare, releaseFromEscrow, xlmBalance,
} from "../src/stellar.js";

const log = [];
const say = (line) => { console.log(line); log.push(line); };
const explorer = (hash) => `https://stellar.expert/explorer/testnet/tx/${hash}`;

async function fundedPeople(ids) {
  const people = {};
  for (const id of ids) {
    people[id] = newKeypair();
    await fundTestnetAccount(people[id].publicKey());
    say(`- ${id}: \`${people[id].publicKey()}\``);
  }
  return people;
}

async function scenarioSettled() {
  say("\n## Scenario 1 — tab fully funded, majority releases payout\n");
  const people = await fundedPeople(["alice", "bob", "carol"]);
  const escrow = newKeypair();
  await fundTestnetAccount(escrow.publicKey());
  say(`- escrow: \`${escrow.publicKey()}\``);

  const tab = new Tab({
    id: "bukber-1", title: "Bukber — warung senja", organizer: "alice",
    subtotalXlm: "100", taxBps: 1000, tipBps: 500, // 100 + 10% tax + 5% tip = 115 XLM
    participants: [{ id: "alice" }, { id: "bob" }, { id: "carol" }],
    deadlineMs: Date.now() + 3_600_000,
  });
  say(`- total ${stroopsToXlm(tab.totalStroops)} XLM, threshold ${tab.releaseThreshold} of 3`);

  const setupHash = await createEscrow(
    escrow, Object.values(people).map((k) => k.publicKey()), tab.releaseThreshold);
  say(`- escrow multisig setup: [${setupHash}](${explorer(setupHash)})`);

  for (const [id, kp] of Object.entries(people)) {
    const share = tab.shares.get(id).shareStroops;
    const hash = await payShare(kp, escrow.publicKey(), share, tab.id);
    tab.recordPayment(id, share, hash);
    say(`- ${id} paid ${stroopsToXlm(share)} XLM: [${hash}](${explorer(hash)})`);
  }
  say(`- escrow balance: ${await xlmBalance(escrow.publicKey())} XLM (status ${tab.status})`);

  const payout = tab.release(["alice", "bob"]); // 2 of 3 approve; carol offline, fine
  const hash = await releaseFromEscrow(
    escrow.publicKey(),
    [{ destination: people[payout.to].publicKey(), amountStroops: payout.amountStroops }],
    [people.alice, people.bob], tab.id);
  say(`- payout ${stroopsToXlm(payout.amountStroops)} XLM to alice (2-of-3 signed): [${hash}](${explorer(hash)})`);
  say(`- escrow balance after: ${await xlmBalance(escrow.publicKey())} XLM (status ${tab.status})`);
}

async function scenarioRefund() {
  say("\n## Scenario 2 — friend never pays, deadline passes, majority refunds\n");
  const people = await fundedPeople(["dina", "eko", "fajar"]);
  const escrow = newKeypair();
  await fundTestnetAccount(escrow.publicKey());
  say(`- escrow: \`${escrow.publicKey()}\``);

  const tab = new Tab({
    id: "kopi-2", title: "Kopi sore", organizer: "dina", subtotalXlm: "30",
    participants: [{ id: "dina" }, { id: "eko" }, { id: "fajar" }],
    deadlineMs: Date.now() + 75_000, // short deadline so the demo can watch it expire
  });
  const setupHash = await createEscrow(
    escrow, Object.values(people).map((k) => k.publicKey()), tab.releaseThreshold);
  say(`- escrow multisig setup: [${setupHash}](${explorer(setupHash)})`);

  for (const id of ["dina", "eko"]) { // fajar ghosts the group chat
    const share = tab.shares.get(id).shareStroops;
    const hash = await payShare(people[id], escrow.publicKey(), share, tab.id);
    tab.recordPayment(id, share, hash);
    say(`- ${id} paid ${stroopsToXlm(share)} XLM: [${hash}](${explorer(hash)})`);
  }
  const waitMs = Math.max(0, tab.deadlineMs - Date.now()) + 500;
  say(`- waiting ${Math.ceil(waitMs / 1000)}s for the deadline…`);
  await new Promise((r) => setTimeout(r, waitMs));
  tab.expire();
  say(`- deadline passed, fajar never paid -> status ${tab.status}`);

  const refunds = tab.refundPlan(["dina", "eko"]);
  const hash = await releaseFromEscrow(
    escrow.publicKey(),
    refunds.map((r) => ({ destination: people[r.id].publicKey(), amountStroops: r.amountStroops })),
    [people.dina, people.eko], tab.id);
  say(`- refunds to dina+eko in ONE transaction (2-of-3 signed): [${hash}](${explorer(hash)})`);
  say(`- escrow balance after: ${await xlmBalance(escrow.publicKey())} XLM (status ${tab.status})`);
}

say("# OrbitTab — Stellar testnet demo run");
say(`\nRun at ${new Date().toISOString()} · network: testnet · Friendbot-funded demo accounts`);
await scenarioSettled();
await scenarioRefund();
say("\nNote: escrow keeps its Friendbot seed minus network fees; tab funds move in full.");
writeFileSync(new URL("../DEMO_TX.md", import.meta.url), log.join("\n") + "\n");
console.log("\nWrote DEMO_TX.md");
