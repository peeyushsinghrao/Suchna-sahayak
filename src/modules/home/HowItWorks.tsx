import { useEffect, useRef } from "react";
import { Download, PenLine, ScanEye } from "lucide-react";

const STEPS = [
  { Icon: PenLine, title: "भरें", text: "AHWC, माह और आँकड़े भरें। पिछले माह के कर्मचारी विवरण पहले से भरे मिलते हैं।" },
  { Icon: ScanEye, title: "जाँचें", text: "हर अंक के साथ प्रीव्यू में असली A4 पेज बदलता है। गलती हो तो वहीं बताया जाता है।" },
  { Icon: Download, title: "डाउनलोड करें", text: "PDF, प्रिंट या Excel। PDF में टेक्स्ट खोजा और कॉपी किया जा सकता है।" },
];

/**
 * A scroll-told explanation: as the section scrolls, a miniature form fills in,
 * the page beside it updates and a PDF drops into the tray. GSAP + ScrollTrigger
 * are loaded only when this section mounts; reduced motion shows the final frame.
 */
export function HowItWorks() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) { el?.classList.add("how--static"); return; }
    let revert = () => {};
    let cancelled = false;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const ctx = gsap.context(() => {
        const mm = gsap.matchMedia();
        mm.add("(min-width: 900px)", () => {
          const tl = gsap.timeline({
            defaults: { ease: "power2.out" },
            scrollTrigger: { trigger: el, start: "top top", end: "+=1400", pin: ".how__pin", scrub: 0.6 },
          });
          tl.to(".how__step", { opacity: 0.35, duration: 0.01 }, 0)
            .to(".how__step:nth-child(1)", { opacity: 1, duration: 0.2 }, 0)
            .fromTo(".how__field i", { scaleX: 0 }, { scaleX: 1, stagger: 0.12, duration: 0.5 }, 0.05)
            .to(".how__step:nth-child(1)", { opacity: 0.35 }, 1)
            .to(".how__step:nth-child(2)", { opacity: 1 }, 1)
            .fromTo(".how__row", { opacity: 0, x: -10 }, { opacity: 1, x: 0, stagger: 0.1, duration: 0.4 }, 1)
            .fromTo(".how__total", { opacity: 0 }, { opacity: 1, duration: 0.2 }, 1.6)
            .to(".how__step:nth-child(2)", { opacity: 0.35 }, 2)
            .to(".how__step:nth-child(3)", { opacity: 1 }, 2)
            .fromTo(".how__file", { y: 0, opacity: 0, scale: 0.6, rotate: -8 }, { opacity: 1, scale: 1, rotate: 0, duration: 0.3 }, 2)
            .to(".how__file", { y: 150, x: 40, scale: 0.6, duration: 0.6, ease: "power2.in" }, 2.35)
            .fromTo(".how__tray", { scale: 1 }, { scale: 1.08, duration: 0.12, yoyo: true, repeat: 1 }, 2.95);
        });
        mm.add("(max-width: 899px)", () => {
          gsap.utils.toArray<HTMLElement>(".how__step").forEach((step) => {
            gsap.from(step, { opacity: 0, y: 24, duration: 0.6, scrollTrigger: { trigger: step, start: "top 85%" } });
          });
          el.classList.add("how--static");
        });
        // Gentle parallax of the hero lattice window.
        gsap.to(".hero__window", { yPercent: -6, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
      }, el.ownerDocument.body);
      revert = () => ctx.revert();
    });
    return () => { cancelled = true; revert(); };
  }, []);

  return (
    <section className="how" ref={root} aria-labelledby="how-title">
      <div className="how__pin">
        <div className="how__copy">
          <h2 id="how-title" className="how__title">तीन कदम में पूरी रिपोर्ट</h2>
          <ol className="how__steps">
            {STEPS.map(({ Icon, title, text }) => (
              <li key={title} className="how__step">
                <span className="how__icon"><Icon aria-hidden /></span>
                <span><b>{title}</b><span>{text}</span></span>
              </li>
            ))}
          </ol>
        </div>
        <div className="how__stage" aria-hidden="true">
          <div className="how__form">
            {[70, 45, 85, 60].map((w, i) => <div key={i} className="how__field"><span /><i style={{ width: `${w}%` }} /></div>)}
          </div>
          <div className="how__page">
            <b>मासिक प्रदर्शन रिपोर्ट</b>
            {[["ओपीडी", "₹500"], ["प्रकृति परीक्षण", "₹500"], ["वितरित ब्रोशर", "₹375"], ["बैठकों का आयोजन", "₹200"]].map(([a, b]) => (
              <div key={a} className="how__row"><span>{a}</span><span>{b}</span></div>
            ))}
            <div className="how__total"><span>कुल</span><span>₹1,575</span></div>
          </div>
          <div className="how__file">PDF</div>
          <div className="how__tray"><Download /></div>
        </div>
      </div>
    </section>
  );
}
