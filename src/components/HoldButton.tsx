import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Hold-to-confirm for destructive actions: a fill sweeps across while pressed
 * (pointer, Enter or Space) and the action fires when it completes. Releasing
 * early snaps back. Prevents slips without an extra dialog step.
 */
export function HoldButton({ onConfirm, children, duration = 1100, className = "" }: {
  onConfirm: () => void; children: ReactNode; duration?: number; className?: string;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | null>(null);
  const start = () => {
    if (timer.current) return;
    setHolding(true);
    timer.current = window.setTimeout(() => { timer.current = null; setHolding(false); onConfirm(); }, duration);
  };
  const stop = () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    setHolding(false);
  };
  useEffect(() => () => stop(), []);
  return (
    <button type="button" className={`btn hold ${holding ? "hold--active" : ""} ${className}`} style={{ ["--hold" as string]: `${duration}ms` }}
      onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); start(); } }}
      onKeyUp={(e) => { if (e.key === "Enter" || e.key === " ") stop(); }}
      onContextMenu={(e) => e.preventDefault()}>
      <span className="hold__fill" aria-hidden />
      <span className="hold__label">{children}</span>
    </button>
  );
}
