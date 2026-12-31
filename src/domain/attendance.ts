/**
 * Staff attendance sheet (कार्मिक उपस्थिति पत्रक).
 *
 * Attendance values are stored per staff member and date under keys of the form
 * `"<staffIndex>_<YYYY-MM-DD>"`.
 *
 * v1 built those keys with `localMidnight.toISOString()`, which in time zones
 * ahead of UTC (e.g. IST) yields the *previous* calendar day. The data was
 * internally consistent, but the 31-day clamp was off by one. v2 keys use the
 * real calendar date; `migrateV1Keys` converts old drafts and history snapshots
 * losslessly on load.
 */
import {
  HINDI_MONTHS, addDays, asRecord, asString, daysBetween, formatIsoDate, isoToUtc,
  type FieldError,
} from "./common";

export const ATT_PRESENT = "उपस्थित";

/** Exact option strings (they appear verbatim on the document). "--" means none of the others; explain it in the note. */
export const ATT_OPTIONS = [
  "उपस्थित", "--", "Day Off", "CL", "Child Care Leave", "PL", "परिवर्तित अवकाश", "असाधारण अवकाश",
  "प्रसूति अवकाश", "पितृत्व अवकाश", "स्वेच्छा से अनुपस्थिति", "On Duty",
] as const;
/** Options offered before v4. They load as "--" so no entry silently turns into "उपस्थित". */
const REMOVED_OPTIONS: Record<string, string> = { "अवकाश पर": "--", "कार्यमुक्त": "--" };
export const ATT_WILLFUL = "स्वेच्छा से अनुपस्थिति";
/** Previous CL + this period's CL may never exceed this. */
export const CL_LIMIT = 15;
export type AttValue = (typeof ATT_OPTIONS)[number];

/** Short codes shown in the on-screen grid only (documents print the full text). */
export const ATT_SHORT: Record<AttValue, string> = {
  "उपस्थित": "उ", "--": "--", "Day Off": "Off", CL: "CL", "Child Care Leave": "CCL", PL: "PL",
  "परिवर्तित अवकाश": "परि", "असाधारण अवकाश": "असा", "प्रसूति अवकाश": "प्रसू",
  "पितृत्व अवकाश": "पितृ", "स्वेच्छा से अनुपस्थिति": "अनु", "On Duty": "OD",
};

export type AttTone = "present" | "off" | "cl" | "duty" | "absent" | "leave";
export function attTone(v: string): AttTone {
  if (v === "उपस्थित") return "present";
  if (v === "Day Off" || v === "--") return "off";
  if (v === "CL" || v === "Child Care Leave") return "cl";
  if (v === "On Duty") return "duty";
  if (v === "स्वेच्छा से अनुपस्थिति" || v === "असाधारण अवकाश") return "absent";
  return "leave";
}

export const ATT_MAX_DAYS = 31;

export interface AttStaff { naam: string; pad: string; prevCL: number }
export interface AttState {
  /** Storage format version. Absent in v1 data. */
  v: 2;
  office: string;
  kramank: string;
  codeno: string;
  date: string;
  fromDate: string;
  toDate: string;
  note: string;
  staff: AttStaff[];
  attendance: Record<string, string>;
}

export const emptyAttStaff = (): AttStaff => ({ naam: "", pad: "", prevCL: 0 });

export function createAttState(): AttState {
  return {
    v: 2, office: "", kramank: "", codeno: "", date: "", fromDate: "", toDate: "", note: "",
    staff: [emptyAttStaff()], attendance: {},
  };
}

export const attKey = (staffIdx: number, iso: string) => `${staffIdx}_${iso}`;

export type RangeResult =
  | { ok: true; dates: string[] }
  | { ok: false; reason: "missing" | "invalid" | "reversed" | "too-long" };

/** Inclusive list of `YYYY-MM-DD` dates between from and to (max 31). */
export function dateRange(from: string, to: string): RangeResult {
  if (!from || !to) return { ok: false, reason: "missing" };
  const diff = daysBetween(from, to);
  if (diff === null) return { ok: false, reason: "invalid" };
  if (diff < 0) return { ok: false, reason: "reversed" };
  if (diff > ATT_MAX_DAYS - 1) return { ok: false, reason: "too-long" };
  return { ok: true, dates: Array.from({ length: diff + 1 }, (_, i) => addDays(from, i)) };
}

/** If the range exceeds 31 days, returns the latest allowed end date; otherwise `to`. */
export function clampToDate(from: string, to: string): string {
  const diff = daysBetween(from, to);
  return diff !== null && diff > ATT_MAX_DAYS - 1 ? addDays(from, ATT_MAX_DAYS - 1) : to;
}

export interface MonthGroup { label: string; count: number }
export function monthGroups(dates: string[]): MonthGroup[] {
  const groups: (MonthGroup & { key: string })[] = [];
  for (const iso of dates) {
    const key = iso.slice(0, 7);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.count++;
    else groups.push({ key, label: `${HINDI_MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`, count: 1 });
  }
  return groups.map(({ label, count }) => ({ label, count }));
}

export function valueFor(state: AttState, staffIdx: number, iso: string): string {
  return state.attendance[attKey(staffIdx, iso)] || ATT_PRESENT;
}

export interface AttRowSummary { clCurrent: number; clPrevious: number; clTotal: number }
export function summarizeStaff(state: AttState, staffIdx: number, dates: string[]): AttRowSummary {
  const clCurrent = dates.filter((d) => valueFor(state, staffIdx, d) === "CL").length;
  const clPrevious = Math.max(0, Math.trunc(Number(state.staff[staffIdx]?.prevCL) || 0));
  return { clCurrent, clPrevious, clTotal: clCurrent + clPrevious };
}

