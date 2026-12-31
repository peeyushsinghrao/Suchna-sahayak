import { describe, expect, it } from "vitest";
import { ATT_OPTIONS, CL_LIMIT, absenceRanges, createAttState, exceedsClLimit, formatRanges, normalizeAtt, validateAtt, attKey, type AttState } from "./attendance";
import { copyFromMonth, previousAttRecord } from "./attMonths";
import { maskIfsc } from "./common";

const march = (days: number[]) => days.map((d) => `2026-03-${String(d).padStart(2, "0")}`);
function state(): AttState {
  return { ...createAttState(), office: "X", fromDate: "2026-03-01", toDate: "2026-03-31", staff: [{ naam: "राम, नर्स", pad: "", prevCL: 13 }] };
}

describe("attendance v4 rules", () => {
  it("offers -- and drops the two removed options, converting old entries to --", () => {
    expect(ATT_OPTIONS).toContain("--");
    expect(ATT_OPTIONS).not.toContain("कार्यमुक्त" as never);
    const n = normalizeAtt({ v: 2, attendance: { "0_2026-03-01": "कार्यमुक्त", "0_2026-03-02": "अवकाश पर" } });
    expect(Object.values(n.attendance)).toEqual(["--", "--"]);
  });

  it("never lets total CL pass the limit", () => {
    const s = state();
    s.attendance[attKey(0, "2026-03-02")] = "CL";
    s.attendance[attKey(0, "2026-03-03")] = "CL";
    const dates = march([1, 2, 3, 4]);
    expect(exceedsClLimit(s, 0, "2026-03-04", "CL", dates)).toBe(true);
    expect(exceedsClLimit(s, 0, "2026-03-03", "CL", dates)).toBe(false); // already CL
    expect(exceedsClLimit(s, 0, "2026-03-04", "PL", dates)).toBe(false);
    expect(validateAtt(s)).toEqual([]);
    s.staff[0].prevCL = CL_LIMIT;
    expect(validateAtt(s).map((e) => e.field)).toEqual(["att-s0-prevcl"]);
  });

  it("groups willful absence into date ranges", () => {
    const s = state();
    for (const d of march([3, 5, 6, 7])) s.attendance[attKey(0, d)] = "स्वेच्छा से अनुपस्थिति";
    const r = absenceRanges(s, 0, march([1, 2, 3, 4, 5, 6, 7, 8]));
    expect(formatRanges(r)).toBe("03/03/2026, 05/03/2026 से 07/03/2026 तक");
  });

  it("copies office, names and total CL, resetting CL in a new year", () => {
    const s = state();
    s.attendance[attKey(0, "2026-03-02")] = "CL";
    const prev = previousAttRecord({ "2026-03": s }, "2026-05")!;
    expect(copyFromMonth(prev, "2026-05")).toEqual({ office: "X", staff: [{ naam: "राम, नर्स", pad: "", prevCL: 14 }] });
    expect(copyFromMonth(prev, "2027-01").staff[0].prevCL).toBe(0);
    expect(previousAttRecord({ "2026-03": s }, "2026-03")).toBeNull();
  });
});

describe("IFSC typing mask", () => {
  it("only accepts 4 letters, 0, then 6 letters or digits", () => {
    expect(maskIfsc("sbin0001234")).toEqual({ value: "SBIN0001234", rejected: false });
    expect(maskIfsc("SBINO001234").value).toBe("SBIN0001234");
    expect(maskIfsc("12SB").value).toBe("SB");
    expect(maskIfsc("SBIN5").rejected).toBe(true);
    expect(maskIfsc("SBIN000123456").value).toBe("SBIN0001234");
  });
});
