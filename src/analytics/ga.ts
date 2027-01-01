/**
 * Google Analytics 4, off unless a Measurement ID is configured at build time
 * (VITE_GA_MEASUREMENT_ID) and the user has agreed.
 *
 * Only page names and "a PDF was downloaded / printed" are sent. Nothing typed
 * into a form (names, bank details, amounts, dates) is ever passed to Google.
 */
const ID: string = import.meta.env.VITE_GA_MEASUREMENT_ID ?? "";
const KEY = "ss_analytics";

export const analyticsConfigured = /^G-[A-Z0-9]{4,}$/.test(ID);

export type Consent = "yes" | "no" | null;
export function readConsent(): Consent {
  try { const v = localStorage.getItem(KEY); return v === "yes" || v === "no" ? v : null; } catch { return null; }
}

declare global {
  interface Window { dataLayer?: unknown[]; [disable: `ga-disable-${string}`]: boolean }
}

let started = false;
let currentPage = "home";

function gtag(..._args: unknown[]) {
  // gtag.js expects the `arguments` object itself, not an array.
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer!.push(arguments);
}

const pageFields = () => ({
  page_location: `${location.origin}/${currentPage === "home" ? "" : currentPage}`,
  page_path: `/${currentPage === "home" ? "" : currentPage}`,
  page_title: currentPage,
});

function start() {
  if (started || !analyticsConfigured || readConsent() !== "yes") return;
  started = true;
  window.dataLayer = window.dataLayer ?? [];
  gtag("js", new Date());
  gtag("config", ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, ...pageFields() });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
  document.head.appendChild(script);
  gtag("event", "page_view", pageFields());
}

export function setConsent(value: "yes" | "no") {
  try { localStorage.setItem(KEY, value); } catch { /* ask again next visit */ }
  window[`ga-disable-${ID}`] = value === "no";
  if (value === "yes") start();
}

export function trackPage(page: string) {
  currentPage = page;
  if (!started) { start(); return; }
  if (readConsent() === "yes") gtag("event", "page_view", pageFields());
}

export function trackReport(action: "pdf_download" | "report_print", report: "plp" | "att" | "yog") {
  if (started && readConsent() === "yes") gtag("event", action, { report, ...pageFields() });
}
