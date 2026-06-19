---
name: Attendance PDF Export Patterns
description: Rules for the Staff Attendance html2canvas PDF export — vertical text, CSS checklist, and correct capture sequence
---

## Vertical text — the ONLY reliable approach for html2canvas

**Never use `writing-mode` + `transform: rotate()` together.**
html2canvas applies `writing-mode` but silently ignores a `transform` stacked on top — text appears flipped in PDF.

**Also broken:** `writing-mode` on a flex child doesn't reliably produce vertical text in practice.

**Correct approach — `display: inline-block; transform: rotate(-90deg)`** (no writing-mode at all):
- Works in browser preview AND html2canvas PDF capture
- Rotation is around the element's own center → flex/table centering stays visually correct
- Parent needs `overflow: hidden` to clip layout overflow

Applied to:
- `.att4-vtext` (inner `<span>` inside `.att4-vspan`) — `display: inline-block; transform: rotate(-90deg); max-width: 144px`
- `.att4-day-head` (date numbers + CL column headers) — `display: inline-block; transform: rotate(-90deg); white-space: nowrap`

**Why:** html2canvas v1.x has a known bug: writing-mode on elements with CSS transforms is mishandled.
Pure rotate() on inline-block is captured correctly.

## HTML structure for attendance cells

```html
<span class="att4-vspan att-c-u">
  <span class="att4-vtext">उपस्थित</span>
</span>
```

`.att4-vspan` = flex container (position:absolute; inset:0; display:flex; align-items:center; justify-content:center; overflow:hidden)
`.att4-vtext` = inline-block with rotate(-90deg), max-width:144px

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
- `att4-th-sum` needs `height: 140px; overflow: hidden` — CL headers are long
- `att4-th-day` needs `overflow: hidden` — prevents rotated text from bleeding into adjacent cells
- `att4-doc-page` is 1122×794px fixed (A4 landscape pixel dimensions)
- Table-layout: fixed; column widths: no=22px, name=110px, day=22px, sum=42px

## Deletion re-indexing (web-portal.js onAttClick)
Attendance keys are `"staffIndex_date"`. When deleting staff[idx]:
- Skip keys where ki===idx (deleted staff)
- Decrement keys where ki>idx by 1 (re-index shift-down)
- Keep keys where ki<idx unchanged
- Rebuild as new object; assign to `attState.attendance`
