/**
 * PDF-success celebration: a burst of marigold/haldi petals from the button.
 * Loaded on demand; skipped entirely under prefers-reduced-motion.
 */
export async function petalBurst(origin: HTMLElement | null) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { default: confetti } = await import("canvas-confetti");
  const r = origin?.getBoundingClientRect();
  const x = r ? (r.left + r.width / 2) / innerWidth : 0.5;
  const y = r ? (r.top + r.height / 2) / innerHeight : 0.3;
  const petal = confetti.shapeFromPath({ path: "M6 0C9 3 10 7 6 12 2 7 3 3 6 0z" });
  const base = { origin: { x, y }, shapes: [petal, "circle" as const], colors: ["#D9A21B", "#F28C28", "#E8B931", "#A02C24", "#1F3470"], scalar: 1.1, ticks: 220, disableForReducedMotion: true, zIndex: 90 };
  confetti({ ...base, particleCount: 70, spread: 70, startVelocity: 38, angle: 100 });
  setTimeout(() => confetti({ ...base, particleCount: 50, spread: 110, startVelocity: 28, angle: 80, gravity: 0.8 }), 120);
}
