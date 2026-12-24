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
Excel, PDF), validation and the error summary, the edit/preview switch and export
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

Every load passes through `normalizePlp` / `normalizeAtt` / `normalizeYoga`, which
accept v1 data, repair malformed values and return a complete state. Attendance state
carries `v: 2`; data without it is migrated (see CALCULATIONS.md).

Preserved v1 behaviour: after a PDF is downloaded the report is added to history, and
leaving the module clears its draft so the next report starts empty. Editing again
before leaving cancels the clearing.

## Documents, PDF and print

Documents are fixed-pixel A4 pages (portrait 794 px, landscape 1122 px wide at
96 dpi), styled in `styles/documents.css` and ported from v1.

- **Preview** — `DocFrame` scales the page to the available width with a CSS
  transform and reserves the scaled height.
- **PDF** — `export/pdf.ts` captures the off-screen full-size copy with html2canvas
  and places the image on an A4 page with jsPDF. Image-based capture is what makes
  Devanagari conjuncts render correctly without embedding fonts; the cost is
  non-selectable text.
- **Print** — print CSS hides everything except the export stage and an `@page`
  rule for the module's orientation is injected just before `window.print()`.
- html2canvas does not combine `writing-mode` with `transform` correctly. Rotated
  text in the attendance sheet therefore uses absolutely positioned blocks with
  swapped dimensions and `rotate(-90deg)`.

## Offline / PWA

`vite.config.ts` contains a small plugin that writes `sw.js` from
`src/sw-template.js` with the list of all build files. The service worker precaches
them on install (cache name derived from the file list), serves navigations
network-first with the cached shell as fallback, and serves hashed assets
cache-first.

## Design system

`styles/app.css` defines tokens (colour, type, spacing, radius, shadow) and the
components built on them: buttons, fields, sections, entry tables, metrics, error
summary, toasts, dialog, workspace and home layouts. Palette: forest green
`#1A5C38` on warm off-white; DM Sans for UI text with Noto Sans Devanagari as the
Hindi fallback; Lora / Noto Serif Devanagari for headings. Motion is limited to
short hover/focus transitions and is disabled under `prefers-reduced-motion`.
