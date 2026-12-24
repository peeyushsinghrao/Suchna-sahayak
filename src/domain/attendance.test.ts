// v1 keys depended on the device time zone; test in IST, where the bug showed.
process.env.TZ = "Asia/Kolkata";

import { describe, expect, it } from "vitest";
import {
  attKey, clampToDate, createAttState, dateRange, migrateV1Keys, monthGroups, normalizeAtt,
  removeStaff, summarizeStaff, validateAtt, weekday,
} from "./attendance";

describe("attendance date range", () => {
  it("lists inclusive dates across month boundaries", () => {
    const r = dateRange("2026-01-28", "2026-02-02");
    expect(r).toEqual({ ok: true, dates: ["2026-01-28", "2026-01-29", "2026-01-30", "2026-01-31", "2026-02-01", "2026-02-02"] });
    expect(monthGroups(r.ok ? r.dates : [])).toEqual([{ label: "जनवरी 2026", count: 4 }, { label: "फरवरी 2026", count: 2 }]);
  });

  it("allows exactly 31 days and rejects more", () => {
    const ok = dateRange("2026-03-01", "2026-03-31");
    expect(ok.ok && ok.dates.length).toBe(31);
    expect(dateRange("2026-03-01", "2026-04-01")).toEqual({ ok: false, reason: "too-long" });
    expect(dateRange("2026-03-05", "2026-03-01")).toEqual({ ok: false, reason: "reversed" });
    expect(dateRange("", "2026-03-01")).toEqual({ ok: false, reason: "missing" });
    expect(clampToDate("2026-03-01", "2026-05-01")).toBe("2026-03-31");
    expect(clampToDate("2026-03-01", "2026-03-10")).toBe("2026-03-10");
  });

  it("computes weekdays independent of time zone", () => {
    expect(weekday("2026-12-27")).toBe(0); // Sunday
    expect(weekday("2026-12-24")).toBe(4);
  });
});

describe("attendance data", () => {
  it("counts CL in range plus previous CL", () => {
    const s = createAttState();
    s.staff[0].prevCL = 3;
    s.attendance[attKey(0, "2026-03-02")] = "CL";
    s.attendance[attKey(0, "2026-03-03")] = "CL";
    s.attendance[attKey(0, "2026-04-15")] = "CL"; // outside range
    s.attendance[attKey(0, "2026-03-04")] = "Child Care Leave";
    const r = dateRange("2026-03-01", "2026-03-31");
    expect(summarizeStaff(s, 0, r.ok ? r.dates : [])).toEqual({ clCurrent: 2, clPrevious: 3, clTotal: 5 });
  });

  it("re-indexes attendance when a staff member is removed", () => {
    const s = createAttState();
    s.staff = [{ naam: "A", pad: "", prevCL: 0 }, { naam: "B", pad: "", prevCL: 0 }, { naam: "C", pad: "", prevCL: 0 }];
    s.attendance = { "0_2026-03-01": "CL", "1_2026-03-01": "PL", "2_2026-03-01": "On Duty" };
    const next = removeStaff(s, 1);
    expect(next.staff.map((x) => x.naam)).toEqual(["A", "C"]);
    expect(next.attendance).toEqual({ "0_2026-03-01": "CL", "1_2026-03-01": "On Duty" });
  });

  it("migrates v1 (IST-shifted) keys to real calendar dates", () => {
    // In IST, v1 stored 1 March under "2026-02-28".
    expect(new Date("2026-03-01T00:00:00").toISOString().slice(0, 10)).toBe("2026-02-28");
    expect(migrateV1Keys({ "0_2026-02-28": "CL", "1_2026-03-30": "PL" }))
      .toEqual({ "0_2026-03-01": "CL", "1_2026-03-31": "PL" });
  });

  it("normalizes v1 drafts (migrating) but leaves v2 drafts alone", () => {
    const v1 = { office: "AHWC", fromDate: "2026-03-01", toDate: "2026-03-31", staff: [{ naam: "A", pad: "", prevCL: "2" }],
      attendance: { "0_2026-02-28": "CL", "0_2026-03-01": "bogus", "x": "CL" } };
    const n = normalizeAtt(v1);
    expect(n.v).toBe(2);
    expect(n.staff[0].prevCL).toBe(2);
    expect(n.attendance).toEqual({ "0_2026-03-01": "CL" });
    expect(normalizeAtt(n)).toEqual(n);
    expect(normalizeAtt({ fromDate: "2026-02-31" }).fromDate).toBe("");
  });

  it("validates office and range", () => {
    const s = createAttState();
    expect(validateAtt(s).map((e) => e.field)).toEqual(["att-office", "att-from"]);
    s.office = "X"; s.fromDate = "2026-03-01"; s.toDate = "2026-04-05";
    expect(validateAtt(s)).toEqual([{ field: "att-to", message: "उपस्थिति अवधि अधिकतम 31 दिन हो सकती है" }]);
  });
});
