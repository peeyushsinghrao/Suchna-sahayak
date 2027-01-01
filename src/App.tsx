import { Suspense, lazy, useEffect, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { ArrowUp, Download, Keyboard, Volume2, VolumeX } from "lucide-react";
import { useHashRoute, type Route } from "@/hooks/useHashRoute";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";
import { ToastProvider } from "@/components/Toast";
import { ConfirmProvider } from "@/components/ConfirmDialog";
import { MotionProvider } from "@/components/Motion";
import { ShortcutsDialog } from "@/components/ShortcutsDialog";
import { FeedbackProvider, useFeedback } from "@/feedback/useFeedback";
import { ConsentBar } from "@/analytics/ConsentBar";
import { analyticsConfigured, trackPage } from "@/analytics/ga";
import { HomePage } from "@/modules/home/HomePage";
// Report pages load as separate chunks (all are precached for offline use).
const PlpPage = lazy(() => import("@/modules/plp/PlpPage").then((m) => ({ default: m.PlpPage })));
const AttendancePage = lazy(() => import("@/modules/attendance/AttendancePage").then((m) => ({ default: m.AttendancePage })));
const YogaPage = lazy(() => import("@/modules/yoga/YogaPage").then((m) => ({ default: m.YogaPage })));

const NAV: { route: Route; label: string; className?: string }[] = [
  { route: "home", label: "मुख्य पृष्ठ", className: "nav__home" },
  { route: "plp", label: "PLP रिपोर्ट" },
  { route: "att", label: "उपस्थिति पत्रक" },
  { route: "yog", label: "योग प्रशिक्षक" },
];
const TITLES: Record<Route, string> = {
  home: "सूचना सहायक",
  plp: "PLP रिपोर्ट",
  att: "उपस्थिति पत्रक",
  yog: "योग प्रशिक्षक मानदेय",
};

export default function App() {
  return (
    <MotionProvider>
      <FeedbackProvider>
        <ToastProvider>
          <ConfirmProvider>
            <Shell />
          </ConfirmProvider>
        </ToastProvider>
      </FeedbackProvider>
    </MotionProvider>
  );
}

function Shell() {
  const route = useHashRoute();
  const install = useInstallPrompt();
  const { soundOn, toggleSound } = useFeedback();
  const [scrolled, setScrolled] = useState(false);
  const [farDown, setFarDown] = useState(false);

  useEffect(() => {
    document.title = route === "home" ? "सूचना सहायक · Soochna Sahayak" : `${TITLES[route]} · सूचना सहायक`;
    window.scrollTo(0, 0);
    trackPage(route);
    // Move focus to the new page heading so screen-reader users hear the change.
    if (document.activeElement !== document.body) document.getElementById("page-title")?.focus({ preventScroll: true });
  }, [route]);

  // Warm the report chunks while idle so route transitions never show a loader.
  useEffect(() => {
    const warm = () => { void import("@/modules/plp/PlpPage"); void import("@/modules/attendance/AttendancePage"); void import("@/modules/yoga/YogaPage"); };
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(warm); else setTimeout(warm, 1500);
  }, []);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { setScrolled(scrollY > 24); setFarDown(scrollY > 900); });
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => { removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>
        मुख्य सामग्री पर जाएँ
      </a>
      <header className={`app-header ${scrolled ? "app-header--scrolled" : ""}`}>
        <div className="app-header__inner">
          <a className="brand" href="#">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" />
            <span>
              <span className="brand__name">सूचना सहायक</span>
              <span className="brand__sub">Soochna Sahayak</span>
            </span>
          </a>
          <nav className="nav" aria-label="मुख्य">
            {NAV.map((n) => (
              <a key={n.route} href={n.route === "home" ? "#" : `#${n.route}`} className={n.className}
                aria-current={route === n.route ? "page" : undefined}>
                {n.label}
                {route === n.route && <m.span layoutId="nav-underline" className="nav__underline" transition={{ type: "spring", duration: 0.45, bounce: 0.2 }} />}
              </a>
            ))}
          </nav>
          <div className="header-tools">
            <button type="button" className={`icon-btn sound-toggle ${soundOn ? "is-on" : ""}`} onClick={toggleSound}
              aria-pressed={soundOn} aria-label={soundOn ? "ध्वनि बंद करें" : "ध्वनि चालू करें"} data-tip={soundOn ? "ध्वनि चालू" : "ध्वनि बंद"}>
              {soundOn ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
            </button>
            <button type="button" className="icon-btn hide-touch" onClick={() => dispatchEvent(new Event("ss:shortcuts"))}
              aria-label="कीबोर्ड शॉर्टकट" data-tip="शॉर्टकट (?)">
              <Keyboard aria-hidden />
            </button>
            {install && (
              <button type="button" className="btn btn--secondary btn--sm" onClick={install}>
                <Download aria-hidden /> इंस्टॉल करें
              </button>
            )}
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} style={{ outline: "none" }}>
        <Suspense fallback={<div className="page page-loading" aria-busy="true"><span className="spinner" /> खुल रहा है…</div>}>
          {route === "plp" ? <PlpPage key="plp" /> : route === "att" ? <AttendancePage key="att" /> : route === "yog" ? <YogaPage key="yog" /> : <HomePage key="home" />}
        </Suspense>
      </main>
      <footer className="app-footer">
        <p className="credit" lang="en">
          <span className="credit__by">Conceptualised &amp; Developed by</span>
          <strong className="credit__name">Peeyush Singh Rao</strong>
          <span className="credit__post">Assistant Accounts Officer-II</span>
        </p>
        <p className="app-footer__note">दस्तावेज़ जमा करने से पहले सभी आँकड़े और गणना स्वयं जाँच लें।</p>
        {analyticsConfigured && (
          <button type="button" className="link-btn" onClick={() => dispatchEvent(new Event("ss:analytics"))}>आँकड़ों की अनुमति बदलें</button>
        )}
      </footer>
      <ShortcutsDialog />
      <ConsentBar />
      <AnimatePresence>
        {farDown && (
          <m.button key="top" type="button" className="to-top" aria-label="ऊपर जाएँ"
            initial={{ opacity: 0, y: 16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
            onClick={() => scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}>
            <ArrowUp aria-hidden />
          </m.button>
        )}
      </AnimatePresence>
    </>
  );
}
