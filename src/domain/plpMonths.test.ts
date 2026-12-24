import { describe, expect, it } from "vitest";
import { copyStaff, monthKey, normalizeMonths, previousRecord, recordForMonth, type PlpMonths } from "./plpMonths";
import { PLP_INDICATORS, createPlpState, type PlpState } from "./plp";

const staff = { naam: "राम लाल", pad: "AMO", bank_khataa: "123456789", bank_naam: "SBI", ifsc: "SBIN0001234", mobile: "9876543210" };
function rec(maah: string, varsh: string, filled = true): PlpState {
  const s = createPlpState();
  return { ...s, ahwcName: "AHWC", jila: "चित्तौड़गढ़", maah, varsh,
    rows: s.rows.map(() => ({ lakshya: "100", prapti: "40" })), karmachari: filled ? [{ ...staff }] : s.karmachari };
}

describe("PLP month records", () => {
  it("builds month keys", () => {
    expect(monthKey("जनवरी", "2026")).toBe("2026-01");
    expect(monthKey("दिसंबर", "2025")).toBe("2025-12");
    expect(monthKey("x", "2025")).toBe("");
  });

  it("starts a new month with blank targets and the previous month's staff", () => {
    const months: PlpMonths = { "2026-04": rec("अप्रैल", "2026") };
    const next = recordForMonth(months, months["2026-04"], "मई", "2026");
    expect(next.rows.every((r) => r.lakshya === "" && r.prapti === "")).toBe(true);
    expect(next.karmachari).toEqual([staff]);
    expect(next.karmachari[0]).not.toBe(months["2026-04"].karmachari[0]); // a copy, not shared
    expect(next).toMatchObject({ ahwcName: "AHWC", jila: "चित्तौड़गढ़", maah: "मई", varsh: "2026" });
  });

  it("copies across the year boundary and skips gaps", () => {
    const months: PlpMonths = { "2025-10": rec("अक्टूबर", "2025"), "2025-12": rec("दिसंबर", "2025", false) };
    expect(previousRecord(months, "2026-01")?.key).toBe("2025-10");
    expect(recordForMonth(months, months["2025-12"], "जनवरी", "2026").karmachari).toEqual([staff]);
    expect(previousRecord(months, "2025-10")).toBeNull();
  });

  it("returns the saved record for a month that exists", () => {
    const months: PlpMonths = { "2026-04": rec("अप्रैल", "2026") };
    expect(recordForMonth(months, createPlpState(), "अप्रैल", "2026").rows[0]).toEqual({ lakshya: "100", prapti: "40" });
  });

  it("drops empty staff rows when copying", () => {
    expect(copyStaff([{ ...staff }, { naam: "", pad: "", bank_khataa: "", bank_naam: "", ifsc: "", mobile: "" }])).toEqual([staff]);
  });

  it("normalizes stored records and ignores bad keys", () => {
    const n = normalizeMonths({ "2026-04": rec("अप्रैल", "2026"), "2026-13": {}, junk: 1 });
    expect(Object.keys(n)).toEqual(["2026-04"]);
  });

  it("pins the 10 indicator names (no duplicates; #6 is the AYUSH diabetes ratio)", () => {
    expect(new Set(PLP_INDICATORS).size).toBe(10);
    expect(PLP_INDICATORS[4]).toBe("मधुमेह हेतु परीक्षित 30 वर्ष से अधिक आयु के व्यक्तियों का अनुपात");
    expect(PLP_INDICATORS[5]).toBe("आयुष उपचार पा रहे मधुमेह रोगियों का अनुपात");
    expect(PLP_INDICATORS[6]).toBe("आयुष उपचार पा रहे उच्च रक्तचाप रोगियों का अनुपात");
  });
});
