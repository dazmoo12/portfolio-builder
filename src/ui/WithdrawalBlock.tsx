// Withdrawal plan: chart, key figures and the remaining-capital table – live preview and PDF.

import { useMemo } from 'react';
import { Chart } from '../charts/Chart';
import type { ViewModel } from '../charts/model';
import { fmtAge, withdrawalOption, type WithdrawalView } from '../charts/withdrawal';
import { useNarrow } from './useNarrow';

/** "87 J. 4 M." style age with months, for when the money runs out. */
export function ageWithMonths(vm: ViewModel, age: number): string {
  const y = Math.floor(age);
  const m = Math.round((age - y) * 12);
  return m > 0 && m < 12 ? vm.t('ageYearsMonths', { y: String(y), m: String(m) }) : String(Math.round(age));
}

export function withdrawalNotes(vm: ViewModel, v: WithdrawalView): string[] {
  const { t, fmt } = vm;
  return [
    t('withdrawalNote', { growth: fmt.pct(v.growth) }),
    ...(v.increase > 0 ? [t('withdrawalIncreaseNote', { increase: fmt.pct(v.increase) })] : []),
    ...(v.fromPortfolio ? [t('withdrawalSourceNote', { age: String(v.startAge) })] : []),
    t('journeyTaxNote'),
  ];
}

export function WithdrawalBlock({ vm, v, print = false }: { vm: ViewModel; v: WithdrawalView; print?: boolean }) {
  const { t, fmt } = vm;
  const narrow = useNarrow() && !print;
  const option = useMemo(() => withdrawalOption(vm, v, print ? { animation: false, compact: true } : { narrow }), [vm, v, print, narrow]);
  const lasts = v.plan.depletedAt;
  const short = lasts !== null && lasts < v.targetAge;
  return (
    <div className={`journey withdrawal ${print ? 'print' : ''}`}>
      <div className="journey-kpis">
        <div>
          <span>{t('startCapital', { age: String(v.startAge) })}</span>
          <strong>{fmt.eur(v.capital)}</strong>
        </div>
        <div>
          <span>{t('monthlyWithdrawal')}</span>
          <strong>{fmt.eur(v.monthly)}</strong>
          <em>{v.auto ? t('lastsUntilAuto', { age: String(v.targetAge) }) : v.increase > 0 ? `+${fmt.pct(v.increase)} p. a.` : t('fixedAmount')}</em>
        </div>
        <div className={short ? 'warn' : ''}>
          <span>{t('lastsUntil')}</span>
          <strong>{lasts === null ? '100+' : ageWithMonths(vm, lasts)}</strong>
          <em>{lasts === null ? t('lastsBeyond') : short ? t('lastsShort', { age: String(v.targetAge) }) : t('ageAt')}</em>
        </div>
        <div>
          <span>{t('leftAt', { age: String(v.targetAge) })}</span>
          <strong>{fmt.eur(v.table.find((x) => x.age === v.targetAge)?.capital ?? 0)}</strong>
        </div>
        <div className="hero">
          <span>{t('withdrawnUntil', { age: lasts === null ? '100' : fmtAge(lasts) })}</span>
          <strong>{fmt.eur(v.plan.totalWithdrawn)}</strong>
        </div>
      </div>
      <Chart option={option} height={print ? 230 : 320} renderer={print ? 'svg' : 'canvas'} />
      <div className="withdrawal-tables">
        <table className="data">
          <thead>
            <tr>
              <th>{t('ageAt')}</th>
              <th>{t('remainingCapital')}</th>
              <th>{t('withdrawnSoFar')}</th>
            </tr>
          </thead>
          <tbody>
            {v.table.map((r) => (
              <tr key={r.age} className={r.age === v.targetAge ? 'total' : ''}>
                <td>{r.age}</td>
                <td>{fmt.eur(r.capital)}</td>
                <td>{fmt.eur(r.withdrawn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table className="data">
          <thead>
            <tr>
              <th>{t('lastsUntilAge')}</th>
              <th>{t('possibleMonthly')}</th>
            </tr>
          </thead>
          <tbody>
            {v.sustainable.map((r) => (
              <tr key={r.age}>
                <td>{r.age}</td>
                <td>
                  {fmt.eur(r.monthly)}
                  {t('perMonth')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="journey-note">{withdrawalNotes(vm, v).join(' ')}</p>
    </div>
  );
}
