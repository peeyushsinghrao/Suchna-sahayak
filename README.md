# सूचना सहायक · Soochna Sahayak

A browser app for Ayushman Arogya Mandir (AHWC) offices that turns three recurring
paper reports into short forms, does the arithmetic, and produces print-ready A4
documents as PDF or a printout.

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

- Everything runs in your browser. There is no server or account.
- Google Analytics is optional and off by default (see `VITE_GA_MEASUREMENT_ID`). When enabled it
  starts only after the user agrees, and sends page names and PDF/print counts, never form data.
- Drafts and the list of recent reports are stored in the browser's `localStorage`
  on your device only. Clearing site data deletes them.
- The PLP report can contain bank account numbers, IFSC codes and mobile numbers.
  Anyone with access to the same browser profile can see saved drafts — use a
  personal device or clear the data after use on shared computers.
- Fonts and libraries are bundled with the app. The only possible third-party requests are to
  Google Analytics, under the conditions above.

## Features

- Live preview of the real A4 pages next to the form, with zoom, page jump and full screen
- Long reports split across pages: table headers repeat, totals stay with the last row
- PDFs with selectable, searchable and copyable text (Hindi and English)
- PLP records kept per month; a new month starts with blank targets and the previous
  month's staff and bank details, plus a "पिछले माह के कार्मिक विवरण कॉपी करें" button
- Attendance: CL capped at 15 (previous + current), willful absence named in the certificate,
  and last month's office and staff can be copied (with CL carried within the year)
- IFSC typing limited to the banking pattern, with an alert for invalid codes
- File names in English letters, e.g. `PLP_AHWC_Khajuri_Bajar_March_2026.pdf`
- Dates shown as DD/MM/YYYY on every device
- Inline validation with an error list that jumps to each problem field
- Auto-saved drafts; the last 20 downloaded reports can be reopened from the home page
- Undo after removing a staff row; hold-to-confirm for clearing a report
- Keyboard shortcuts (press `?`): Ctrl/Cmd+S for PDF, Ctrl/Cmd+P to print, Alt+1–3 to jump between parts
- Motion throughout (page transitions, list enter/exit, rolling totals, a PDF progress panel
  and a stamp-and-petals celebration), with `prefers-reduced-motion` respected everywhere
- Optional soft sounds (off by default, header switch) and vibration feedback on phones
- Home page: greeting, "continue where you left off" draft cards with progress
- Works offline after the first visit and installs as an app on Android, iOS and desktop

## Getting started

Requirements: Node.js 20+ and [pnpm](https://pnpm.io) 10.

```bash
pnpm install
pnpm dev          # http://localhost:5173
```

| Command | What it does |
|---|---|
| `pnpm dev` | Development server |
| `pnpm test` | Unit tests (calculations, attendance rules, storage migration, pagination) |
| `pnpm typecheck` | TypeScript checks |
| `pnpm build` | Typecheck + production build into `dist/` |
| `pnpm preview` | Serve the production build (needed to try offline mode) |
| `pnpm check` | Typecheck, tests and build — what CI runs |

### Environment variables

None are required. These are read by `vite.config.ts` when present:

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5173` | Dev/preview server port |
| `VITE_GA_MEASUREMENT_ID` | — | Google Analytics 4 Measurement ID (`G-…`); public, not a secret |
| `BASE_PATH` | `/` | Public path when hosted under a sub-path |

### Deploying

The build output is static files in `dist/`. On Netlify: build command `pnpm build`,
publish directory `dist`. Any static host works; no rewrites are needed (navigation
uses `#plp`, `#att`, `#yog`).
Serve over HTTPS so the service worker (offline mode) can register.

## Project layout

```
src/domain/                   calculations, validation, month records, transliteration — pure, unit-tested
src/documents/                A4 pagination (paginate.ts is pure and tested)
src/storage/                  localStorage access, history
src/export/                   PDF (image + text layer) and file-name helpers
src/assets/fonts/             Mukta TTF (OFL) embedded in PDFs for the text layer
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

- Each PDF page is an image with an invisible text layer on top. Text can be selected
  and searched, but its highlight follows word boxes rather than exact glyph shapes.
- The attendance sheet keeps the v1 row height (room for the longest status text),
  so about three staff fit on each landscape page.
- Only Hindi is available in the interface.
- Data lives in one browser; there is no sync or backup between devices yet.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE) © 2026 Peeyush Singh Rao
