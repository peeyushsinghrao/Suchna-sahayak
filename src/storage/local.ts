/**
 * All persistence is browser localStorage on the user's device. Nothing is sent
 * to a server. Keys are unchanged from v1 so existing drafts and history load.
 */
export const STORAGE_KEYS = {
  plpDraft: "plp_draft",
  attDraft: "att_draft",
  yogDraft: "yog_draft",
  history: "ss_report_history",
  /** PLP records per month: { "YYYY-MM": PlpState } (added in v3). */
  plpMonths: "plp_months",
  /** Attendance records per month: { "YYYY-MM": AttState } (added in v4). */
  attMonths: "att_months",
} as const;

export type ModuleId = "plp" | "att" | "yog";
export const DRAFT_KEY: Record<ModuleId, string> = {
  plp: STORAGE_KEYS.plpDraft,
  att: STORAGE_KEYS.attDraft,
  yog: STORAGE_KEYS.yogDraft,
};

/** Last-saved time per module draft: { plp: epochMs, ... } (v3.1). */
export const DRAFT_META_KEY = "ss_draft_meta";

export function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Returns false when storage is unavailable or full (e.g. private mode, quota). */
export function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* storage unavailable — nothing to remove */
  }
}
