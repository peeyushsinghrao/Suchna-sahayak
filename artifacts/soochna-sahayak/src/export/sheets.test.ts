import { describe, expect, it } from "vitest";
import type { Cell, Row } from "write-excel-file";
import { attendanceSheet, plpSheet, yogaSheet } from "./sheets";
import { safeFileName } from "./filename";
import { createPlpState } from "@/domain/plp";
import { createAttState } from "@/domain/attendance";
import { createYogaState, encodeMonth } from "@/domain/yoga";

const values = (row: Row) => row.map((c: Cell) => (c && typeof c === "object" ? c.value : c));

describe("Excel layouts", () => {
  it("PLP writes numeric totals that match the calculation", () => {
    const s = createPlpState(new Date(2026, 0, 1));
    s.ahwcName = "AHWC"; s.rows[0] = { lakshya: "100", prapti: "100" };
    s.karmachari[0] = { ...s.karmachari[0], pad: "AMO", bank_khataa: "0012345678" };
    const { data } = plpSheet(s);
    const total = data.find((r) => values(r)[0] === "कुल")!;
    expect(values(total).slice(4, 6)).toEqual([10, 500]);
    const staff = data.find((r) => values(r)[2] === "AMO")!;
    expect(values(staff)[3]).toBe("0012345678"); // account kept as text
    expect(values(staff)[7]).toBe(500);
    expect(values(data[data.length - 1])[7]).toBe(500);
  });

  it("attendance has one column per day plus CL summary", () => {
    const s = createAttState();
    s.office = "X"; s.fromDate = "2026-03-01"; s.toDate = "2026-03-05";
    s.attendance["0_2026-03-02"] = "CL";
    const { data, columns } = attendanceSheet(s);
    const header = data.find((r) => values(r)[0] === "क्र.सं.")!;
    expect(header).toHaveLength(2 + 5 + 3);
    expect(columns).toHaveLength(10);
    const row = data[data.indexOf(header) + 1];
    expect(values(row).slice(2, 7)).toEqual(["उपस्थित", "CL", "उपस्थित", "उपस्थित", "उपस्थित"]);
    expect(values(row).slice(7)).toEqual([1, 0, 1]);
  });

  it("yoga totals rows", () => {
    const s = createYogaState();
    s.monthEnc = encodeMonth(1, 2026);
    s.rows = [{ naam: "अ", gender: "महिला", janHours: 28, iecHours: 0 }];
    const { data } = yogaSheet(s);
    expect(values(data[data.length - 2])).toEqual([1, "अ", "महिला", 28, 28, "N/A", 28, 250, 5000]);
    expect(values(data[data.length - 1])[8]).toBe(5000);
  });
});

describe("safeFileName", () => {
  it("keeps Hindi, strips characters invalid in file names", () => {
    expect(safeFileName(["PLP", "AHWC खजूरी / बाजार", "मार्च", 2026], "pdf")).toBe("PLP_AHWC_खजूरी_बाजार_मार्च_2026.pdf");
    expect(safeFileName(["", "  "], "xlsx")).toBe("report.xlsx");
  });
});
