/**
 * Spreadsheet layouts for each module. Pure functions: state in, rows out.
 * Numbers are written as numbers (not text) so totals can be re-checked in Excel.
 */
import type { Cell, Row, SheetData } from "write-excel-file";
import { formatIsoDate } from "@/domain/common";
import { PLP_INDICATORS, PLP_MAX_TOTAL, summarizePlp, type PlpState } from "@/domain/plp";
import { ATT_PRESENT, dateRange, summarizeStaff, valueFor, type AttState } from "@/domain/attendance";
import { calcYogaRow, monthLabel, yogaTotal, type YogaState } from "@/domain/yoga";

const BORDER = { borderColor: "#999999", borderStyle: "thin" } as const;
const head = (value: string): Cell => ({ value, fontWeight: "bold", backgroundColor: "#EAF2EC", align: "center", wrap: true, ...BORDER });
const text = (value: string, extra: object = {}): Cell => ({ value, type: String, ...BORDER, ...extra });
const num = (value: number, extra: object = {}): Cell => ({ value, type: Number, align: "center", ...BORDER, ...extra });
const title = (value: string, span: number): Row => [{ value, fontWeight: "bold", fontSize: 14, span }, ...Array(span - 1).fill(null)];
const pad = (row: Row, width: number): Row => [...row, ...Array(Math.max(0, width - row.length)).fill(null)];

export interface SheetSpec { data: SheetData; columns: { width: number }[]; sheet: string; landscape?: boolean }

export function plpSheet(s: PlpState): SheetSpec {
  const sum = summarizePlp(s);
  const W = 8;
  const data: SheetData = [
    title("मासिक प्रदर्शन आधारित प्रोत्साहन रिपोर्ट (PLP)", W),
    pad([text("AHWC नाम", { fontWeight: "bold" }), text(s.ahwcName, { span: 3 }), null, null, text("जिला", { fontWeight: "bold" }), text(s.jila), text("माह", { fontWeight: "bold" }), text(`${s.maah} ${s.varsh}`)], W),
    [],
    title("तालिका 1 — कार्य विवरण एवं प्रदर्शन", W),
    pad(["क्र.", "कार्य का नाम", "लक्ष्य", "प्राप्ति", "प्रतिशत (%)", "राशि (₹)"].map(head), W),
    ...s.rows.map((r, i) => pad([
      num(i + 1), text(PLP_INDICATORS[i], { wrap: true }),
      r.lakshya === "" ? text("") : num(parseFloat(r.lakshya) || 0),
      r.prapti === "" ? text("") : num(parseFloat(r.prapti) || 0),
      num(sum.indicators[i].pct, { format: "0.00" }), num(sum.indicators[i].amount),
    ], W)),
    pad([text("कुल", { fontWeight: "bold", align: "right", span: 4 }), null, null, null,
      num(sum.performancePct, { format: "0.00", fontWeight: "bold" }),
      num(sum.totalAmount, { fontWeight: "bold" })], W),
    pad([text(`अधिकतम राशि: ₹${PLP_MAX_TOTAL}`, { span: 6, color: "#555555" })], W),
    [],
    title("तालिका 2 — कर्मचारी भुगतान विवरण", W),
    ["क्र.", "नाम", "पद", "बैंक खाता", "बैंक नाम", "IFSC", "मोबाइल", "भुगतान (₹)"].map(head),
    ...s.karmachari.map((k, i) => [
      num(i + 1), text(k.naam), text(k.pad, { align: "center" }),
      // Account and mobile numbers stay text so leading zeros survive.
      text(k.bank_khataa), text(k.bank_naam), text(k.ifsc), text(k.mobile), num(sum.payments[i]),
    ]),
    [text("कुल भुगतान", { fontWeight: "bold", align: "right", span: 7 }), null, null, null, null, null, null,
      num(sum.totalPayment, { fontWeight: "bold" })],
  ];
  return { data, sheet: "PLP", columns: [6, 48, 12, 12, 14, 14, 13, 13].map((width) => ({ width })) };
}

