/**
 * Collects the visible text of a rendered document page with its position, so
 * the PDF can carry an invisible text layer over the page image. That layer is
 * what makes PDF text selectable, searchable and copyable, while the image keeps
 * Devanagari conjuncts exactly as the browser shaped them.
 */
export interface TextRun {
  text: string;
  /** Box relative to the page, in CSS px. */
  x: number; y: number; w: number; h: number;
  /** Font size in CSS px. */
  size: number;
  /** 0 = normal; 90 = reads bottom-to-top; -90 = reads top-to-bottom. */
  angle: 0 | 90 | -90;
}

export function collectText(page: HTMLElement): TextRun[] {
  const origin = page.getBoundingClientRect();
  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const runs: TextRun[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue ?? "";
    const el = node.parentElement;
    if (!el || !text.trim()) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden") continue;
    const size = parseFloat(cs.fontSize) || 12;

    // Rotated labels: CSS rotate(-90deg) reads bottom-to-top; vertical-lr top-to-bottom.
    const angle: TextRun["angle"] = el.closest(".att-rot") ? 90 : el.closest(".th-day") ? -90 : 0;
    if (angle !== 0) {
      range.selectNodeContents(node);
      const r = range.getBoundingClientRect();
      if (r.width && r.height) runs.push({ text: text.trim(), x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height, size, angle });
      continue;
    }
    for (const m of text.matchAll(/\S+/g)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const r = range.getClientRects()[0];
      if (!r || !r.width) continue;
      runs.push({ text: m[0], x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height, size, angle: 0 });
    }
  }
  return runs;
}
