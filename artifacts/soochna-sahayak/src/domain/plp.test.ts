import { describe, expect, it } from "vitest";
import {
  PLP_DESIGNATIONS, calcIndicatorAmount, calcPercent, calcStaffPayment, createPlpState,
  normalizePlp, summarizePlp, validatePlp,
} from "./plp";
import { legacy } from "./legacy-oracle.test-helper";

describe("PLP calculations", () => {
  it("computes percentage to 2 decimals and treats missing values as 0", () => {
    expect(calcPercent("300", "100")).toBe(33.33);
    expect(calcPercent("0", "10")).toBe(0);
    expect(calcPercent("", "10")).toBe(0);
    expect(calcPercent("10", "")).toBe(0);
    expect(calcPercent("100", "150")).toBe(150);
  });

  it("applies the indicator slabs", () => {
    expect(calcIndicatorAmount(30.99)).toBe(0);
    expect(calcIndicatorAmount(31)).toBe(155);
    expect(calcIndicatorAmount(50)).toBe(250);
    expect(calcIndicatorAmount(50.01)).toBe(375);
    expect(calcIndicatorAmount(70)).toBe(375);
    expect(calcIndicatorAmount(70.01)).toBe(500);
    expect(calcIndicatorAmount(250)).toBe(500);
  });

  it("caps staff payment at the designation base", () => {
    expect(calcStaffPayment("AMO", 100)).toBe(5000);
    expect(calcStaffPayment("ASHA", 61.5)).toBe(615);
    expect(calcStaffPayment("नर्स/कम्पा", 50)).toBe(1000);
    expect(calcStaffPayment("", 100)).toBe(0);
  });

  it("matches a worked example", () => {
    const s = createPlpState(new Date(2026, 0, 1));
    // 5 indicators at 100%, 3 at 60%, 2 at 40%  → 5×500 + 3×375 + 2×200 = 4025
    s.rows = s.rows.map((_, i) => ({ lakshya: "100", prapti: i < 5 ? "100" : i < 8 ? "60" : "40" }));
    s.karmachari = PLP_DESIGNATIONS.map((pad) => ({ ...s.karmachari[0], pad }));
    const sum = summarizePlp(s);
    expect(sum.totalAmount).toBe(4025);
    expect(sum.performancePct).toBe(80.5);
    expect(sum.payments).toEqual([4025, 1610, 805, 1610]);
    expect(sum.totalPayment).toBe(8050);
  });

  it("is identical to the v1 formulas on random input", () => {
    const rnd = (n: number) => String(Math.floor(Math.random() * n));
    for (let t = 0; t < 2000; t++) {
      const s = createPlpState();
      s.rows = s.rows.map(() => ({ lakshya: rnd(200), prapti: Math.random() < 0.5 ? rnd(300) : (Math.random() * 200).toFixed(2) }));
      const pads = [...PLP_DESIGNATIONS, ""];
      s.karmachari = pads.map((pad) => ({ ...s.karmachari[0], pad }));
      const want = legacy.plp(s.rows, pads);
      const got = summarizePlp(s);
      expect(got.totalAmount).toBe(want.total);
      expect(got.performancePct).toBe(want.perf);
      expect(got.payments).toEqual(want.payments);
    }
  });
});

describe("PLP validation and storage", () => {
  it("requires AHWC, district and designation; checks bank formats", () => {
    const s = createPlpState();
    s.karmachari[0] = { ...s.karmachari[0], ifsc: "SBIN000123", mobile: "98765", bank_khataa: "12345" };
    const fields = validatePlp(s).map((e) => e.field);
    expect(fields).toEqual(["plp-ahwc", "plp-jila", "plp-k0-pad", "plp-k0-bank_khataa", "plp-k0-ifsc", "plp-k0-mobile"]);
    s.ahwcName = "AHWC"; s.jila = "जयपुर";
    s.karmachari[0] = { ...s.karmachari[0], pad: "ANM", ifsc: "sbin0001234", mobile: "9876543210", bank_khataa: "123456789" };
    expect(validatePlp(s)).toEqual([]);
  });

  it("loads a v1 draft unchanged and repairs malformed data", () => {
    const v1 = { ahwcName: "AHWC खजूरी", jila: "जयपुर", maah: "मार्च", varsh: "2026",
      rows: Array.from({ length: 10 }, () => ({ lakshya: "10", prapti: "5" })),
      karmachari: [{ naam: "क", pad: "AMO", bank_khataa: "123456789", bank_naam: "SBI", ifsc: "SBIN0001234", mobile: "9876543210" }] };
    expect(normalizePlp(JSON.parse(JSON.stringify(v1)))).toEqual(v1);
    const bad = normalizePlp({ rows: [1, 2], karmachari: "x", maah: "Foo", varsh: 12 }, new Date(2026, 4, 1));
    expect(bad.rows).toHaveLength(10);
    expect(bad.karmachari).toHaveLength(1);
    expect(bad.maah).toBe("मई");
    expect(bad.varsh).toBe("2026");
    expect(normalizePlp(null).ahwcName).toBe("");
  });
});
