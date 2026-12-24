import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

interface FieldShellProps {
  id: string;
  label: ReactNode;
  required?: boolean;
  optional?: boolean;
  hint?: ReactNode;
  error?: string;
  className?: string;
  children: ReactNode;
}

/** Label + control + hint/error, wired up with the right ARIA attributes. */
export function FieldShell({ id, label, required, optional, hint, error, className, children }: FieldShellProps) {
  return (
    <div className={`field ${className ?? ""}`}>
      <label className="field__label" htmlFor={id}>
        {label}
        {required && <span className="req" aria-hidden>*</span>}
        {optional && <span className="opt"> (वैकल्पिक)</span>}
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

export function TextField({ id, label, required, optional, hint, error, className, ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <FieldShell {...{ id, label, required, optional, hint, error, className }}>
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
