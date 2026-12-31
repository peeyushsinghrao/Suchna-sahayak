import { useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { CalendarDays, Check } from "lucide-react";
import { isoToUtc } from "@/domain/common";

interface FieldShellProps {
  id: string;
  label: ReactNode;
  required?: boolean;
  optional?: boolean;
  hint?: ReactNode;
  error?: string;
  /** Shows a small check that draws in when the value is complete and valid. */
  valid?: boolean;
  className?: string;
  children: ReactNode;
}

/** Label + control + hint/error, wired up with the right ARIA attributes. */
export function FieldShell({ id, label, required, optional, hint, error, valid, className, children }: FieldShellProps) {
  return (
    <div className={`field ${className ?? ""}`}>
      <label className="field__label" htmlFor={id}>
        {label}
        {required && <span className="req" aria-hidden>*</span>}
        {optional && <span className="opt"> (वैकल्पिक)</span>}
        {valid && !error && <span className="field__valid"><Check aria-hidden /><span className="visually-hidden">मान्य</span></span>}
      </label>
      {children}
      {error ? (
        <span className="field__error" id={`${id}-msg`}>{error}</span>
      ) : hint ? (
        <span className="field__hint" id={`${id}-msg`}>{hint}</span>
      ) : null}
    </div>
  );
}

const describedBy = (id: string, hint?: ReactNode, error?: string) => (hint || error ? `${id}-msg` : undefined);

type Common = Omit<FieldShellProps, "children">;

export function TextField({ id, label, required, optional, hint, error, valid, className, ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <FieldShell {...{ id, label, required, optional, hint, error, valid, className }}>
      <input
        id={id}
        className={`input ${rest.type === "number" ? "num" : ""}`}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy(id, hint, error)}
        autoComplete="off"
        {...rest}
      />
    </FieldShell>
  );
}

export function SelectField({ id, label, required, optional, hint, error, className, children, ...rest }:
  Common & SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  return (
    <FieldShell {...{ id, label, required, optional, hint, error, className }}>
      <select id={id} className="input" aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error)} {...rest}>
        {children}
      </select>
    </FieldShell>
  );
}

export function TextAreaField({ id, label, required, optional, hint, error, className, ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <FieldShell {...{ id, label, required, optional, hint, error, className }}>
      <textarea id={id} className="input" aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error)} {...rest} />
    </FieldShell>
  );
}

/**
 * Date input that always shows DD/MM/YYYY (native date inputs follow the device
 * locale, e.g. MM/DD/YYYY). Typing is masked; the calendar button opens the
 * browser's own date picker. Value in and out is ISO `YYYY-MM-DD` or "".
 */
export function DateField({ id, label, required, optional, hint, error, className, value, onChange, min }:
  Common & { value: string; onChange: (iso: string) => void; min?: string }) {
  const [text, setText] = useState(() => isoToText(value));
  const [bad, setBad] = useState(false);
  const native = useRef<HTMLInputElement>(null);
  /** True when this field itself cleared the value, so the typed text must stay. */
  const cleared = useRef(false);
  /** Bumped after each typed date so the box re-reads the value, which the page may have limited (31-day period). */
  const [sync, setSync] = useState(0);
  useEffect(() => {
    if (cleared.current && value === "") { cleared.current = false; return; }
    cleared.current = false;
    setText(isoToText(value));
    setBad(false);
  }, [value, sync]);

  const invalid = text !== "" && textToIso(text) === null;
  const onType = (raw: string) => {
    const d = raw.replace(/\D/g, "").slice(0, 8);
    const t = d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
    setText(t);
    const iso = textToIso(t);
    setBad(t.length === 10 && !iso);
    // The value always matches what is in the box: an old date never stays behind a new, unfinished one.
    if (iso) { if (iso !== value) onChange(iso); setSync((n) => n + 1); }
    else if (value) { cleared.current = t !== ""; onChange(""); }
  };
  const pick = () => {
    const el = native.current;
    if (!el) return;
    try { el.showPicker(); } catch { el.focus(); el.click(); }
  };
  const msg = error ?? (bad ? "तिथि DD/MM/YYYY में लिखें, जैसे 05/03/2026" : undefined);
  return (
    <FieldShell {...{ id, label, required, optional, hint, error: msg, className }}>
      <div className="date-field">
        <input id={id} className="input" inputMode="numeric" placeholder="DD/MM/YYYY" autoComplete="off" value={text}
          aria-invalid={msg ? true : undefined} aria-required={required || undefined} aria-describedby={hint || msg ? `${id}-msg` : undefined}
          data-bad-date={invalid ? (typeof label === "string" ? label : "तिथि") : undefined}
          onChange={(e) => onType(e.target.value)} onBlur={() => setBad(invalid)} />
        <button type="button" className="date-field__pick" onClick={pick} aria-label={`${typeof label === "string" ? label : "तिथि"}: कैलेंडर खोलें`}>
          <CalendarDays aria-hidden />
        </button>
        <input ref={native} type="date" className="date-field__native" tabIndex={-1} aria-hidden="true" value={value} min={min}
          onChange={(e) => onChange(e.target.value)} />
      </div>
    </FieldShell>
  );
}

function isoToText(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}
function textToIso(t: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  return isoToUtc(iso) === null ? null : iso;
}
