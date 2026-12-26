import { test } from "node:test";
import assert from "node:assert/strict";
import { splitBill, stroopsToXlm, totalWithExtras, xlmToStroops } from "../src/split.js";
import { Tab, TabStatus } from "../src/tab.js";

const people = (...ids) => ids.map((id) => ({ id }));

test("xlm <-> stroops round-trips exactly, rejects junk", () => {
  assert.equal(xlmToStroops("90"), 900_000_000n);
  assert.equal(xlmToStroops("0.0000001"), 1n);
  assert.equal(stroopsToXlm(900_000_000n), "90.0000000");
  assert.equal(stroopsToXlm(1n), "0.0000001");
  assert.throws(() => xlmToStroops("1.00000001")); // 8 decimals: not representable
  assert.throws(() => xlmToStroops("-5"));
  assert.throws(() => xlmToStroops("abc"));
});

test("equal split sums exactly even when it does not divide", () => {
  const shares = splitBill(100n, people("a", "b", "c")); // 100 stroops / 3
  assert.deepEqual(shares.map((s) => s.shareStroops), [34n, 33n, 33n]);
  assert.equal(shares.reduce((x, s) => x + s.shareStroops, 0n), 100n);
});

test("weighted split: double portion pays double, still exact", () => {
  const shares = splitBill(xlmToStroops("90"), [
    { id: "alice", weight: 2 },
    { id: "bob" },
    { id: "carol" },
  ]);
  assert.deepEqual(
    shares.map((s) => stroopsToXlm(s.shareStroops)),
    ["45.0000000", "22.5000000", "22.5000000"],
  );
});

test("split rejects duplicates, zero weights, empty groups", () => {
  assert.throws(() => splitBill(10n, people("a", "a")));
  assert.throws(() => splitBill(10n, [{ id: "a", weight: 0 }]));
  assert.throws(() => splitBill(10n, []));
  assert.throws(() => splitBill(0n, people("a")));
});

test("tax + tip in basis points stay exact", () => {
  // 100 XLM + 10% tax + 5% tip = 115 XLM
  assert.equal(totalWithExtras(xlmToStroops("100"), { taxBps: 1000, tipBps: 500 }),
    xlmToStroops("115"));
});

function makeTab(overrides = {}) {
  return new Tab({
    id: "bukber-1",
    title: "Bukber",
    organizer: "alice",
    subtotalXlm: "90",
    participants: people("alice", "bob", "carol"),
    deadlineMs: Date.now() + 60_000,
    ...overrides,
  });
}

test("happy path: collect exact shares, majority releases to organizer", () => {
  const tab = makeTab();
  assert.equal(tab.releaseThreshold, 2); // 2 of 3
  for (const id of ["alice", "bob", "carol"])
    tab.recordPayment(id, tab.shares.get(id).shareStroops, `hash-${id}`);
  assert.equal(tab.status, TabStatus.FUNDED);
  assert.deepEqual(tab.outstanding, []);
  const payout = tab.release(["alice", "bob"]);
  assert.equal(payout.to, "alice");
  assert.equal(payout.amountStroops, xlmToStroops("90"));
  assert.equal(tab.status, TabStatus.SETTLED);
});

test("organizer alone cannot release; strangers cannot approve", () => {
  const tab = makeTab();
  for (const id of ["alice", "bob", "carol"])
    tab.recordPayment(id, tab.shares.get(id).shareStroops);
  assert.throws(() => tab.release(["alice"]), /need 2 of 3/);
  assert.throws(() => tab.release(["alice", "mallory"]), /not a participant/);
  assert.throws(() => tab.release(["alice", "alice"]), /need 2 of 3/); // no double-count
});

test("overpayment and unknown payer are rejected", () => {
  const tab = makeTab();
  assert.throws(() => tab.recordPayment("bob", xlmToStroops("31")), /overpay/);
  assert.throws(() => tab.recordPayment("mallory", 1n), /unknown participant/);
});

test("partial payments collect, then complete", () => {
  const tab = makeTab();
  tab.recordPayment("bob", xlmToStroops("10"));
  assert.equal(tab.status, TabStatus.COLLECTING);
  assert.deepEqual(tab.outstanding.map((o) => o.id), ["alice", "bob", "carol"]);
  tab.recordPayment("bob", xlmToStroops("20"));
  assert.deepEqual(tab.outstanding.map((o) => o.id), ["alice", "carol"]);
});

test("unpaid tab expires at deadline and majority refunds payers exactly", () => {
  const tab = makeTab({ deadlineMs: 1_000 });
  tab.recordPayment("bob", xlmToStroops("30"), null, 500);
  assert.throws(() => tab.recordPayment("carol", xlmToStroops("30"), null, 2_000), /deadline/);
  assert.equal(tab.status, TabStatus.EXPIRED);
  assert.throws(() => tab.refundPlan(["bob"]), /need 2 of 3/);
  assert.deepEqual(tab.refundPlan(["bob", "carol"]),
    [{ id: "bob", amountStroops: xlmToStroops("30") }]);
  assert.equal(tab.status, TabStatus.REFUNDED);
});

test("cannot release before funded; organizer must participate", () => {
  const tab = makeTab();
  assert.throws(() => tab.release(["alice", "bob"]), /cannot release/);
  assert.throws(() => makeTab({ organizer: "mallory" }), /organizer must be/);
});
