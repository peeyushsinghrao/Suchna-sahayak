import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Download, FilePlus2, FileSpreadsheet, Printer } from "lucide-react";
import type { FieldError } from "@/domain/common";
import { exportElementToPdf, type Orientation } from "@/export/pdf";
import { downloadSheet } from "@/export/excel";
import type { SheetSpec } from "@/export/sheets";
import { addHistory, type HistoryEntry } from "@/storage/history";
import type { ModuleId } from "@/storage/local";
import { DocFrame } from "./DocFrame";
import { ErrorSummary } from "./ErrorSummary";
import { useToast } from "./Toast";
import { useConfirm } from "./ConfirmDialog";

export interface ReportWorkspaceProps {
  module: ModuleId;
  title: string;
  eyebrow: string;
  description: string;
  orientation: Orientation;
  /** "split" shows editor and preview side by side on wide screens. */
  layout: "split" | "tabs";
  editor: ReactNode;
  document: ReactNode;
  validate: () => FieldError[];
  pdfFileName: () => string;
  excel: () => SheetSpec & { fileName: string };
  historyEntry: () => Omit<HistoryEntry, "id" | "generatedAt" | "type">;
  restored: boolean;
  saveFailed: boolean;
  markExported: () => void;
  reset: () => void;
  /** Lets the page show inline errors once the user has tried to export. */
  onValidated?: (errors: FieldError[]) => void;
}

const DOC_WIDTH = { portrait: 794, landscape: 1122 } as const;

export function ReportWorkspace(p: ReportWorkspaceProps) {
  const notify = useToast();
  const confirm = useConfirm();
  const stageRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState<"pdf" | "excel" | null>(null);
  const [view, setView] = useState<"edit" | "preview">("edit");

  useEffect(() => {
    if (p.restored) notify("पिछला ड्राफ्ट खोला गया — आपका डेटा इसी डिवाइस पर सुरक्षित है");
    // Runs once when the module opens.
  }, []);

  useEffect(() => {
    if (p.saveFailed) notify("ड्राफ्ट सहेजा नहीं जा सका (ब्राउज़र स्टोरेज उपलब्ध नहीं या भरा है)", "error");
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
      return false;
    }
    return true;
  };

  const exportPdf = async () => {
    if (!check() || !stageRef.current) return;
    setBusy("pdf");
    try {
      await exportElementToPdf(stageRef.current, { orientation: p.orientation, fileName: p.pdfFileName() });
      addHistory({ type: p.module, ...p.historyEntry() });
      p.markExported();
      notify("PDF डाउनलोड हो गई और ‘हाल की रिपोर्ट’ में सहेजी गई", "success");
    } catch (err) {
      console.error("PDF export failed", err);
      notify("PDF नहीं बन सकी। कृपया पुनः प्रयास करें।", "error");
    } finally {
      setBusy(null);
    }
  };

  const exportExcel = async () => {
    if (!check()) return;
    setBusy("excel");
    try {
      const spec = p.excel();
      await downloadSheet(spec.data, { fileName: spec.fileName, sheet: spec.sheet, columns: spec.columns, landscape: spec.landscape });
      notify("Excel फ़ाइल डाउनलोड हो गई", "success");
    } catch (err) {
      console.error("Excel export failed", err);
      notify("Excel फ़ाइल नहीं बन सकी। कृपया पुनः प्रयास करें।", "error");
    } finally {
      setBusy(null);
    }
  };

  const print = async () => {
    await document.fonts.ready;
    const style = document.createElement("style");
    style.textContent = `@page { size: A4 ${p.orientation}; margin: 0; }`;
    document.head.appendChild(style);
    const cleanup = () => { style.remove(); window.removeEventListener("afterprint", cleanup); };
    window.addEventListener("afterprint", cleanup);
    window.print();
  };

  const startNew = async () => {
    const ok = await confirm({
      title: "नई रिपोर्ट शुरू करें?",
      message: "इस फ़ॉर्म का सारा भरा हुआ डेटा हटा दिया जाएगा। जो रिपोर्ट PDF के रूप में डाउनलोड हो चुकी हैं, वे ‘हाल की रिपोर्ट’ में बनी रहेंगी।",
      confirmLabel: "डेटा हटाएँ",
      danger: true,
    });
    if (ok) {
      p.reset();
      setAttempted(false);
      setErrors([]);
      onValidated?.([]);
      notify("फ़ॉर्म खाली कर दिया गया");
    }
  };

  const split = p.layout === "split";

  return (
    <div className="page">
      <a href="#" className="btn btn--ghost btn--sm" style={{ marginLeft: -10, marginBottom: 8 }}>
        <ArrowLeft aria-hidden /> सभी रिपोर्ट
      </a>
      <header className="page-head">
        <div>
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
          <button type="button" className="btn btn--primary" onClick={exportPdf} disabled={busy !== null} aria-busy={busy === "pdf"}>
            {busy === "pdf" ? <span className="spinner" aria-hidden /> : <Download aria-hidden />}
            {busy === "pdf" ? "PDF बन रही है…" : "PDF डाउनलोड"}
          </button>
        </div>
      </header>

      <ErrorSummary ref={summaryRef} errors={errors} onFocusField={() => setView("edit")} />

      <div className={`view-switch ${split ? "workspace-switch--split" : ""}`} role="group" aria-label="दृश्य चुनें">
        <button type="button" aria-pressed={view === "edit"} onClick={() => setView("edit")}>विवरण भरें</button>
        <button type="button" aria-pressed={view === "preview"} onClick={() => setView("preview")}>दस्तावेज़ प्रीव्यू</button>
      </div>

      <div className={`workspace ${split ? "workspace--split" : ""}`} data-view={view}>
        <div className="workspace__editor">{p.editor}</div>
        <div className="workspace__preview">
          <div className="preview-head">
            <h2>दस्तावेज़ प्रीव्यू · A4 {p.orientation === "portrait" ? "पोर्ट्रेट" : "लैंडस्केप"}</h2>
          </div>
          <DocFrame width={DOC_WIDTH[p.orientation]} label="दस्तावेज़ प्रीव्यू">{p.document}</DocFrame>
        </div>
      </div>

      {/* Full-size copy used for PDF capture and printing. */}
      <div className="export-stage" data-export-stage aria-hidden="true" inert>
        <div ref={stageRef}>{p.document}</div>
      </div>
    </div>
  );
}
