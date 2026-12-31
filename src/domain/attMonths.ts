/**
 * Attendance records are kept per month (of the period's From date) so a new
 * month can copy the office and staff names. Attendance itself is never copied.
 * Total CL carries forward as "previous CL" within the same calendar year.
 */
import { asRecord } from "./common";
import { dateRange, normalizeAtt, summarizeStaff, type AttState, type AttStaff } from "./attendance";

export type AttMonths = Record<string, AttState>;

export const attMonthKey = (fromDate: string) => (/^\d{4}-\d{2}-\d{2}$/.test(fromDate) ? fromDate.slice(0, 7) : "");

export const hasNames = (staff: AttStaff[]) => staff.some((s) => s.naam.trim() !== "");

export function previousAttRecord(months: AttMonths, key: string): { key: string; record: AttState } | null {
  const k = Object.keys(months).filter((m) => m < key && hasNames(months[m].staff)).sort().pop();
  return k ? { key: k, record: months[k] } : null;
}

/** Office and staff to use for month `key`, copied from an earlier record. */
export function copyFromMonth(prev: { key: string; record: AttState }, key: string): { office: string; staff: AttStaff[] } {
  const { record } = prev;
  const range = dateRange(record.fromDate, record.toDate);
  const dates = range.ok ? range.dates : [];
  const sameYear = prev.key.slice(0, 4) === key.slice(0, 4);
  const staff = record.staff.flatMap((s, i) =>
    s.naam.trim() ? [{ naam: s.naam, pad: s.pad, prevCL: sameYear ? summarizeStaff(record, i, dates).clTotal : 0 }] : []);
  return { office: record.office, staff };
}

export function normalizeAttMonths(raw: unknown): AttMonths {
  const out: AttMonths = {};
  for (const [k, v] of Object.entries(asRecord(raw))) {
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(k)) out[k] = normalizeAtt(v);
  }
  return out;
}
