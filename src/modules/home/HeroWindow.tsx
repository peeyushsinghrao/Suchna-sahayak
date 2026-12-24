import { useState, type MouseEvent } from "react";
import { m, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useFeedback } from "@/feedback/useFeedback";
import { HINDI_MONTHS } from "@/domain/common";

const ROWS: [number, string, string][] = [[78, "100%", "₹500"], [64, "95%", "₹500"], [86, "60%", "₹375"], [58, "40%", "₹200"], [72, "80%", "₹500"], [52, "35%", "₹175"], [80, "100%", "₹500"]];

/**
 * A jharokha (Rajasthani balcony window) framing a miniature PLP page. On the
 * first visit of a session the frame draws, the page rises, rows fill in and a
 * "प्रमाणित" stamp presses down — one orchestrated moment, then it stays still.
 */
export function HeroWindow() {
  const [play] = useState(() => {
    try {
      if (sessionStorage.getItem("ss_hero_played")) return false;
      sessionStorage.setItem("ss_hero_played", "1");
    } catch { /* storage unavailable: just play */ }
    return true;
  });
  const now = new Date();
  const reduce = useReducedMotion();
  const { cue } = useFeedback();
  const [press, setPress] = useState(0);
  // The miniature page leans toward the pointer (fine pointers only).
  const px = useMotionValue(0.5), py = useMotionValue(0.5);
  const rx = useSpring(useTransform(py, [0, 1], [4, -4]), { stiffness: 120, damping: 16 });
  const ry = useSpring(useTransform(px, [0, 1], [-4, 4]), { stiffness: 120, damping: 16 });
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduce || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width); py.set((e.clientY - r.top) / r.height);
  };
  return (
    <div className={`hero__window ${play ? "hero--play" : ""}`} onMouseMove={onMove} onMouseLeave={() => { px.set(0.5); py.set(0.5); }}>
      <svg className="jharokha" aria-hidden="true" viewBox="0 0 500 600" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="jaali" width="22" height="22" patternUnits="userSpaceOnUse">
            <path d="M11 1 21 11 11 21 1 11z M11 6 16 11 11 16 6 11z" fill="none" stroke="#1f3470" strokeOpacity=".22" strokeWidth="1" />
          </pattern>
        </defs>
        {/* finial */}
        <path className="jharokha__draw" d="M250 4c10 10 12 20 0 32-12-12-10-22 0-32z" fill="#d9a21b" stroke="#1f3470" strokeWidth="2" />
        {/* outer frame with a cusped (multifoil) arch */}
        <path className="jharokha__frame jharokha__draw"
          d="M24 596V262c0-40 14-72 38-98 10-24 30-42 54-52 18-24 46-40 76-44 18-16 38-24 58-26 20 2 40 10 58 26 30 4 58 20 76 44 24 10 44 28 54 52 24 26 38 58 38 98v334z" />
        {/* inner arch: lattice in the crown, light below */}
        <path className="jharokha__inner"
          d="M66 596V272c0-34 12-60 32-80 10-20 26-34 46-42 16-20 40-32 64-34 14-12 28-18 42-19 14 1 28 7 42 19 24 2 48 14 64 34 20 8 36 22 46 42 20 20 32 46 32 80v324z" />
        <path className="jharokha__lattice" d="M66 300V272c0-34 12-60 32-80 10-20 26-34 46-42 16-20 40-32 64-34 14-12 28-18 42-19 14 1 28 7 42 19 24 2 48 14 64 34 20 8 36 22 46 42 20 20 32 46 32 80v28z" />
        <path className="jharokha__trim"
          d="M84 300c0-30 10-52 28-70 9-18 24-30 42-37 15-17 36-28 58-30 13-10 26-15 38-16 12 1 25 6 38 16 22 2 43 13 58 30 18 7 33 19 42 37 18 18 28 40 28 70" />
        {/* sill */}
        <rect x="8" y="572" width="484" height="24" rx="4" fill="#1f3470" />
        <rect x="8" y="572" width="484" height="5" fill="#d9a21b" />
      </svg>

      <m.div className="mini" aria-hidden="true" style={{ rotateX: rx, rotateY: ry, transformPerspective: 800 }}>
        <div className="mini__head">
          <b>मासिक प्रदर्शन रिपोर्ट (PLP)</b>
          <span>AHWC, {HINDI_MONTHS[now.getMonth()]} {now.getFullYear()}</span>
        </div>
        {ROWS.map(([w, pct, amt], i) => (
          <div key={i} className="mini__row">
            <i style={{ width: `${w}%` }} />
            <em>{pct}</em>
            <strong>{amt}</strong>
          </div>
        ))}
        <div className="mini__total"><span>कुल</span><span>₹2,750</span></div>
      </m.div>
      <button type="button" key={press} className={`stamp ${press ? "stamp--again" : ""}`} aria-label="मुहर लगाएँ"
        onClick={() => { setPress((n) => n + 1); cue("stamp"); }}>
        प्रमाणित<small>AHWC</small>
      </button>
    </div>
  );
}
