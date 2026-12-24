import { STORAGE_KEYS, readJson, writeJson, type ModuleId } from "./local";
import { asRecord, asString } from "@/domain/common";

export const HISTORY_LIMIT = 20;

/** Shape is unchanged from v1; `snapshot` is the JSON-encoded module state. */
export interface HistoryEntry {
  id: string;
  type: ModuleId;
  title: string;
  subtitle: string;
  period: string;
  generatedAt: string;
  snapshot: string;
}

const TYPES: readonly string[] = ["plp", "att", "yog"];

export function loadHistory(): HistoryEntry[] {
  const raw = readJson(STORAGE_KEYS.history);
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((e) => {
    const o = asRecord(e);
    const type = asString(o.type);
    const snapshot = asString(o.snapshot);
    if (!TYPES.includes(type) || !snapshot) return [];
    return [{
      id: asString(o.id) || String(Math.random()),
      type: type as ModuleId,
      title: asString(o.title),
      subtitle: asString(o.subtitle),
      period: asString(o.period),
      generatedAt: asString(o.generatedAt),
      snapshot,
    }];
  });
}

export function addHistory(entry: Omit<HistoryEntry, "id" | "generatedAt">): HistoryEntry[] {
  const full: HistoryEntry = { ...entry, id: Date.now().toString(36), generatedAt: new Date().toISOString() };
  const next = [full, ...loadHistory()].slice(0, HISTORY_LIMIT);
  writeJson(STORAGE_KEYS.history, next);
  return next;
}

export function deleteHistory(id: string): HistoryEntry[] {
  const next = loadHistory().filter((e) => e.id !== id);
  writeJson(STORAGE_KEYS.history, next);
  return next;
}

export function parseSnapshot(entry: HistoryEntry): unknown {
  try {
    return JSON.parse(entry.snapshot);
  } catch {
    return null;
  }
}
