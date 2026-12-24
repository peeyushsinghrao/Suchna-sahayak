import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, m } from "motion/react";
import { AlertTriangle, ArrowLeft, Check, CloudCheck, Download, FilePlus2, FileSpreadsheet, Printer } from "lucide-react";
import type { FieldError } from "@/domain/common";
import { exportPagesToPdf } from "@/export/pdf";
import { downloadSheet } from "@/export/excel";
import type { SheetSpec } from "@/export/sheets";
import { addHistory, type HistoryEntry } from "@/storage/history";
import type { ModuleId } from "@/storage/local";
import { usePagedDocument, type DocSection, type Orientation } from "@/documents/PagedDocument";
import { DocViewer } from "./DocViewer";
import { ErrorSummary } from "./ErrorSummary";
import { useToast } from "./Toast";
import { useConfirm } from "./ConfirmDialog";
import { ProgressRing } from "./ProgressRing";
import { ExportProgress, type ExportState } from "./ExportProgress";
import { ease } from "./Motion";
import { useFeedback } from "@/feedback/useFeedback";
import { petalBurst } from "@/celebrate";

export interface Step {
  /** Id of the editor section this step scrolls to. */
  id: string;
  label: string;
  meta?: string;
  state: "done" | "todo";
  /** Validation fields that belong to this step (prefix match). */
  fields: string[];
}

export interface ReportWorkspaceProps {
  module: ModuleId;
  title: string;
  eyebrow: string;
  description: string;
  orientation: Orientation;
  /** "split" shows editor and preview side by side on wide screens. */
  layout: "split" | "tabs";
  editor: ReactNode;
  sections: DocSection[];
  frameClass: string;
  steps: Step[];
  /** Overall completion, 0–100. */
  progress: number;
  validate: () => FieldError[];
  pdfFileName: () => string;
  /** Title stored in the PDF's document properties. */
  pdfTitle: () => string;
  excel: () => SheetSpec & { fileName: string };
  historyEntry: () => Omit<HistoryEntry, "id" | "generatedAt" | "type">;
  restored: boolean;
  saveFailed: boolean;
  /** Called after a successful PDF download (e.g. to clear the draft on leaving). */
  onExported?: () => void;
  reset: () => void;
  resetMessage: string;
  /** Lets the page show inline errors once the user has tried to export. */
  onValidated?: (errors: FieldError[]) => void;
}

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

