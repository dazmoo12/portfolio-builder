# Portfolio Builder (prototype)

Browser tool for preparing client portfolios across pension plans (AVD), DVAG portfolios / funds and precious metals.
It has a live preview with a time slider, three return scenarios, an inflation toggle, templates, and PDF + PowerPoint export (native, editable charts).
Languages: DE / EN / PT. The language switch changes interface and document together; the export section can set a different document language.

**Household budget:** monthly net income and expenses, shown as the first page of the preview, PDF and PowerPoint. It includes the free amount, the proposed savings and the remaining reserve; the page can be switched off per client.

**Client folders:** "Open client folder" (Edge/Chrome) opens a local or OneDrive-synced folder.
- The portfolio is stored as `portfolio.json` in that folder after every change and loads automatically next time; if the browser holds a newer copy of the client, that one is used.
- PowerPoint exports are saved straight into the folder.
- A folder without `portfolio.json` starts a clean client, named after the folder; nothing is carried over from the previous client.

**Output settings:**
- Choose which charts appear (development curve, allocation, composition, scenario comparison).
- The allocation can be a donut or bars.
- Choose the **displayed scenario**: all figures and the curve use it, labelled with its average return. Optionally, the other scenarios are drawn as lines.
- The settings apply to the preview, PDF and PowerPoint alike.

**Product selection:** clicking a product in a chart legend, or on the chips above the figures, switches it on or off. All figures, charts and exports then cover the shown products only, and PDF/PowerPoint state which products are left out.

**Date of birth:** definitive when entered, for both adults: the age is calculated and locked, and drives the starter bonus, payout-age check and output. Without a date, the age field is used. Ages in the projection count from 1 January of the start year.

**Automatic date-of-birth search:** when a folder is opened or files are uploaded and a date is missing, the tool searches in the background: files that look like IDs first (with OCR), then readable documents, then up to six other images. It understands ID card layouts and the machine-readable lines (validated by check digits). A date is only entered if it is clearly assignable: by the name next to it, or as the only adult date for a single client. Children are ignored, existing dates are never overwritten, and unclear cases are left for the advisor under client documents.

**Adults and children:** a client can have any number of further adults, e.g. a partner or a grown-up child (name, date of birth or age). Each AVD is assigned to one person, because subsidies, starter bonus and payout age are personal; a child counts for one parent only ("Kinderzulage erhält"). Children have a date of birth, or a birth year if the date is unknown. A grown-up child listed as a further adult can be marked "Kind von" (child of): until 25, that parent's AVD receives its child bonus.

**Start and term per contract:** set for each product in the portfolio list. The portfolio's timeline runs from the first start to the last end. The calculation keeps annual steps, so a contract counts from its start year; the month decides age-dependent rules exactly. After its term a contract's value stays unchanged, without further returns, and the output says so.

**Assumptions and costs (left panel):** return assumptions per scenario and costs per product are editable: front load (funds 4 %, AVD 1 % on own contributions, both deducted from each payment), Geiger purchase markup, storage fee and buyback discount, and the brokerage account fee (36 € p.a., once per client depot, split across the fund products by payments). Returns are stated after the funds' running costs. Changed values are saved with each portfolio, carry over to new clients, and can be shared as a file.

**Money journey:** saving phase (own contributions, base allowance, child bonus, growth) and payout phase in one chart, for an AVD (per person) or the whole portfolio. Payout forms:
- **Payout plan until the end age** (AVD product rules):
  - The amount is set with a calculation rate (default 4 %) and recalculated every 3 years from the capital then left.
  - The capital earns the scenario's return (or an own value), so payouts rise when it earns more than the calculation rate.
  - The remaining capital is shown as inheritable, with values for heirs at 70/75/80 and the remainder paid out at the end age.
- **Lifelong pension:** a level pension from a pension factor (assumption, default 30 € per 10,000 €).

Further settings: payouts from age 65–70 (default 65), lump sum up to 30 %, end age (default 85). Shown in the preview, as its own PDF page and PowerPoint slide.

