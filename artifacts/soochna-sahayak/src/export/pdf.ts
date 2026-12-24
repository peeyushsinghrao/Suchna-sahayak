/**
 * Image-based PDF export: the on-screen document (rendered at its true A4 pixel
 * size) is captured with html2canvas and placed on an A4 page with jsPDF.
 * This is what renders Devanagari reliably without embedding font files in the
 * PDF; the trade-off is that text in the PDF is not selectable.
 *
 * The libraries are loaded on first use, so they do not slow down app start-up.
 */
import { downloadBlob } from "./download";

export type Orientation = "portrait" | "landscape";

export async function exportElementToPdf(
  element: HTMLElement,
  { orientation, fileName }: { orientation: Orientation; fileName: string },
): Promise<void> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
  await document.fonts.ready;
  // Two frames so layout settles after fonts are applied.
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const width = element.offsetWidth;
  const height = element.scrollHeight;
  const canvas = await html2canvas(element, {
    scale: orientation === "landscape" ? 2.5 : 2,
    useCORS: true,
    logging: false,
    backgroundColor: "#ffffff",
    width,
    height,
    windowWidth: width,
    windowHeight: height,
    scrollX: 0,
    scrollY: 0,
  });

  const pdf = new jsPDF({ orientation, unit: "mm", format: "a4", compress: true });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  // v1 layout: portrait pages keep a 5 mm margin; landscape fills the page.
  const margin = orientation === "portrait" ? 5 : 0;
  const aspect = canvas.width / canvas.height;
  let w = pageW - margin * 2;
  let h = w / aspect;
  if (h > pageH - margin * 2) { h = pageH - margin * 2; w = h * aspect; }
  const x = (pageW - w) / 2;
  const y = orientation === "portrait" ? margin : (pageH - h) / 2;
  pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", x, y, w, h);
  downloadBlob(pdf.output("blob"), fileName);
}
