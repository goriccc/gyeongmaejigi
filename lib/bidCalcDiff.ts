/** 원화 비교 — 1원 미만 오차는 동일로 본다 */
export function amountsDiffer(
  current: number | null | undefined,
  baseline: number | null | undefined,
  epsilon = 0.5,
): boolean {
  const a = current == null || !Number.isFinite(current) ? 0 : current;
  const b = baseline == null || !Number.isFinite(baseline) ? 0 : baseline;
  return Math.abs(a - b) > epsilon;
}
