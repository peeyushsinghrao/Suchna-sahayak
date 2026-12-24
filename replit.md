# Soochna Sahayak — सूचना सहायक

Client-side app that produces A4 PDF, print and Excel output for three AHWC office
reports: PLP, staff attendance, yoga instructor honorarium. See README.md.

## Run & operate

- `pnpm dev` — dev server (Replit workflow sets PORT=3000, BASE_PATH=/)
- `pnpm check` — typecheck + unit tests + production build
- Production build: `artifacts/soochna-sahayak/dist/public` (static)

## Where things live

- `src/domain/` — calculations and validation (pure, tested). Rules: docs/CALCULATIONS.md
- `src/modules/*` — pages (`…Page.tsx`) and printable documents (`…Document.tsx`)
- `src/components/ReportWorkspace.tsx` — shared header/actions/validation/preview/export
- `src/styles/app.css` (UI tokens) and `src/styles/documents.css` (official layouts)
- `src/sw-template.js` — service worker; precache list injected by vite.config.ts

## Decisions

- No backend; localStorage only, keys unchanged from v1 (`plp_draft`, `att_draft`,
  `yog_draft`, `ss_report_history`). Loads go through `normalize…` functions.
- PDF = html2canvas capture of an off-screen full-size copy + jsPDF (Devanagari-safe).
- Libraries and fonts are bundled npm packages (no CDN); PDF/Excel code is lazy-loaded.
- Do not change calculation rules without a cited source and tests.

## User preferences

- Creator credit in the footer: Peeyush Singh Rao, Assistant Accounts Officer Grade II
- Palette: forest green #1A5C38 on warm off-white; Lora headings
- All three modules active

## Gotchas

- html2canvas mishandles `writing-mode` + `transform`: rotated attendance text uses
  absolutely positioned blocks with swapped dimensions and `rotate(-90deg)`.
- Attendance keys are `"<staffIndex>_<YYYY-MM-DD>"` (real calendar date, `v: 2`);
  v1 keys were UTC-shifted and are migrated by `migrateV1Keys`.
- Headless Chromium on Linux drops non-ASCII download names; real browsers keep them.
