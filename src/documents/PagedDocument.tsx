import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { paginate, type Measured, type Page } from "./paginate";

/**
 * A document is a list of sections. Blocks never split; tables split between
 * rows and repeat their header on every page they continue onto.
 */
export type DocSection =
  | { kind: "block"; node: ReactNode; keepWithNext?: boolean }
  | {
      kind: "table";
      /** Rendered above the table on its first page only. */
      title?: ReactNode;
      className: string;
      colgroup?: ReactNode;
      head: ReactNode;
      rows: ReactNode[];
      foot?: ReactNode;
    };

export type Orientation = "portrait" | "landscape";

/** A4 at 96 dpi, in CSS pixels. */
export const PAGE_SIZE = {
  portrait: { width: 794, height: 1123 },
  landscape: { width: 1123, height: 794 },
} as const;
/** White margin around the document frame on every page (5 mm). */
export const PAGE_MARGIN = 19;
/** Space reserved at the bottom of each page for "पृष्ठ n / N". */
const FOOTER_RESERVE = 18;
/** Safety allowance for sub-pixel rounding between measuring and rendering. */
const SLACK = 3;

const tableParts = (s: Extract<DocSection, { kind: "table" }>, from: number, to: number, first: boolean, last: boolean) => (
  <div className="doc-flow">
    {first && s.title}
    <table className={s.className}>
      {s.colgroup}
      <thead>{s.head}</thead>
      <tbody>{s.rows.slice(from, to)}</tbody>
      {last && s.foot && <tfoot>{s.foot}</tfoot>}
    </table>
  </div>
);

function PageSheet({ orientation, frameClass, number, total, children }: {
  orientation: Orientation; frameClass: string; number: number; total: number; children: ReactNode;
}) {
  return (
    <div className={`doc-page doc-page--${orientation}`} data-doc-page={number}>
      <div className={`doc-sheet ${frameClass}`}>{children}</div>
      {total > 1 && <div className="doc-page__number">पृष्ठ {number} / {total}</div>}
    </div>
  );
}

/**
 * Measures the sections off-screen and lays them out on A4 pages.
 * Returns the hidden measuring tree (render it somewhere off-screen) and the
 * page elements (render them in the preview and in the export stage).
 */
export function usePagedDocument(sections: DocSection[], orientation: Orientation, frameClass: string) {
  const measureRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<Page[]>(() => [sections.map((s, i) =>
    s.kind === "block" ? { kind: "block", section: i } : { kind: "table", section: i, from: 0, to: s.rows.length, first: true, last: true })]);
  const lastKey = useRef("");

  useLayoutEffect(() => {
    const root = measureRef.current;
    if (!root) return;
    const frame = root.querySelector<HTMLElement>(".doc-sheet");
    if (!frame) return;
    const cs = getComputedStyle(frame);
    const chrome = ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"]
      .reduce((sum, p) => sum + (parseFloat(cs[p as keyof CSSStyleDeclaration] as string) || 0), 0);
    const contentHeight = PAGE_SIZE[orientation].height - PAGE_MARGIN * 2 - FOOTER_RESERVE - chrome - SLACK;

    const measured: Measured[] = sections.map((s, i) => {
      const el = root.querySelector<HTMLElement>(`[data-sec="${i}"]`)!;
      const box = el.getBoundingClientRect();
      if (s.kind === "block") return { kind: "block", height: box.height, keepWithNext: s.keepWithNext };
      const thead = el.querySelector("thead")!.getBoundingClientRect();
      const rows = [...el.querySelectorAll("tbody > tr")].map((r) => r.getBoundingClientRect().height);
      const tfoot = el.querySelector("tfoot")?.getBoundingClientRect();
      const lastBottom = (tfoot ?? el.querySelector("tbody > tr:last-child")?.getBoundingClientRect() ?? thead).bottom;
      return {
        kind: "table",
        startHeight: thead.bottom - box.top,
        headHeight: thead.height,
        rows,
        footHeight: tfoot?.height ?? 0,
        endHeight: Math.max(0, box.bottom - lastBottom),
      };
    });
    const key = JSON.stringify([contentHeight, measured.map((m) => (m.kind === "block" ? [m.height, m.keepWithNext] : [m.startHeight, m.headHeight, m.rows, m.footHeight, m.endHeight]))]);
    if (key === lastKey.current) return;
    lastKey.current = key;
    setPages(paginate(measured, contentHeight));
  });

  const { width } = PAGE_SIZE[orientation];
  const measure = (
    <div ref={measureRef} className="doc-measure" aria-hidden="true" style={{ width }}>
      <div className={`doc-page doc-page--${orientation} doc-page--auto`}>
        <div className={`doc-sheet ${frameClass}`}>
          {sections.map((s, i) => (
            <div key={i} data-sec={i} className="doc-flow">
              {s.kind === "block" ? s.node : tableParts(s, 0, s.rows.length, true, true)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderPages = () => pages.map((page, p) => (
    <PageSheet key={p} orientation={orientation} frameClass={frameClass} number={p + 1} total={pages.length}>
      {page.map((piece, k) => {
        const s = sections[piece.section];
        if (!s) return null;
        return (
          <Fragment key={`${piece.section}-${k}`}>
            {s.kind === "block" || piece.kind === "block"
              ? <div className="doc-flow">{s.kind === "block" ? s.node : null}</div>
              : tableParts(s, piece.from, piece.to, piece.first, piece.last)}
          </Fragment>
        );
      })}
    </PageSheet>
  ));

  return { measure, renderPages, pageCount: pages.length };
}
