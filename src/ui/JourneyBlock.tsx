// Money journey chart with its key figures – live preview and PDF.

import { useMemo } from 'react';
import { Chart } from '../charts/Chart';
import { heirsAt, journeyOption, type JourneyView } from '../charts/journey';
import type { ViewModel } from '../charts/model';
import { useNarrow } from './useNarrow';

export function journeyNotes(vm: ViewModel, j: JourneyView): string[] {
  const { t } = vm;
  const end = String(j.ages[j.ages.length - 1]);
  return [
    j.form === 'annuity'
      ? t('annuityNote', { factor: vm.fmt.eur(j.pensionFactor), end })
      : t('recalcNote', { calc: vm.fmt.pct(j.calcRate), ret: vm.fmt.pct(j.payoutReturn), end }),
    ...(j.waitsForPayout ? [t('journeyWaits', { age: String(j.payoutAge) })] : []),
    ...(j.cutAtPayout ? [t('journeyCut', { age: String(j.payoutAge), end: String(j.contractEndAge) })] : []),
    ...(j.tooLate ? [t('journeyTooLate')] : []),
    t('journeyTaxNote'),
  ];
}

export function JourneyBlock({ vm, j, print = false }: { vm: ViewModel; j: JourneyView; print?: boolean }) {
  const { t, fmt } = vm;
  const narrow = useNarrow() && !print;
  const option = useMemo(() => journeyOption(vm, j, print ? { animation: false, compact: true } : { narrow }), [vm, j, print, narrow]);
  const tot = j.totals;
  const end = String(j.ages[j.ages.length - 1]);
  const first = j.steps[0];
  const heirs = heirsAt(j);
  const last = j.steps[j.steps.length - 1];
  // payout plan: first and last monthly amount, e.g. "412 € → 590 €/Monat"
  const monthlyRange = !first
    ? '–'
    : j.form === 'plan' && last && Math.abs(last.monthly - first.monthly) >= 1
      ? `${fmt.eur(first.monthly)} → ${fmt.eur(last.monthly)}${t('perMonth')}`
      : `${fmt.eur(first.monthly)}${t('perMonth')}`;
  return (
    <div className={`journey ${print ? 'print' : ''}`}>
      <div className="journey-meta">
        <b>{j.title}</b> · {t('ageAt')} {j.ages[0]} · {fmt.eur(tot.paidIn)} {t('kpiPaidIn').toLowerCase()} · {fmt.eur(tot.subsidy - tot.childSubsidy)}{' '}
        {t('kpiBaseSubsidy')} · {fmt.eur(tot.childSubsidy)} {t('kpiChildSubsidy')}
      </div>
      <Chart option={option} height={print ? 300 : 380} renderer={print ? 'svg' : 'canvas'} />
      <div className="journey-kpis">
        <div>
          <span>{t('kpiYouPay')}</span>
          <strong>{fmt.eur(tot.paidIn)}</strong>
        </div>
        <div>
          <span>{t('kpiLump')}</span>
          <strong>{fmt.eur(tot.lumpSum)}</strong>
        </div>
        <div>
          <span>{t('kpiMonthlyTotal', { from: String(j.payoutAge), to: end })}</span>
          <strong>{fmt.eur(tot.payouts)}</strong>
          <em>{monthlyRange}</em>
        </div>
        <div>
          {j.form === 'annuity' ? (
            <>
              <span>{t('payoutFormAnnuity')}</span>
              <strong>{first ? `${fmt.eur(first.monthly)}` : '–'}</strong>
              <em>{t('perMonthLifelong', { end })}</em>
            </>
          ) : (
            <>
              <span>{t('leftAt', { age: end })}</span>
              <strong>{fmt.eur(tot.left)}</strong>
              <em>{t('leftAtNote')}</em>
            </>
          )}
        </div>
        <div className="hero">
          <span>{t('kpiTotalOut')}</span>
          <strong>{fmt.eur(tot.total)}</strong>
        </div>
      </div>
      {heirs.length > 0 && (
        <p className="journey-heirs">
          <b>{t('heirsTitle')}:</b> {heirs.map((h) => `${t('ageAt')} ${h.age}: ${fmt.eur(h.value)}`).join(' · ')} · {t('ageAt')} {end}: {fmt.eur(tot.left)}
        </p>
      )}
      <p className="journey-note">{journeyNotes(vm, j).join(' ')}</p>
    </div>
  );
}
