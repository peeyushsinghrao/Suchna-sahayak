/**
 * Splits measured document sections into A4 pages. Pure and unit-tested; the
 * React side (PagedDocument) measures heights and renders the result.
 *
 * Rules:
 * - A block never splits. A block that does not fit starts a new page.
 * - `keepWithNext` blocks move with the start of whatever follows them.
 * - Tables split between rows. Continuation pages repeat the header, and the
 *   footer (totals) always sits under the last row.
 * - Closing blocks after a table never sit alone on a page; the table's last
 *   row moves with them.
 */
export type Measured =
  | { kind: "block"; height: number; keepWithNext?: boolean }
  | {
      kind: "table";
      /** Space above the first row on the first page (title + header). */
      startHeight: number;
      /** Header height repeated on continuation pages. */
      headHeight: number;
      rows: number[];
      footHeight: number;
      /** Space below the table (margin). */
      endHeight: number;
    };

export type Piece =
  | { kind: "block"; section: number }
  | { kind: "table"; section: number; from: number; to: number; first: boolean; last: boolean };

export type Page = Piece[];

/** Height needed to start section `i` on a fresh line (used by keepWithNext). */
function leadHeight(sections: Measured[], i: number): number {
  const s = sections[i];
  if (!s) return 0;
  if (s.kind === "block") return s.height + (s.keepWithNext ? leadHeight(sections, i + 1) : 0);
  const firstRow = s.rows[0] ?? 0;
  return s.startHeight + firstRow + (s.rows.length <= 1 ? s.footHeight : 0);
}

export function paginate(sections: Measured[], pageHeight: number): Page[] {
  const pages: Page[] = [[]];
  let y = 0;
  const newPage = () => { pages.push([]); y = 0; };
  const current = () => pages[pages.length - 1];

  sections.forEach((s, i) => {
    if (s.kind === "block") {
      const need = s.height + (s.keepWithNext ? leadHeight(sections, i + 1) : 0);
      if (y > 0 && y + Math.min(need, pageHeight) > pageHeight) newPage();
      current().push({ kind: "block", section: i });
      y += s.height;
      return;
    }

    let from = 0;
    let first = true;
    if (s.rows.length === 0) {
      if (y > 0 && y + s.startHeight + s.footHeight > pageHeight) newPage();
      current().push({ kind: "table", section: i, from: 0, to: 0, first: true, last: true });
      y += s.startHeight + s.footHeight + s.endHeight;
      return;
    }
    while (from < s.rows.length) {
      const top = first ? s.startHeight : s.headHeight;
      let used = y + top;
      let to = from;
      while (to < s.rows.length) {
        const isLast = to === s.rows.length - 1;
        const need = s.rows[to] + (isLast ? s.footHeight : 0);
        // Always place at least one row on an empty page, even if it overflows.
        if (used + need > pageHeight && !(to === from && y === 0)) break;
        used += s.rows[to];
        to++;
      }
      if (to === from) { newPage(); continue; } // nothing fitted under existing content
      let last = to === s.rows.length;
      // Don't let the closing blocks (certification, signature) land alone on a
      // page: if they won't fit under the table, carry its last row over with them.
      if (last && to - from >= 2) {
        const after = leadHeight(sections, i + 1);
        if (after > 0 && used + s.footHeight + s.endHeight + after > pageHeight && s.headHeight + s.rows[to - 1] + s.footHeight + s.endHeight + after <= pageHeight) {
          to -= 1;
          used -= s.rows[to];
          last = false;
        }
      }
      current().push({ kind: "table", section: i, from, to, first, last });
      y = used + (last ? s.footHeight + s.endHeight : 0);
      first = false;
      from = to;
      if (!last) newPage();
    }
  });
  return pages.filter((p, i) => p.length > 0 || i === 0);
}
