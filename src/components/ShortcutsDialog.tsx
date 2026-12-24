import { useEffect, useRef } from "react";
import { Keyboard } from "lucide-react";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = isMac ? "⌘" : "Ctrl";
const ROWS: [string[], string][] = [
  [[MOD, "S"], "PDF डाउनलोड"],
  [[MOD, "P"], "प्रिंट (सही पेज ओरिएंटेशन के साथ)"],
  [["Alt", "1–3"], "रिपोर्ट के भाग पर जाएँ"],
  [["Esc"], "पूर्ण स्क्रीन प्रीव्यू या संवाद बंद करें"],
  [["?"], "यह सूची दिखाएँ"],
];

/** "?" opens a list of keyboard shortcuts (shortcuts themselves never animate). */
export function ShortcutsDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "?" || t.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      if (!ref.current?.open) ref.current?.showModal();
    };
    const open = () => ref.current?.showModal();
    document.addEventListener("keydown", onKey);
    window.addEventListener("ss:shortcuts", open);
    return () => { document.removeEventListener("keydown", onKey); window.removeEventListener("ss:shortcuts", open); };
  }, []);
  return (
    <dialog ref={ref} className="dialog shortcuts" aria-labelledby="shortcuts-title" onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="dialog__body">
        <h2 id="shortcuts-title"><Keyboard aria-hidden /> कीबोर्ड शॉर्टकट</h2>
        <dl>
          {ROWS.map(([keys, label]) => (
            <div key={label}>
              <dt>{keys.map((k) => <kbd key={k}>{k}</kbd>)}</dt>
              <dd>{label}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="dialog__actions">
        <button type="button" className="btn btn--secondary" onClick={() => ref.current?.close()} autoFocus>बंद करें</button>
      </div>
    </dialog>
  );
}
