import { useEffect, useMemo, useRef, useState } from 'react';
import { Chart } from '../charts/Chart';
import type { HouseholdView } from '../charts/household';
import { useNarrow } from './useNarrow';
import { WithdrawalBlock } from './WithdrawalBlock';
import { subsidyShortText, subsidySplitText, type ViewModel } from '../charts/model';
import type { Lang } from '../engine/types';
import { allocationOption, compositionOption, developmentOption, scenarioOption } from '../charts/options';
import { catalog } from '../catalog';
import type { Warning } from '../engine/projection';
import type { T } from '../i18n';
import { HouseholdBlock } from './HouseholdBlock';
import { JourneyBlock } from './JourneyBlock';
import { themeVars } from './themeVars';

interface Props {
  vm: ViewModel;
  /** UI-language translator for the controls (vm.t is the output language). */
  ui: T;
  warnings: Warning[];
  household?: HouseholdView;
  uiLang: Lang;
  onYear: (yearIndex: number) => void;
  onTogglePosition: (uid: string) => void;
}

export function Preview({ vm, ui, uiLang, warnings, household, onYear, onTogglePosition }: Props) {
  const { t, fmt } = vm;
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number>();
  const yearRef = useRef(vm.yearIndex);
  yearRef.current = vm.yearIndex;

  // "play" animates the time slider through the years
  useEffect(() => {
    if (!playing) return;
    if (yearRef.current >= vm.input.horizonYears) onYear(0);
    timer.current = window.setInterval(() => {
      const next = yearRef.current + 1;
      if (next > vm.input.horizonYears) {
        setPlaying(false);
        return;
      }
      onYear(next);
    }, 180);
    return () => window.clearInterval(timer.current);
  }, [playing, vm.input.horizonYears, onYear]);

  const narrow = useNarrow();
  const dev = useMemo(() => developmentOption(vm, { narrow }), [vm, narrow]);
  const alloc = useMemo(() => allocationOption(vm, { narrow }), [vm, narrow]);
  const comp = useMemo(() => compositionOption(vm, { narrow }), [vm, narrow]);
  const scen = useMemo(() => scenarioOption(vm, { narrow }), [vm, narrow]);

  const toggleByName = (name: string) => {
    const p = vm.allPositions.find((x) => x.name === name);
    if (p) onTogglePosition(p.uid); // other legend entries (lines) only change the chart
  };

  const k = vm.kpi;
  const charts = vm.output.charts;
  const scenarioNote = t('scenarioNote', { scenario: t(vm.scenario), rate: fmt.pct(vm.avgReturn) });
  const share = (v: number) => (k.value > 0 ? fmt.pct(v / k.value) : '–');

  return (
    <div className="paper" style={themeVars(vm.theme)}>
      <header className="paper-head">
        <div>
          <div className="kicker">{t('reportKicker')}</div>
          <h1>
            {t('reportTitle')} {vm.clientName}
          </h1>
          <div className="meta">
            {t('reportMonthly')} <b>{fmt.eur(vm.amounts.monthly)}</b> · {t('reportOneOff')}{' '}
            <b>{fmt.eur(vm.amounts.oneOff)}</b> · {vm.real ? t('realHint') : t('nominalHint')}
          </div>
        </div>
        {vm.theme.logo && <img className="logo" src={vm.theme.logo} alt="" />}
      </header>

      {household && (
        <div className="card">
          <h2>{t('householdTitle')}</h2>
          <HouseholdBlock vm={vm} hv={household} />
        </div>
      )}

      <div className="slider-title">
        {t('previewTitle')} <b>{vm.year}</b> · {t('ageAt')} {vm.ageAtYear}
      </div>
      <div className="slider-row">
        <button className="play" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? '❚❚' : '▶'}
        </button>
        <span className="yr">{vm.input.startYear}</span>
        <input
          type="range"
          min={0}
          max={vm.input.horizonYears}
          value={vm.yearIndex}
          onChange={(e) => {
            setPlaying(false);
            onYear(Number(e.target.value));
          }}
          aria-label={t('year')}
        />
        <span className="yr">{vm.input.startYear + vm.input.horizonYears}</span>
      </div>

      {warnings.length > 0 && (
        <div className="warnings" role="status">
          {warnings.map((w, i) => (
            <div key={i}>
              ⚠ {w.productId && <b>{vm.allPositions.find((p) => p.uid === w.uid)?.name ?? catalog[w.productId]?.name[uiLang]}: </b>}
              {ui(`warn_${w.key}`)}
            </div>
          ))}
        </div>
      )}

      {vm.allPositions.length > 1 && (
        <div className="shown-products">
          <span>{t('shownProducts')}</span>
          {vm.allPositions.map((p) => (
            <button key={p.uid} className={p.visible ? 'on' : ''} aria-pressed={p.visible} onClick={() => onTogglePosition(p.uid)}>
              <span className="dot" style={{ background: p.visible ? p.color : '#C5CAD3' }} />
              {p.name}
            </button>
          ))}
        </div>
      )}

      <div className="kpis">
        <div className="kpi hero">
          <span>{t('kpiValue')}</span>
          <strong>{fmt.eur(k.value)}</strong>
          <em>
            {vm.output.showRange
              ? `${t('reportScenarioRange')}: ${fmt.eur(k.pessimistic)} – ${fmt.eur(k.optimistic)}`
              : scenarioNote}
          </em>
        </div>
        <div className="kpi">
          <span>{t('kpiPaidIn')}</span>
          <strong>{fmt.eur(k.paidIn)}</strong>
          <em>{share(k.paidIn)}</em>
        </div>
        <div className="kpi">
          <span>{t('kpiSubsidy')}</span>
          <strong>{fmt.eur(k.subsidy)}</strong>
          <em>{subsidyShortText(vm) || share(k.subsidy)}</em>
        </div>
        <div className="kpi">
          <span>{t('kpiGains')}</span>
          <strong>{fmt.eur(k.gains)}</strong>
          <em>{share(k.gains)}</em>
        </div>
      </div>
      {subsidySplitText(vm) && (
        <p className="subsidy-split">
          <b>{t('subsidySplit')}:</b> {subsidySplitText(vm)} <span>({t('subsidyBaseNote')})</span>
        </p>
      )}

      {charts.development && (
        <div className="card">
          <h2>
            {t('chartDevelopment')} <span className="sub">· {scenarioNote}</span>
          </h2>
          <Chart option={dev} height={320} onLegendToggle={toggleByName} />
        </div>
      )}

      {vm.journey && (
        <div className="card">
          <h2>{t('journeyTitle')}</h2>
          <JourneyBlock vm={vm} j={vm.journey} />
        </div>
      )}

      {vm.withdrawal && (
        <div className="card">
          <h2>{t('withdrawalTitle')}</h2>
          <WithdrawalBlock vm={vm} v={vm.withdrawal} />
        </div>
      )}

      {(charts.allocation || charts.scenarios) && (
        <div className={charts.allocation && charts.scenarios ? 'grid2' : ''}>
          {charts.allocation && (
            <div className="card">
              <h2>
                {t('chartAllocation')} {vm.year}
              </h2>
              <Chart option={alloc} height={300} onLegendToggle={toggleByName} />
            </div>
          )}
          {charts.scenarios && (
            <div className="card">
              <h2>
                {t('chartScenarios')} {vm.year}
              </h2>
              <Chart option={scen} height={300} />
            </div>
          )}
        </div>
      )}

      <div className="card">
        <h2>
          {charts.composition ? t('chartComposition') : t('reportPositions')} {vm.year}
        </h2>
        {charts.composition && <Chart option={comp} height={Math.max(160, 56 + vm.positions.length * 40)} />}
        <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>{t('product')}</th>
              <th>{t('monthly')}</th>
              <th>{t('oneOff')}</th>
              <th>{t('kpiPaidIn')}</th>
              <th>{t('kpiSubsidy')}</th>
              <th>{t('kpiGains')}</th>
              <th>{t('costs')}</th>
              <th>
                {t('value')} {vm.year}
              </th>
            </tr>
          </thead>
          <tbody>
            {vm.positions.map((p) => (
              <tr key={p.uid}>
                <td>
                  <span className="name-cell">
                    <span className="dot" style={{ background: p.color }} />
                    <span>
                      {p.name}
                      <span className="small muted block">{p.timing}</span>
                    </span>
                  </span>
                </td>
                <td>{fmt.eur(p.monthly)}</td>
                <td>{fmt.eur(p.oneOff)}</td>
                <td>{fmt.eur(p.paidIn)}</td>
                <td>
                  {fmt.eur(p.subsidy)}
                  {p.childSubsidy > 0 && (
                    <span className="small muted block">
                      {t('subsidyKids')} {fmt.eur(p.childSubsidy)}
                    </span>
                  )}
                </td>
                <td>{fmt.eur(p.gains)}</td>
                <td>{fmt.eur(p.fees)}</td>
                <td>
                  <b>{fmt.eur(p.value)}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      <p className="disclaimer">
        {vm.hiddenNames.length > 0 && t('partialNote', { products: vm.hiddenNames.join(', ') }) + ' '}
        {vm.termNote && vm.termNote + ' '}
        {t('returnsNetNote') + ' '}
        {vm.real && t('reportRealNote', { inflation: fmt.pct(vm.input.inflation) }) + ' '}
        {t('disclaimer')}
      </p>
    </div>
  );
}
