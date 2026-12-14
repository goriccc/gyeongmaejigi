import { describe, expect, it } from 'vitest';
import { amountsDiffer } from './bidCalcDiff';

describe('amountsDiffer', () => {
  it('같은 금액은 false', () => {
    expect(amountsDiffer(1000, 1000)).toBe(false);
    expect(amountsDiffer(1000.2, 1000)).toBe(false);
  });

  it('다른 금액은 true', () => {
    expect(amountsDiffer(1_000_000, 900_000)).toBe(true);
  });

  it('undefined는 0으로 본다', () => {
    expect(amountsDiffer(0, undefined)).toBe(false);
    expect(amountsDiffer(100, undefined)).toBe(true);
  });
});