/** True if storing `value` for this cell would push the person's total CL above the limit. */
export function exceedsClLimit(state: AttState, staffIdx: number, iso: string, value: string, dates: string[]): boolean {
  if (value !== "CL" || valueFor(state, staffIdx, iso) === "CL") return false;
  return summarizeStaff(state, staffIdx, dates).clTotal + 1 > CL_LIMIT;
}

/** Runs of consecutive willfully-absent dates for one person, as `[from, to]` ISO pairs. */
export function absenceRanges(state: AttState, staffIdx: number, dates: string[]): [string, string][] {
  const ranges: [string, string][] = [];
  for (const d of dates) {
    if (valueFor(state, staffIdx, d) !== ATT_WILLFUL) continue;
    const last = ranges[ranges.length - 1];
    if (last && addDays(last[1], 1) === d) last[1] = d;
    else ranges.push([d, d]);
  }
  return ranges;
}

/** "03/03/2026, 05/03/2026 से 07/03/2026 तक" */
export function formatRanges(ranges: [string, string][]): string {
  return ranges.map(([a, b]) => (a === b ? formatIsoDate(a) : `${formatIsoDate(a)} से ${formatIsoDate(b)} तक`)).join(", ");
}

/** Day of week (0 = Sunday) for an ISO date, time-zone independent. */
export function weekday(iso: string): number {
  const t = isoToUtc(iso);
  return t === null ? -1 : new Date(t).getUTCDay();
}

/** Removes a staff member and shifts the attendance keys of everyone after them. */
export function removeStaff(state: AttState, idx: number): AttState {
  if (state.staff.length <= 1) return state;
  const attendance: Record<string, string> = {};
  for (const [key, value] of Object.entries(state.attendance)) {
    const sep = key.indexOf("_");
    const ki = parseInt(key.slice(0, sep), 10);
    const date = key.slice(sep + 1);
    if (ki === idx) continue;
    attendance[ki > idx ? attKey(ki - 1, date) : key] = value;
  }
  return { ...state, staff: state.staff.filter((_, i) => i !== idx), attendance };
}

export function validateAtt(state: AttState): FieldError[] {
  const errors: FieldError[] = [];
  if (!state.office.trim()) errors.push({ field: "att-office", message: "कार्यालय का नाम आवश्यक है" });
  const range = dateRange(state.fromDate, state.toDate);
  if (!range.ok) {
    const message = {
      missing: "उपस्थिति अवधि (From और To) चुनें",
      invalid: "उपस्थिति अवधि की तिथि अमान्य है",
      reversed: "To तिथि, From तिथि के बाद की होनी चाहिए",
      "too-long": "उपस्थिति अवधि अधिकतम 31 दिन हो सकती है",
    }[range.reason];
    errors.push({ field: state.fromDate ? "att-to" : "att-from", message });
  } else {
    state.staff.forEach((st, i) => {
      if (summarizeStaff(state, i, range.dates).clTotal > CL_LIMIT) {
        errors.push({ field: `att-s${i}-prevcl`, message: `${st.naam || `कार्मिक ${i + 1}`}: कुल CL ${CL_LIMIT} से अधिक नहीं हो सकती` });
      }
    });
  }
  return errors;
}

/**
 * Converts v1 attendance keys to v2. A v1 key for local date D held
 * `new Date("D T00:00:00").toISOString().slice(0, 10)` — either D itself or the
 * day before, depending on the time zone the data was created in. We pick the
 * candidate that reproduces the stored key in the current time zone.
 */
export function migrateV1Keys(attendance: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(attendance)) {
    const sep = key.indexOf("_");
    const idx = key.slice(0, sep);
    const stored = key.slice(sep + 1);
    if (isoToUtc(stored) === null) continue;
    const local = [stored, addDays(stored, 1), addDays(stored, -1)].find(
      (d) => new Date(`${d}T00:00:00`).toISOString().slice(0, 10) === stored,
    ) ?? stored;
    out[`${idx}_${local}`] = value;
  }
  return out;
}

export function normalizeAtt(raw: unknown): AttState {
  const d = asRecord(raw);
  const base = createAttState();
  const isoOrEmpty = (v: unknown) => { const s = asString(v); return isoToUtc(s) === null ? "" : s; };
  const attendanceRaw = asRecord(d.attendance);
  const attendance: Record<string, string> = {};
  for (const [k, v] of Object.entries(attendanceRaw)) {
    if (!/^\d+_\d{4}-\d{2}-\d{2}$/.test(k) || typeof v !== "string") continue;
    const value = REMOVED_OPTIONS[v] ?? v;
    if ((ATT_OPTIONS as readonly string[]).includes(value)) attendance[k] = value;
  }
  return {
    v: 2,
    office: asString(d.office),
    kramank: asString(d.kramank),
    codeno: asString(d.codeno),
    date: isoOrEmpty(d.date),
    fromDate: isoOrEmpty(d.fromDate),
    toDate: isoOrEmpty(d.toDate),
    note: asString(d.note),
    staff: Array.isArray(d.staff) && d.staff.length
      ? d.staff.map((s) => {
          const o = asRecord(s);
          return { naam: asString(o.naam), pad: asString(o.pad), prevCL: Math.max(0, parseInt(asString(o.prevCL), 10) || 0) };
        })
      : base.staff,
    attendance: d.v === 2 ? attendance : migrateV1Keys(attendance),
  };
}

