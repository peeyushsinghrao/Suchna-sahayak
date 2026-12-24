/** Builds a download-safe file name while keeping Hindi text readable. */
export function safeFileName(parts: (string | number | undefined)[], ext: "pdf" | "xlsx"): string {
  const base = parts
    .filter((p) => p !== undefined && String(p).trim() !== "")
    .map((p) => String(p).trim().replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "").replace(/\s+/g, "_"))
    .join("_")
    .slice(0, 120);
  return `${base || "report"}.${ext}`;
}
