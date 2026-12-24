/* Verbatim copies of the v1 formulas from public/web-portal.js (commit ab06a15).
 * Used only as a test oracle to prove the v2 port is behaviour-identical. */
/* eslint-disable */
export const legacy = {
  calcPercent(l: any, p: any) {
    var lv = parseFloat(l), pv = parseFloat(p);
    if (!lv || !pv || lv <= 0) return 0;
    return Math.round((pv / lv) * 10000) / 100;
  },
  calcRashi(pct: number) {
    if (pct < 31) return 0;
    if (pct <= 50) return Math.round((pct / 100) * 500);
    if (pct <= 70) return 375;
    return 500;
  },
  plp(rows: { lakshya: string; prapti: string }[], pads: string[]) {
    var PAD_BASE: any = { AMO: 5000, ANM: 2000, ASHA: 1000, "नर्स/कम्पा": 2000 };
    var total = rows.map((r) => legacy.calcRashi(legacy.calcPercent(r.lakshya, r.prapti))).reduce((s, v) => s + v, 0);
    var perf = Math.round((total / 5000) * 10000) / 100;
    var pay = (pad: string) => Math.min(Math.round((perf / 100) * (PAD_BASE[pad] || 0)), PAD_BASE[pad] || 0);
    return { total, perf, payments: pads.map(pay) };
  },
  yoga(r: any, monthIdx: number, year: number) {
    var MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    var isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    var days = monthIdx === 1 && isLeap(year) ? 29 : MONTH_DAYS[monthIdx];
    var jan = Math.min(Math.max(parseFloat(r.janHours) || 0, 0), days);
    var iec = r.gender === "महिला" ? 0 : Math.min(Math.max(parseFloat(r.iecHours) || 0, 0), 2);
    var total = jan + iec;
    var cap = r.gender === "महिला" ? 5000 : 8000;
    return { days, jan, iec, total, payment: Math.min(total * 250, cap) };
  },
};
