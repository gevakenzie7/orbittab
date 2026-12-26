# OrbitTab 🧾 — split the bill, escrow the trust

**Group split-bill on Stellar where nobody has to trust the organizer.**

Every group dinner ends the same way: one person fronts the bill, then chases
everyone in the group chat for a week. OrbitTab flips it. The bill is split
exactly (to the stroop), each friend pays their share into an **escrow account
on Stellar**, and the money only moves out when a **majority of the group
signs** — payout to whoever fronted, or refunds if someone ghosts past the
deadline.

No smart contract. No custodian. The escrow is a plain Stellar account using
the protocol's native multisig: every participant is a signer, the master key
is disabled, and the medium threshold is set to a majority. The organizer
*cannot* take the money early — the Stellar protocol itself refuses.

Built for **Stellar Hacks: Full Orbit** (Dec 2026).

## How it works

1. **Create** — a fresh escrow account is configured in one transaction:
   all participants added as weight-1 signers, `masterWeight: 0`,
   thresholds = majority (`floor(n/2) + 1`).
2. **Pay** — each participant pays their exact share into escrow with memo
   `ORBITTAB:<tab-id>`, so payments are attributable on-chain.
3. **Release** — once fully funded, any majority signs a single payout
   transaction to the organizer. One friend being offline never blocks it.
4. **Refund** — if the deadline passes unfunded, a majority signs one
   transaction refunding everyone who paid, exactly what they paid.

Split math is integer-only (BigInt stroops): tax/tip in basis points, weighted
shares for double portions, remainder stroops distributed deterministically so
shares **always sum exactly to the total**.

## Verified on Stellar testnet ✅

Both scenarios ran end-to-end on testnet — full transaction hashes and
explorer links in [`DEMO_TX.md`](./DEMO_TX.md):

- **Scenario 1 (settled):** 100 XLM bill + 10% tax + 5% tip = 115 XLM split
  3 ways (38.3333334 / 38.3333333 / 38.3333333 — note the exact stroop),
  paid into multisig escrow, released to the organizer with 2-of-3 signatures.
- **Scenario 2 (refunded):** one friend never pays, deadline passes, the other
  two sign a single refund transaction returning both shares.

## How to run

```bash
npm install
npm test          # 11 unit tests: split math + tab state machine
npm run demo      # live Stellar testnet demo (Friendbot-funded, free, ~2 min)
npm start         # web UI at http://localhost:4173
```

No environment variables, no secrets, no API keys. The demo generates fresh
testnet keypairs in memory, funds them via Friendbot, and prints only public
keys and transaction hashes. Secret keys are never written to disk.

## Project layout

```
src/split.js            exact stroop split math (pure, BigInt)
src/tab.js              tab state machine: open→collecting→funded→settled / expired→refunded
src/stellar.js          testnet layer: multisig escrow, share payments, majority release
scripts/demo-testnet.mjs  both scenarios, live on testnet, writes DEMO_TX.md
scripts/serve.mjs       zero-dependency static server for the web UI
public/index.html       interactive split calculator + how-it-works
test/orbittab.test.js   node:test suite (11 tests)
```

## Who it's for

Friend groups, roommates, office lunch crews, arisan/patungan circles —
anyone who splits recurring group bills and is tired of the chase. Stellar's
~5-second finality and sub-cent fees make per-share escrow practical where
other chains' fees would eat the tip.

## Honest status / what's mocked

- **Real:** split math, tab rules, escrow creation, share payments, majority
  payout and refund — all executed on Stellar testnet (see `DEMO_TX.md`).
- **Demo-grade:** keypairs are generated per run (no wallet integration yet —
  Freighter/Varial signing is the obvious next step); tab state lives in
  memory (on-chain, the memo + escrow balance are the source of truth);
  amounts are native XLM (USDC via trustline is a small extension).
- **Not done:** mainnet deployment, mobile app, notifications.

## License

MIT
