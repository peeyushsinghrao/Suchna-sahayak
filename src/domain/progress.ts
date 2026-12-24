/** Small pure helpers for the home page and workspace progress indicators. */
import { dateRange, type AttState } from "./attendance";
import type { PlpState } from "./plp";
import type { YogaState } from "./yoga";

export function greeting(hour: number): string {
  if (hour >= 4 && hour < 12) return "सुप्रभात";
  if (hour >= 12 && hour < 17) return "नमस्ते";
  if (hour >= 17 && hour < 22) return "शुभ संध्या";
  return "नमस्कार";
}

/** "अभी" · "3 मिनट पहले" · "2 घंटे पहले" · "कल" · "5 दिन पहले" · date. */
export function relativeTime(then: number, now: number = Date.now()): string {
  const s = Math.max(0, Math.round((now - then) / 1000));
  if (s < 45) return "अभी";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} मिनट पहले`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} घंटे पहले`;
  const d = Math.round(h / 24);
  if (d === 1) return "कल";
  if (d < 7) return `${d} दिन पहले`;
  return new Intl.DateTimeFormat("hi-IN", { day: "numeric", month: "short" }).format(new Date(then));
}

const pct = (done: number, total: number) => (total ? Math.round((done / total) * 100) : 0);

/** How complete a report is, 0–100, from the fields that matter for submission. */
export function plpProgress(s: PlpState): number {
  const checks = [
    !!s.ahwcName.trim(), !!s.jila.trim(),
    ...s.rows.map((r) => r.lakshya !== "" && r.prapti !== ""),
    s.karmachari.length > 0 && s.karmachari.every((k) => !!k.pad && !!k.naam.trim()),
  ];
  return pct(checks.filter(Boolean).length, checks.length);
}

export function attProgress(s: AttState): number {
  const checks = [!!s.office.trim(), dateRange(s.fromDate, s.toDate).ok, s.staff.length > 0 && s.staff.every((x) => !!x.naam.trim())];
  return pct(checks.filter(Boolean).length, checks.length);
}

export function yogaProgress(s: YogaState): number {
  const checks = [!!s.centerName.trim(), !!s.date, ...s.rows.map((r) => !!r.naam.trim() && (parseFloat(String(r.janHours)) || 0) > 0)];
  return pct(checks.filter(Boolean).length, checks.length);
}
