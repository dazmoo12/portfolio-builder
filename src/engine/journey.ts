// The money journey: saving phase from the projection, then the payout phase.
// AVD payout options (Supermontag DB-NO4, AVD FAQ):
//  - payout plan: lump sum (up to 30 %) at the start, then payouts until the end age (at least 85).
//    The amount is set at the start with a calculation rate and recalculated every three years
//    from the capital then left; whatever remains at the end age is paid out at once
//    ("Restkapitalabfindung") and, on death, belongs to the heirs.
//  - lifelong pension: lump sum, then a level pension for life from a pension factor.

import { AVD_RULES } from './avd';
import type { YearPoint } from './types';

export interface JourneySettings {
  /** Share of the capital paid out at once when payouts start (AVD: up to 30 %). */
  lumpSum: number;
  /** Return p.a. the remaining capital earns during the payout phase. */
  payoutReturn: number;
  /** Calculation rate used to set the payout amount at each recalculation; default = payoutReturn. */
  calcRate?: number;
  /** 'plan' = payout plan until the end age (default), 'annuity' = lifelong pension. */
  form?: 'plan' | 'annuity';
  /** Lifelong pension: monthly pension in € per 10,000 € capital (assumption). */
  pensionFactor?: number;
  /** Payouts run until this age. */
  endAge: number;
  /** Planned start of payouts (AVD: 65 to 70). Default 65. */
  payoutAge?: number;
}

export const RECALC_YEARS = 3;

export interface Journey {
  /** Age for each point of the chart, from the start of saving to the end age. */
  ages: number[];
  /** Saving phase (null during payout). */
  own: (number | null)[];
  /** Base allowance incl. starter bonus (adults). */
  subsidy: (number | null)[];
  /** Child bonus. */
  childSubsidy: (number | null)[];
  growth: (number | null)[];
  /** Remaining capital during payout (null while saving, and for a lifelong pension). */
  capital: (number | null)[];
  /** Paid out so far during payout, lump sum included (null while saving). */
  paidOut: (number | null)[];
  form: 'plan' | 'annuity';
  payoutAge: number;
  capitalAtStart: number;
  lumpSum: number;
  /** Monthly payout from each recalculation on. */
  steps: { age: number; monthly: number }[];
  /** left = capital remaining at the end age (payout plan: paid out then, belongs to the heirs on death). */
  totals: { paidIn: number; subsidy: number; childSubsidy: number; lumpSum: number; payouts: number; total: number; left: number };
  /** Contributions ended before 65: the capital waits, unchanged, until payouts may start. */
  waitsForPayout: boolean;
  /** Payouts start later than the AVD allows. */
  tooLate: boolean;
  /** The contract runs past the planned payout start: contributions after it are left out. */
  cutAtPayout: boolean;
  /** Age at which contributions end under the contract term. */
  contractEndAge: number;
}

/** Annual payout at the start of each year that uses the capital up over n years. */
export function annualPayout(capital: number, r: number, years: number): number {
  if (years <= 0) return capital;
  if (Math.abs(r) < 1e-9) return capital / years;
  return (capital * r) / ((1 - Math.pow(1 + r, -years)) * (1 + r));
}

/**
 * @param points  projection of the money in question (index 0 = start of saving)
 * @param age0    owner's age at index 0
 * @param endIdx  index at which contributions end
 * @param deflate converts an amount at index i to today's purchasing power (identity for nominal)
 */
