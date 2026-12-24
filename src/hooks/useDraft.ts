import { useCallback, useEffect, useRef, useState } from "react";
import { DRAFT_KEY, DRAFT_META_KEY, readJson, removeKey, writeJson, type ModuleId } from "@/storage/local";

/**
 * Module state that auto-saves to localStorage.
 *
 * Preserved v1 behaviour: after a PDF has been downloaded (and saved to history),
 * leaving the module clears its draft so the next report starts empty. Editing
 * again after the export cancels that, so later changes are never lost.
 */
export function useDraft<T>(module: ModuleId, normalize: (raw: unknown) => T, create: () => T) {
  const key = DRAFT_KEY[module];
  const [restored] = useState(() => readJson(key) !== null);
  const [state, setStateRaw] = useState<T>(() => {
    const raw = readJson(key);
    return raw === null ? create() : normalize(raw);
  });
  const latest = useRef(state);
  const exported = useRef(false);
  const dirty = useRef(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const flush = useCallback(() => {
    if (!dirty.current) return;
    dirty.current = false;
    const ok = writeJson(key, latest.current);
    setSaveFailed(!ok);
    if (ok) {
      const meta = (readJson(DRAFT_META_KEY) ?? {}) as Record<string, number>;
      writeJson(DRAFT_META_KEY, { ...meta, [module]: Date.now() });
      window.dispatchEvent(new CustomEvent("ss:draft-saved", { detail: module }));
    }
  }, [key, module]);

  const setState = useCallback((update: T | ((prev: T) => T)) => {
    setStateRaw((prev) => {
      const next = typeof update === "function" ? (update as (p: T) => T)(prev) : update;
      latest.current = next;
      return next;
    });
    dirty.current = true;
    exported.current = false;
  }, []);

  // Debounced save.
  useEffect(() => {
    if (!dirty.current) return;
    const t = setTimeout(flush, 400);
    return () => clearTimeout(t);
  }, [state, flush]);

  // Save on tab hide / close, and on leaving the module.
  useEffect(() => {
    const onHide = () => flush();
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onHide);
      if (exported.current) removeKey(key);
      else flush();
    };
  }, [flush, key]);

  const markExported = useCallback(() => { flush(); exported.current = true; }, [flush]);
  const reset = useCallback(() => {
    const fresh = create();
    latest.current = fresh;
    setStateRaw(fresh);
    dirty.current = false;
    removeKey(key);
  }, [create, key]);

  return { state, setState, restored, saveFailed, markExported, reset };
}
