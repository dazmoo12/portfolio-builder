// Withdrawal plan for invested capital (funds, portfolios, metals): a monthly amount is taken
// out at the start of each month, the rest keeps earning the assumed return. Answers both
// "how long does the money last?" and "how much can I take out until a given age?".

export interface WithdrawalInput {
  /** Capital when withdrawals start (€). */
  capital: number;
  /** Monthly withdrawal in the first year (€). */
  monthly: number;
  /** Return p.a. of the remaining capital. */
  growth: number;
  /** Yearly increase of the withdrawal, e.g. 0.02 to keep purchasing power. */
  increase: number;
  /** Age when withdrawals start. */
  startAge: number;
  /** The plan is followed until this age at most. */
  maxAge?: number;
}

export interface WithdrawalYear {
  age: number;
  /** Capital at the start of the year of age. */
  start: number;
  withdrawn: number;
  growth: number;
  /** Capital at the end of the year of age. */
  end: number;
  /** Withdrawn since the start, this year included. */
  withdrawnTotal: number;
}

export interface WithdrawalPlan {
  years: WithdrawalYear[];
  /** Age (with months as a fraction) when the capital runs out; null if it lasts until maxAge. */
  depletedAt: number | null;
  totalWithdrawn: number;
  /** Capital left at maxAge (0 if used up). */
  leftAtEnd: number;
}

export const WITHDRAWAL_MAX_AGE = 100;

const monthlyRate = (annual: number) => Math.pow(1 + annual, 1 / 12) - 1;

export function planWithdrawal(w: WithdrawalInput): WithdrawalPlan {
  const maxAge = w.maxAge ?? WITHDRAWAL_MAX_AGE;
  const r = monthlyRate(w.growth);
  let c = Math.max(w.capital, 0);
  let total = 0;
  let depletedAt: number | null = null;
  const years: WithdrawalYear[] = [];
  for (let age = w.startAge, y = 0; age < maxAge; age++, y++) {
    const start = c;
    const monthly = w.monthly * Math.pow(1 + w.increase, y);
    let withdrawn = 0;
    let growth = 0;
    for (let m = 0; m < 12; m++) {
      const take = Math.min(monthly, c);
      // a shortfall below one cent is rounding, not running out
      if (monthly - take > 0.01 && depletedAt === null) depletedAt = age + m / 12;
      c -= take;
      withdrawn += take;
      const g = c * r;
      growth += g;
      c += g;
    }
    total += withdrawn;
    years.push({ age, start, withdrawn, growth, end: c, withdrawnTotal: total });
  }
  return { years, depletedAt, totalWithdrawn: total, leftAtEnd: c };
}

/** Capital left at the start of a given age (the value at the end of the year before). */
export function capitalAt(plan: WithdrawalPlan, age: number): number {
  const y = plan.years.find((x) => x.age === age);
  if (y) return y.start;
  const last = plan.years[plan.years.length - 1];
  return last && age > last.age ? last.end : plan.years[0]?.start ?? 0;
}

/** Monthly withdrawal (first year) that uses the capital up exactly by `untilAge`. */
export function sustainableMonthly(capital: number, growth: number, increase: number, startAge: number, untilAge: number): number {
  const months = (untilAge - startAge) * 12;
  if (capital <= 0 || months <= 0) return 0;
  // present value of the withdrawals per 1 € first-year monthly amount (payments at month start)
  const r = monthlyRate(growth);
  let pv = 0;
  for (let k = 0; k < months; k++) pv += Math.pow(1 + increase, Math.floor(k / 12)) / Math.pow(1 + r, k);
  return capital / pv;
}
