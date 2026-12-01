// Withdrawal planner: which money, from which age, and the chart options.

import type { EChartsOption } from 'echarts';
import { ageAtStart } from '../engine/person';
import type { PortfolioInput, Projection } from '../engine/types';
import { capitalAt, planWithdrawal, sustainableMonthly, WITHDRAWAL_MAX_AGE, type WithdrawalPlan } from '../engine/withdrawal';
import type { OutputSettings, WithdrawalSettings } from '../state';
import { PAID_IN_COLOR, PAYOUT_COLOR } from './colors';
import type { ViewModel } from './model';

export interface WithdrawalView {
  plan: WithdrawalPlan;
  capital: number;
  /** Capital comes from the projection (not an own amount). */
  fromPortfolio: boolean;
  monthly: number;
  /** The monthly amount was found automatically (lasts until targetAge). */
  auto: boolean;
  growth: number;
  increase: number;
  startAge: number;
  targetAge: number;
  /** Remaining capital and withdrawals so far at a few ages. */
  table: { age: number; capital: number; withdrawn: number }[];
  /** Monthly amount that lasts until each of these ages. */
  sustainable: { age: number; monthly: number }[];
}

export function buildWithdrawal(
  input: PortfolioInput,
  projection: Projection,
  output: OutputSettings,
  w: WithdrawalSettings,
  visible: (uid: string) => boolean,
): WithdrawalView | undefined {
  const age0 = ageAtStart(input.client, input.startYear);
  const startAge = Math.max(w.startAge, age0);
  // the value when withdrawals start; after the last contract ends the value stays as it is
  const idx = Math.min(Math.max(startAge - age0, 0), input.horizonYears);
  const money = projection[output.scenario].positions.filter(
    (p) => visible(p.position.uid) && (w.source !== 'noAvd' || p.product.kind !== 'avd'),
  );
  const fromPortfolio = w.source !== 'custom';
  const capital = fromPortfolio ? money.reduce((a, p) => a + p.series[idx].netValue, 0) : w.capital;
  if (fromPortfolio && money.length === 0) return undefined;
  // value-weighted return of the money in the displayed scenario
  const avg = capital > 0 && fromPortfolio ? money.reduce((a, p) => a + p.series[idx].netValue * p.product.returns[output.scenario], 0) / capital : 0.04;
  const growth = w.growth ?? avg;
  const targetAge = Math.max(w.targetAge, startAge + 1);
  const auto = w.monthly === null;
  const monthly = w.monthly ?? sustainableMonthly(capital, growth, w.increase, startAge, targetAge);
  const plan = planWithdrawal({ capital, monthly, growth, increase: w.increase, startAge, maxAge: WITHDRAWAL_MAX_AGE });
  const ages = [...new Set([70, 75, 80, 85, 90, 95, targetAge])].filter((a) => a > startAge && a <= WITHDRAWAL_MAX_AGE).sort((a, b) => a - b);
  const withdrawnBy = (age: number) => plan.years.filter((y) => y.age < age).reduce((a, y) => a + y.withdrawn, 0);
  return {
    plan,
    capital,
    fromPortfolio,
    monthly,
    auto,
    growth,
    increase: w.increase,
    startAge,
    targetAge,
    table: ages.map((age) => ({ age, capital: capitalAt(plan, age), withdrawn: withdrawnBy(age) })),
    sustainable: [85, 90, 95, 100]
      .filter((a) => a > startAge)
      .map((age) => ({ age, monthly: sustainableMonthly(capital, growth, w.increase, startAge, age) })),
  };
}

export function withdrawalOption(vm: ViewModel, v: WithdrawalView, o: { animation?: boolean; compact?: boolean; narrow?: boolean } = {}): EChartsOption {
  const { t, fmt } = vm;
  const c = vm.theme.colors;
  const fs = o.compact ? 9 : 11;
  // show the plan a little beyond the point that matters (depletion or target age)
  const until = Math.min(WITHDRAWAL_MAX_AGE, Math.max(v.targetAge, Math.ceil(v.plan.depletedAt ?? v.targetAge)) + 3);
  const years = v.plan.years.filter((y) => y.age < until);
  const ages = [String(v.startAge), ...years.map((y) => String(y.age + 1))];
  const capital = [v.capital, ...years.map((y) => y.end)];
  // withdrawals of each year of age, shown at the end of that year
  const perYear = [null, ...years.map((y) => Math.round(y.withdrawn))];
  const label = (text: string) => ({
    formatter: text,
    color: c.text,
    fontSize: fs,
    fontWeight: 600 as const,
    backgroundColor: c.background,
    borderColor: c.accent,
    borderWidth: 1,
    borderRadius: 3,
    padding: [3, 6],
  });
  const depleted = v.plan.depletedAt;
  return {
    animation: o.animation ?? true,
    textStyle: { fontFamily: vm.theme.fonts.body, color: c.text },
    grid: { left: 8, right: 24, top: 36, bottom: o.narrow ? 40 : 44, containLabel: true },
    legend: { type: o.narrow ? 'scroll' : 'plain', bottom: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, textStyle: { color: c.text, fontSize: fs } },
    tooltip: { trigger: 'axis', valueFormatter: (x) => (x == null ? '–' : fmt.eur(Number(x))) },
    xAxis: {
      type: 'category',
      data: ages,
      boundaryGap: false,
      axisLabel: { color: c.muted, fontSize: fs, interval: (i: number) => Number(ages[i]) % 5 === 0 },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#D5DAE1' } },
    },
    yAxis: [
      { type: 'value', axisLabel: { color: c.muted, fontSize: fs, formatter: (x: number) => fmt.eurShort(x) }, splitLine: { lineStyle: { color: '#EEF0F3' } } },
      // yearly withdrawals on their own scale, so the capital curve keeps its height
      {
        type: 'value',
        position: 'right',
        // the bars stay in the lower third, below the capital curve
        max: Math.max(1, ...perYear.map((x) => x ?? 0)) * 3,
        axisLabel: { show: false },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: t('remainingCapital'),
        type: 'line',
        data: capital.map(Math.round),
        showSymbol: false,
        lineStyle: { width: 2, color: PAYOUT_COLOR },
        itemStyle: { color: PAYOUT_COLOR },
        areaStyle: { color: PAYOUT_COLOR, opacity: 0.22 },
        markLine: {
          symbol: 'none',
          silent: true,
          lineStyle: { color: c.accent, type: 'dashed', width: 1.5 },
          label: { formatter: t('targetAgeLabel', { age: String(v.targetAge) }), color: c.text, fontSize: fs, position: 'end' },
          data: ages.includes(String(v.targetAge)) ? [{ xAxis: String(v.targetAge) }] : [],
        },
        markPoint: {
          symbol: 'circle',
          symbolSize: 8,
          itemStyle: { color: c.background, borderColor: PAYOUT_COLOR, borderWidth: 2 },
          data:
            depleted !== null && !o.narrow
              ? [
                  {
                    name: 'depleted',
                    coord: [String(Math.ceil(depleted)), 0],
                    label: { ...label(t('depletedAt', { age: fmtAge(depleted) })), position: 'top' as const, distance: 10 },
                  },
                ]
              : [],
        },
      },
      {
        name: t('withdrawalPerYear'),
        type: 'bar',
        yAxisIndex: 1,
        data: perYear,
        barMaxWidth: 10,
        itemStyle: { color: PAID_IN_COLOR, opacity: 0.85 },
      },
    ],
  };
}

/** 87.33 → "87" (whole years; months are shown separately where it matters). */
export const fmtAge = (age: number) => String(Math.floor(age));
