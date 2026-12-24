import { LazyMotion, MotionConfig, type Transition } from "motion/react";

// Animation features load in their own chunk after first paint.
const loadFeatures = () => import("./motionFeatures").then((r) => r.default);
import type { ReactNode } from "react";

/** Shared motion vocabulary (mirrors the CSS tokens in app.css). */
export const ease = {
  out: [0.23, 1, 0.32, 1] as const,
  inOut: [0.77, 0, 0.175, 1] as const,
  drawer: [0.32, 0.72, 0, 1] as const,
};
export const spring: Transition = { type: "spring", duration: 0.45, bounce: 0.18 };

/**
 * Loads Motion's feature set once and makes every animation follow the user's
 * reduced-motion setting (transforms are skipped, opacity remains).
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.28, ease: ease.out }}>{children}</MotionConfig>
    </LazyMotion>
  );
}

/** Enter/exit for rows and cards in editable lists (height + opacity, no layout jump). */
export const listItem = {
  initial: { opacity: 0, height: 0, y: -6 },
  animate: { opacity: 1, height: "auto", y: 0, transition: { duration: 0.32, ease: ease.out } },
  exit: { opacity: 0, height: 0, y: -4, transition: { duration: 0.22, ease: ease.out } },
};
