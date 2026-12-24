import { forwardRef } from "react";
import type { FieldError } from "@/domain/common";

/** Lists validation problems; each item moves focus to the field to fix. */
export const ErrorSummary = forwardRef<HTMLDivElement, { errors: FieldError[]; onFocusField?: (field: string) => void }>(
  function ErrorSummary({ errors, onFocusField }, ref) {
    if (!errors.length) return null;
    const focus = (field: string) => {
      onFocusField?.(field);
      requestAnimationFrame(() => {
        const el = document.getElementById(field);
        el?.focus();
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
      });
    };
    return (
      <div className="error-summary" ref={ref} tabIndex={-1} role="alert" aria-labelledby="error-summary-title">
        <h2 id="error-summary-title">रिपोर्ट बनाने से पहले {errors.length} {errors.length === 1 ? "त्रुटि" : "त्रुटियाँ"} ठीक करें</h2>
        <ul>
          {errors.map((e) => (
            <li key={e.field + e.message}><button type="button" onClick={() => focus(e.field)}>{e.message}</button></li>
          ))}
        </ul>
      </div>
    );
  },
);
