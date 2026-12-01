// Left panel: settings of the withdrawal planner.

import type { WithdrawalView } from '../charts/withdrawal';
import type { Format, T } from '../i18n';
import type { WithdrawalSettings } from '../state';
import { Section } from './Settings';

interface Props {
  t: T;
  fmt: Format;
  w: WithdrawalSettings;
  /** The computed plan (capital, amount found automatically), if shown. */
  view?: WithdrawalView;
  enabled: boolean;
  onEnable: (on: boolean) => void;
  onChange: (w: WithdrawalSettings) => void;
}

const pct = (v: number) => Math.round(v * 1000) / 10;

export function WithdrawalSection({ t, fmt, w, view, enabled, onEnable, onChange }: Props) {
  const set = (p: Partial<WithdrawalSettings>) => onChange({ ...w, ...p });
  const int = (v: string, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number(v) || 0)));
  const custom = w.source === 'custom';
  return (
    <Section title={t('secWithdrawal')} defaultOpen={false}>
      <label className="toggle">
        <input type="checkbox" checked={enabled} onChange={(e) => onEnable(e.target.checked)} />
        <span>{t('withdrawalShow')}</span>
      </label>
      <label className="field">
        <span>{t('withdrawalSource')}</span>
        <select value={w.source} onChange={(e) => set({ source: e.target.value as WithdrawalSettings['source'] })}>
          <option value="portfolio">{t('sourcePortfolio')}</option>
          <option value="noAvd">{t('sourceNoAvd')}</option>
          <option value="custom">{t('sourceCustom')}</option>
        </select>
      </label>
      <div className="row2">
        <label className="field">
          <span>{t('startCapitalShort')}</span>
          <div className={`input-wrap ${custom ? '' : 'readonly'}`}>
            <input
              type="number"
              min={0}
              step={1000}
              disabled={!custom}
              value={custom ? w.capital : Math.round(view?.capital ?? 0)}
              onChange={(e) => set({ capital: Math.max(0, Number(e.target.value) || 0) })}
            />
            <em>€</em>
          </div>
        </label>
        <label className="field">
          <span>{t('withdrawalStartAge')}</span>
          <input type="number" min={18} max={95} value={w.startAge} onChange={(e) => set({ startAge: int(e.target.value, 18, 95) })} />
        </label>
      </div>
      <div className="row2">
        <label className="field">
          <span>{t('monthlyWithdrawal')}</span>
          <div className={`input-wrap ${w.monthly === null ? 'readonly' : ''}`}>
            <input
              type="number"
              min={0}
              step={50}
              disabled={w.monthly === null}
              value={Math.round(w.monthly ?? view?.monthly ?? 0)}
              onChange={(e) => set({ monthly: Math.max(0, Number(e.target.value) || 0) })}
            />
            <em>€</em>
          </div>
        </label>
        <label className="field">
          <span>{t('targetAge')}</span>
          <input type="number" min={60} max={100} value={w.targetAge} onChange={(e) => set({ targetAge: int(e.target.value, 60, 100) })} />
        </label>
      </div>
      <label className="toggle">
        <input
          type="checkbox"
          checked={w.monthly === null}
          onChange={(e) => set({ monthly: e.target.checked ? null : Math.round((view?.monthly ?? 500) / 10) * 10 })}
        />
        <span>{t('monthlyAuto', { age: String(w.targetAge) })}</span>
      </label>
      <div className="row2">
        <label className="field">
          <span>{t('withdrawalGrowth')}</span>
          <div className={`input-wrap ${w.growth === null ? 'readonly' : ''}`}>
            <input
              type="number"
              step={0.5}
              min={-5}
              max={15}
              disabled={w.growth === null}
              value={pct(w.growth ?? view?.growth ?? 0)}
              onChange={(e) => set({ growth: Number(e.target.value) / 100 })}
            />
            <em>%</em>
          </div>
        </label>
        <label className="field">
          <span>{t('withdrawalIncrease')}</span>
          <div className="input-wrap">
            <input
              type="number"
              step={0.5}
              min={0}
              max={10}
              value={pct(w.increase)}
              onChange={(e) => set({ increase: Math.max(0, Number(e.target.value)) / 100 })}
            />
            <em>%</em>
          </div>
        </label>
      </div>
      <label className="toggle">
        <input type="checkbox" checked={w.growth === null} onChange={(e) => set({ growth: e.target.checked ? null : view?.growth ?? 0.04 })} />
        <span>{t('growthAsScenario')}</span>
      </label>
      {view && (
        <p className="hint">
          {view.plan.depletedAt === null
            ? t('withdrawalSummaryLasts', { monthly: fmt.eur(view.monthly) })
            : t('withdrawalSummary', { monthly: fmt.eur(view.monthly), age: String(Math.floor(view.plan.depletedAt)) })}
        </p>
      )}
    </Section>
  );
}
