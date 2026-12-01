// Print layout (A4) used for the PDF export. Same charts as the live preview,
// rendered as SVG without animation so they stay sharp in the PDF.

import { Chart } from '../charts/Chart';
import type { HouseholdView } from '../charts/household';
import { costLine } from '../charts/costs';
import { subsidyShortText, subsidySplitText, type ViewModel } from '../charts/model';
import { allocationOption, compositionOption, developmentOption, scenarioOption } from '../charts/options';
import type { Advisor } from '../state';
import { HouseholdBlock } from '../ui/HouseholdBlock';
import { JourneyBlock } from '../ui/JourneyBlock';
import { WithdrawalBlock } from '../ui/WithdrawalBlock';
import { themeVars } from '../ui/themeVars';

const print = { animation: false, compact: true };

export function Report({ vm, advisor, household }: { vm: ViewModel; advisor: Advisor; household?: HouseholdView }) {
  const { t, fmt, input } = vm;
  const k = vm.kpi;
  const share = (v: number) => (k.value > 0 ? fmt.pct(v / k.value) : '–');
  const charts = vm.output.charts;
  const scenarioNote = t('scenarioNote', { scenario: t(vm.scenario), rate: fmt.pct(vm.avgReturn) });

  const pageOffset = household ? 1 : 0;
  const footer = (page: number) => (
    <footer className="r-footer">
      <span>
        {advisor.office} · {advisor.name} · {advisor.phone} · {advisor.email}
      </span>
      <span>
        {t('reportPage')} {page + pageOffset}
      </span>
    </footer>
  );

  return (
    <div className="report" style={themeVars(vm.theme)}>
      {/* Optional first page – household budget */}
      {household && (
        <section className="r-page">
          <header className="r-head">
            <div>
              <div className="kicker">{t('reportKicker')}</div>
              <h1>{t('householdTitle')}</h1>
            </div>
            {vm.theme.logo && <img className="logo" src={vm.theme.logo} alt="" />}
          </header>
          <div className="r-meta">
            <span>
              <b>{vm.clientName}</b>
            </span>
            {vm.birthDates && (
              <span>
                {t('field_birthDate')} <b>{vm.birthDates}</b>
              </span>
            )}
            <span>
              {t('age')} <b>{vm.ageToday}</b>
            </span>
          </div>
          <HouseholdBlock vm={vm} hv={household} print />
          {footer(1 - pageOffset)}
        </section>
      )}
      {/* Page 1 – overview */}
      <section className="r-page">
        <header className="r-head">
          <div>
            <div className="kicker">{t('reportKicker')}</div>
            <h1>
              {t('reportTitle')} {vm.clientName}
            </h1>
          </div>
          {vm.theme.logo && <img className="logo" src={vm.theme.logo} alt="" />}
        </header>
        <div className="r-meta">
          {vm.birthDates && (
            <span>
              {t('field_birthDate')} <b>{vm.birthDates}</b>
            </span>
          )}
          <span>
            {t('age')} <b>{vm.ageToday}</b>
          </span>
          <span>
            {t('reportStart')} <b>{input.startYear}</b>
          </span>
          <span>
            {t('reportDuration')} <b>{input.horizonYears} {t('reportYears')}</b>
          </span>
          <span>
            {t('reportMonthly')} <b>{fmt.eur(vm.amounts.monthly)}</b>
          </span>
          <span>
            {t('reportOneOff')} <b>{fmt.eur(vm.amounts.oneOff)}</b>
          </span>
        </div>

        <div className="r-hero">
          <div>
            <div className="r-hero-label">
              {t('reportEndValue', { years: String(vm.yearIndex) })} ({vm.year} · {t('ageAt')} {vm.ageAtYear})
            </div>
            <div className="r-hero-value">{fmt.eur(k.value)}</div>
            <div className="r-hero-sub">
              {vm.output.showRange
                ? `${t('reportScenarioRange')}: ${fmt.eur(k.pessimistic)} – ${fmt.eur(k.optimistic)}`
                : scenarioNote}
            </div>
          </div>
          <div className="r-hero-kpis">
            <div>
              <span>{t('kpiPaidIn')}</span>
              <b>{fmt.eur(k.paidIn)}</b>
              <em>{share(k.paidIn)}</em>
            </div>
            <div>
              <span>{t('kpiSubsidy')}</span>
              <b>{fmt.eur(k.subsidy)}</b>
              <em>{subsidyShortText(vm) || share(k.subsidy)}</em>
            </div>
            <div>
              <span>{t('kpiGains')}</span>
              <b>{fmt.eur(k.gains)}</b>
              <em>{share(k.gains)}</em>
            </div>
          </div>
        </div>

        {subsidySplitText(vm) && (
          <p className="r-partial">
            <b>{t('subsidySplit')}:</b> {subsidySplitText(vm)} ({t('subsidyBaseNote')})
          </p>
        )}
        {vm.hiddenNames.length > 0 && <p className="r-partial">{t('partialNote', { products: vm.hiddenNames.join(', ') })}</p>}

        <div className={charts.allocation ? 'r-grid' : ''}>
          {charts.allocation && (
            <div className="r-card">
              <h2>
                {t('chartAllocation')} {vm.year}
              </h2>
              <Chart option={allocationOption(vm, print)} height={250} renderer="svg" />
            </div>
          )}
          <div className="r-card">
            <h2>{t('reportPositions')}</h2>
            <table className="data">
              <thead>
                <tr>
                  <th>{t('product')}</th>
                  <th>{t('monthly')}</th>
                  <th>{t('oneOff')}</th>
                  <th>{vm.year}</th>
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
                    <td>
                      <b>{fmt.eur(p.value)}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {charts.composition && (
          <div className="r-card">
            <h2>
              {t('chartComposition')} {vm.year}
            </h2>
            <Chart option={compositionOption(vm, print)} height={Math.max(150, 50 + vm.positions.length * 32)} renderer="svg" />
          </div>
        )}
        {footer(1)}
      </section>

      {/* Money journey */}
      {vm.journey && (
        <section className="r-page">
          <header className="r-head">
            <div>
              <div className="kicker">{t('reportKicker')}</div>
              <h1>{t('journeyTitle')}</h1>
            </div>
            {vm.theme.logo && <img className="logo" src={vm.theme.logo} alt="" />}
          </header>
          <div className="r-card">
            <JourneyBlock vm={vm} j={vm.journey} print />
          </div>
          {footer(2)}
        </section>
      )}

      {/* Withdrawal plan */}
      {vm.withdrawal && (
        <section className="r-page">
          <header className="r-head">
            <div>
              <div className="kicker">{t('reportKicker')}</div>
              <h1>{t('withdrawalTitle')}</h1>
            </div>
            {vm.theme.logo && <img className="logo" src={vm.theme.logo} alt="" />}
          </header>
          <div className="r-card">
            <WithdrawalBlock vm={vm} v={vm.withdrawal} print />
          </div>
          {footer(2 + (vm.journey ? 1 : 0))}
        </section>
      )}

      {/* Page 2 – development, scenarios, assumptions */}
      <section className="r-page">
        {charts.development && (
          <div className="r-card">
            <h2>
              {t('chartDevelopment')} <span className="r-sub">· {scenarioNote}</span>
            </h2>
            <Chart option={developmentOption(vm, print)} height={300} renderer="svg" />
          </div>
        )}
        {(charts.scenarios || vm.hasAvd) && (
          <div className={charts.scenarios && vm.hasAvd ? 'r-grid' : ''}>
            {charts.scenarios && (
              <div className="r-card">
                <h2>
                  {t('chartScenarios')} {vm.year}
                </h2>
                <Chart option={scenarioOption(vm, print)} height={210} renderer="svg" />
              </div>
            )}
            {vm.hasAvd && (
              <div className="r-card r-note">
                <h2>{t('reportAvdTitle')}</h2>
                <p>{t('reportAvdText')}</p>
              </div>
            )}
          </div>
        )}

        <div className="r-card">
          <h2>{t('reportAssumptions')}</h2>
          <table className="data">
            <thead>
              <tr>
                <th>{t('product')}</th>
                <th>{t('pessimistic')}</th>
                <th>{t('neutral')}</th>
                <th>{t('optimistic')}</th>
              </tr>
            </thead>
            <tbody>
              {vm.positions.map((p) => (
                <tr key={p.uid}>
                  <td>
                    {p.name}
                    <div className="small muted">{costLine(p.product, input.depotFee ?? 0, t, fmt)}</div>
                  </td>
                  <td>{fmt.pct(p.product.returns.pessimistic)}</td>
                  <td>{fmt.pct(p.product.returns.neutral)}</td>
                  <td>{fmt.pct(p.product.returns.optimistic)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="small muted">{t('returnsNetNote')}</p>
        </div>

        <div className="r-contact">
          <div className="kicker">{t('reportContact')}</div>
          <div className="r-contact-name">{advisor.name}</div>
          <div>
            {advisor.office} · {advisor.phone} · {advisor.email}
          </div>
        </div>

        <p className="disclaimer">
          {vm.hiddenNames.length > 0 && t('partialNote', { products: vm.hiddenNames.join(', ') }) + ' '}
          {vm.termNote && vm.termNote + ' '}
          {vm.real && t('reportRealNote', { inflation: fmt.pct(input.inflation) }) + ' '}
          {t('disclaimer')}
        </p>
        {footer(2 + (vm.journey ? 1 : 0) + (vm.withdrawal ? 1 : 0))}
      </section>
    </div>
  );
}
