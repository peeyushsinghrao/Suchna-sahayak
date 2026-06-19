import { useEffect } from "react";
import "./web-portal.css";

declare global {
  interface Window {
    showPanel?: (id: string) => void;
    showHomeScreen?: () => void;
    toggleSound?: () => void;
    showToast?: (msg: string, dur?: number) => void;
    soundFX?: { click:()=>void; success:()=>void; error:()=>void; toggle:()=>void; };
    _yogState?: Record<string, unknown>;
    _renderYogTable?: () => void;
    _renderYogDoc?: () => void;
    _initPLP?: (fromRestore?: boolean) => void;
    _initAtt?: (fromRestore?: boolean) => void;
    _saveReportToHistory?: (e: Record<string, unknown>) => void;
    _restoreHistory?: (id: string) => void;
    _deleteHistory?: (id: string) => void;
    html2pdf?: (...args: unknown[]) => unknown;
    jspdf?: unknown;
    html2canvas?: unknown;
    XLSX?: { utils: unknown; writeFile: unknown; utils_book_new?: () => unknown };
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  }
}

function loadScript(src: string, onload?: () => void) {
  if (document.querySelector(`script[src="${src}"]`)) { onload?.(); return; }
  const s = document.createElement("script");
  s.src = src; s.async = true;
  if (onload) s.onload = onload as EventListenerOrEventListenerObject;
  document.head.appendChild(s);
}

