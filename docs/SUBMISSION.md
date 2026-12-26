# Stellar Hacks: Full Orbit — submission pack (siap copy-paste)

- Event: Stellar Hacks: Full Orbit (DoraHacks)
- Deadline: 29 Dec 2026 20:00 UTC = **30 Dec 2026 03:00 WIB**
- Prize pool: $10,000 in XLM, top 10 ($3,000 / $2,000 / $1,250 / $1,000 / $750 / $400×5)
- Entry: free. KYC (Didit ID+selfie + W-8BEN) only if menang, dalam 14 hari.
- Judging: Working product 30 · Innovation 25 · Market fit 25 · Code quality 20

## Project name
OrbitTab — split the bill, escrow the trust

## One-liner
Group split-bill on Stellar: shares lock in a native multisig escrow and only
move when a majority of the group signs — payout or refund, no custodian,
no smart contract, exact to the stroop.

## Description (paste ke form)
Every group dinner ends with one person fronting the bill and chasing everyone
for a week. OrbitTab flips it: the bill is split exactly (BigInt stroop math,
tax/tip in basis points, weighted shares), each friend pays their share into a
Stellar escrow account where every participant is a signer and the master key
is disabled, and funds only move out with majority signatures — payout to
whoever fronted once fully funded, or exact refunds if someone ghosts past the
deadline. The organizer cannot take money early; the Stellar protocol itself
refuses. Both paths are verified live on testnet with transaction hashes in
DEMO_TX.md. Run it: npm install && npm test && npm run demo.

## Checklist sebelum submit (butuh Gevariel)
- [ ] Push repo publik ke GitHub gevakenzie7 (mis. `orbittab`) — Jinni siapkan, Gevariel approve push
- [ ] Login DoraHacks (akun gevakenzie / akudanjinni) & submit Build sebelum 30 Dec 03:00 WIB
- [ ] Isi link repo + DEMO_TX.md (tx hashes) + video demo (opsional tapi nambah poin)
- [ ] Kalau menang: KYC Didit + W-8BEN dalam 14 hari (STOP & lapor dulu sebelum isi data identitas)

## Yang TIDAK dilakukan Jinni tanpa Gevariel
Login, submit form, KYC/identitas, pembayaran apa pun.
