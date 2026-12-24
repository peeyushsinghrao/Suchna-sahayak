import { AnimatePresence, m } from "motion/react";
import { FileDown } from "lucide-react";
import { ease } from "./Motion";

export interface ExportState { total: number; done: number; thumbs: string[] }

/**
 * Shown while a PDF is being built. Each captured page drops onto a growing
 * stack (real thumbnails), with a progress bar driven by actual page progress.
 */
export function ExportProgress({ state }: { state: ExportState | null }) {
  return (
    <AnimatePresence>
      {state && (
        <m.div className="export-progress" role="alertdialog" aria-modal="true" aria-labelledby="export-progress-title"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.25, delay: 0.15 } }}>
          <m.div className="export-progress__card" initial={{ y: 24, scale: 0.96 }} animate={{ y: 0, scale: 1, transition: { type: "spring", duration: 0.5, bounce: 0.2 } }}
            exit={{ y: 12, scale: 0.97 }}>
            <div className="export-progress__stack" aria-hidden>
              <AnimatePresence>
                {state.thumbs.map((src, i) => (
                  <m.img key={i} src={src} alt="" className="export-progress__thumb"
                    style={{ rotate: ((i * 37) % 9) - 4, zIndex: i }}
                    initial={{ y: -60, opacity: 0, scale: 1.08 }}
                    animate={{ y: -Math.min(i, 6) * 3, opacity: 1, scale: 1, transition: { type: "spring", duration: 0.45, bounce: 0.25 } }} />
                ))}
              </AnimatePresence>
              {state.thumbs.length === 0 && <FileDown className="export-progress__icon" />}
            </div>
            <h2 id="export-progress-title">PDF तैयार हो रही है</h2>
            <p className="num" aria-live="polite">
              {state.done < state.total ? `पृष्ठ ${Math.min(state.done + 1, state.total)} / ${state.total} बन रहा है…` : "फ़ाइल सहेजी जा रही है…"}
            </p>
            <div className="export-progress__bar" role="progressbar" aria-valuemin={0} aria-valuemax={state.total} aria-valuenow={state.done}>
              <m.span animate={{ scaleX: state.total ? state.done / state.total : 0 }} transition={{ duration: 0.35, ease: ease.out }} />
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