**Withdrawal planner:** for the portfolio without AVD (default), the whole portfolio or an own amount.
- Inputs: starting age, monthly withdrawal (or automatic, so the money lasts until a chosen age), yearly increase, return of the remaining capital.
- Results: how long the money lasts, remaining capital at 70–95, possible monthly withdrawals for 85/90/95/100.
- Shown in the preview, the PDF and the PowerPoint.

**Children** are assigned individually to the parent receiving their child bonus.

**Government subsidy split:** the subsidy is shown as adults (base allowance incl. starter bonus) and children (child bonus), in separate colours in the composition chart and the money journey, with one line per adult, in preview, PDF and PowerPoint.

**Saved clients:** every client is saved automatically in the browser as soon as anything is entered (with or without a name). Switch clients with the selector in the top bar or under "Gespeicherte Kunden"; nothing is lost on a switch. Each browser tab keeps its own client, and a notice appears if the same client is changed in another tab. With an open client folder, `portfolio.json` is written automatically after each change. Portfolio files carry the time of their last change, so an older file never overwrites newer work in the browser.

**Advisor profiles:** save contact details once and pick a default. "+ New client" starts the next client with that advisor and the same output settings.

**Client documents:** open a client folder or upload files or folders (drag & drop works too).
- Supported formats: images, PDF, Word (.docx), Excel (.xlsx/.xls/.csv), PowerPoint (.pptx) and text.
- Each document is previewed, and the tool suggests the values it recognises: net salary, rent, utilities, insurance, loans, child benefit, date of birth, children…
- **Apply** fills the household budget and client data. In tables, rows of the same category are summed; from payslips only the net pay is taken.
- Images and scanned PDFs: "Text erkennen (OCR)" runs locally (tesseract.js). Only the language model is downloaded once from a CDN.
- **Client data template (Excel)**: download, fill in, and drop it back in; it is imported exactly, in any language.
- A demo folder with fictional documents is in `demo/Kundenordner_Anna_Beispiel` (regenerate with `npx vite-node scripts/make-demo-folder.ts`).

**Phones and tablets:** below 960 px width the tool becomes six pages (client, household, portfolio, result, settings, export) with Back/Next. Opening a client folder needs the File System Access API (Edge/Chrome on a computer); on phones and tablets, files, including `portfolio.json`, are uploaded one by one, e.g. from the OneDrive app, and saved with "Save portfolio".

Everything runs locally in the browser. No client data leaves the machine; state is kept in the browser and in "Save portfolio" files.

See [CHANGELOG.md](CHANGELOG.md) for all changes.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # engine + template import tests
npm run build      # type-check + production build (static files in dist/)
```

- `http://localhost:5173/?report` shows the PDF layout on screen (to check templates without printing).
- `npx vite-node scripts/sample-exports.ts <out-dir>` writes sample PPTX files (DE/EN/PT × 3 templates).

## Deployment (Netlify)

The app is a static site: Netlify only serves the files, and all calculations, exports and document reading run in each advisor's browser. Client data never reaches the server, and any number of advisors can use it at the same time.

1. Netlify → *Add new site* → *Import an existing project* → GitHub → allow access to `dazmoo12/portfolio-builder`. The build settings come from `netlify.toml`.
2. *Site configuration → Environment variables*: set `SITE_USER` and `SITE_PASSWORD`. The edge function `netlify/edge-functions/password.ts` protects the whole site, including deploy previews. Without these variables the site stays locked.
3. Deploy. Every push to `main` deploys automatically.

Use the Git connection, not a drag-and-drop deploy: drag-and-drop deploys don't run edge functions, so the site would be public. Search engines are blocked (`robots.txt`, `X-Robots-Tag`).

Per-browser data: advisor profiles, custom templates, saved clients and the last open client are stored in the browser of each advisor. Templates can be shared as template files.

## Architecture

