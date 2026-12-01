// Money journey: view model (which money, which ages) and chart options.

import type { EChartsOption } from 'echarts';
import { computeJourney, type Journey } from '../engine/journey';
import { adultOwner, ageAtStart } from '../engine/person';
import { positionTiming, toReal } from '../engine/projection';
import type { PortfolioInput, Projection, YearPoint } from '../engine/types';
import type { OutputSettings } from '../state';
import { CHILD_BONUS_COLOR, PAID_IN_COLOR, PAYOUT_COLOR } from './colors';
import type { ViewModel } from './model';

export interface JourneyView extends Journey {
  /** What the journey is about, e.g. "Altersvorsorgedepot (AVD) (Anna)" or "Gesamtes Portfolio". */
  title: string;
  /** Average return of the saving phase in the displayed scenario. */
  savingReturn: number;
  payoutReturn: number;
  calcRate: number;
  pensionFactor: number;
  endAge: number;
}

export const JOURNEY_PORTFOLIO = 'portfolio';

/** Payout plan: what the heirs would receive on death at a few ages during the payout phase. */
export function heirsAt(j: JourneyView): { age: number; value: number }[] {
  if (j.form === 'annuity') return [];
  const end = j.ages[j.ages.length - 1];
  const ages = [70, 75, 80].filter((a) => a > j.payoutAge && a < end);
  return ages.map((age) => ({ age, value: j.capital[j.ages.indexOf(age)] ?? 0 }));
}

export function buildJourney(
  input: PortfolioInput,
  projection: Projection,
  output: OutputSettings,
  real: boolean,
  names: { uid: string; name: string; visible: boolean }[],
  portfolioTitle: string,
  avgReturn: number,
): JourneyView | undefined {
  const s = output.journey;
  const shown = projection[output.scenario].positions.filter((p) => names.find((n) => n.uid === p.position.uid)?.visible);
  const avds = shown.filter((p) => p.product.kind === 'avd');
  const target = s.target === JOURNEY_PORTFOLIO ? undefined : avds.find((p) => p.position.uid === s.target) ?? avds[0];
  const deflate = (v: number, i: number) => (real ? toReal(v, i, input.inflation) : v);
  const settings = (savingReturn: number) => ({
    lumpSum: s.lumpSum,
    // without an own value the capital keeps earning what it earned while saving
    payoutReturn: s.payoutReturn ?? savingReturn,
    calcRate: s.calcRate,
    endAge: s.endAge,
    payoutAge: s.payoutAge,
    form: s.form,
    pensionFactor: s.pensionFactor,
  });
  const extra = (savingReturn: number) => {
    const x = settings(savingReturn);
    return { savingReturn, payoutReturn: x.payoutReturn, calcRate: x.calcRate, pensionFactor: x.pensionFactor, endAge: s.endAge };
  };

  if (target) {
    const owner = adultOwner(input.client, target.position.owner) ?? input.client;
    const t = positionTiming(input, target.position);
    const endIdx = Math.max(0, t.year - input.startYear) + t.years;
    const r = target.product.returns[output.scenario];
    const j = computeJourney(target.series, ageAtStart(owner, input.startYear), endIdx, settings(r), deflate);
    const title = names.find((n) => n.uid === target.position.uid)?.name ?? target.product.name.de;
    return { ...j, title, ...extra(r) };
  }
  if (shown.length === 0) return undefined;
  // whole portfolio: the shown products together, payouts from the end of the last contract
  const total: YearPoint[] = shown[0].series.map((_, i) =>
    shown.reduce(
      (acc, p) => {
        const x = p.series[i];
        return { ...acc, value: acc.value + x.value, netValue: acc.netValue + x.netValue, paidIn: acc.paidIn + x.paidIn, subsidy: acc.subsidy + x.subsidy, childSubsidy: acc.childSubsidy + x.childSubsidy, fees: acc.fees + x.fees };
      },
      { year: shown[0].series[i].year, value: 0, netValue: 0, paidIn: 0, subsidy: 0, childSubsidy: 0, fees: 0 },
    ),
  );
  const j = computeJourney(total, ageAtStart(input.client, input.startYear), input.horizonYears, settings(avgReturn), deflate);
  return { ...j, title: portfolioTitle, ...extra(avgReturn) };
}

export const JOURNEY_COLORS = { own: PAID_IN_COLOR };