export function ReportWorkspace(p: ReportWorkspaceProps) {
  const notify = useToast();
  const confirm = useConfirm();
  const stageRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState<"pdf" | "excel" | null>(null);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const doc = usePagedDocument(p.sections, p.orientation, p.frameClass);
  const { cue } = useFeedback();
  const pdfBtn = useRef<HTMLButtonElement>(null);
  const [exporting, setExporting] = useState<ExportState | null>(null);
  const [stamps, setStamps] = useState(0);
  const clearStamp = useCallback(() => setStamps(0), []);
  const [saved, setSaved] = useState(0);

  // A small "saved" mark after each autosave of this module.
  useEffect(() => {
    const onSaved = (e: Event) => { if ((e as CustomEvent).detail === p.module) setSaved((n) => n + 1); };
    window.addEventListener("ss:draft-saved", onSaved);
    return () => window.removeEventListener("ss:draft-saved", onSaved);
  }, [p.module]);
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(0), 1800);
    return () => clearTimeout(t);
  }, [saved]);

  // Runs once when the module opens; the ref keeps StrictMode from showing it twice.
  const announced = useRef(false);
  useEffect(() => {
    if (announced.current || !p.restored) return;
    announced.current = true;
    notify("पिछला ड्राफ्ट खोला गया — डेटा इसी डिवाइस पर सुरक्षित है");
  }, [p.restored, notify]);

  useEffect(() => {
    if (p.saveFailed) notify("ड्राफ्ट सहेजा नहीं जा सका: ब्राउज़र स्टोरेज उपलब्ध नहीं है या भरा हुआ है", "error");
  }, [p.saveFailed, notify]);

  // After the first export attempt, keep the error list live as the user fixes things.
  const { validate, onValidated } = p;
  const liveErrors = attempted ? validate() : [];
  const liveKey = liveErrors.map((e) => e.field + e.message).join("|");
  useEffect(() => {
    if (!attempted) return;
    setErrors(liveErrors);
    onValidated?.(liveErrors);
    // liveKey captures the content of liveErrors.
  }, [liveKey, attempted]);

  const check = (): boolean => {
    const errs = validate();
    setAttempted(true);
    setErrors(errs);
    onValidated?.(errs);
    if (errs.length) {
      setView("edit");
      requestAnimationFrame(() => summaryRef.current?.focus());
      notify(`PDF से पहले ${errs.length} ${errs.length === 1 ? "त्रुटि" : "त्रुटियाँ"} ठीक करें`, "error");
      cue("error");
      return false;
    }
    return true;
  };

  const exportPdf = async () => {
    if (busy || !check() || !stageRef.current) return;
    setBusy("pdf");
    cue("tick");
    try {
      const pages = [...stageRef.current.querySelectorAll<HTMLElement>("[data-doc-page]")];
      setExporting({ total: pages.length, done: 0, thumbs: [] });
      await exportPagesToPdf(pages, {
        orientation: p.orientation, fileName: p.pdfFileName(), title: p.pdfTitle(),
        onProgress: (done, total, thumb) => setExporting((x) => ({ total, done, thumbs: [...(x?.thumbs ?? []), thumb] })),
      });
      addHistory({ type: p.module, ...p.historyEntry() });
      p.onExported?.();
      setExporting(null);
      // The celebration: petals from the button, the stamp lands on the preview.
      setView("preview");
      setStamps((n) => n + 1);
      void petalBurst(pdfBtn.current);
      cue("success");
      setTimeout(() => cue("stamp"), 380);
      notify(`PDF डाउनलोड हुई (${pages.length} पृष्ठ) और ‘हाल की रिपोर्ट’ में सहेजी गई`, "success");
    } catch (err) {
      console.error("PDF export failed", err);
      setExporting(null);
      cue("error");
      notify("PDF नहीं बन सकी। पेज दोबारा लोड करके फिर से प्रयास करें।", "error");
    } finally {
      setBusy(null);
    }
  };

  const exportExcel = async () => {
    if (busy || !check()) return;
    setBusy("excel");
    cue("tick");
    try {
      const spec = p.excel();
      await downloadSheet(spec.data, { fileName: spec.fileName, sheet: spec.sheet, columns: spec.columns, landscape: spec.landscape });
      notify("Excel फ़ाइल डाउनलोड हुई", "success");
      cue("success");
    } catch (err) {
      console.error("Excel export failed", err);
      notify("Excel फ़ाइल नहीं बन सकी। फिर से प्रयास करें।", "error");
    } finally {
      setBusy(null);
    }
  };

  // The page orientation must be set for every print, including Ctrl/Cmd+P.
  useEffect(() => {
    const style = document.createElement("style");
    style.media = "print";
    style.textContent = `@page { size: A4 ${p.orientation}; margin: 0; }`;
    document.head.appendChild(style);
    return () => style.remove();
  }, [p.orientation]);

  const print = async () => {
    await document.fonts.ready;
    window.print();
  };

  // Ctrl/Cmd+S downloads the PDF instead of saving the web page.
  const exportRef = useRef(exportPdf);
  exportRef.current = exportPdf;
  const stepsRef = useRef(p.steps);
  stepsRef.current = p.steps;
  const goToRef = useRef((id: string) => goToStep(id));
  goToRef.current = (id: string) => goToStep(id);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void exportRef.current();
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && /^Digit[1-9]$/.test(e.code)) {
        const step = stepsRef.current[Number(e.code.slice(5)) - 1];
        if (step) { e.preventDefault(); goToRef.current(step.id); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /** Enter in a text field moves to the next field, like a spreadsheet; Shift+Enter goes back. */
  const onEditorEnter = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (e.key !== "Enter" || e.ctrlKey || e.metaKey || e.altKey || !(t instanceof HTMLInputElement) || t.type === "checkbox") return;
    const fields = [...e.currentTarget.querySelectorAll<HTMLElement>("input:not([disabled]):not([tabindex='-1']), select:not([disabled])")]
      .filter((el) => el.offsetParent !== null);
    const next = fields[fields.indexOf(t) + (e.shiftKey ? -1 : 1)];
    if (next) { e.preventDefault(); next.focus(); if (next instanceof HTMLInputElement) next.select(); }
  };

  const startNew = async () => {
    const ok = await confirm({ title: "नई रिपोर्ट शुरू करें?", message: p.resetMessage, confirmLabel: "डेटा हटाएँ", danger: true });
    if (ok) {
      p.reset();
      setAttempted(false);
      setErrors([]);
      onValidated?.([]);
      notify("फ़ॉर्म खाली कर दिया गया");
    }
  };

  function goToStep(id: string) {
    setView("edit");
    requestAnimationFrame(() => {
      const section = document.getElementById(`${id}-title`)?.closest("section");
      section?.scrollIntoView({ behavior: "smooth", block: "start" });
      section?.classList.remove("section--flash");
      void section?.offsetWidth;
      section?.classList.add("section--flash");
    });
  }

  const split = p.layout === "split";
  const hasError = (s: Step) => errors.some((e) => s.fields.some((f) => e.field.startsWith(f)));

  return (
    <div className="page">
      <a href="#" className="back-link"><ArrowLeft aria-hidden /> सभी रिपोर्ट</a>
      <header className="page-head">
        <div className="page-head__title">
          <div className="eyebrow">{p.eyebrow}</div>
          <h1 tabIndex={-1} id="page-title" style={{ viewTransitionName: "page-title" }}>{p.title}</h1>
          <p>{p.description}</p>
        </div>
        <div className="toolbar" role="toolbar" aria-label="रिपोर्ट क्रियाएँ">
          <button type="button" className="btn btn--ghost" onClick={() => { cue("tick"); void startNew(); }}><FilePlus2 aria-hidden /> नई रिपोर्ट</button>
          <button type="button" className="btn btn--secondary" onClick={() => { cue("tick"); void print(); }}><Printer aria-hidden /> प्रिंट</button>
          <button type="button" className="btn btn--secondary" onClick={exportExcel} disabled={busy !== null} aria-busy={busy === "excel"}>
            {busy === "excel" ? <span className="spinner" aria-hidden /> : <FileSpreadsheet aria-hidden />} Excel
          </button>
          <button ref={pdfBtn} type="button" className="btn btn--primary" onClick={exportPdf} disabled={busy !== null} aria-busy={busy === "pdf"}
            title={`PDF डाउनलोड (${isMac ? "⌘" : "Ctrl"}+S)`}>
            {busy === "pdf" ? <span className="spinner" aria-hidden /> : <Download aria-hidden />}
            {busy === "pdf" ? "PDF बन रही है…" : "PDF डाउनलोड"}
          </button>
        </div>
      </header>

      <div className="steps-row">
        <span className="steps-progress">
          <ProgressRing value={p.progress} size={34} stroke={3.5} label="रिपोर्ट पूर्णता" />
          {p.progress === 100 ? "रिपोर्ट तैयार" : "पूर्ण"}
        </span>
        <nav className="steps" aria-label="रिपोर्ट के भाग">
          {p.steps.map((s, i) => {
            const state = attempted && hasError(s) ? "error" : s.state;
            return (
              <button key={s.id} type="button" className={`step step--${state}`} onClick={() => goToStep(s.id)}
                title={`Alt+${i + 1}`}>
                <span key={state} className="step__dot" aria-hidden>{state === "done" ? <Check /> : state === "error" ? <AlertTriangle /> : i + 1}</span>
                {s.label}
                {s.meta && <span className="step__meta">{s.meta}</span>}
                <span className="visually-hidden">{state === "done" ? " — पूर्ण" : state === "error" ? " — त्रुटि" : " — अधूरा"}</span>
              </button>
            );
          })}
        </nav>
        <AnimatePresence>
          {saved > 0 && (
            <m.span key="saved" className="saved-mark" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: ease.out }}>
              <CloudCheck aria-hidden /> ड्राफ्ट सहेजा गया
            </m.span>
          )}
        </AnimatePresence>
      </div>

      <ErrorSummary ref={summaryRef} errors={errors} onFocusField={() => setView("edit")} />

      <div className={`view-switch ${split ? "workspace-switch--split" : ""}`} role="group" aria-label="दृश्य चुनें">
        {(["edit", "preview"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
            {view === v && <m.span layoutId={`view-pill-${p.module}`} className="view-switch__pill" transition={{ type: "spring", duration: 0.4, bounce: 0.15 }} />}
            <span className="view-switch__label">
              {v === "edit" ? "विवरण भरें" : `दस्तावेज़ प्रीव्यू${doc.pageCount > 1 ? ` (${doc.pageCount} पृष्ठ)` : ""}`}
            </span>
          </button>
        ))}
      </div>

      <div className={`workspace ${split ? "workspace--split" : ""}`} data-view={view}>
        <div className="workspace__editor" onKeyDown={onEditorEnter}>{p.editor}</div>
        <div className="workspace__preview">
          <DocViewer orientation={p.orientation} pages={doc.renderPages()} pageCount={doc.pageCount}
            label={`दस्तावेज़ प्रीव्यू, A4 ${p.orientation === "portrait" ? "पोर्ट्रेट" : "लैंडस्केप"}`} />
          <AnimatePresence>
            {stamps > 0 && <SuccessStamp key={stamps} onDone={clearStamp} />}
          </AnimatePresence>
        </div>
      </div>

      <ExportProgress state={exporting} />

      {/* Full-size pages for PDF and printing, plus the measuring pass. */}
      <div className="export-stage" data-export-stage aria-hidden="true" inert ref={stageRef}>
        {doc.measure}
        {doc.renderPages()}
      </div>
    </div>
  );
}

/** The madder "प्रमाणित" stamp that presses onto the preview after a download. */
function SuccessStamp({ onDone }: { onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 2600); return () => clearTimeout(t); }, [onDone]);
  return (
    <m.div className="success-stamp" aria-hidden
      initial={{ opacity: 0, scale: 1.9, rotate: -24, filter: "blur(6px)" }}
      animate={{ opacity: [0, 1, 0.92], scale: [1.9, 0.94, 1], rotate: -14, filter: "blur(0px)", transition: { duration: 0.55, times: [0, 0.65, 1], ease: ease.out, delay: 0.25 } }}
      exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.4 } }}>
      <span className="success-stamp__ink" />
      प्रमाणित
      <small>PDF डाउनलोड</small>
    </m.div>
  );
}
