import { JOURNEY_PORTFOLIO } from '../charts/journey';
import type { T } from '../i18n';
import type { JourneyOutput } from '../state';
import { Section } from './Settings';

interface Props {
  t: T;
  journey: JourneyOutput;
  /** AVD contracts in the portfolio, with their display names. */
  avds: { uid: string; name: string }[];
  onChange: (j: JourneyOutput) => void;
}

const pct = (v: number) => Math.round(v * 1000) / 10;

function PctField({ label, value, onChange, min, max, step = 0.5, title }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; title?: string }) {
  return (
    <label className="field" title={title}>
      <span>{label}</span>
      <div className="input-wrap">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={pct(value)}
          onChange={(e) => {
            let v = Number(e.target.value);
            if (min !== undefined) v = Math.max(min, v);
            if (max !== undefined) v = Math.min(max, v);
            onChange(v / 100);
          }}
        />
        <em>%</em>
      </div>
    </label>
  );
}

export function JourneySection({ t, journey, avds, onChange }: Props) {
  const set = (p: Partial<JourneyOutput>) => onChange({ ...journey, ...p });
  const target = journey.target === JOURNEY_PORTFOLIO || avds.some((a) => a.uid === journey.target) ? journey.target : avds[0]?.uid ?? JOURNEY_PORTFOLIO;
  const plan = journey.form !== 'annuity';
  return (
    <Section title={t('secJourney')} defaultOpen={false}>
      <label className="field">
        <span>{t('journeyFor')}</span>
        <select value={target} onChange={(e) => set({ target: e.target.value })}>
          {avds.map((a) => (
            <option key={a.uid} value={a.uid}>
              {a.name}
            </option>
          ))}
          <option value={JOURNEY_PORTFOLIO}>{t('journeyPortfolio')}</option>
        </select>
      </label>
      <label className="field">
        <span>{t('payoutForm')}</span>
        <select value={journey.form} onChange={(e) => set({ form: e.target.value as JourneyOutput['form'] })}>
          <option value="plan">{t('payoutFormPlan')}</option>
          <option value="annuity">{t('payoutFormAnnuity')}</option>
        </select>
      </label>
      <div className="row2">
        <label className="field">
          <span>{t('payoutStartAge')}</span>
          <input
            type="number"
            min={65}
            max={70}
            value={journey.payoutAge}
            onChange={(e) => set({ payoutAge: Math.min(70, Math.max(65, Math.round(Number(e.target.value)))) })}
          />
        </label>
        <label className="field">
          <span>{plan ? t('payoutEndAge') : t('payoutCountUntil')}</span>
          <input
            type="number"
            min={70}
            max={100}
            value={journey.endAge}
            onChange={(e) => set({ endAge: Math.min(100, Math.max(70, Math.round(Number(e.target.value)))) })}
          />
        </label>
      </div>
      <PctField label={t('lumpSum')} value={journey.lumpSum} min={0} max={30} step={5} onChange={(lumpSum) => set({ lumpSum })} />

      {plan ? (
        <>
          <div className="row2">
            <PctField label={t('calcRate')} title={t('calcRateHint')} value={journey.calcRate} min={0} max={10} onChange={(calcRate) => set({ calcRate })} />
            {journey.payoutReturn !== null ? (
              <PctField label={t('payoutReturn')} value={journey.payoutReturn} min={-5} max={15} onChange={(payoutReturn) => set({ payoutReturn })} />
            ) : (
              <div className="field">
                <span>{t('payoutReturn')}</span>
                <div className="input-wrap readonly">
                  <input disabled value={t('asSaving')} />
                </div>
              </div>
            )}
          </div>
          <label className="toggle">
            <input type="checkbox" checked={journey.payoutReturn === null} onChange={(e) => set({ payoutReturn: e.target.checked ? null : 0.04 })} />
            <span>{t('payoutReturnAsSaving')}</span>
          </label>
          <p className="hint">{t('calcRateHint')}</p>
        </>
      ) : (
        <>
          <label className="field">
            <span>{t('pensionFactor')}</span>
            <div className="input-wrap">
              <input
                type="number"
                min={1}
                max={100}
                step={0.5}
                value={journey.pensionFactor}
                onChange={(e) => set({ pensionFactor: Math.max(0, Number(e.target.value)) })}
              />
              <em>€</em>
            </div>
          </label>
          <p className="hint">{t('pensionFactorHint')}</p>
        </>
      )}
    </Section>
  );
}
