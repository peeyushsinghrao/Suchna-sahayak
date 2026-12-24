import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

type Tone = "info" | "success" | "error";
interface Action { label: string; onClick: () => void }
interface ToastItem { id: number; message: string; tone: Tone; action?: Action }
type Notify = (message: string, tone?: Tone, action?: Action) => void;

const ToastContext = createContext<Notify>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const dismiss = useCallback((id: number) => setItems((list) => list.filter((t) => t.id !== id)), []);
  const notify = useCallback<Notify>((message, tone = "info", action) => {
    const id = nextId.current++;
    setItems((list) => [...list.slice(-2), { id, message, tone, action }]);
    setTimeout(() => dismiss(id), action ? 7000 : tone === "error" ? 6000 : 3600);
  }, [dismiss]);
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast toast--${t.tone}`}>
            {t.tone === "success" ? <CheckCircle2 aria-hidden /> : t.tone === "error" ? <AlertCircle aria-hidden /> : <Info aria-hidden />}
            <span>{t.message}</span>
            {t.action && (
              <button type="button" className="toast__action" onClick={() => { t.action!.onClick(); dismiss(t.id); }}>{t.action.label}</button>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
