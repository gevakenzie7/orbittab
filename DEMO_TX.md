# OrbitTab — Stellar testnet demo run

Run at 2026-12-15T09:54:43.461Z · network: testnet · Friendbot-funded demo accounts

## Scenario 1 — tab fully funded, majority releases payout

- alice: `GC3FFRQ5FIUNC7X6AKS4UDARI3SOGT3FOACQLHHB2Z53RW7C53ZYQBOR`
- bob: `GDGRKRS3OJYUEDW5CZKXSJUEDBLRCGD772NEMZNN637USO2CITTCQ53M`
- carol: `GDN3KEHBHNNCV5D6PPLVG5GJ7JFEMPXHY6FAZ3JX5J4RCV2ZWMWECUPK`
- escrow: `GCBGWIRC7VJNDEYEQL5GG6EQA7NVFTZAG7D6VBO2M5WYZBJ6GIAKYD2C`
- total 115.0000000 XLM, threshold 2 of 3
- escrow multisig setup: [303cdada3668fe2a0921af3dd915de6abaaf9ecc35d1ac68b7773f29043e8932](https://stellar.expert/explorer/testnet/tx/303cdada3668fe2a0921af3dd915de6abaaf9ecc35d1ac68b7773f29043e8932)
- alice paid 38.3333334 XLM: [8d8e223ccb03f59a4e655d1735caf8f16cc21192fcf737f8d6c9fc287a7e4769](https://stellar.expert/explorer/testnet/tx/8d8e223ccb03f59a4e655d1735caf8f16cc21192fcf737f8d6c9fc287a7e4769)
- bob paid 38.3333333 XLM: [0bd0e7faf973a6f2baf67b1ea7b121c46fabead24aadb90eab5259015dde3958](https://stellar.expert/explorer/testnet/tx/0bd0e7faf973a6f2baf67b1ea7b121c46fabead24aadb90eab5259015dde3958)
- carol paid 38.3333333 XLM: [0844b85a0cd47caff6f0e45c8dcec1d2d28c1717bbd8e4d37677fed873ad78f8](https://stellar.expert/explorer/testnet/tx/0844b85a0cd47caff6f0e45c8dcec1d2d28c1717bbd8e4d37677fed873ad78f8)
- escrow balance: 10114.9999600 XLM (status funded)
- payout 115.0000000 XLM to alice (2-of-3 signed): [ef99c936ea75aaf3625cec08bbda417c71caaf13becdde15526d373db7a20cef](https://stellar.expert/explorer/testnet/tx/ef99c936ea75aaf3625cec08bbda417c71caaf13becdde15526d373db7a20cef)
- escrow balance after: 9999.9999500 XLM (status settled)

## Scenario 2 — friend never pays, deadline passes, majority refunds

- dina: `GCXNVZO447SB6WPLFSLGIOJEXVQ6LMJSEOL2U6P3NJR6T6SAER5WGAMF`
- eko: `GAP47NILCO76YXJHFCCSMQ7ZBR4J5QS3MXISIM3WJEYIJOMWF5X6AENX`
- fajar: `GD7CC7BIC6DKWGKQOONCGNDBOZAWDKEKQAAMBB2JHNGKUAOIVIOPRNGQ`
- escrow: `GABJ4VTI6VUT22X7P5OE23M4DI64QVCNLSOCC3UPZXLEQFNWPWBFI6T5`
- escrow multisig setup: [7be38c48d5b097e3ff5b73ee4c5c062fc2b00c4a87f7787ae7672603b5175324](https://stellar.expert/explorer/testnet/tx/7be38c48d5b097e3ff5b73ee4c5c062fc2b00c4a87f7787ae7672603b5175324)
- dina paid 10.0000000 XLM: [a3180898d3031ec37b3d6c37fc1a893b0b078fa75f69d295c69e16f8dc919a60](https://stellar.expert/explorer/testnet/tx/a3180898d3031ec37b3d6c37fc1a893b0b078fa75f69d295c69e16f8dc919a60)
- eko paid 10.0000000 XLM: [547fb12995bb2532f077d29e5a6461fb3d4e987b025811050f5cc77ee45f6b86](https://stellar.expert/explorer/testnet/tx/547fb12995bb2532f077d29e5a6461fb3d4e987b025811050f5cc77ee45f6b86)
- waiting 62s for the deadline…
- deadline passed, fajar never paid -> status expired
- refunds to dina+eko in ONE transaction (2-of-3 signed): [f53bff419812d952269a58c8fd3f3fb77711c18b44dc60fee432faa7f87358f1](https://stellar.expert/explorer/testnet/tx/f53bff419812d952269a58c8fd3f3fb77711c18b44dc60fee432faa7f87358f1)
- escrow balance after: 9999.9999400 XLM (status refunded)

Note: escrow keeps its Friendbot seed minus network fees; tab funds move in full.
