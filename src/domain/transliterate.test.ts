import { describe, expect, it } from "vitest";
import { transliterate } from "./transliterate";
import { safeFileName, fileDate } from "@/export/filename";

describe("transliterate", () => {
  it.each([
    ["खजूरी बाजार", "Khajuri Bajar"],
    ["आयुर्वेद औषधालय", "Ayurved Aushdhalay"],
    ["जयपुर", "Jaypur"],
    ["कमला", "Kamla"],
    ["सुनीता देवी", "Sunita Devi"],
    ["राजकीय", "Rajkiy"],
    ["चित्तौड़गढ़", "Chittaurgarh"],
    ["फ़ैज़", "Faiz"],
    ["संस्थान", "Sansthan"],
    ["डॉ. रमेश शर्मा", "Do. Ramesh Sharma"],
    ["AHWC खजूरी", "AHWC Khajuri"],
    ["मार्च", "March"],
    ["सितंबर", "September"],
    ["न", "Na"],
    ["२०२६", "2026"],
  ])("%s → %s", (hi, en) => expect(transliterate(hi)).toBe(en));
});

describe("safeFileName", () => {
  it("is ASCII and readable", () => {
    expect(safeFileName(["PLP", "AHWC खजूरी / बाजार", "मार्च", 2026], "pdf")).toBe("PLP_AHWC_Khajuri_Bajar_March_2026.pdf");
    expect(safeFileName(["Attendance", "आयुर्वेद औषधालय", fileDate("2026-03-01"), "to", fileDate("2026-03-31")], "xlsx"))
      .toBe("Attendance_Ayurved_Aushdhalay_01-03-2026_to_31-03-2026.xlsx");
    expect(safeFileName(["", "  ", "!!!"], "pdf")).toBe("report.pdf");
    expect(safeFileName(["Yoga", "Café ☺"], "pdf")).toBe("Yoga_Cafe.pdf");
  });
});
