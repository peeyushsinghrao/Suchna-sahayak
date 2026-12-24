# सूचना सहायक · Soochna Sahayak

A browser app for Ayushman Arogya Mandir (AHWC) offices that turns three recurring
paper reports into short forms, does the arithmetic, and produces print-ready A4
documents as PDF, a printout, or an Excel sheet.

| Module | Output | What it calculates |
|---|---|---|
| **PLP रिपोर्ट** — monthly performance-linked payment | A4 portrait | Achievement % and incentive amount for 10 indicators; payment per staff member by designation |
| **कार्मिक उपस्थिति पत्रक** — staff attendance sheet | A4 landscape | Day-by-day status for up to 31 days, month headers, CL for the period + previous CL |
| **योग प्रशिक्षक मानदेय** — yoga instructor honorarium | A4 portrait | Hours × ₹250 with the male/female caps and the IEC-hours limit |

The interface and documents are in Hindi.

## Status and affiliation

This is an independent initiative by Peeyush Singh Rao (Assistant Accounts Officer
Grade II). It is **not** an official Government of Rajasthan application, and no
approval or certification by any government body is claimed. The calculation rules
are implemented as the author specified them; they have not been checked against a
published government order (see [docs/CALCULATIONS.md](docs/CALCULATIONS.md)).
Always review a generated document before submitting it.

## Privacy

- Everything runs in your browser. There is no server, account or analytics.
- Drafts and the list of recent reports are stored in the browser's `localStorage`
  on your device only. Clearing site data deletes them.
- The PLP report can contain bank account numbers, IFSC codes and mobile numbers.
  Anyone with access to the same browser profile can see saved drafts — use a
  personal device or clear the data after use on shared computers.
- Fonts and libraries are bundled with the app; it makes no requests to other sites.

## Features

- Live A4 preview next to the form (stacked on small screens)
- Inline validation with an error list that jumps to each problem field
- Auto-saved drafts; the last 20 downloaded reports can be reopened from the home page
- Works offline after the first visit and can be installed as an app (PWA)
- PDF, print and Excel output for every module

## Getting started

Requirements: Node.js 20+ and [pnpm](https://pnpm.io) 10.

```bash
pnpm install
pnpm dev          # http://localhost:5173
```

| Command | What it does |
|---|---|
| `pnpm dev` | Development server |
| `pnpm test` | Unit tests (calculations, storage migration, Excel layouts) |
| `pnpm typecheck` | TypeScript checks |
| `pnpm build` | Typecheck + production build into `artifacts/soochna-sahayak/dist/public` |
| `pnpm preview` | Serve the production build (needed to try offline mode) |
| `pnpm check` | Typecheck, tests and build — what CI runs |

### Environment variables

None are required. These are read by `vite.config.ts` when present (Replit sets them):

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5173` | Dev/preview server port |
| `BASE_PATH` | `/` | Public path when hosted under a sub-path |
| `REPL_ID` | — | Enables Replit-only dev plugins |

### Deploying

The build output is static files. Serve `artifacts/soochna-sahayak/dist/public` from
any static host; no rewrites are needed (navigation uses `#plp`, `#att`, `#yog`).
Serve over HTTPS so the service worker (offline mode) can register.

## Project layout

```
artifacts/soochna-sahayak/      the app (pnpm workspace package)
  src/domain/                   calculations and validation — pure, unit-tested
  src/storage/                  localStorage access, history
  src/export/                   PDF, Excel and file-name helpers
  src/modules/{home,plp,attendance,yoga}/   pages and printable documents
  src/components/               shared UI (fields, dialogs, preview, workspace)
  src/styles/app.css            design tokens and UI styles
  src/styles/documents.css      official document layouts
  src/sw-template.js            service worker (precache list injected at build)
docs/                           architecture and calculation notes
attached_assets/                reference material from earlier versions (not used by the app)
```

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Known limitations

- PDFs are images of the rendered page: text in them is not selectable or searchable.
- A report that is taller than one A4 page is scaled down to fit a single PDF page
  (printing does spread over several pages).
- Only Hindi is available in the interface.
- Data lives in one browser; there is no sync or backup between devices yet.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## License

No license file has been published yet. `package.json` declares MIT, but the
copyright holder has not confirmed that choice, so until a `LICENSE` file is added
the code is not licensed for reuse.