export default function App() {
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "light");
    document.documentElement.lang = "hi";

    // PWA Service Worker
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw.js").catch(() => {});
      });
    }

    // PWA install prompt
    let deferredPrompt: BeforeInstallPromptEvent | null = null;
    const installBtn = document.getElementById("pwa-install-btn");
    const onInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredPrompt = e as BeforeInstallPromptEvent;
      if (installBtn) installBtn.style.display = "flex";
    };
    const onAppInstalled = () => window.showToast?.("✅ Soochna Sahayak इंस्टॉल हो गया!");
    window.addEventListener("beforeinstallprompt", onInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    installBtn?.addEventListener("click", () => {
      deferredPrompt?.prompt();
      window.showToast?.("✅ ऐप इंस्टॉल हो रहा है...");
    });

    // Mobile hint
    if (window.innerWidth < 768 && !sessionStorage.getItem("btn_hint_shown")) {
      sessionStorage.setItem("btn_hint_shown", "1");
      setTimeout(() => window.showToast?.("👇 नीचे बटन उपलब्ध हैं", 2500), 800);
    }

    // Scroll glow
    const onScroll = () => document.body.classList.toggle("scrolled", window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });

    // CDN chain
    loadScript("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js", () => {
      loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js", () => {
        loadScript("https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js", () => {
          loadScript("https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js", () => {
            loadScript("/web-portal.js", () => {
              const h = window.location.hash;
              if (h === "#att") window.showPanel?.("staff-att-panel");
              else if (h === "#plp") window.showPanel?.("plp-panel");
              else if (h === "#yog") window.showPanel?.("yog-panel");
            });
          });
        });
      });
    });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("beforeinstallprompt", onInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  return (
    <>
      {/* ======= NAVBAR ======= */}
      <nav className="nav-bar no-print">
        <button className="nav-logo" style={{ background:"none", border:"none", cursor:"pointer" }}
          onClick={() => window.showHomeScreen?.()}>
          <span className="nav-dot"></span>
          <span className="nav-icon-wrap">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
          </span>
          <span className="nav-title">Soochna <span>Sahayak</span></span>
        </button>
        <div className="nav-right">
          <span className="nav-badge">Ayurveda Dept · Rajasthan</span>
          <button id="pwa-install-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            इंस्टॉल
          </button>
        </div>
      </nav>

      {/* ======= HOME SCREEN ======= */}
      <div id="home-screen" style={{ display:"flex" }}>

        {/* Hero */}
        <section className="hero-section">
          <div className="hero-eyebrow animate-rise-up">Government of Rajasthan · Ayurveda Dept</div>
          <h1 className="hero-title animate-rise-up delay-100">
            सूचना <span>सहायक</span>
          </h1>
          <p className="hero-sub animate-rise-up delay-150">
            AHWC स्टाफ के लिए स्मार्ट ऑफिस असिस्टेंट — PLP रिपोर्ट, उपस्थिति पत्रक और योग प्रशिक्षक भुगतान अब डिजिटल
          </p>
          <div className="hero-rule animate-rise-up delay-200"></div>
          <div className="hero-deco" aria-hidden="true">स</div>
        </section>

        {/* Stats */}
        <div className="stats-row animate-rise-up delay-250">
          <div className="stat-item">
            <span className="stat-dot"></span>
            <span className="stat-count">3</span>
            <span className="stat-label">Active Tools</span>
          </div>
          <div className="stat-item">
            <span className="stat-dot"></span>
            <span className="stat-count">A4</span>
            <span className="stat-label">PDF Export</span>
          </div>
          <div className="stat-item">
            <span className="stat-dot"></span>
            <span className="stat-count">Excel</span>
            <span className="stat-label">Export Support</span>
          </div>
        </div>

        {/* Card Grid */}
        <div className="card-grid animate-rise-up delay-300">

          {/* PLP Card */}
          <div className="card featured" data-target="plp-panel"
            onClick={() => { window.showPanel?.("plp-panel"); setTimeout(() => window._initPLP?.(), 150); }}>
            <div className="card-badge">
              <span className="badge badge-primary">सक्रिय</span>
            </div>
            <div className="card-icon-wrap">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
            </div>
            <div className="card-title">PLP Report</div>
            <div className="card-desc">AHWC मासिक प्रदर्शन आधारित प्रोत्साहन रिपोर्ट तैयार करें — सभी 10 सूचकों का स्वचालित गणना</div>
            <div className="card-cta">
              Generate Report
              <svg className="card-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </div>
          </div>

          {/* Staff Attendance Card */}
          <div className="card" data-target="staff-att-panel"
            onClick={() => { window.showPanel?.("staff-att-panel"); setTimeout(() => window._initAtt?.(), 150); }}>
            <div className="card-badge">
              <span className="badge badge-primary">सक्रिय</span>
            </div>
            <div className="card-icon-wrap">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
            <div className="card-title">Staff Attendance</div>
            <div className="card-desc">कार्मिक उपस्थिति पत्रक तैयार करें — A4 लैंडस्केप PDF, CL गणना और Excel निर्यात</div>
            <div className="card-cta">
              Generate Report
              <svg className="card-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </div>
          </div>

          {/* Yoga Card */}
          <div className="card" data-target="yog-panel"
            onClick={() => { window.showPanel?.("yog-panel"); setTimeout(() => window._initYog?.(), 150); }}>
            <div className="card-badge">
              <span className="badge badge-primary">सक्रिय</span>
            </div>
            <div className="card-icon-wrap">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            </div>
            <div className="card-title">Yoga Instructor</div>
            <div className="card-desc">योग प्रशिक्षक मानदेय उपस्थिति पत्रक एवं भुगतान रिपोर्ट — पुरुष/महिला सीमा के साथ स्वचालित गणना</div>
            <div className="card-cta">
              Generate Report
              <svg className="card-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </div>
          </div>

        </div>

        {/* History Section */}
        <section id="history-section">
          <h3>📁 हाल की रिपोर्ट</h3>
          <div className="history-list"></div>
        </section>

        {/* Home Footer */}
        <footer className="home-footer no-print">
          <div className="footer-line1">Empowering Office Efficiency</div>
          <div className="footer-line2">An Initiative by Peeyush Singh Rao, Assistant Accounts Officer Grade II</div>
        </footer>
      </div>

      {/* ======= PLP PANEL ======= */}
      <div id="plp-panel" className="page" style={{ display:"none" }}>
        <div className="inner-page-wrap">

          {/* Header */}
          <div className="page-header no-print">
            <div className="page-header-left">
              <button className="back-btn" onClick={() => window.showHomeScreen?.()}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                वापस जाएं
              </button>
              <h2 style={{marginTop:"10px"}}>PLP Report</h2>
              <p>AHWC मासिक प्रदर्शन आधारित प्रोत्साहन रिपोर्ट</p>
            </div>
            <div className="page-header-actions">
              <button id="btn-plp-print" className="btn btn-secondary">
                <svg viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                Print
              </button>
              <button id="btn-plp-preview" className="btn btn-secondary">
                <svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                Preview
              </button>
              <button id="btn-excel" className="btn btn-excel">
                <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="12" y1="3" x2="12" y2="21"/></svg>
                Excel
              </button>
              <button id="btn-pdf" className="btn btn-primary">
                <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                PDF सहेजें
              </button>
            </div>
          </div>

          {/* Error Box */}
          <div id="err-box" className="err-box"></div>

          {/* Header Form */}
          <div className="form-panel scroll-reveal">
            <div className="form-panel-header">
              <h3>रिपोर्ट जानकारी</h3>
              <p>AHWC की जानकारी भरें</p>
            </div>
            <div className="form-panel-body">
              <div className="form-grid cols-4">
                <div className="col-span-2">
                  <label className="field-label required" htmlFor="ahwc-name">AHWC नाम</label>
                  <input id="ahwc-name" className="field-input" type="text" placeholder="जैसे: AHWC खजूरी बाजार" />
                </div>
                <div>
                  <label className="field-label required" htmlFor="jila">जिला</label>
                  <input id="jila" className="field-input" type="text" placeholder="जैसे: जयपुर" />
                </div>
                <div>
                  <label className="field-label" htmlFor="maah">माह</label>
                  <select id="maah" className="field-input"></select>
                </div>
                <div>
                  <label className="field-label" htmlFor="varsh">वर्ष</label>
                  <select id="varsh" className="field-input"></select>
                </div>
              </div>
            </div>
          </div>

          {/* Table 1 — Performance Indicators */}
          <div className="form-panel scroll-reveal">
            <div className="form-panel-header">
              <h3>तालिका 1 — कार्य विवरण एवं प्रदर्शन</h3>
              <p>10 निर्धारित सूचकों के लक्ष्य और प्राप्ति भरें</p>
            </div>
            <div className="table-wrap">
              <table className="form-table" style={{minWidth:"640px"}}>
                <thead>
                  <tr>
                    <th style={{width:"40px"}}>क्र.</th>
                    <th>कार्य का नाम</th>
                    <th style={{width:"90px"}}>लक्ष्य</th>
                    <th style={{width:"90px"}}>प्राप्ति</th>
                    <th style={{width:"90px"}}>प्रतिशत</th>
                    <th style={{width:"90px"}}>राशि (₹)</th>
                  </tr>
                </thead>
                <tbody id="plp-t1-body"></tbody>
                <tfoot id="plp-t1-foot"></tfoot>
              </table>
            </div>
          </div>

          {/* Table 2 — Staff Payments */}
          <div className="form-panel scroll-reveal">
            <div className="form-panel-header">
              <h3>तालिका 2 — कर्मचारी भुगतान विवरण</h3>
              <p>कर्मचारियों की बैंक जानकारी भरें</p>
            </div>
            <div className="table-wrap">
              <table className="form-table" style={{minWidth:"900px"}}>
                <thead>
                  <tr>
                    <th style={{width:"40px"}}>क्र.</th>
                    <th style={{width:"130px"}}>नाम</th>
                    <th style={{width:"110px"}}>पद</th>
                    <th style={{width:"130px"}}>बैंक खाता</th>
                    <th style={{width:"110px"}}>बैंक नाम</th>
                    <th style={{width:"110px"}}>IFSC</th>
                    <th style={{width:"110px"}}>मोबाइल</th>
                    <th style={{width:"100px"}}>भुगतान (₹)</th>
                    <th style={{width:"40px"}}></th>
                  </tr>
                </thead>
                <tbody id="plp-t2-body"></tbody>
                <tfoot id="plp-t2-foot"></tfoot>
              </table>
            </div>
            <div style={{padding:"12px 20px"}}>
              <button id="add-karma-btn" className="add-row-btn">+ कर्मचारी जोड़ें</button>
            </div>
          </div>

          {/* Document Preview */}
          <div className="no-print scroll-reveal">
            <div className="plp-preview-body" id="plp-preview-wrap">
              <div id="doc-page">
                <div className="doc-page">
                  {/* Document Header */}
                  <div className="doc-header">
                    <div className="doc-title-top">आयुष्मान आरोग्य मंदिर (AHWC)</div>
                    <div className="doc-title-main">मासिक प्रदर्शन आधारित प्रोत्साहन रिपोर्ट (PLP)</div>
                  </div>

                  {/* Info Row */}
                  <div className="doc-info-row">
                    <div className="doc-info-item">
                      <span className="dil">AHWC नाम:</span>
                      <span className="dival" id="doc-ahwc">________________________</span>
                    </div>
                    <div className="doc-info-item">
                      <span className="dil">जिला:</span>
                      <span className="dival" id="doc-jila">____________</span>
                    </div>
                    <div className="doc-info-item">
                      <span className="dil">माह एवं वर्ष:</span>
                      <span className="dival" id="doc-maah">—</span>
                    </div>
                  </div>

                  {/* Table 1 */}
                  <div className="doc-tbl-title">तालिका 1 — कार्य विवरण एवं प्रदर्शन</div>
                  <table className="doc-table">
                    <thead>
                      <tr>
                        <th style={{width:"40px"}}>क्र.</th>
                        <th>कार्य का नाम</th>
                        <th style={{width:"70px"}}>लक्ष्य</th>
                        <th style={{width:"70px"}}>प्राप्ति</th>
                        <th style={{width:"80px"}}>प्रतिशत</th>
                        <th style={{width:"70px"}}>राशि (₹)</th>
                      </tr>
                    </thead>
                    <tbody id="doc-t1-body"></tbody>
                    <tfoot id="doc-t1-foot"></tfoot>
                  </table>

                  {/* Table 2 */}
                  <div className="doc-tbl-title">तालिका 2 — कर्मचारी भुगतान विवरण</div>
                  <table className="doc-table">
                    <thead>
                      <tr>
                        <th style={{width:"30px"}}>क्र.</th>
                        <th>नाम</th>
                        <th style={{width:"70px"}}>पद</th>
                        <th style={{width:"100px"}}>बैंक खाता</th>
                        <th style={{width:"80px"}}>बैंक नाम</th>
                        <th style={{width:"80px"}}>IFSC</th>
                        <th style={{width:"80px"}}>मोबाइल</th>
                        <th style={{width:"70px"}}>भुगतान (₹)</th>
                      </tr>
                    </thead>
                    <tbody id="doc-t2-body"></tbody>
                    <tfoot id="doc-t2-foot"></tfoot>
                  </table>

                  {/* Certification */}
                  <div className="doc-certify">
                    प्रमाणित किया जाता है कि उपर्युक्त सूची में अंकित AMO, नर्स-कंपाउंडर, ए.एन.एम. व आशा कार्मिकों द्वारा माह <span id="doc-certify-maah">—</span> में मूल्यांकन सूचकों के अनुसार कार्य संपादित किया गया है एवं इससे संबंधित रिकॉर्ड सुरक्षित रख लिया गया है। अतः संबंधित को निर्धारित मासिक दर से पी.एल.पी. का भुगतान किए जाने की अनुशंसा की जाती है।
                  </div>

                  {/* Signature */}
                  <div className="doc-sig">
                    <div className="sig-block">
                      <div className="sig-line-area"></div>
                      <div className="sig-text">हस्ताक्षर प्रभारी अधिकारी / AHWC - <span id="doc-sig-ahwc">—</span></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Panel Footer */}
          <div className="panel-footer no-print">Made By Peeyush Singh, Assistant Accounts Officer II</div>
        </div>
      </div>

      {/* ======= STAFF ATTENDANCE PANEL ======= */}
      <div id="staff-att-panel" className="page" style={{ display:"none" }}>

        {/* Topbar */}
        <div className="att4-topbar no-print">
          <div className="att4-topbar-left">
            <div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"4px"}}>
              <button className="back-btn" onClick={() => window.showHomeScreen?.()}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                वापस
              </button>
              <h2>कार्मिक उपस्थिति पत्रक</h2>
            </div>
            <p>Staff Attendance Sheet — A4 Landscape PDF</p>
          </div>
          <div className="att4-topbar-actions">
            <button id="att-btn-preview" className="btn btn-secondary">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              Preview
            </button>
            <button id="att-btn-print" className="btn btn-secondary">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
              Print
            </button>
            <button id="att-btn-excel" className="btn btn-excel">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="12" y1="3" x2="12" y2="21"/></svg>
              Excel
            </button>
            <button id="att-btn-pdf" className="btn btn-primary">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              PDF सहेजें
            </button>
          </div>
        </div>

        {/* Preview Banner */}
        <div id="att-preview-banner">
          <span><span className="att-preview-dot"></span>PDF प्रीव्यू मोड — यह दृश्य हूबहू PDF जैसा है</span>
          <span style={{fontSize:"11px",opacity:0.7}}>संपादन के लिए 'संपादन' बटन दबाएं</span>
        </div>

        {/* Form Section */}
        <div className="att4-form-wrap no-print" id="att-form-section">
          <div className="att4-form-grid" style={{marginBottom:"16px"}}>
            <div className="col-span-2">
              <label className="field-label required" htmlFor="att-office">कार्यालय राजकीय</label>
              <input id="att-office" className="field-input" type="text" placeholder="कार्यालय का नाम" />
            </div>
            <div>
              <label className="field-label" htmlFor="att-kramank">क्रमांक</label>
              <input id="att-kramank" className="field-input" type="text" placeholder="123/2026" />
            </div>
            <div>
              <label className="field-label" htmlFor="att-codeno">CODE No.</label>
              <input id="att-codeno" className="field-input" type="text" inputMode="numeric" placeholder="4521" />
            </div>
            <div>
              <label className="field-label" htmlFor="att-date">दिनांक</label>
              <input id="att-date" className="field-input" type="date" />
            </div>
            <div>
              <label className="field-label required" htmlFor="att-from">उपस्थिति अवधि From</label>
              <input id="att-from" className="field-input" type="date" />
            </div>
            <div>
              <label className="field-label required" htmlFor="att-to">To <span style={{fontWeight:400,textTransform:"none",color:"var(--text-muted)"}}>(अधिकतम 31 दिन)</span></label>
              <input id="att-to" className="field-input" type="date" />
            </div>
            <div style={{gridColumn:"1 / -1"}}>
              <label className="field-label" htmlFor="att-note">नोट</label>
              <textarea id="att-note" className="field-input" rows={2} placeholder="वैकल्पिक नोट..." style={{resize:"vertical",minHeight:"60px"}}></textarea>
            </div>
          </div>
          <button id="att-add-row" className="add-row-btn no-print">+ कार्मिक जोड़ें</button>
        </div>

        {/* Document */}
        <div className="att4-doc-wrap" id="att-doc">
          <div className="att4-doc-page" id="att-doc-page">

            {/* Document Header */}
            <div className="att4-doc-header">
              <div className="att4-doc-h1">आयुर्वेद विभाग राजस्थान सरकार</div>
              <div className="att4-doc-h2">कार्यालय राजकीय <span id="att-doc-office"></span></div>
            </div>

            {/* Meta Row */}
            <div className="att4-meta-row">
              <span>क्रमांक - उपस्थिति / <span id="att-doc-kramank"></span></span>
              <span>CODE No.: <span id="att-doc-code"></span></span>
              <span>दिनांक: <span id="att-doc-date"></span></span>
            </div>

            {/* Main Title */}
            <div className="att4-main-title">उपस्थिति पत्रक</div>
            <div className="att4-period-row" id="att-doc-period">उपस्थिति अवधि: — से — तक</div>

            {/* Table */}
            <div className="att4-table-wrap" style={{overflowX:"auto"}}>
              <table className="att4-table" id="att-main-table">
                <thead id="att-thead"></thead>
                <tbody id="att-tbody"></tbody>
              </table>
            </div>

            {/* Note */}
            <div id="att-doc-note-wrap" style={{marginTop:"6px",fontSize:"7.5pt",color:"#444",display:"none"}}>
              <strong>नोट: </strong><span id="att-doc-note"></span>
            </div>

            {/* Certification */}
            <div className="att4-certify">
              प्रमाणित किया जाता है कि उपस्थिति पत्रक का मिलान उपस्थिति पंजिका से कर लिया गया है, साथ ही कोई भी कार्मिक बिना सक्षम स्तर से अवकाश स्वीकृत कराए उपस्थिति पत्रक में उल्लिखित अवधि के दौरान अनुपस्थित नहीं रहा है।
            </div>

            {/* Signature */}
            <div className="att4-sig-area">
              <div className="att4-sig-block">
                <div className="att4-sig-line"></div>
                <div className="att4-sig-label">हस्ताक्षर प्रभारी अधिकारी</div>
                <div className="att4-sig-name" id="att-doc-sig-office"></div>
              </div>
            </div>

          </div>
        </div>

        <div className="panel-footer no-print">Made By Peeyush Singh, Assistant Accounts Officer II</div>
      </div>

      {/* ======= YOGA PANEL ======= */}
      <div id="yog-panel" className="page" style={{ display:"none" }}>
        <div className="inner-page-wrap">

          {/* Header */}
          <div className="page-header no-print">
            <div className="page-header-left">
              <button className="back-btn" onClick={() => window.showHomeScreen?.()}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                वापस जाएं
              </button>
              <h2 style={{marginTop:"10px"}}>Yoga Instructor</h2>
              <p>योग प्रशिक्षक मानदेय उपस्थिति पत्रक</p>
            </div>
            <div className="page-header-actions">
              <button id="yog-btn-print" className="btn btn-secondary">
                <svg viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                Print
              </button>
              <button id="yog-btn-preview" className="btn btn-secondary">
                <svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                Preview
              </button>
              <button id="yog-btn-excel" className="btn btn-excel">
                <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="12" y1="3" x2="12" y2="21"/></svg>
                Excel
              </button>
              <button id="yog-btn-pdf" className="btn btn-primary">
                <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                PDF सहेजें
              </button>
            </div>
          </div>

          {/* Error Box */}
          <div id="yog-err-box" className="err-box"></div>

          {/* Header Form */}
          <div className="form-panel scroll-reveal">
            <div className="form-panel-header">
              <h3>रिपोर्ट जानकारी</h3>
              <p>केंद्र की जानकारी भरें</p>
            </div>
            <div className="form-panel-body">
              <div className="form-grid cols-4">
                <div className="col-span-2">
                  <label className="field-label required" htmlFor="yog-center-name">केंद्र का नाम</label>
                  <input id="yog-center-name" className="field-input" type="text" placeholder="केंद्र का पूरा नाम दर्ज करें" />
                  <div style={{fontSize:"11px",color:"var(--text-muted)",marginTop:"4px"}}>(कार्यालय आयुष्मान आरोग्य मंदिर राजकीय)</div>
                </div>
                <div>
                  <label className="field-label" htmlFor="yog-kramank">क्रमांक <span style={{fontWeight:400,color:"var(--text-muted)"}}>(वैकल्पिक)</span></label>
                  <input id="yog-kramank" className="field-input" type="text" placeholder="123/2026" />
                </div>
                <div>
                  <label className="field-label required" htmlFor="yog-date">दिनांक</label>
                  <input id="yog-date" className="field-input" type="date" />
                </div>
                <div className="col-span-2">
                  <label className="field-label required" htmlFor="yog-month">माह</label>
                  <select id="yog-month" className="field-input" style={{maxWidth:"280px"}}></select>
                </div>
              </div>
            </div>
          </div>

          {/* Yoga Form Table */}
          <div className="form-panel scroll-reveal">
            <div className="form-panel-header">
              <h3>योग प्रशिक्षक विवरण</h3>
              <p>पुरुष: अधिकतम ₹8,000 | महिला: अधिकतम ₹5,000 | दर: ₹250/घंटा</p>
            </div>
            <div className="table-wrap">
              <table className="form-table" id="yog-form-table" style={{minWidth:"760px"}}>
                <thead>
                  <tr>
                    <th style={{fontSize:"8px"}}>1</th>
                    <th style={{fontSize:"8px"}}>2</th>
                    <th style={{fontSize:"8px"}}>3</th>
                    <th style={{fontSize:"8px"}}>4</th>
                    <th style={{fontSize:"8px"}}>5</th>
                    <th style={{fontSize:"8px"}}>6</th>
                    <th style={{fontSize:"8px"}}>7</th>
                    <th style={{fontSize:"8px"}}>8</th>
                    <th style={{fontSize:"8px"}}>9</th>
                    <th></th>
                  </tr>
                  <tr>
                    <th style={{width:"32px"}}>क्र.सं.</th>
                    <th style={{width:"130px"}}>नाम योग प्रशिक्षक</th>
                    <th style={{width:"110px"}}>महिला / पुरुष</th>
                    <th style={{width:"80px"}}>दिवस संख्या (स्वतः)</th>
                    <th style={{width:"90px"}}>जन सामान्य योग घंटे</th>
                    <th style={{width:"85px"}}>IEC कार्यक्रम घंटे</th>
                    <th style={{width:"70px"}}>कुल घंटे</th>
                    <th style={{width:"70px"}}>दर ₹250/-</th>
                    <th style={{width:"90px"}}>कुल भुगतान राशि (₹)</th>
                    <th style={{width:"32px"}} className="no-print"></th>
                  </tr>
                </thead>
                <tbody id="yog-table-body"></tbody>
              </table>
            </div>
            <div style={{padding:"12px 20px"}} className="no-print">
              <button id="yog-add-row" className="add-row-btn">+ प्रशिक्षक जोड़ें</button>
            </div>
          </div>

          {/* Document Preview */}
          <div className="no-print scroll-reveal">
            <div className="yog-preview-body" id="yog-preview-wrap">
              <div id="yog-doc-page">
                <div className="doc-page" style={{fontFamily:"'Noto Sans Devanagari','Noto Serif Devanagari',serif",fontSize:"8pt"}}>

                  <div className="yog-doc-header">
                    <div className="yog-doc-main-title">आयुर्वेद विभाग राजस्थान सरकार</div>
                    <div className="yog-doc-office">कार्यालय — आयुष्मान आरोग्य मंदिर राजकीय <span id="yog-doc-center"></span></div>
                    <div className="yog-doc-meta">
                      <span>क्रमांक: <span id="yog-doc-kramank"></span></span>
                      <span>दिनांक: <span id="yog-doc-date"></span></span>
                    </div>
                    <div className="yog-doc-report-title">योग प्रशिक्षक मानदेय उपस्थिति पत्रक</div>
                    <div className="yog-doc-month-line">माह — <span id="yog-doc-month"></span></div>
                  </div>

                  <table className="yog-doc-table">
                    <colgroup>
                      <col/><col/><col/><col/><col/><col/><col/><col/><col/>
                    </colgroup>
                    <thead>
                      <tr>
                        {["1","2","3","4","5","6","7","8","9"].map(n => <th key={n} style={{fontWeight:700,fontSize:"7pt",background:"#f0f0f0"}}>{n}</th>)}
                      </tr>
                      <tr>
                        <th>क्र.सं.</th>
                        <th>नाम योग प्रशिक्षक</th>
                        <th>महिला / पुरुष</th>
                        <th>दिवस संख्या</th>
                        <th>जन सामान्य योग घंटे</th>
                        <th>IEC कार्यक्रम घंटे</th>
                        <th>कुल घंटे</th>
                        <th>दर ₹250/-</th>
                        <th>कुल भुगतान राशि (₹)</th>
                      </tr>
                    </thead>
                    <tbody id="yog-doc-table-body"></tbody>
                  </table>

                  <div className="yog-certify" id="yog-doc-certify">
                    प्रमाणित किया जाता है कि उपर्युक्त टेबल में उल्लेखित दिवसों में योग प्रशिक्षक द्वारा प्रतिदिन एक घंटे से अधिक कार्य संपादित किया गया एवं उनके कार्य से संतुष्ट हूँ। कॉलम संख्या 9 में अंकित राशि के भुगतान की अनुशंसा की जाती है।
                  </div>

                  <div className="yog-sig">
                    <div className="yog-sig-block">
                      <div className="yog-sig-line"></div>
                      <div className="yog-sig-name">हस्ताक्षर प्रभारी अधिकारी</div>
                      <div className="yog-sig-office" id="yog-doc-seal"></div>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>

          <div className="panel-footer no-print">Made By Peeyush Singh, Assistant Accounts Officer II</div>
        </div>
      </div>

      {/* ======= LOADING OVERLAY ======= */}
      <div id="overlay">
        <div className="overlay-dots">
          <span></span><span></span><span></span>
        </div>
        <div className="overlay-text">PDF तैयार हो रही है...</div>
      </div>

      {/* ======= SOUND TOGGLE ======= */}
      <button id="sound-toggle" className="no-print" title="ध्वनि">🔊</button>
    </>
  );
}

// Type augmentation for window
declare global {
  interface Window {
    _initYog?: () => void;
  }
  interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  }
}
