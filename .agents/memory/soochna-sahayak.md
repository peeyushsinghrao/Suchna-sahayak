---
name: Soochna Sahayak Architecture
description: Key decisions for the Ayurveda Dept govt productivity app — PDF/Excel generation, module structure, Hindi font strategy.
---

## Rule
All business logic lives in `artifacts/soochna-sahayak/public/web-portal.js` as self-contained IIFEs. It is a static asset in `/public`, NOT processed by Vite. App.tsx renders only the HTML skeleton; JS manages all state and DOM updates.

**Why:** The app uses CDN-loaded libraries (html2canvas, jsPDF, html2pdf.js, xlsx) that cannot be bundled via npm without version conflicts. The static IIFE pattern allows sequential CDN loading and keeps React out of the document manipulation loop.

**How to apply:** When adding new features — edit `web-portal.js` directly. Edits take effect on page refresh (not HMR). New panels need: (1) JSX skeleton in App.tsx with correct IDs, (2) new IIFE section in web-portal.js, (3) panel ID added to `PANELS` array in the navigation section.

## CDN Load Chain
html2canvas 1.4.1 → jsPDF 2.5.1 → html2pdf.js 0.10.1 → xlsx 0.18.5 → web-portal.js (sequential, each onload triggers next).

## Two PDF Strategies
- PLP + Yoga: html2pdf.js (DOM-based, portrait A4, window width 794px)
- Staff Attendance: html2canvas + jsPDF (image-based, landscape A4 1122×794px). Must reset CSS transform to `none` before capture, wait `document.fonts.ready` + 1500ms for Hindi font loading.

## PLP v2.0 Indicators
OPD, प्रकृति परीक्षण, उच्च रक्तचाप स्क्रीनिंग, मधुमेह स्क्रीनिंग, Sickle Cell Screening, IEC/BCC Program, गृह भ्रमण, आयुष्मान कार्ड, CBAC Form, PMMVY.
PAD_BASE: AMO=5000, ANM=2000, ASHA=1000, नर्स/कम्पा=2000.

## Yoga Caps
Male cap ₹8000, Female cap ₹5000, Rate ₹250/hr, Max IEC male = 2 hrs, Female IEC = N/A (disabled).

## Design System
Warm Parchment: primary #1A5C38, bg #FAFAF5. Fonts: Lora (display), DM Sans (body), Noto Sans/Serif Devanagari (Hindi docs). index.css has full design tokens + component classes. web-portal.css has document/print styles.
