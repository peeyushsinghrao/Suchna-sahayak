import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { HoldButton } from "./HoldButton";

interface ConfirmOptions { title: string; message: string; confirmLabel: string; danger?: boolean }
type Confirm = (opts: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Confirm>(async () => false);
export const useConfirm = () => useContext(ConfirmContext);

/** Accessible confirmation built on the native <dialog> element. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<(v: boolean) => void>(() => {});

  const confirm = useCallback<Confirm>((o) => {
    setOpts(o);
    return new Promise<boolean>((resolve) => { resolver.current = resolve; });
  }, []);

  useEffect(() => {
    if (opts && ref.current && !ref.current.open) ref.current.showModal();
  }, [opts]);

  const close = (result: boolean) => {
    ref.current?.close();
    resolver.current(result);
    setOpts(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <dialog ref={ref} className="dialog" aria-labelledby="confirm-title" onCancel={(e) => { e.preventDefault(); close(false); }}>
        {opts && (
          <>
            <div className="dialog__body">
              <h2 id="confirm-title">{opts.title}</h2>
              <p>{opts.message}</p>
            </div>
            <div className="dialog__actions">
              <button type="button" className="btn btn--secondary" onClick={() => close(false)} autoFocus>रद्द करें</button>
              {opts.danger ? (
                <HoldButton className="btn--danger-solid" onConfirm={() => close(true)}>दबाकर रखें: {opts.confirmLabel}</HoldButton>
              ) : (
                <button type="button" className="btn btn--primary" onClick={() => close(true)}>{opts.confirmLabel}</button>
              )}
            </div>
          </>
        )}
      </dialog>
    </ConfirmContext.Provider>
  );
}
