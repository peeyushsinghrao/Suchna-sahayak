/**
 * PLP records are kept per month. Starting a new month:
 * - Table 1 (targets/achievements) starts blank — nothing carries over.
 * - Table 2 staff details (name, post, bank, IFSC, mobile) are copied from the
 *   nearest earlier month that has them. Payments are never stored; they are
 *   always recalculated from the new month's figures.
 */
import { HINDI_MONTHS, asRecord } from "./common";
import { createPlpState, emptyPlpStaff, normalizePlp, type PlpStaff, type PlpState } from "./plp";

export type PlpMonths = Record<string, PlpState>;

/** "YYYY-MM" for a Hindi month name and year string; "" if invalid. */
export function monthKey(maah: string, varsh: string): string {
  const m = (HINDI_MONTHS as readonly string[]).indexOf(maah);
  return m === -1 || !/^\d{4}$/.test(varsh) ? "" : `${varsh}-${String(m + 1).padStart(2, "0")}`;
}

const STAFF_FIELDS: (keyof PlpStaff)[] = ["naam", "pad", "bank_khataa", "bank_naam", "ifsc", "mobile"];

export function hasStaffData(staff: PlpStaff[]): boolean {
  return staff.some((k) => STAFF_FIELDS.some((f) => k[f].trim() !== ""));
}

export function hasAnyData(s: PlpState): boolean {
  return hasStaffData(s.karmachari) || s.rows.some((r) => r.lakshya !== "" || r.prapti !== "");
}

/** A clean copy of the staff details, skipping completely empty rows. */
export function copyStaff(staff: PlpStaff[]): PlpStaff[] {
  const rows = staff.filter((k) => STAFF_FIELDS.some((f) => k[f].trim() !== "")).map((k) => ({ ...k }));
  return rows.length ? rows : [emptyPlpStaff()];
}

/** The nearest month before `key` whose record has staff details. */
export function previousRecord(months: PlpMonths, key: string): { key: string; record: PlpState } | null {
  const earlier = Object.keys(months).filter((k) => k < key && hasStaffData(months[k].karmachari)).sort();
  const k = earlier[earlier.length - 1];
  return k ? { key: k, record: months[k] } : null;
}

/** The record to show for a month: the saved one, or a new one carrying staff forward. */
export function recordForMonth(months: PlpMonths, current: PlpState, maah: string, varsh: string): PlpState {
  const key = monthKey(maah, varsh);
  const saved = key ? months[key] : undefined;
  if (saved) return { ...saved, maah, varsh };
  const prev = key ? previousRecord(months, key) : null;
  const blank = createPlpState();
  return {
    ...blank,
    ahwcName: current.ahwcName,
    jila: current.jila,
    maah,
    varsh,
    karmachari: prev ? copyStaff(prev.record.karmachari) : blank.karmachari,
  };
}

export function normalizeMonths(raw: unknown): PlpMonths {
  const out: PlpMonths = {};
  for (const [k, v] of Object.entries(asRecord(raw))) {
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(k)) out[k] = normalizePlp(v);
  }
  return out;
}

export function monthLabelFromKey(key: string): string {
  const [y, m] = key.split("-");
  return `${HINDI_MONTHS[Number(m) - 1] ?? ""} ${y}`;
}
