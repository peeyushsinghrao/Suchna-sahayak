import { m, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { MouseEvent, ReactNode } from "react";

/**
 * A link that tilts gently toward the pointer (fine pointers only, spring
 * smoothed) and enters with the home page's staggered rise.
 */
export function TiltLink({ href, className, index, children, onActivate }: {
  href: string; className: string; index: number; children: ReactNode; onActivate?: (el: HTMLAnchorElement) => void;
}) {
  const reduce = useReducedMotion();
  const px = useMotionValue(0.5), py = useMotionValue(0.5);
  const rx = useSpring(useTransform(py, [0, 1], [5, -5]), { stiffness: 160, damping: 18 });
  const ry = useSpring(useTransform(px, [0, 1], [-6, 6]), { stiffness: 160, damping: 18 });
  const fine = typeof matchMedia !== "undefined" && matchMedia("(hover: hover) and (pointer: fine)").matches;
  const onMove = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!fine || reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const reset = () => { px.set(0.5); py.set(0.5); };
  const delays = [0, 0.07, 0.12];
  return (
    <m.a href={href} className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      initial={{ opacity: 0, y: 28, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: 0.25 + (delays[index] ?? index * 0.06), type: "spring", duration: 0.7, bounce: 0.18 } }}
      whileTap={{ scale: 0.98 }}
      onMouseMove={onMove} onMouseLeave={reset}
      onClick={(e) => onActivate?.(e.currentTarget)}>
      {children}
    </m.a>
  );
}
