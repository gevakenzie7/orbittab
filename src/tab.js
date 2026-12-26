// Tab state machine: the rules of a group bill, independent of the chain.
//   open ──pay──▶ collecting ──all paid──▶ funded ──majority release──▶ settled
//     │                │
//     └──── deadline ──┴──▶ expired ──majority refund──▶ refunded
import { splitBill, totalWithExtras, xlmToStroops } from "./split.js";

export const TabStatus = Object.freeze({
  OPEN: "open",
  COLLECTING: "collecting",
  FUNDED: "funded",
  SETTLED: "settled",
  EXPIRED: "expired",
  REFUNDED: "refunded",
});

export class Tab {
  /**
   * @param {object} opts
   * @param {string} opts.id            short tab id, used in the Stellar memo
   * @param {string} opts.title         e.g. "Bukber — warung senja"
   * @param {string} opts.organizer     participant id who fronted / receives payout
   * @param {string} opts.subtotalXlm   bill subtotal as decimal string
   * @param {Array}  opts.participants  [{id, weight?}] (organizer may be included)
   * @param {number} [opts.taxBps]      tax in basis points (1000 = 10%)
   * @param {number} [opts.tipBps]      tip in basis points
   * @param {number} opts.deadlineMs    epoch ms after which unpaid tab expires
   */
  constructor({ id, title, organizer, subtotalXlm, participants, taxBps = 0, tipBps = 0, deadlineMs }) {
    if (!id || id.length > 18) throw new Error("tab id required, max 18 chars (memo limit)");
    if (!participants?.some((p) => p.id === organizer))
      throw new Error("organizer must be one of the participants");
    if (!Number.isFinite(deadlineMs)) throw new Error("deadlineMs required");
    this.id = id;
    this.title = title ?? id;
    this.organizer = organizer;
    this.deadlineMs = deadlineMs;
    this.totalStroops = totalWithExtras(xlmToStroops(subtotalXlm), { taxBps, tipBps });
    this.shares = new Map(
      splitBill(this.totalStroops, participants).map((s) => [
        s.id,
        { ...s, paidStroops: 0n },
      ]),
    );
    this.status = TabStatus.OPEN;
    this.events = [{ type: "created", at: Date.now() }];
  }

  /** Majority threshold for releasing/refunding the multisig escrow. */
  get releaseThreshold() {
    return Math.floor(this.shares.size / 2) + 1;
  }

  get collectedStroops() {
    return [...this.shares.values()].reduce((a, s) => a + s.paidStroops, 0n);
  }

  get outstanding() {
    return [...this.shares.values()]
      .filter((s) => s.paidStroops < s.shareStroops)
      .map((s) => ({ id: s.id, owedStroops: s.shareStroops - s.paidStroops }));
  }

  /** Record a participant's payment into escrow. Exact share or partial ok; overpay rejected. */
  recordPayment(participantId, amountStroops, txHash = null, nowMs = Date.now()) {
    this.#assertNotExpired(nowMs);
    if (![TabStatus.OPEN, TabStatus.COLLECTING].includes(this.status))
      throw new Error(`cannot pay a tab in status ${this.status}`);
    const share = this.shares.get(participantId);
    if (!share) throw new Error(`unknown participant: ${participantId}`);
    if (typeof amountStroops !== "bigint" || amountStroops <= 0n)
      throw new Error("payment must be positive stroops");
    if (share.paidStroops + amountStroops > share.shareStroops)
      throw new Error(`${participantId} would overpay their share`);
    share.paidStroops += amountStroops;
    this.events.push({ type: "payment", participantId, amountStroops, txHash, at: nowMs });
    this.status =
      this.collectedStroops === this.totalStroops ? TabStatus.FUNDED : TabStatus.COLLECTING;
    return this.status;
  }

  /** Majority of participants approve payout to the organizer. */
  release(approverIds, nowMs = Date.now()) {
    if (this.status !== TabStatus.FUNDED)
      throw new Error(`cannot release a tab in status ${this.status}`);
    this.#assertMajority(approverIds);
    this.status = TabStatus.SETTLED;
    this.events.push({ type: "released", approvers: [...approverIds], at: nowMs });
    return { to: this.organizer, amountStroops: this.totalStroops };
  }

  /** After the deadline an unfunded tab expires; majority can then refund payers. */
  expire(nowMs = Date.now()) {
    if ([TabStatus.OPEN, TabStatus.COLLECTING].includes(this.status) && nowMs > this.deadlineMs) {
      this.status = TabStatus.EXPIRED;
      this.events.push({ type: "expired", at: nowMs });
    }
    return this.status;
  }

  refundPlan(approverIds) {
    if (this.status !== TabStatus.EXPIRED)
      throw new Error(`cannot refund a tab in status ${this.status}`);
    this.#assertMajority(approverIds);
    this.status = TabStatus.REFUNDED;
    const refunds = [...this.shares.values()]
      .filter((s) => s.paidStroops > 0n)
      .map((s) => ({ id: s.id, amountStroops: s.paidStroops }));
    this.events.push({ type: "refunded", approvers: [...approverIds], at: Date.now() });
    return refunds;
  }

  #assertMajority(approverIds) {
    const unique = new Set(approverIds);
    for (const id of unique)
      if (!this.shares.has(id)) throw new Error(`approver is not a participant: ${id}`);
    if (unique.size < this.releaseThreshold)
      throw new Error(
        `need ${this.releaseThreshold} of ${this.shares.size} approvals, got ${unique.size}`,
      );
  }

  #assertNotExpired(nowMs) {
    if (nowMs > this.deadlineMs && this.status !== TabStatus.FUNDED) {
      this.expire(nowMs);
      throw new Error("tab deadline has passed");
    }
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      organizer: this.organizer,
      status: this.status,
      totalStroops: this.totalStroops.toString(),
      collectedStroops: this.collectedStroops.toString(),
      releaseThreshold: this.releaseThreshold,
      deadline: new Date(this.deadlineMs).toISOString(),
      shares: [...this.shares.values()].map((s) => ({
        id: s.id,
        weight: s.weight,
        shareStroops: s.shareStroops.toString(),
        paidStroops: s.paidStroops.toString(),
      })),
    };
  }
}
