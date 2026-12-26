// Exact split-bill math in stroops (1 XLM = 10,000,000 stroops).
// No floating point ever touches money: all amounts are BigInt stroops.

export const STROOPS_PER_XLM = 10_000_000n;

/** Parse a decimal XLM string like "90", "90.5", "0.0000001" into stroops. */
export function xlmToStroops(xlm) {
  if (typeof xlm !== "string") throw new TypeError("amount must be a string");
  const m = /^(\d+)(?:\.(\d{1,7}))?$/.exec(xlm.trim());
  if (!m) throw new Error(`invalid XLM amount: ${xlm}`);
  const whole = BigInt(m[1]) * STROOPS_PER_XLM;
  const frac = BigInt((m[2] ?? "").padEnd(7, "0") || "0");
  return whole + frac;
}

/** Format stroops as a canonical XLM string with 7 decimals (Stellar style). */
export function stroopsToXlm(stroops) {
  if (typeof stroops !== "bigint") throw new TypeError("stroops must be BigInt");
  if (stroops < 0n) throw new Error("stroops cannot be negative");
  const whole = stroops / STROOPS_PER_XLM;
  const frac = (stroops % STROOPS_PER_XLM).toString().padStart(7, "0");
  return `${whole}.${frac}`;
}

/**
 * Split `totalStroops` across participants by integer weights.
 * Remainder stroops go one each to the earliest participants (deterministic),
 * so shares always sum EXACTLY to the total — nobody over/under-pays.
 * participants: [{ id, weight? }]  weight defaults to 1, must be positive int.
 * Returns [{ id, weight, shareStroops }].
 */
export function splitBill(totalStroops, participants) {
  if (typeof totalStroops !== "bigint" || totalStroops <= 0n)
    throw new Error("total must be a positive BigInt of stroops");
  if (!Array.isArray(participants) || participants.length === 0)
    throw new Error("need at least one participant");
  const seen = new Set();
  const parts = participants.map((p) => {
    if (!p || typeof p.id !== "string" || !p.id) throw new Error("participant needs an id");
    if (seen.has(p.id)) throw new Error(`duplicate participant: ${p.id}`);
    seen.add(p.id);
    const weight = p.weight ?? 1;
    if (!Number.isInteger(weight) || weight <= 0)
      throw new Error(`weight for ${p.id} must be a positive integer`);
    return { id: p.id, weight };
  });
  const totalWeight = BigInt(parts.reduce((a, p) => a + p.weight, 0));
  let assigned = 0n;
  const shares = parts.map((p) => {
    const share = (totalStroops * BigInt(p.weight)) / totalWeight; // floor
    assigned += share;
    return { ...p, shareStroops: share };
  });
  // Distribute the (< n) leftover stroops deterministically, earliest first.
  let remainder = totalStroops - assigned;
  for (let i = 0; remainder > 0n; i = (i + 1) % shares.length) {
    shares[i].shareStroops += 1n;
    remainder -= 1n;
  }
  return shares;
}

/** Total with tax + tip percentages (basis points to stay exact). */
export function totalWithExtras(subtotalStroops, { taxBps = 0, tipBps = 0 } = {}) {
  for (const [name, v] of [["taxBps", taxBps], ["tipBps", tipBps]])
    if (!Number.isInteger(v) || v < 0 || v > 100_000)
      throw new Error(`${name} must be an integer 0..100000`);
  const extra = (subtotalStroops * BigInt(taxBps + tipBps)) / 10_000n;
  return subtotalStroops + extra;
}
