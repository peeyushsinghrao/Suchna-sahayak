/**
 * PDF export. Each A4 page of the document is captured as an image (so Hindi
 * renders exactly as on screen) and gets an invisible text layer on top, so the
 * PDF text can be selected, searched and copied. Libraries and the embedded font
 * load on first use; jsPDF embeds only the glyphs actually used.
 */
import fontUrl from "@/assets/fonts/Mukta-Regular.ttf?url";
import { downloadBlob } from "./download";
import { collectText, type TextRun } from "./textLayer";
import type { Orientation } from "@/documents/PagedDocument";

export type { Orientation };

let fontData: Promise<string> | null = null;
function loadTextFont(): Promise<string> {
  fontData ??= fetch(fontUrl)
    .then((r) => { if (!r.ok) throw new Error(`Font ${r.status}`); return r.arrayBuffer(); })
    .then((buf) => {
      const bytes = new Uint8Array(buf);
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(bin);
    })
    .catch((e) => { fontData = null; throw e; });
  return fontData;
}

/** Make sure every document font is loaded before capturing. */
async function ensureDocumentFonts() {
  const sample = "कार्य प्रमाणित AHWC ₹0123";
  await Promise.all(
    ["Noto Serif Devanagari", "Noto Sans Devanagari"].flatMap((family) =>
      ["400", "600", "700"].map((w) => document.fonts.load(`${w} 16px "${family}"`, sample).catch(() => [])),
    ),
  );
  await document.fonts.ready;
}

const PX_TO_MM = 25.4 / 96;

type PdfDoc = InstanceType<typeof import("jspdf").jsPDF>;

function writeTextLayer(pdf: PdfDoc, runs: TextRun[]) {
  for (const r of runs) {
    pdf.setFontSize(r.size * 0.75); // px → pt
    if (r.angle === 0) {
      const natural = pdf.getTextWidth(r.text);
      const target = r.w * PX_TO_MM;
      const horizontalScale = natural > 0 ? Math.min(5, Math.max(0.2, target / natural)) : 1;
      pdf.text(r.text, r.x * PX_TO_MM, (r.y + r.h * 0.78) * PX_TO_MM, { renderingMode: "invisible", horizontalScale });
    } else if (r.angle === 90) {
      pdf.text(r.text, (r.x + r.w * 0.78) * PX_TO_MM, (r.y + r.h) * PX_TO_MM, { renderingMode: "invisible", angle: 90 });
    } else {
      pdf.text(r.text, (r.x + r.w * 0.22) * PX_TO_MM, r.y * PX_TO_MM, { renderingMode: "invisible", angle: -90 });
    }
  }
}

export async function exportPagesToPdf(
  pages: HTMLElement[],
  { orientation, fileName, title, onProgress }: {
    orientation: Orientation; fileName: string; title: string;
    /** Called after each page is captured, with a small thumbnail of it. */
    onProgress?: (done: number, total: number, thumbnail: string) => void;
  },
): Promise<void> {
  if (!pages.length) throw new Error("No pages to export");
  const [{ default: html2canvas }, { jsPDF }, font] = await Promise.all([import("html2canvas"), import("jspdf"), loadTextFont()]);
  await ensureDocumentFonts();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const pdf = new jsPDF({ orientation, unit: "mm", format: "a4", compress: true });
  pdf.addFileToVFS("Mukta-Regular.ttf", font);
  pdf.addFont("Mukta-Regular.ttf", "Mukta", "normal");
  pdf.setFont("Mukta", "normal");
  pdf.setProperties({ title, subject: title, creator: "Soochna Sahayak", keywords: "AHWC" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  for (let i = 0; i < pages.length; i++) {
    const el = pages[i];
    const runs = collectText(el);
    const canvas = await html2canvas(el, {
      scale: 2.5,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
      width: el.offsetWidth,
      height: el.offsetHeight,
      windowWidth: el.offsetWidth,
      windowHeight: el.offsetHeight,
      scrollX: 0,
      scrollY: 0,
    });
    if (i > 0) pdf.addPage("a4", orientation);
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, pageW, pageH, undefined, "FAST");
    if (onProgress) {
      const thumb = document.createElement("canvas");
      thumb.width = 120;
      thumb.height = Math.round((120 * canvas.height) / canvas.width);
      thumb.getContext("2d")?.drawImage(canvas, 0, 0, thumb.width, thumb.height);
      onProgress(i + 1, pages.length, thumb.toDataURL("image/jpeg", 0.7));
    }
    canvas.width = canvas.height = 0; // free memory early on phones
    writeTextLayer(pdf, runs);
  }
  downloadBlob(pdf.output("blob"), fileName);
}
