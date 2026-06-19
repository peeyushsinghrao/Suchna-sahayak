---
name: Attendance PDF Export Patterns
description: Rules for the Staff Attendance html2canvas PDF export — what must be hidden/shown, and correct capture sequence
---

## att4-pdf-mode CSS checklist
When `.att4-pdf-mode` is applied to `#att-doc`, ALL of these must be in `web-portal.css`:
- `.att4-pdf-mode .att4-sel { display:none }` — hide attendance dropdowns (span shows)
- `.att4-pdf-mode .att4-ninp { display:none }` — hide name text input
- `.att4-pdf-mode .att4-name-print { display:flex }` — show name plain text
- `.att4-pdf-mode .att4-dinp { display:none }` — hide prevCL number input
- `.att4-pdf-mode .att4-prevCL-pdf { display:block }` — show prevCL plain text
- `.att4-pdf-mode .att4-td-del { display:none }` — hide delete button column
- `.att4-pdf-mode .att4-table-wrap { overflow-x:visible }` — remove overflow clip

## Correct capture sequence in exportAttPDF (web-portal.js)
1. Add `att4-pdf-mode` to `#att-doc`
2. Reset `docPage.style.transform = 'none'` (overrides CSS scale)
3. Set `tableWrap.style.overflowX = 'visible'`
4. Force Noto fonts on all docPage descendants
5. **Two `requestAnimationFrame` frames** — wait for browser reflow with new fonts
6. Read `docPage.scrollHeight` HERE (after reflow, not before)
7. Pass `windowHeight: contentH` to html2canvas
8. Maintain aspect ratio when placing image: `imgW/imgH` fit within pdfW×pdfH, centred

**Why:** scrollHeight before font-forcing underestimates height; Devanagari fonts can expand text boxes.

## Column sizing
- `att4-th-sum` needs `height: 140px` — "CL (पूर्व अवधि)" in vertical writing-mode is ~120px tall at 6.5pt
- `att4-doc-page` is 1122×794px fixed (A4 landscape pixel dimensions)
- Table-layout: fixed; column widths: no=22px, name=110px, day=22px, sum=42px

## Deletion re-indexing (web-portal.js onAttClick)
Attendance keys are `"staffIndex_date"`. When deleting staff[idx]:
- Skip keys where ki===idx (deleted staff)
- Decrement keys where ki>idx by 1 (re-index shift-down)
- Keep keys where ki<idx unchanged
- Rebuild as new object; assign to `attState.attendance`
