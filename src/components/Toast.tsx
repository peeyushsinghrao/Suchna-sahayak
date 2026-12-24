import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, m } from "motion/react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

type Tone = "info" | "success" | "error";
interface Action { label: string; onClick: () => void }
interface ToastItem { id: number; message: string; tone: Tone; action?: Action; duration: number }
type Notify = (message: string, tone?: Tone, action?: Action) => void;

const ToastContext = createContext<Notify>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const dismiss = useCallback((id: number) => setItems((list) => list.filter((t) => t.id !== id)), []);
  const notify = useCallback<Notify>((message, tone = "info", action) => {
    const id = nextId.current++;
    const duration = action ? 7000 : tone === "error" ? 6000 : 3800;
    setItems((list) => [...list.slice(-2), { id, message, tone, action, duration }]);
  }, []);
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        <AnimatePresence initial={false}>
          {items.map((t) => <Toast key={t.id} item={t} onDone={() => dismiss(t.id)} />)}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

/** One toast: springs in from the bottom edge, can be swiped away, and its timer pauses on hover or when the tab is hidden. */
function Toast({ item, onDone }: { item: ToastItem; onDone: () => void }) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(item.duration);
  const started = useRef(Date.now());
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (paused) return;
    started.current = Date.now();
    const t = setTimeout(() => done.current(), remaining.current);
    return () => { clearTimeout(t); remaining.current -= Date.now() - started.current; };
  }, [paused]);
  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  return (
    <m.div
      layout
      className={`toast toast--${item.tone}`}
      initial={{ opacity: 0, y: 40, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { type: "spring", duration: 0.5, bounce: 0.22 } }}
      exit={{ opacity: 0, y: 16, scale: 0.97, transition: { duration: 0.2 } }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.6}
      onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 500) onDone(); }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      {item.tone === "success" ? <CheckCircle2 aria-hidden /> : item.tone === "error" ? <AlertCircle aria-hidden /> : <Info aria-hidden />}
      <span>{item.message}</span>
      {item.action && (
        <button type="button" className="toast__action" onClick={() => { item.action!.onClick(); onDone(); }}>{item.action.label}</button>
      )}
      <span className="toast__timer" aria-hidden style={{ animationDuration: `${item.duration}ms`, animationPlayState: paused ? "paused" : "running" }} />
    </m.div>
  );
}
