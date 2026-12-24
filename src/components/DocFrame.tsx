import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Shows a fixed-width A4 document scaled down to fit the available width,
 * reserving the correct height so surrounding layout does not jump.
 */
export function DocFrame({ width, label, children }: { width: number; label: string; children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState<number>();

  useLayoutEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const measure = () => {
      const s = Math.min(1, o.clientWidth / width);
      setScale(s);
      setHeight(Math.ceil(i.offsetHeight * s));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, [width]);

  return (
    <div className="doc-frame" role="region" aria-label={label}>
      <div ref={outer} style={{ height }}>
        <div
          ref={inner}
          className="doc-frame__scaler"
          style={{ width, transform: `scale(${scale})`, margin: scale === 1 ? "0 auto" : undefined }}
        >
          <div className="doc-frame__paper">{children}</div>
        </div>
      </div>
    </div>
  );
}