| Layer | Folder | Notes |
|---|---|---|
| Calculation engine | `src/engine/` | Pure functions, no UI. AVD subsidy rules in `avd.ts`, projection in `projection.ts`, household budget in `household.ts`. Verified against the existing AVD offers (Philipp 543,108 €, Marny 12,343 €). |
| Product catalogue | `src/catalog/products.json`, `presets.json` | Data only. Returns per scenario, costs, minimum amounts, sources. |
| View model | `src/charts/model.ts` | Turns a projection into display numbers for the selected year (nominal or real). Shared by preview, PDF and PPTX. |
| Charts | `src/charts/options.ts` | ECharts options for preview + PDF. |
| Templates | `src/templates/` | Theme = colours, fonts, logo. Built-ins + custom (logo upload, PPTX/POTX master upload, JSON import/export). |
| Documents | `src/documents/` | Readers per file type (pdf.js, mammoth, SheetJS, slide XML, tesseract OCR), value recognition (`extract.ts`, keyword lists per category), Excel template, apply/auto-import. |
| Client folder | `src/folder/` | File System Access API: open folder, read/write `portfolio.json`, list files, save exports. |
| Exports | `src/export/` | `Report.tsx` (A4 print layout → "Save as PDF"), `pptx.ts` (PptxGenJS, native charts). |
| i18n | `src/i18n/` | `en.ts` is the reference dictionary; TypeScript enforces that every language has every key. |

### Calculation conventions
- Yearly compounding. One-off amounts and the AVD starter bonus are invested at the start. Monthly contributions and subsidies of a year are added at year end. This matches the existing offer PDFs.
- Funds: returns are after running costs. The front load (`entryFee`) is deducted from each payment; the depot fee is charged at year end, once per depot.
- Metals: purchase markup on each contribution, storage fee p.a. on the value, buyback discount on the final value.
- AVD:
  - 50 % on the first 360 €, 25 % up to 1,800 € (max 540 €/year).
  - Child bonus 1:1 up to 300 € per child under 25.
  - Starter bonus 200 € under 25.
  - Own contribution capped at 6,840 €/year.
- No taxes (see disclaimer). "Real" mode deflates all values by the inflation rate.

## How to extend

**Add a product:** add an entry to `src/catalog/products.json` (`kind`: `avd` | `fund` | `metal`, `group` decides where it appears in the picker). No code change needed.

**Add a risk-profile preset:** add an entry to `src/catalog/presets.json`.

**Add a template:** either in the app (Design & templates → upload logo / PPTX, adjust colours, "Download template file"), or as code in `src/templates/themes.ts`. Chart series colours should be checked for colour-vision safety.

**Add a language:** create `src/i18n/xx.ts` implementing `Dict`, add the product names (`name.xx`, `description.xx`) in the catalogue, and register it in `src/i18n/index.ts` and the `Lang` type.

## Open points (to confirm with Product / Compliance)

- **Scenario returns** in `products.json` are marked `ASSUMPTION`, except AVD neutral 7 % (from the offers). They need sign-off.
- **Fund front loads (Ausgabeaufschlag)** are currently 0 %.
- **Geiger costs** were read from the market-comparison one-pager (gold 8.0 / 0.7 / 1.0 %, silver 10.6 / 0 / 1.31 %). Please confirm.
- **Preset mixes** (AVD / portfolio / metals shares per risk profile) are suggestions.
- **Corporate fonts** (e.g. "DVAG Type" from the PPTX master) only render where they are installed.

## Backlog

1. **Client data:**
   - Extend the keyword lists in `src/documents/extract.ts` with the wording of your real documents.
   - Legacy .doc/.ppt files cannot be read in the browser (convert to .docx/.pptx).
   - Microsoft Graph / OneDrive picker for cloud folders without local sync (needs an Azure AD app registration by IT).
   - CRM (Salesforce) import to pre-fill client and existing-contract data, plus a "switch existing Riester rate" case.
2. **Server-side PDF** (headless browser) for one-click downloads instead of the print dialog.
3. **Shared template library** (server storage instead of browser storage), with admin-maintained catalogue and assumptions and an audit log of which assumption version an export used.
4. **Taxes:** Abgeltungsteuer, Teilfreistellung, deferred taxation of AVD payouts.
5. **Monte Carlo fan chart** as an alternative to the three fixed scenarios.
6. **Real product data:** live fund prices, gold price, KIDs.
