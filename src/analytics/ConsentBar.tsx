import { useEffect, useState } from "react";
import { analyticsConfigured, readConsent, setConsent } from "./ga";

/** Asks once before any usage statistics are sent; the footer link reopens it. */
export function ConsentBar() {
  const [open, setOpen] = useState(() => analyticsConfigured && readConsent() === null);
  useEffect(() => {
    const reopen = () => setOpen(true);
    window.addEventListener("ss:analytics", reopen);
    return () => window.removeEventListener("ss:analytics", reopen);
  }, []);
  if (!open) return null;
  const choose = (v: "yes" | "no") => { setConsent(v); setOpen(false); };
  return (
    <div className="consent" role="region" aria-label="उपयोग के आँकड़े">
      <p>
        ऐप बेहतर बनाने के लिए क्या हम Google Analytics से गिनती के आँकड़े भेजें (कौन सा पेज खुला, PDF डाउनलोड हुई या नहीं)?
        फ़ॉर्म में भरा कोई नाम, बैंक विवरण या राशि नहीं भेजी जाती।
      </p>
      <div className="consent__actions">
        <button type="button" className="btn btn--secondary btn--sm" onClick={() => choose("no")}>नहीं</button>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => choose("yes")}>ठीक है</button>
      </div>
    </div>
  );
}