export function computeJourney(
  points: YearPoint[],
  age0: number,
  endIdx: number,
  s: JourneySettings,
  deflate: (v: number, i: number) => number = (v) => v,
): Journey {
  const planned = Math.min(Math.max(s.payoutAge ?? AVD_RULES.payoutEarliestAge, AVD_RULES.payoutEarliestAge), AVD_RULES.payoutLatestAge);
  const contractEndAge = age0 + endIdx;
  // payouts start at the planned age; a contract running longer stops paying in there,
  // a contract ending earlier waits; clients already past the planned age start at contract end
  const payoutAge = age0 < planned ? planned : contractEndAge;
  const payoutIdx = payoutAge - age0;
  const endAge = Math.max(s.endAge, payoutAge);
  // after the term the value stays as it is (see the projection)
  const at = (i: number) => points[Math.min(i, points.length - 1)];

  const ages: number[] = [];
  const own: (number | null)[] = [];
  const subsidy: (number | null)[] = [];
  const childSubsidy: (number | null)[] = [];
  const growth: (number | null)[] = [];
  const capital: (number | null)[] = [];

  for (let i = 0; i <= payoutIdx; i++) {
    const p = at(i);
    ages.push(age0 + i);
    own.push(deflate(p.paidIn, i));
    subsidy.push(deflate(p.subsidy - p.childSubsidy, i));
    childSubsidy.push(deflate(p.childSubsidy, i));
    // costs can make the early growth slightly negative; the chart starts it at zero
    growth.push(deflate(Math.max(0, p.netValue - p.paidIn - p.subsidy), i));
    capital.push(null);
  }

  const start = at(payoutIdx);
  const capitalAtStart = start.netValue;
  const lump = capitalAtStart * Math.min(Math.max(s.lumpSum, 0), AVD_RULES.lumpSumShare);
  let c = capitalAtStart - lump;
  capital[payoutIdx] = deflate(c, payoutIdx);

  const form = s.form ?? 'plan';
  const calcRate = s.calcRate ?? s.payoutReturn;
  const paidOut: (number | null)[] = ages.map(() => null);
  paidOut[payoutIdx] = deflate(lump, payoutIdx);
  if (form === 'annuity') capital[payoutIdx] = null;

  const steps: Journey['steps'] = [];
  let annual = form === 'annuity' ? ((capitalAtStart - lump) / 10000) * (s.pensionFactor ?? 0) * 12 : 0;
  if (form === 'annuity') {
    steps.push({ age: payoutAge, monthly: deflate(annual, payoutIdx) / 12 });
    c = 0; // the capital is converted into the pension
  }
  let payouts = 0;
  let paidDeflated = deflate(lump, payoutIdx);
  for (let age = payoutAge; age < endAge; age++) {
    const i = age - age0;
    let paid: number;
    if (form === 'annuity') {
      paid = annual;
    } else {
      if ((age - payoutAge) % RECALC_YEARS === 0) {
        // set with the calculation rate from the capital left now, to use it up by the end age
        annual = annualPayout(c, calcRate, endAge - age);
        steps.push({ age, monthly: deflate(annual, i) / 12 });
      }
      paid = Math.min(annual, c);
      c = (c - paid) * (1 + s.payoutReturn);
    }
    payouts += deflate(paid, i);
    paidDeflated += deflate(paid, i);
    ages.push(age + 1);
    own.push(null);
    subsidy.push(null);
    childSubsidy.push(null);
    growth.push(null);
    capital.push(form === 'annuity' ? null : deflate(Math.max(c, 0), i + 1));
    paidOut.push(paidDeflated);
  }

  const left = Math.max(c, 0);
  return {
    ages,
    own,
    subsidy,
    childSubsidy,
    growth,
    capital,
    paidOut,
    form,
    payoutAge,
    capitalAtStart: deflate(capitalAtStart, payoutIdx),
    lumpSum: deflate(lump, payoutIdx),
    steps,
    totals: {
      paidIn: deflate(start.paidIn, payoutIdx),
      subsidy: deflate(start.subsidy, payoutIdx),
      childSubsidy: deflate(start.childSubsidy, payoutIdx),
      lumpSum: deflate(lump, payoutIdx),
      payouts,
      // the remainder at the end age is paid out then (Restkapitalabfindung)
      total: deflate(lump, payoutIdx) + payouts + deflate(left, endAge - age0),
      left: deflate(left, endAge - age0),
    },
    waitsForPayout: payoutAge > contractEndAge,
    tooLate: payoutAge > AVD_RULES.payoutLatestAge,
    cutAtPayout: payoutAge < contractEndAge,
    contractEndAge,
  };
}