export function attendanceSheet(s: AttState): SheetSpec {
  const range = dateRange(s.fromDate, s.toDate);
  const dates = range.ok ? range.dates : [];
  const W = 2 + dates.length + 3;
  const data: SheetData = [
    title("उपस्थिति पत्रक", W),
    pad([text(`कार्यालय राजकीय ${s.office}`, { span: W }), ...Array(W - 1).fill(null)], W),
    pad([text(`क्रमांक: ${s.kramank}`, { span: 2 }), null, text(`CODE No.: ${s.codeno}`, { span: 4 }), null, null, null,
      text(`दिनांक: ${formatIsoDate(s.date)}`, { span: 6 })], W),
    pad([text(`उपस्थिति अवधि: ${formatIsoDate(s.fromDate)} से ${formatIsoDate(s.toDate)} तक`, { span: W }), ...Array(W - 1).fill(null)], W),
    [],
    [head("क्र.सं."), head("कार्मिक का नाम मय पद"), ...dates.map((d) => head(`${d.slice(8)}/${d.slice(5, 7)}`)),
      head("CL (वर्तमान)"), head("CL (पूर्व अवधि)"), head("कुल CL")],
    ...s.staff.map((st, i) => {
      const sum = summarizeStaff(s, i, dates);
      return [num(i + 1), text(st.naam),
        ...dates.map((d) => { const v = valueFor(s, i, d); return text(v, { align: "center", ...(v === ATT_PRESENT ? {} : { fontWeight: "bold" }) }); }),
        num(sum.clCurrent), num(sum.clPrevious), num(sum.clTotal, { fontWeight: "bold" })];
    }),
  ];
  if (s.note.trim()) data.push([], pad([text(`नोट: ${s.note}`, { span: W, wrap: true }), ...Array(W - 1).fill(null)], W));
  return {
    data, sheet: "Attendance", landscape: true,
    columns: [{ width: 6 }, { width: 28 }, ...dates.map(() => ({ width: 9 })), { width: 10 }, { width: 10 }, { width: 9 }],
  };
}

export function yogaSheet(s: YogaState): SheetSpec {
  const W = 9;
  const data: SheetData = [
    title("योग प्रशिक्षक मानदेय उपस्थिति पत्रक", W),
    pad([text(`कार्यालय — आयुष्मान आरोग्य मंदिर राजकीय ${s.centerName}`, { span: W }), ...Array(W - 1).fill(null)], W),
    pad([text(`क्रमांक: ${s.kramank}`, { span: 3 }), null, null, text(`दिनांक: ${formatIsoDate(s.date)}`, { span: 3 }), null, null,
      text(`माह: ${monthLabel(s.monthEnc)}`, { span: 3 })], W),
    [],
    ["क्र.सं.", "नाम योग प्रशिक्षक", "महिला / पुरुष", "दिवस संख्या", "जन सामान्य योग घंटे", "IEC कार्यक्रम घंटे", "कुल घंटे", "दर (₹)", "कुल भुगतान राशि (₹)"].map(head),
    ...s.rows.map((r, i) => {
      const c = calcYogaRow(r, s.monthEnc);
      return [num(i + 1), text(r.naam), text(r.gender, { align: "center" }), num(c.days), num(c.jan),
        r.gender === "महिला" ? text("N/A", { align: "center" }) : num(c.iec), num(c.total), num(c.rate), num(c.payment)];
    }),
    [text("कुल भुगतान", { fontWeight: "bold", align: "right", span: 8 }), null, null, null, null, null, null, null,
      num(yogaTotal(s), { fontWeight: "bold" })],
  ];
  return { data, sheet: "Yoga", columns: [7, 26, 12, 10, 14, 12, 10, 9, 16].map((width) => ({ width })) };
}
