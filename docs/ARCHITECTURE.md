# Architecture

## Overview

A static single-page app (React 19 + Vite + TypeScript). There is no backend: state
lives in React and is mirrored to `localStorage`.

```
App (hash router: '' | #plp | #att | #yog)
 ├─ HomePage            module cards, recent reports (history)
 └─ <Module>Page        useDraft() state → ReportWorkspace
       ├─ editor        forms and entry tables
       ├─ DocFrame      scaled live preview of <Module>Document
       └─ export stage  full-size off-screen copy used for PDF and print
```

`ReportWorkspace` owns everything modules share: page header, actions (new, print,
PDF), validation and the error summary, the edit/preview switch and export
error handling. A module supplies its editor, its document, a validator and export
callbacks.

## Layers

| Folder | Responsibility | Rules |
|---|---|---|
| `domain/` | Calculations, validation, normalising stored data | Pure functions, no DOM or storage. Every rule has tests. |
| `storage/` | `localStorage` read/write, history list | Never throws; quota errors are reported to the UI. |
| `export/` | Sheet layouts (pure), PDF capture, file download | Heavy libraries are loaded with `import()` on first use. |
| `modules/` | Pages and printable documents | Documents use only `documents.css`, never UI tokens. |
| `components/` | Shared UI | Accessible by default: labels, `aria-invalid`, focus management. |

## Stored data (unchanged keys from v1)

| Key | Content |
|---|---|
| `plp_draft`, `att_draft`, `yog_draft` | JSON state of the module being edited |
| `ss_report_history` | Up to 20 `{ id, type, title, subtitle, period, generatedAt, snapshot }`; `snapshot` is the module state as a JSON string |
| `att_months` | Attendance records per month (v4); a new month copies office, staff names and total CL (same year). |
| `plp_months` | PLP records per month, `{ "YYYY-MM": PlpState }` (v3). A new month copies staff details from the nearest earlier record; targets start blank. |

Every load passes through `normalizePlp` / `normalizeAtt` / `normalizeYoga`, which
accept v1 data, repair malformed values and return a complete state. Attendance state
carries `v: 2`; data without it is migrated (see CALCULATIONS.md).

After a PDF is downloaded the report is added to history. For attendance and yoga,
leaving the module then clears its draft so the next report starts empty (v1
behaviour); editing again before leaving cancels that. PLP keeps its month records,
because they feed the next month's staff list.

## Documents, PDF and print

Documents are lists of sections (`src/documents/PagedDocument.tsx`): blocks that never
split and tables that split between rows. An off-screen measuring pass renders every
section at true A4 width and records heights; the pure `paginate()` function then
assigns them to pages:

- table headers repeat on continuation pages, and the totals row stays under the last row;
- `keepWithNext` blocks (certification) move with what follows (signature);
- the closing blocks never sit alone on a page — the table's last row moves with them.

Each page is a fixed A4 element (794×1123 or 1123×794 CSS px) with its own 5 mm margin,
styled in `styles/documents.css`. The same page elements are used three ways:

- **Preview** — `DocViewer` stacks the pages, scaled to fit, with zoom and full screen.
- **PDF** — `export/pdf.ts` captures each page with html2canvas (exact Devanagari
  shaping), then `export/textLayer.ts` collects every word's box and jsPDF writes it as
  invisible text with the embedded Mukta font. Copy and search therefore return the
  original Unicode text. jsPDF embeds only the glyphs used.
- **Print** — print CSS shows only the pages; an `@page` rule for the module's
  orientation is always present, so Ctrl/Cmd+P prints correctly too.

html2canvas does not combine `writing-mode` with `transform` correctly. Rotated text in
the attendance sheet uses absolutely positioned blocks rotated `-90deg`; the text layer
writes those runs at a 90° angle.

## File names

`export/filename.ts` transliterates Devanagari with `domain/transliterate.ts` (Hindi
schwa deletion, nukta forms, month names in English) and keeps the result ASCII.

## Offline / PWA

`vite.config.ts` contains a small plugin that writes `sw.js` from
`src/sw-template.js` with the list of all build files. The service worker precaches
them on install (cache name derived from the file list), serves navigations
network-first with the cached shell as fallback, and serves hashed assets
cache-first.

## Design system

"Jaipur sandstone", light only. `styles/app.css` defines the tokens (colour, type,
spacing, radius, shadow, easing, ornament) and the components built on them.

| Token | Value | Use |
|---|---|---|
| sand | `#EAD7BE` | page field |
| chalk | `#FFF9F0` | working surfaces |
| indigo | `#1F3470` | actions, headings |
| madder | `#A02C24` | stamp, required marks (sparingly) |
| haldi | `#D9A21B` | highlights, active nav |

Type: Rozha One for the hero and page titles only; Mukta for all UI text (Devanagari
and Latin). Ornament is inline SVG: a dabu block-print band, a jaali lattice texture
and jharokha arches. The one orchestrated animation is the home hero (once per
session, static under `prefers-reduced-motion`); elsewhere motion is limited to press
feedback and short transitions. On phones the report actions move to a bottom bar.

## Motion and feedback

Rules (from the project's motion review): typing, keyboard shortcuts and attendance-cell
edits stay instant or near-instant; spectacle is reserved for navigation, success and
the home page. Only `transform`, `opacity` and `clip-path` animate. Reduced motion keeps
fades and drops movement.

| Layer | Tool |
|---|---|
| Route changes, shared title morph | View Transitions API (`hooks/useHashRoute.ts`) |
| Enter/exit, layout (lists, nav underline, view switch, toasts) | Motion (`components/Motion.tsx`; features load in a separate chunk) |
| Home scroll story and parallax | GSAP + ScrollTrigger, imported on demand in `modules/home/HowItWorks.tsx` |
| Rolling totals | NumberFlow (`components/NumberRoll.tsx`) |
| PDF celebration | canvas-confetti (lazy) in `celebrate.ts`, stamp in `ReportWorkspace.tsx` |
| Sounds and vibration | WebAudio synth `feedback/sound.ts`, `feedback/haptics.ts`; preference `ss_sound` (default off) |

Report pages are code-split and preloaded when the browser is idle; the service worker
precaches every chunk, so offline use is unchanged.
