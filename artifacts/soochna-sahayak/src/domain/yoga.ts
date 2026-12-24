/**
 * Yoga instructor honorarium attendance sheet.
 *
 * Rules carried over unchanged from v1 (`public/web-portal.js`); not verified
 * against an official order — see docs/CALCULATIONS.md.
 */
import { HINDI_MONTHS, asRecord, asString, type FieldError } from "./common";

export const YOGA_RATE_PER_HOUR = 250;
export const YOGA_CAP = { पुरुष: 8000, महिला: 5000 } as const;
export const YOGA_MAX_IEC_HOURS_MALE = 2;
export type YogaGender = keyof typeof YOGA_CAP;
export const YOGA_GENDERS = Object.keys(YOGA_CAP) as YogaGender[];

export interface YogaInstructor {
  naam: string;
  gender: YogaGender;
  /** Stored as entered (number in v1 drafts, string while editing). */
  janHours: number | string;
  iecHours: number | string;
}
/** Field names match the v1 localStorage format. */
export interface YogaState {
  centerName: string;
  kramank: string;
  date: string;
  /** monthIndex * 10000 + year (v1 encoding). */
  monthEnc: number;
  rows: YogaInstructor[];
}

export const encodeMonth = (monthIdx: number, year: number) => monthIdx * 10000 + year;
export function decodeMonth(enc: number): { monthIdx: number; year: number } {
  return { monthIdx: Math.floor(enc / 10000), year: enc % 10000 };
}
export function monthLabel(enc: number): string {
  const { monthIdx, year } = decodeMonth(enc);
  return `${HINDI_MONTHS[monthIdx] ?? ""} ${year}`;
}

export function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}
export function daysInMonth(monthIdx: number, year: number): number {
  return [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][monthIdx] ?? 30;
}

export const emptyInstructor = (): YogaInstructor => ({ naam: "", gender: "पुरुष", janHours: 0, iecHours: 0 });

export function createYogaState(now: Date = new Date()): YogaState {
  return {
    centerName: "", kramank: "", date: "",
    monthEnc: encodeMonth(now.getMonth(), now.getFullYear()),
    rows: [emptyInstructor()],
  };
}

export interface YogaRowResult {
  days: number;
  jan: number;
  iec: number;
  total: number;
  rate: number;
  /** Hours × rate before the cap. */
  raw: number;
  payment: number;
  capped: boolean;
}

/**
 * General-session hours are limited to the number of days in the month; IEC hours
 * apply to male instructors only (max 2). Payment = hours × ₹250, capped at
 * ₹8,000 (male) / ₹5,000 (female).
 */
export function calcYogaRow(r: YogaInstructor, monthEnc: number): YogaRowResult {
  const { monthIdx, year } = decodeMonth(monthEnc);
  const days = daysInMonth(monthIdx, year);
  const female = r.gender === "महिला";
  const jan = Math.min(Math.max(parseFloat(String(r.janHours)) || 0, 0), days);
  const iec = female ? 0 : Math.min(Math.max(parseFloat(String(r.iecHours)) || 0, 0), YOGA_MAX_IEC_HOURS_MALE);
  const total = jan + iec;
  const raw = total * YOGA_RATE_PER_HOUR;
  const cap = female ? YOGA_CAP.महिला : YOGA_CAP.पुरुष;
  return { days, jan, iec, total, rate: YOGA_RATE_PER_HOUR, raw, payment: Math.min(raw, cap), capped: raw > cap };
}

export function yogaTotal(state: YogaState): number {
  return state.rows.reduce((s, r) => s + calcYogaRow(r, state.monthEnc).payment, 0);
}

export function validateYoga(state: YogaState): FieldError[] {
  const errors: FieldError[] = [];
  if (!state.centerName.trim()) errors.push({ field: "yog-center", message: "केंद्र का नाम आवश्यक है" });
  if (!state.date) errors.push({ field: "yog-date", message: "दिनांक आवश्यक है" });
  state.rows.forEach((r, i) => {
    if (!r.naam.trim()) errors.push({ field: `yog-r${i}-naam`, message: `प्रशिक्षक ${i + 1}: नाम आवश्यक है` });
  });
  return errors;
}

function asHours(v: unknown): number | string {
  return typeof v === "number" && Number.isFinite(v) ? v : asString(v, "0");
}

export function normalizeYoga(raw: unknown, now: Date = new Date()): YogaState {
  const d = asRecord(raw);
  const base = createYogaState(now);
  const enc = typeof d.monthEnc === "number" ? d.monthEnc : parseInt(asString(d.monthEnc), 10);
  const validEnc = Number.isInteger(enc) && decodeMonth(enc).monthIdx <= 11 && decodeMonth(enc).year > 1900;
  return {
    centerName: asString(d.centerName),
    kramank: asString(d.kramank),
    date: asString(d.date),
    monthEnc: validEnc ? enc : base.monthEnc,
    rows: Array.isArray(d.rows) && d.rows.length
      ? d.rows.map((r) => {
          const o = asRecord(r);
          return {
            naam: asString(o.naam),
            gender: o.gender === "महिला" ? "महिला" : "पुरुष",
            janHours: asHours(o.janHours),
            iecHours: asHours(o.iecHours),
          } satisfies YogaInstructor;
        })
      : base.rows,
  };
}
