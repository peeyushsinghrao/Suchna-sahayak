import { useEffect } from "react";
import { Download } from "lucide-react";
import { useHashRoute, type Route } from "@/hooks/useHashRoute";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";
import { ToastProvider } from "@/components/Toast";
import { ConfirmProvider } from "@/components/ConfirmDialog";
import { HomePage } from "@/modules/home/HomePage";
import { PlpPage } from "@/modules/plp/PlpPage";
import { AttendancePage } from "@/modules/attendance/AttendancePage";
import { YogaPage } from "@/modules/yoga/YogaPage";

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
  const route = useHashRoute();
  const install = useInstallPrompt();

  useEffect(() => {
    document.title = route === "home" ? "सूचना सहायक · Soochna Sahayak" : `${TITLES[route]} · सूचना सहायक`;
    window.scrollTo(0, 0);
    // Move focus to the new page heading so screen-reader users hear the change.
    if (document.activeElement !== document.body) document.getElementById("page-title")?.focus({ preventScroll: true });
  }, [route]);

  return (
    <ToastProvider>
      <ConfirmProvider>
        <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>
          मुख्य सामग्री पर जाएँ
        </a>
        <header className="app-header">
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
                  aria-current={route === n.route ? "page" : undefined}>{n.label}</a>
              ))}
            </nav>
            {install && (
              <button type="button" className="btn btn--secondary btn--sm" onClick={install}>
                <Download aria-hidden /> इंस्टॉल करें
              </button>
            )}
          </div>
        </header>
        <main id="main" tabIndex={-1} style={{ outline: "none" }}>
          {route === "plp" ? <PlpPage key="plp" /> : route === "att" ? <AttendancePage key="att" /> : route === "yog" ? <YogaPage key="yog" /> : <HomePage key="home" />}
        </main>
        <footer className="app-footer">
          <p>An initiative by Peeyush Singh Rao, Assistant Accounts Officer Grade II</p>
          <p>स्वतंत्र पहल — दस्तावेज़ जमा करने से पहले सभी आँकड़े और गणना स्वयं जाँच लें।</p>
        </footer>
      </ConfirmProvider>
    </ToastProvider>
  );
}