export function journeyOption(vm: ViewModel, j: JourneyView, o: { animation?: boolean; compact?: boolean; narrow?: boolean } = {}): EChartsOption {
  const { t, fmt } = vm;
  const c = vm.theme.colors;
  const fs = o.compact ? 9 : 11;
  const ages = j.ages.map(String);
  const payoutIdx = j.ages.indexOf(j.payoutAge);
  const annuity = j.form === 'annuity';
  const payoutLine = annuity ? j.paidOut : j.capital;
  const top = (j.own[payoutIdx] ?? 0) + (j.subsidy[payoutIdx] ?? 0) + (j.childSubsidy[payoutIdx] ?? 0) + (j.growth[payoutIdx] ?? 0);
  const area = (name: string, data: (number | null)[], color: string, opacity = 0.9) => ({
    name,
    type: 'line' as const,
    stack: 'saving',
    data,
    showSymbol: false,
    connectNulls: false,
    lineStyle: { width: 0 },
    itemStyle: { color },
    areaStyle: { color, opacity },
  });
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

  return {
    animation: o.animation ?? true,
    textStyle: { fontFamily: vm.theme.fonts.body, color: c.text },
    grid: { left: 8, right: 24, top: o.compact ? 44 : 52, bottom: o.compact ? 44 : 52, containLabel: true },
    legend: { type: o.narrow ? 'scroll' : 'plain', bottom: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, textStyle: { color: c.text, fontSize: fs } },
    tooltip: { trigger: 'axis', valueFormatter: (v) => (v == null ? '–' : fmt.eur(Number(v))) },
    xAxis: {
      type: 'category',
      data: ages,
      boundaryGap: false,
      axisLabel: { color: c.muted, fontSize: fs, interval: (i: number) => (j.ages[i] % 5 === 0 && Math.abs(i - payoutIdx) > 1) || i === payoutIdx },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#D5DAE1' } },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: c.muted, fontSize: fs, formatter: (v: number) => fmt.eurShort(v) },
      splitLine: { lineStyle: { color: '#EEF0F3' } },
    },
    series: [
      {
        ...area(t('kpiPaidIn'), j.own, JOURNEY_COLORS.own),
        markArea: {
          silent: true,
          itemStyle: { color: 'rgba(0,0,0,0)' },
          label: { color: c.muted, fontSize: fs, fontWeight: 600, position: 'insideTop', distance: o.compact ? -30 : -36 },
          data: [
            [
              { name: o.narrow ? t('savingPhase').toUpperCase() : `${t('savingPhase').toUpperCase()} · ${t('avgPa', { rate: fmt.pct(j.savingReturn) })}`, xAxis: ages[0] },
              { xAxis: ages[payoutIdx] },
            ],
            [
              {
                name:
                  j.form === 'annuity'
                    ? t('payoutFormAnnuity').toUpperCase()
                    : o.narrow
                      ? t('payoutPhase').toUpperCase()
                      : `${t('payoutPhase').toUpperCase()} · ${fmt.pct(j.payoutReturn)} p. a.`,
                xAxis: ages[payoutIdx],
              },
              { xAxis: ages[ages.length - 1] },
            ],
          ],
        },
      },
      area(t('kpiBaseSubsidy'), j.subsidy, c.accent),
      area(t('kpiChildSubsidy'), j.childSubsidy, CHILD_BONUS_COLOR),
      {
        ...area(t('kpiGains'), j.growth, c.primary),
        markPoint: {
          symbol: 'circle',
          symbolSize: 8,
          itemStyle: { color: c.background, borderColor: c.accent, borderWidth: 2 },
          data: [
            {
              name: 'capital',
              coord: [ages[payoutIdx], top],
              label: { ...label(`${fmt.eur(j.capitalAtStart)}`), position: 'left', distance: 10 },
            },
          ],
        },
      },
      {
        // payout plan: the capital left (it belongs to the heirs on death); pension: what has been paid out
        name: annuity ? t('paidOutSoFar') : t('remainingCapitalHeirs'),
        type: 'line',
        data: payoutLine,
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 2, color: PAYOUT_COLOR, type: annuity ? 'dashed' : 'solid' },
        itemStyle: { color: PAYOUT_COLOR },
        areaStyle: { color: PAYOUT_COLOR, opacity: annuity ? 0.08 : 0.2 },
        markLine: {
          symbol: 'none',
          silent: true,
          lineStyle: { color: c.muted, type: 'dashed', width: 1 },
          label: { show: false },
          data: [{ xAxis: ages[payoutIdx] }],
        },
        markPoint: {
          symbol: 'circle',
          symbolSize: 7,
          itemStyle: { color: c.background, borderColor: PAYOUT_COLOR, borderWidth: 2 },
          data: [
            // on a phone the labels would overlap; the figures below the chart show the amounts
            ...(j.lumpSum > 0 && !o.narrow
              ? [
                  {
                    name: 'lump',
                    coord: [ages[payoutIdx], payoutLine[payoutIdx] ?? 0],
                    label: { ...label(`${t('kpiLump')} ${fmt.eur(j.lumpSum)}`), position: 'left' as const, distance: 10 },
                  },
                ]
              : []),
            // the first amount is in the figures below; label every second recalculation after it
            ...j.steps
              .filter((_, k) => (annuity ? k === 0 : k % 2 === 1) && !o.narrow)
              .map((s) => {
                // the pension is labelled in the middle of the payout phase
                const i = annuity ? Math.round((payoutIdx + ages.length - 1) / 2) : j.ages.indexOf(s.age);
                const text = annuity ? `${fmt.eur(s.monthly)}${t('perMonth')} ${t('lifelong')}` : `${fmt.eur(s.monthly)}${t('perMonth')}`;
                return {
                  name: `payout-${s.age}`,
                  coord: [ages[i], payoutLine[i] ?? 0],
                  label: { ...label(text), position: 'top' as const, distance: 8 },
                };
              }),
            // what is left at the end age is paid out then, or goes to the heirs
            ...(!annuity && j.totals.left >= 1 && !o.narrow
              ? [
                  {
                    name: 'left',
                    coord: [ages[ages.length - 1], payoutLine[ages.length - 1] ?? 0],
                    label: { ...label(`${t('leftAt', { age: ages[ages.length - 1] })} ${fmt.eur(j.totals.left)}`), position: 'top' as const, distance: 10, align: 'right' as const },
                  },
                ]
              : []),
          ],
        },
      },
    ],
  };
}
