/** Shared helpers for all report modules. Pure functions only — no DOM access. */

export const HINDI_MONTHS = [
  "जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून",
  "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर",
] as const;

const DAY_MS = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Today's date in the user's local time zone as `YYYY-MM-DD`. */
export function todayIso(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

/**
 * Parses `YYYY-MM-DD` into a UTC-midnight timestamp. Date arithmetic is done in
 * UTC so results never depend on the device's time zone.
 */
export function isoToUtc(iso: string): number | null {
  const m = ISO_DATE.exec(iso);
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return utcToIso(t) === iso ? t : null; // rejects 2026-02-31 etc.
}

export function utcToIso(t: number): string {
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

export function addDays(iso: string, days: number): string {
  const t = isoToUtc(iso);
  return t === null ? iso : utcToIso(t + days * DAY_MS);
}

/** Whole days from `a` to `b` (positive when b is later). */
export function daysBetween(a: string, b: string): number | null {
  const ta = isoToUtc(a), tb = isoToUtc(b);
  return ta === null || tb === null ? null : Math.round((tb - ta) / DAY_MS);
}

/** `YYYY-MM-DD` → `DD/MM/YYYY` (the format used on the printed documents). */
export function formatIsoDate(iso: string): string {
  const m = ISO_DATE.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
/** Indian digit grouping, e.g. 125000 → "1,25,000". */
export function formatNumber(n: number): string {
  return inr.format(n);
}
export function formatRupees(n: number): string {
  return `₹${formatNumber(n)}`;
}

/** Keeps digits and at most one decimal point — used for numeric text inputs. */
export function sanitizeDecimal(value: string): string {
  const cleaned = value.replace(/[^\d.]/g, "");
  const dot = cleaned.indexOf(".");
  return dot === -1 ? cleaned : cleaned.slice(0, dot + 1) + cleaned.slice(dot + 1).replace(/\./g, "");
}

export function sanitizeDigits(value: string, maxLength?: number): string {
  const d = value.replace(/\D/g, "");
  return maxLength ? d.slice(0, maxLength) : d;
}

/* ---- Bank / contact validators (unchanged from v1) ---- */
/**
 * Keeps typing inside the IFSC pattern: 4 letters, then "0", then 6 letters or
 * digits. Characters that don't fit their position are dropped and reported.
 */
export function maskIfsc(raw: string): { value: string; rejected: boolean } {
  let value = "";
  let rejected = false;
  for (const c of raw.toUpperCase()) {
    if (/\s/.test(c)) continue;
    const i = value.length;
    const ch = i === 4 && c === "O" ? "0" : c;
    const ok = i < 4 ? /[A-Z]/.test(ch) : i === 4 ? ch === "0" : i < 11 && /[A-Z0-9]/.test(ch);
    if (ok) value += ch; else rejected = true;
  }
  return { value, rejected };
}
export const isValidIfsc = (v: string) => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v.toUpperCase());
export const isValidMobile = (v: string) => /^\d{10}$/.test(v);
export const isValidAccount = (v: string) => /^\d{9,}$/.test(v);

/* ---- Defensive coercion for data read back from localStorage ---- */
export function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : typeof v === "number" && Number.isFinite(v) ? String(v) : fallback;
}
export function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

/** A validation problem tied to the input that should receive focus. */
export interface FieldError {
  field: string;
  message: string;
}
