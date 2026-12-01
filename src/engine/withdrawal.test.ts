import { describe, expect, it } from 'vitest';
import { capitalAt, planWithdrawal, sustainableMonthly } from './withdrawal';

describe('withdrawal plan', () => {
  it('without growth, 120,000 € at 1,000 € a month last exactly 10 years', () => {
    const p = planWithdrawal({ capital: 120000, monthly: 1000, growth: 0, increase: 0, startAge: 65 });
    expect(p.depletedAt).toBe(75);
    expect(p.totalWithdrawn).toBeCloseTo(120000);
    expect(capitalAt(p, 70)).toBeCloseTo(60000);
  });

  it('lasts longer with growth and is followed until the maximum age', () => {
    const p = planWithdrawal({ capital: 120000, monthly: 1000, growth: 0.05, increase: 0, startAge: 65, maxAge: 100 });
    expect(p.depletedAt).toBeGreaterThan(77);
    expect(p.depletedAt).toBeLessThan(80);
    expect(p.years.at(-1)!.age).toBe(99);
  });

  it('keeps the capital when only the growth is taken out', () => {
    // 6 % a year ≈ 0.4868 % a month; taken at the start of each month on the capital before growth
    const r = Math.pow(1.06, 1 / 12) - 1;
    const p = planWithdrawal({ capital: 100000, monthly: (100000 * r) / (1 + r), growth: 0.06, increase: 0, startAge: 65 });
    expect(p.depletedAt).toBeNull();
    expect(p.leftAtEnd).toBeCloseTo(100000, 4);
  });

  it('finds the monthly amount that lasts exactly until a given age', () => {
    for (const [g, inc] of [[0, 0], [0.04, 0], [0.05, 0.02]]) {
      const m = sustainableMonthly(200000, g, inc, 65, 85);
      const p = planWithdrawal({ capital: 200000, monthly: m, growth: g, increase: inc, startAge: 65, maxAge: 85 });
      expect(p.leftAtEnd).toBeCloseTo(0, 2);
    }
    expect(sustainableMonthly(120000, 0, 0, 65, 75)).toBeCloseTo(1000);
    // the amount that lasts until 90 runs out at 90, not a month earlier through rounding
    const m = sustainableMonthly(202621, 0.05, 0, 65, 90);
    expect(planWithdrawal({ capital: 202621, monthly: m, growth: 0.05, increase: 0, startAge: 65 }).depletedAt).toBe(90);
  });

  it('raises the withdrawal every year with the increase', () => {
    const p = planWithdrawal({ capital: 1e6, monthly: 1000, growth: 0, increase: 0.02, startAge: 65, maxAge: 67 });
    expect(p.years[0].withdrawn).toBeCloseTo(12000);
    expect(p.years[1].withdrawn).toBeCloseTo(12240);
  });
});
