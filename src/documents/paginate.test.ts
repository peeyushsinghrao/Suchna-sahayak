import { describe, expect, it } from "vitest";
import { paginate, type Measured } from "./paginate";

const table = (rows: number, rowH = 10, extra: Partial<Extract<Measured, { kind: "table" }>> = {}): Measured =>
  ({ kind: "table", startHeight: 30, headHeight: 20, rows: Array(rows).fill(rowH), footHeight: 10, endHeight: 5, ...extra });

describe("paginate", () => {
  it("keeps a short document on one page", () => {
    const pages = paginate([{ kind: "block", height: 50 }, table(5), { kind: "block", height: 40 }], 500);
    expect(pages).toHaveLength(1);
    expect(pages[0]).toEqual([
      { kind: "block", section: 0 },
      { kind: "table", section: 1, from: 0, to: 5, first: true, last: true },
      { kind: "block", section: 2 },
    ]);
  });

  it("splits a long table between rows and repeats the header", () => {
    // page 100: first page 30 + 7 rows (=100); footer must follow the last row
    const pages = paginate([table(20)], 100);
    const pieces = pages.map((p) => p[0]);
    expect(pieces[0]).toMatchObject({ from: 0, to: 7, first: true, last: false });
    expect(pieces[1]).toMatchObject({ from: 7, to: 15, first: false, last: false }); // 20 + 8×10
    expect(pieces[2]).toMatchObject({ from: 15, to: 20, first: false, last: true });
    expect(pages).toHaveLength(3);
  });

  it("never leaves the totals footer alone on a page", () => {
    // 30 + 7×10 = 100 fills the page exactly, so the 7th row moves with the footer
    const pages = paginate([table(7)], 100);
    expect(pages[0][0]).toMatchObject({ from: 0, to: 6, last: false });
    expect(pages[1][0]).toMatchObject({ from: 6, to: 7, last: true });
  });

  it("moves keep-with-next blocks together", () => {
    const pages = paginate([{ kind: "block", height: 80 }, { kind: "block", height: 15, keepWithNext: true }, { kind: "block", height: 15 }], 100);
    expect(pages).toEqual([[{ kind: "block", section: 0 }], [{ kind: "block", section: 1 }, { kind: "block", section: 2 }]]);
  });

  it("starts a table on a new page when its header and first row do not fit", () => {
    const pages = paginate([{ kind: "block", height: 85 }, table(3)], 100);
    expect(pages[0]).toEqual([{ kind: "block", section: 0 }]);
    expect(pages[1][0]).toMatchObject({ first: true, from: 0 });
  });

  it("places an oversized row alone rather than looping forever", () => {
    const pages = paginate([table(2, 200)], 100);
    expect(pages.length).toBeGreaterThanOrEqual(2);
    expect(pages.flat().filter((p) => p.kind === "table").map((p) => p.kind === "table" && [p.from, p.to])).toEqual([[0, 1], [1, 2]]);
  });

  it("handles a table with no rows", () => {
    expect(paginate([table(0)], 100)).toEqual([[{ kind: "table", section: 0, from: 0, to: 0, first: true, last: true }]]);
  });

  it("keeps the closing blocks company: the last table row moves with them", () => {
    // 30 + 7 rows = 100 (full); the 25-high closing block would be alone on page 2
    const pages = paginate([table(7, 10, { footHeight: 0, endHeight: 0 }), { kind: "block", height: 25 }], 100);
    expect(pages[0][0]).toMatchObject({ from: 0, to: 6, last: false });
    expect(pages[1]).toEqual([
      { kind: "table", section: 0, from: 6, to: 7, first: false, last: true },
      { kind: "block", section: 1 },
    ]);
  });
});
