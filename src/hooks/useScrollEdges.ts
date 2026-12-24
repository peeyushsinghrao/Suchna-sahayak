import { useEffect, useRef } from "react";

/**
 * Marks a horizontal scroller with data-edge="left right" while content is
 * hidden on that side, so CSS can fade the edge and hint that it scrolls.
 */
export function useScrollEdges<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const edges = [el.scrollLeft > 2 ? "left" : "", el.scrollLeft + el.clientWidth < el.scrollWidth - 2 ? "right" : ""].filter(Boolean).join(" ");
      if (edges) el.dataset.edge = edges; else delete el.dataset.edge;
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => { el.removeEventListener("scroll", update); ro.disconnect(); };
  }, []);
  return ref;
}
