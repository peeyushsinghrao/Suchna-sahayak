import { describe, expect, it } from "vitest";
import { calcYogaRow, createYogaState, daysInMonth, encodeMonth, normalizeYoga, validateYoga, yogaTotal } from "./yoga";
import { legacy } from "./legacy-oracle.test-helper";

describe("Yoga honorarium", () => {
  it("knows month lengths including leap years", () => {
    expect(daysInMonth(1, 2024)).toBe(29);
    expect(daysInMonth(1, 2026)).toBe(28);
    expect(daysInMonth(1, 2000)).toBe(29);
    expect(daysInMonth(1, 1900)).toBe(28);
    expect(daysInMonth(6, 2026)).toBe(31);
  });

  it("caps hours, IEC and payment", () => {
    const jan = encodeMonth(0, 2026);
    expect(calcYogaRow({ naam: "", gender: "पुरुष", janHours: 40, iecHours: 5 }, jan))
      .toMatchObject({ days: 31, jan: 31, iec: 2, total: 33, raw: 8250, payment: 8000, capped: true });
    expect(calcYogaRow({ naam: "", gender: "महिला", janHours: 25, iecHours: 2 }, jan))
      .toMatchObject({ jan: 25, iec: 0, total: 25, payment: 5000, capped: true });
    expect(calcYogaRow({ naam: "", gender: "पुरुष", janHours: 10, iecHours: 1 }, jan))
      .toMatchObject({ total: 11, payment: 2750, capped: false });
    expect(calcYogaRow({ naam: "", gender: "पुरुष", janHours: -3, iecHours: "" }, jan).payment).toBe(0);
  });

  it("is identical to the v1 formula on random input", () => {
    for (let t = 0; t < 3000; t++) {
      const mi = Math.floor(Math.random() * 12), y = 2020 + Math.floor(Math.random() * 10);
      const r = {
        naam: "", gender: (Math.random() < 0.5 ? "महिला" : "पुरुष") as "महिला" | "पुरुष",
        janHours: Math.random() < 0.8 ? Math.round(Math.random() * 400 - 20) / 10 : "",
        iecHours: Math.round(Math.random() * 40 - 5) / 10,
      };
      const want = legacy.yoga(r, mi, y);
      expect(calcYogaRow(r, encodeMonth(mi, y))).toMatchObject(want);
    }
  });

  it("totals and validates", () => {
    const s = createYogaState(new Date(2026, 1, 1));
    s.rows = [
      { naam: "अ", gender: "पुरुष", janHours: 28, iecHours: 2 },
      { naam: "", gender: "महिला", janHours: 10, iecHours: 0 },
    ];
    expect(yogaTotal(s)).toBe(7500 + 2500);
    expect(validateYoga(s).map((e) => e.field)).toEqual(["yog-center", "yog-date", "yog-r1-naam"]);
  });

  it("loads v1 drafts and repairs malformed data", () => {
    const v1 = { centerName: "क", kramank: "1/2026", date: "2026-03-02", monthEnc: 22026,
      rows: [{ naam: "अ", gender: "महिला", janHours: 12, iecHours: 0 }] };
    expect(normalizeYoga(JSON.parse(JSON.stringify(v1)))).toEqual(v1);
    const bad = normalizeYoga({ monthEnc: "x", rows: [{ gender: "?" }] }, new Date(2026, 6, 1));
    expect(bad.monthEnc).toBe(encodeMonth(6, 2026));
    expect(bad.rows[0]).toEqual({ naam: "", gender: "पुरुष", janHours: "0", iecHours: "0" });
  });
});
