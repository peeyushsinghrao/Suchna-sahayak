import { useDeferredValue, useEffect, useState } from "react";
import { attProgress } from "@/domain/progress";
import { useScrollEdges } from "@/hooks/useScrollEdges";
import { Copy, MoveRight, Plus, RotateCcw, Trash2 } from "lucide-react";
import { formatIsoDate, sanitizeDigits } from "@/domain/common";
import {
  ATT_OPTIONS, ATT_PRESENT, ATT_SHORT, CL_LIMIT, attKey, attTone, clampToDate, createAttState, dateRange, emptyAttStaff, exceedsClLimit,
  monthGroups, normalizeAtt, removeStaff, summarizeStaff, validateAtt, valueFor, weekday, type AttState, type AttValue,
} from "@/domain/attendance";
import { attMonthKey, copyFromMonth, hasNames, normalizeAttMonths, previousAttRecord, type AttMonths } from "@/domain/attMonths";
import { monthLabelFromKey } from "@/domain/plpMonths";
import { STORAGE_KEYS, readJson, writeJson } from "@/storage/local";
import { loadHistory, parseSnapshot } from "@/storage/history";
import { fileDate, safeFileName } from "@/export/filename";
import { useDraft } from "@/hooks/useDraft";
import { ReportWorkspace, type Step } from "@/components/ReportWorkspace";
import { Section } from "@/components/Section";
import { DateField, TextAreaField, TextField } from "@/components/Field";
import { useFeedback } from "@/feedback/useFeedback";
import { useToast } from "@/components/Toast";
import { useConfirm } from "@/components/ConfirmDialog";
import { attendanceSections } from "./AttendanceDocument";

const create = () => createAttState();
/** Saved months; the first time, they are rebuilt from earlier downloaded sheets. */
function readMonths(): AttMonths {
  const raw = readJson(STORAGE_KEYS.attMonths);
  if (raw !== null) return normalizeAttMonths(raw);
  const out: AttMonths = {};
  for (const e of loadHistory().filter((h) => h.type === "att").reverse()) {
    const rec = normalizeAtt(parseSnapshot(e));
    const k = attMonthKey(rec.fromDate);
    if (k && hasNames(rec.staff)) out[k] = rec;
  }
  return out;
}
const WEEKDAY = ["र", "सो", "मं", "बु", "गु", "शु", "श"];

