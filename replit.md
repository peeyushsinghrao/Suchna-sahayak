# Soochna Sahayak — सूचना सहायक

Smart government office assistant for the Ayurveda Department, Government of Rajasthan. Generates official A4 PDFs and Excel exports for three modules: PLP Report, Staff Attendance, and Yoga Instructor Honorarium.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS v4 + tw-animate-css
- Fonts: Lora (display), DM Sans (body), JetBrains Mono, Noto Sans/Serif Devanagari (Hindi)
- PDF: html2pdf.js (PLP + Yoga, portrait A4), html2canvas + jsPDF (Attendance, landscape A4)
- Excel: SheetJS (xlsx)
- Storage: localStorage only — 100% client-side, no backend calls
- PWA: Service Worker + Web App Manifest

## Where things live

- `artifacts/soochna-sahayak/` — main React+Vite app
- `artifacts/soochna-sahayak/src/App.tsx` — HTML skeleton for all 4 screens (home + 3 panels)
- `artifacts/soochna-sahayak/src/index.css` — Warm Parchment design system
- `artifacts/soochna-sahayak/src/web-portal.css` — document and print styles
- `artifacts/soochna-sahayak/public/web-portal.js` — ALL business logic (PLP, Attendance, Yoga)
- `artifacts/soochna-sahayak/public/sw.js` — PWA service worker
- `artifacts/soochna-sahayak/public/manifest.json` — PWA manifest

## Architecture decisions

- **No backend** — app is 100% client-side; localStorage for drafts + history; no API calls
- **Static JS IIFE pattern** — web-portal.js is in /public (NOT processed by Vite), loaded via CDN chain; each module is a self-contained IIFE
- **CDN chain** — html2canvas → jsPDF → html2pdf.js → xlsx → web-portal.js (sequential loading)
- **Event delegation** — all table events use delegated listeners on the panel container, not individual cells
- **Theme always forced light** — `data-theme=light` set in both App.tsx useEffect and web-portal.js IIFE
- **Two PDF strategies** — PLP/Yoga use html2pdf.js (DOM-based, portrait); Attendance uses html2canvas+jsPDF (image-based, landscape A4 at 1122×794px)

## Product

- **Module 1 — PLP Report**: 10 fixed performance indicators (OPD, प्रकृति परीक्षण, उच्च रक्तचाप, मधुमेह, Sickle Cell, IEC/BCC, गृह भ्रमण, आयुष्मान कार्ड, CBAC, PMMVY), auto payment calculation (PAD_BASE: AMO=5000, नर्स/कम्पा=2000, ANM=2000, ASHA=1000), dynamic staff table, PDF + Excel
- **Module 2 — Staff Attendance**: Date-range based (max 31 days), auto month-split headers, 13 attendance options, CL counting, landscape A4 PDF with html2canvas
- **Module 3 — Yoga Instructor**: Male cap ₹8000, female cap ₹5000, ₹250/hr, IEC max 2 hrs (male only), auto month days calculation, PDF + Excel

## User preferences

- Creator credit: Peeyush Singh Rao, AAO Grade II — shown in all panel footers
- Design: "Warm Parchment" — forest green #1A5C38, parchment #FAFAF5, Lora serif headers
- All 3 modules must be fully active (no "Coming Soon")
- No upside-down vertical text in Hindi headers — use 180deg rotation for readability

## Gotchas

- web-portal.js is a static public asset — edits take effect on page refresh, NOT on Vite HMR
- CDN libraries must finish loading before web-portal.js runs; the sequential chain handles this
- Attendance PDF scales the 1122×794px doc page to A4 using a CSS transform — must be reset to `none` before html2canvas capture
- For Hindi text in PDFs, always force Noto Sans/Serif Devanagari on all elements before capture, wait for `document.fonts.ready` + 1500ms timeout

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
