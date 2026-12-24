import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Expand, Minus, Plus, Shrink } from "lucide-react";
import { PAGE_SIZE, type Orientation } from "@/documents/PagedDocument";

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5];
const GAP = 20;

/**
 * Shows the A4 pages of a document, scaled to fit the available width by
 * default, with zoom, page jump and a full-screen mode for small screens.
 */
export function DocViewer({ orientation, pages, pageCount, label }: {
  orientation: Orientation; pages: ReactNode; pageCount: number; label: string;
}) {
  const { width, height } = PAGE_SIZE[orientation];
  const scrollRef = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState<number>(width);
  const [zoom, setZoom] = useState<number | "fit">("fit");
  const [full, setFull] = useState(false);
  const [current, setCurrent] = useState(1);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => setAvail(el.clientWidth - 32);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [full]);

  const fit = Math.max(0.2, Math.min(1, avail / width));
  const scale = zoom === "fit" ? fit : zoom;
  const levels = [...new Set([...ZOOMS, Number(fit.toFixed(3))])].sort((a, b) => a - b);
  const step = (dir: 1 | -1) => {
    const i = levels.reduce((best, z, k) => (Math.abs(z - scale) < Math.abs(levels[best] - scale) ? k : best), 0);
    const next = levels[Math.min(levels.length - 1, Math.max(0, i + dir))];
    setZoom(Math.abs(next - fit) < 0.002 ? "fit" : next);
  };

  // Track which page is in view for the page indicator.
  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const n = Math.floor((el.scrollTop + el.clientHeight / 3) / (height * scale + GAP)) + 1;
    setCurrent(Math.min(pageCount, Math.max(1, n)));
  }, [height, scale, pageCount]);

  const goTo = (n: number) => {
    scrollRef.current?.scrollTo({ top: (n - 1) * (height * scale + GAP), behavior: "smooth" });
  };

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFull(false); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [full]);

  return (
    <div className={`viewer ${full ? "viewer--full" : ""}`} role="region" aria-label={label}>
      <div className="viewer__bar">
        <span className="viewer__count num" aria-live="polite">
          {pageCount > 1 ? <>पृष्ठ {current} / {pageCount}</> : "1 पृष्ठ"}
        </span>
        {pageCount > 1 && (
          <div className="viewer__pages" role="group" aria-label="पृष्ठ पर जाएँ">
            {Array.from({ length: pageCount }, (_, i) => (
              <button key={i} type="button" aria-current={current === i + 1 ? "page" : undefined}
                onClick={() => goTo(i + 1)} aria-label={`पृष्ठ ${i + 1}`}>{i + 1}</button>
            ))}
          </div>
        )}
        <div className="viewer__zoom" role="group" aria-label="ज़ूम">
          <button type="button" onClick={() => step(-1)} aria-label="छोटा करें" disabled={scale <= levels[0] + 0.001}><Minus aria-hidden /></button>
          <button type="button" className="viewer__level num" onClick={() => setZoom("fit")} aria-label="चौड़ाई में फ़िट करें">
            {zoom === "fit" ? "फ़िट" : `${Math.round(scale * 100)}%`}
          </button>
          <button type="button" onClick={() => step(1)} aria-label="बड़ा करें" disabled={scale >= levels[levels.length - 1] - 0.001}><Plus aria-hidden /></button>
          <button type="button" onClick={() => setFull((f) => !f)} aria-label={full ? "पूर्ण स्क्रीन बंद करें" : "पूर्ण स्क्रीन"} aria-pressed={full}>
            {full ? <Shrink aria-hidden /> : <Expand aria-hidden />}
          </button>
        </div>
      </div>
      <div className="viewer__scroll" ref={scrollRef} onScroll={onScroll} tabIndex={0} aria-label="दस्तावेज़ पृष्ठ">
        <div className="viewer__stack" style={{ width: width * scale, height: pageCount * height * scale + (pageCount - 1) * GAP }}>
          <div className="viewer__pagesbox" style={{ transform: `scale(${scale})`, width, gap: GAP / scale }}>
            {pages}
          </div>
        </div>
      </div>
    </div>
  );
}
