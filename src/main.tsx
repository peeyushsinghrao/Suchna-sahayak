import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Fonts are bundled (Latin + Devanagari subsets only) so the app makes no
// third-party requests and documents render identically offline.
import "@fontsource/mukta/devanagari-400.css";
import "@fontsource/mukta/latin-400.css";
import "@fontsource/mukta/devanagari-500.css";
import "@fontsource/mukta/latin-500.css";
import "@fontsource/mukta/devanagari-600.css";
import "@fontsource/mukta/latin-600.css";
import "@fontsource/mukta/devanagari-700.css";
import "@fontsource/mukta/latin-700.css";
import "@fontsource/rozha-one/devanagari-400.css";
import "@fontsource/rozha-one/latin-400.css";
import "@fontsource/noto-sans-devanagari/devanagari-400.css";
import "@fontsource/noto-sans-devanagari/devanagari-600.css";
import "@fontsource/noto-sans-devanagari/devanagari-700.css";
import "@fontsource/noto-sans-devanagari/latin-400.css";
import "@fontsource/noto-sans-devanagari/latin-600.css";
import "@fontsource/noto-sans-devanagari/latin-700.css";
import "@fontsource/noto-serif-devanagari/devanagari-400.css";
import "@fontsource/noto-serif-devanagari/devanagari-600.css";
import "@fontsource/noto-serif-devanagari/devanagari-700.css";
import "@fontsource/noto-serif-devanagari/latin-400.css";
import "@fontsource/noto-serif-devanagari/latin-600.css";
import "@fontsource/noto-serif-devanagari/latin-700.css";
import "./styles/app.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "./styles/jewel.css";
import "./styles/documents.css";
import App from "./App";

// Netlify may float its badge over the bottom edge of free sites; reserve room for it.
if (location.hostname.endsWith(".netlify.app")) document.documentElement.classList.add("on-netlify");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((err) => {
      console.warn("Service worker registration failed; offline use unavailable.", err);
    });
  });
}
