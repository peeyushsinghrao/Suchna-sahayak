import { transliterate } from "@/domain/transliterate";

/**
 * Builds a download name that is plain ASCII, so it survives every browser,
 * upload portal, email client and WhatsApp forward. Hindi is transliterated:
 * ["PLP", "AHWC खजूरी बाजार", "मार्च", 2026] → "PLP_AHWC_Khajuri_Bajar_March_2026.pdf".
 */
export function safeFileName(parts: (string | number | undefined)[], ext: "pdf" | "xlsx"): string {
  const base = parts
    .filter((p) => p !== undefined && String(p).trim() !== "")
    .map((p) => transliterate(String(p).normalize("NFC"))
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9.-]+/g, "_")
      .replace(/^_+|_+$/g, ""))
    .filter(Boolean)
    .join("_")
    .replace(/_+/g, "_")
    .slice(0, 120)
    .replace(/[_.-]+$/, "");
  return `${base || "report"}.${ext}`;
}

/** `YYYY-MM-DD` → `DD-MM-YYYY` for file names. */
export const fileDate = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("-") : "");
