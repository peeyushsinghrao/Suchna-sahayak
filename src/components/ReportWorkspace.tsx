import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowLeft, Check, Download, FilePlus2, FileSpreadsheet, Printer } from "lucide-react";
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
      return false;
    }
    return true;
  };

  const exportPdf = async () => {
    if (busy || !check() || !stageRef.current) return;
    setBusy("pdf");
    try {
      const pages = [...stageRef.current.querySelectorAll<HTMLElement>("[data-doc-page]")];
      await exportPagesToPdf(pages, { orientation: p.orientation, fileName: p.pdfFileName(), title: p.pdfTitle() });
      addHistory({ type: p.module, ...p.historyEntry() });
      p.onExported?.();
      notify(`PDF डाउनलोड हुई (${pages.length} ${pages.length === 1 ? "पृष्ठ" : "पृष्ठ"}) और ‘हाल की रिपोर्ट’ में सहेजी गई`, "success");
    } catch (err) {
      console.error("PDF export failed", err);
      notify("PDF नहीं बन सकी। पेज दोबारा लोड करके फिर से प्रयास करें।", "error");
    } finally {
      setBusy(null);
    }
  };

  const exportExcel = async () => {
    if (busy || !check()) return;
    setBusy("excel");
    try {
      const spec = p.excel();
      await downloadSheet(spec.data, { fileName: spec.fileName, sheet: spec.sheet, columns: spec.columns, landscape: spec.landscape });
      notify("Excel फ़ाइल डाउनलोड हुई", "success");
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
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void exportRef.current();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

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

  const goToStep = (id: string) => {
    setView("edit");
    requestAnimationFrame(() => document.getElementById(`${id}-title`)?.closest("section")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const split = p.layout === "split";
  const hasError = (s: Step) => errors.some((e) => s.fields.some((f) => e.field.startsWith(f)));

  return (
    <div className="page">
      <a href="#" className="back-link"><ArrowLeft aria-hidden /> सभी रिपोर्ट</a>
      <header className="page-head">
        <div className="page-head__title">
          <div className="eyebrow">{p.eyebrow}</div>
          <h1 tabIndex={-1} id="page-title">{p.title}</h1>
          <p>{p.description}</p>
        </div>
        <div className="toolbar" role="toolbar" aria-label="रिपोर्ट क्रियाएँ">
          <button type="button" className="btn btn--ghost" onClick={startNew}><FilePlus2 aria-hidden /> नई रिपोर्ट</button>
          <button type="button" className="btn btn--secondary" onClick={print}><Printer aria-hidden /> प्रिंट</button>
          <button type="button" className="btn btn--secondary" onClick={exportExcel} disabled={busy !== null} aria-busy={busy === "excel"}>
            {busy === "excel" ? <span className="spinner" aria-hidden /> : <FileSpreadsheet aria-hidden />} Excel
          </button>
          <button type="button" className="btn btn--primary" onClick={exportPdf} disabled={busy !== null} aria-busy={busy === "pdf"}
            title={`PDF डाउनलोड (${isMac ? "⌘" : "Ctrl"}+S)`}>
            {busy === "pdf" ? <span className="spinner" aria-hidden /> : <Download aria-hidden />}
            {busy === "pdf" ? "PDF बन रही है…" : "PDF डाउनलोड"}
          </button>
        </div>
      </header>

      <nav className="steps" aria-label="रिपोर्ट के भाग">
        {p.steps.map((s, i) => {
          const state = attempted && hasError(s) ? "error" : s.state;
          return (
            <button key={s.id} type="button" className={`step step--${state}`} onClick={() => goToStep(s.id)}>
              <span className="step__dot" aria-hidden>{state === "done" ? <Check /> : state === "error" ? <AlertTriangle /> : i + 1}</span>
              {s.label}
              {s.meta && <span className="step__meta">{s.meta}</span>}
              <span className="visually-hidden">{state === "done" ? " — पूर्ण" : state === "error" ? " — त्रुटि" : " — अधूरा"}</span>
            </button>
          );
        })}
      </nav>

      <ErrorSummary ref={summaryRef} errors={errors} onFocusField={() => setView("edit")} />

      <div className={`view-switch ${split ? "workspace-switch--split" : ""}`} role="group" aria-label="दृश्य चुनें">
        <button type="button" aria-pressed={view === "edit"} onClick={() => setView("edit")}>विवरण भरें</button>
        <button type="button" aria-pressed={view === "preview"} onClick={() => setView("preview")}>
          दस्तावेज़ प्रीव्यू{doc.pageCount > 1 ? ` (${doc.pageCount} पृष्ठ)` : ""}
        </button>
      </div>

      <div className={`workspace ${split ? "workspace--split" : ""}`} data-view={view}>
        <div className="workspace__editor">{p.editor}</div>
        <div className="workspace__preview">
          <DocViewer orientation={p.orientation} pages={doc.renderPages()} pageCount={doc.pageCount}
            label={`दस्तावेज़ प्रीव्यू, A4 ${p.orientation === "portrait" ? "पोर्ट्रेट" : "लैंडस्केप"}`} />
        </div>
      </div>

      {/* Full-size pages for PDF and printing, plus the measuring pass. */}
      <div className="export-stage" data-export-stage aria-hidden="true" inert ref={stageRef}>
        {doc.measure}
        {doc.renderPages()}
      </div>
    </div>
  );
}