export function AttendancePage() {
  const draft = useDraft<AttState>("att", normalizeAtt, create);
  const { state: s, setState } = draft;
  const notify = useToast();
  const confirm = useConfirm();
  const { cue } = useFeedback();
  const [errs, setErrs] = useState<Record<string, string>>({});
  const docState = useDeferredValue(s);

  // Only cells the user just changed animate: the last edited one.
  const gridScroll = useScrollEdges<HTMLDivElement>();
  const [lastCell, setLastCell] = useState("");
  const range = dateRange(s.fromDate, s.toDate);
  const dates = range.ok ? range.dates : [];

  const set = <K extends keyof AttState>(k: K, v: AttState[K]) => setState((p) => ({ ...p, [k]: v }));
  const setFrom = (from: string) => setState((p) => ({ ...p, fromDate: from, toDate: from && p.toDate ? clampToDate(from, p.toDate) : p.toDate }));
  const setTo = (to: string) => {
    const clamped = s.fromDate && to ? clampToDate(s.fromDate, to) : to;
    if (clamped !== to) notify(`अधिकतम 31 दिन — To तिथि ${formatIsoDate(clamped)} कर दी गई`);
    set("toDate", clamped);
  };
  const setCell = (i: number, iso: string, v: string) => {
    if (exceedsClLimit(s, i, iso, v, dates)) { clAlert(i); return; }
    setLastCell(attKey(i, iso));
    setState((p) => {
      const attendance = { ...p.attendance };
      if (v === ATT_PRESENT) delete attendance[attKey(i, iso)]; else attendance[attKey(i, iso)] = v;
      return { ...p, attendance };
    });
  };
  const setStaff = (i: number, patch: Partial<AttState["staff"][number]>) =>
    setState((p) => ({ ...p, staff: p.staff.map((st, j) => (j === i ? { ...st, ...patch } : st)) }));
  const addStaff = () => {
    setState((p) => ({ ...p, staff: [...p.staff, emptyAttStaff()] }));
    requestAnimationFrame(() => document.getElementById(`att-s${s.staff.length}-naam`)?.focus());
  };

  const clAlert = (i: number) => {
    cue("error");
    void confirm({
      title: `CL ${CL_LIMIT} से अधिक नहीं हो सकती`,
      message: `${s.staff[i].naam || `कार्मिक ${i + 1}`} की पूर्व और वर्तमान CL का योग ${CL_LIMIT} से ज़्यादा हो रहा है, इसलिए यह प्रविष्टि नहीं ली गई।`,
      confirmLabel: "ठीक है",
      alert: true,
    });
  };
  const setPrevCl = (i: number, raw: string) => {
    const prevCL = Number(sanitizeDigits(raw, 3)) || 0;
    if (prevCL > s.staff[i].prevCL && prevCL + summarizeStaff(s, i, dates).clCurrent > CL_LIMIT) { clAlert(i); return; }
    setStaff(i, { prevCL });
  };

  // Keep this month's record: next month copies office and staff names from it.
  const key = attMonthKey(s.fromDate);
  useEffect(() => {
    if (!key || !hasNames(s.staff)) return;
    const t = setTimeout(() => writeJson(STORAGE_KEYS.attMonths, { ...readMonths(), [key]: s }), 400);
    return () => clearTimeout(t);
  }, [s, key]);

  const copyPrevious = async () => {
    if (!key) {
      notify("पहले अवधि की From तिथि चुनें, ताकि पिछला माह पता चल सके");
      document.getElementById("att-from")?.focus();
      return;
    }
    const prev = previousAttRecord(readMonths(), key);
    if (!prev) { notify("इससे पहले के किसी माह का विवरण सहेजा नहीं है"); return; }
    if (hasNames(s.staff)) {
      const ok = await confirm({
        title: `${monthLabelFromKey(prev.key)} का विवरण कॉपी करें?`,
        message: "अभी भरे कार्मिकों के नाम और उनकी उपस्थिति बदल जाएगी।",
        confirmLabel: "कॉपी करें",
      });
      if (!ok) return;
    }
    const copy = copyFromMonth(prev, key);
    setState((p) => ({ ...p, office: copy.office, staff: copy.staff, attendance: {} }));
    notify(`${monthLabelFromKey(prev.key)} से कार्यालय, कार्मिक और पूर्व CL कॉपी किए गए`, "success");
  };

  const resetAll = async () => {
    const ok = await confirm({
      title: "सभी को ‘उपस्थित’ करें?",
      message: "सभी कार्मिकों की सभी तिथियों की प्रविष्टियाँ ‘उपस्थित’ हो जाएँगी। नाम और अवधि नहीं बदलेंगे।",
      confirmLabel: "उपस्थित करें",
      danger: true,
    });
    if (ok) set("attendance", {});
  };

  const removeRow = (i: number) => {
    const before = s;
    setState((p) => removeStaff(p, i));
    notify(`${s.staff[i].naam || `कार्मिक ${i + 1}`} हटाया गया`, "info", { label: "वापस लाएँ", onClick: () => setState(before) });
  };

  const dashUsed = s.staff.some((_, i) => dates.some((d) => valueFor(s, i, d) === "--"));

  const steps: Step[] = [
    { id: "att-info", label: "पत्रक विवरण", state: s.office.trim() && dates.length ? "done" : "todo", fields: ["att-office", "att-from", "att-to"] },
    { id: "att-grid", label: "उपस्थिति", meta: dates.length ? `${dates.length} दिन, ${s.staff.length} कार्मिक` : undefined,
      state: dates.length && s.staff.every((x) => x.naam.trim()) ? "done" : "todo", fields: ["att-s"] },
  ];

  const editor = (
    <>
      <Section id="att-info" title="पत्रक विवरण" description="कार्यालय, क्रमांक और उपस्थिति अवधि"
        actions={<button type="button" className="btn btn--secondary btn--sm" onClick={copyPrevious}>
          <Copy aria-hidden /> पिछले माह के कार्यालय एवं कार्मिक विवरण कॉपी करें</button>}>
        <div className="form-grid">
          <TextField id="att-office" className="span-2" label="कार्यालय राजकीय" required placeholder="कार्यालय का नाम"
            value={s.office} onChange={(e) => set("office", e.target.value)} error={errs["att-office"]} />
          <TextField id="att-kramank" label="क्रमांक" placeholder="123/2026" value={s.kramank} onChange={(e) => set("kramank", e.target.value)} />
          <DateField id="att-date" label="जावक दिनांक" value={s.date} onChange={(v) => set("date", v)} />
          <TextField id="att-code" label="CODE No." inputMode="numeric" placeholder="4521" value={s.codeno} onChange={(e) => set("codeno", e.target.value)} />
          <DateField id="att-from" className="row-start" label="अवधि — From" required value={s.fromDate} onChange={setFrom} error={errs["att-from"]} />
          <DateField id="att-to" label="अवधि — To" required hint="अधिकतम 31 दिन" min={s.fromDate || undefined}
            value={s.toDate} onChange={setTo} error={errs["att-to"]} />
          <TextAreaField id="att-note" className="span-all" label="नोट" optional rows={2} placeholder="तालिका के नीचे छपेगा"
            hint={dashUsed && !s.note.trim() ? <span className="hint--warn">आपने "--" चुना है। उसका कारण यहाँ लिखें।</span> : undefined}
            value={s.note} onChange={(e) => set("note", e.target.value)} />
        </div>
      </Section>

      <Section id="att-grid" title="उपस्थिति" flush
        description="प्रत्येक खाने पर क्लिक करके स्थिति चुनें। खाली खाने बाय डिफॉल्ट ‘उपस्थित’ पर सेट हैं।"
        footer={<button type="button" className="btn btn--secondary" onClick={addStaff}><Plus aria-hidden /> कार्मिक जोड़ें</button>}>
        {!dates.length ? (
          <div className="section__body"><div className="empty-state">उपस्थिति भरने के लिए ऊपर अवधि (From और To) चुनें।</div></div>
        ) : (
          <div className="section__body">
            <div className="att-toolbar">
              <span className="muted" style={{ fontSize: 13 }}>
                {dates.length} दिन, {s.staff.length} कार्मिक
                {dates.length > 14 && <span className="scroll-hint" style={{ marginLeft: 10 }}>आगे की तिथियों के लिए खिसकाएँ <MoveRight aria-hidden /></span>}
              </span>
              <div className="toolbar">
                <button type="button" className="btn btn--ghost btn--sm" onClick={resetAll}><RotateCcw aria-hidden /> सभी उपस्थित</button>
              </div>
            </div>
            <div className="table-scroll" ref={gridScroll}>
              <table className="att-grid">
                <caption className="visually-hidden">कार्मिक उपस्थिति — तिथिवार</caption>
                <thead>
                  <tr className="att-month">
                    <th className="att-name" rowSpan={2} scope="col">कार्मिक का नाम मय पद</th>
                    {monthGroups(dates).map((g) => <th key={g.label} colSpan={g.count} scope="colgroup">{g.label}</th>)}
                    <th className="att-sum" rowSpan={2} scope="col">CL<br /><small>वर्तमान</small></th>
                    <th className="att-sum" rowSpan={2} scope="col">CL<br /><small>पूर्व</small></th>
                    <th className="att-sum" rowSpan={2} scope="col">कुल<br /><small>CL</small></th>
                    <th rowSpan={2}><span className="visually-hidden">हटाएँ</span></th>
                  </tr>
                  <tr>
                    {dates.map((d) => (
                      <th key={d} scope="col" className={`att-day ${weekday(d) === 0 ? "is-sunday" : ""}`}>
                        {Number(d.slice(8))}<small>{WEEKDAY[weekday(d)]}</small>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {s.staff.map((st, i) => {
                    const sum = summarizeStaff(s, i, dates);
                    const who = st.naam || `कार्मिक ${i + 1}`;
                    return (
                      <tr key={i}>
                        <th className="att-name" scope="row">
                          <input id={`att-s${i}-naam`} className="input" value={st.naam} placeholder={`${i + 1}. नाम / पद`}
                            aria-label={`कार्मिक ${i + 1} का नाम मय पद`} onChange={(e) => setStaff(i, { naam: e.target.value })} />
                        </th>
                        {dates.map((d) => {
                          const v = valueFor(s, i, d) as AttValue;
                          return (
                            <td key={d}>
                              <div className={`att-cell tone-${attTone(v)}`} title={`${who}, ${formatIsoDate(d)}: ${v}`}>
                                <span key={v} className={`att-cell__code ${lastCell === attKey(i, d) ? "is-pop" : ""}`} aria-hidden>{ATT_SHORT[v] ?? v}</span>
                                <select value={v} aria-label={`${who}, ${formatIsoDate(d)}`} onChange={(e) => setCell(i, d, e.target.value)}>
                                  {ATT_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                                </select>
                              </div>
                            </td>
                          );
                        })}
                        <td className="att-sum"><strong>{sum.clCurrent}</strong></td>
                        <td className="att-sum">
                          <input id={`att-s${i}-prevcl`} className="input num" inputMode="numeric" value={String(st.prevCL)} aria-label={`${who}: पूर्व अवधि CL`}
                            aria-invalid={sum.clTotal > CL_LIMIT || undefined} onChange={(e) => setPrevCl(i, e.target.value)} />
                        </td>
                        <td className="att-sum"><strong>{sum.clTotal}</strong></td>
                        <td>
                          <button type="button" className="btn btn--icon" disabled={s.staff.length <= 1}
                            onClick={() => removeRow(i)} aria-label={`${who} को हटाएँ`}><Trash2 aria-hidden /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="att-help">इनमें से कोई ऑप्शन नहीं होने पर <b>"--"</b> करें और नोट में उसका उल्लेख करें। पूर्व और वर्तमान CL का योग {CL_LIMIT} से अधिक नहीं हो सकता।</p>
            <div className="att-legend" aria-label="संकेत">
              {ATT_OPTIONS.map((o) => (
                <span key={o}><i className={`swatch tone-${attTone(o)}`} aria-hidden /> <b>{ATT_SHORT[o]}</b> {o === "--" ? "इनमें से कोई नहीं" : o}</span>
              ))}
            </div>
          </div>
        )}
      </Section>
    </>
  );

  return (
    <ReportWorkspace
      module="att"
      eyebrow="Staff Attendance"
      title="कार्मिक उपस्थिति पत्रक"
      description="31 दिन तक का तिथिवार पत्रक, माहवार शीर्षक और CL गणना, A4 लैंडस्केप में।"
      orientation="landscape"
      layout="tabs"
      editor={editor}
      sections={attendanceSections(docState)}
      frameClass="doc-landscape"
      steps={steps}
      progress={attProgress(s)}
      pdfTitle={() => `उपस्थिति पत्रक — ${s.office} — ${formatIsoDate(s.fromDate)} से ${formatIsoDate(s.toDate)}`}
      resetMessage="इस फ़ॉर्म का सारा डेटा हटा दिया जाएगा। डाउनलोड हो चुकी रिपोर्ट ‘हाल की रिपोर्ट’ में बनी रहेंगी।"
      onExported={draft.markExported}
      validate={() => validateAtt(s)}
      onValidated={(list) => setErrs(Object.fromEntries(list.map((e) => [e.field, e.message])))}
      pdfFileName={() => safeFileName(["Attendance", s.office, fileDate(s.fromDate), "to", fileDate(s.toDate)], "pdf")}
      historyEntry={() => ({
        title: "उपस्थिति पत्रक", subtitle: s.office,
        period: `${formatIsoDate(s.fromDate)} – ${formatIsoDate(s.toDate)}`, snapshot: JSON.stringify(s),
      })}
      restored={draft.restored}
      saveFailed={draft.saveFailed}
      reset={draft.reset}
    />
  );
}
