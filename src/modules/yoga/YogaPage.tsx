import { useDeferredValue, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { NumberRoll } from "@/components/NumberRoll";
import { yogaProgress } from "@/domain/progress";
import { useListKeys } from "@/hooks/useStableKeys";
import { Plus, Trash2 } from "lucide-react";
import { HINDI_MONTHS, formatRupees, sanitizeDecimal } from "@/domain/common";
import {
  YOGA_CAP, YOGA_GENDERS, YOGA_MAX_IEC_HOURS_MALE, YOGA_RATE_PER_HOUR, calcYogaRow, createYogaState, emptyInstructor,
  encodeMonth, monthLabel, normalizeYoga, validateYoga, yogaTotal, type YogaInstructor, type YogaState,
} from "@/domain/yoga";
import { safeFileName } from "@/export/filename";
import { useDraft } from "@/hooks/useDraft";
import { ReportWorkspace, type Step } from "@/components/ReportWorkspace";
import { useToast } from "@/components/Toast";
import { Section } from "@/components/Section";
import { DateField, SelectField, TextField } from "@/components/Field";
import { yogaSections } from "./YogaDocument";

const create = () => createYogaState();

function monthOptions(current: number): { value: number; label: string }[] {
  const y = new Date().getFullYear();
  const opts: { value: number; label: string }[] = [];
  for (let year = y - 1; year <= y + 2; year++) {
    HINDI_MONTHS.forEach((m, mi) => opts.push({ value: encodeMonth(mi, year), label: `${m} ${year}` }));
  }
  return opts.some((o) => o.value === current) ? opts : [{ value: current, label: monthLabel(current) }, ...opts];
}

export function YogaPage() {
  const draft = useDraft<YogaState>("yog", normalizeYoga, create);
  const { state: s, setState } = draft;
  const [errs, setErrs] = useState<Record<string, string>>({});
  const docState = useDeferredValue(s);
  const rowKeysList = useListKeys(s.rows.length);
  const rowKeys = rowKeysList.keys;
  const notify = useToast();

  const set = <K extends keyof YogaState>(k: K, v: YogaState[K]) => setState((p) => ({ ...p, [k]: v }));
  const setRow = (i: number, patch: Partial<YogaInstructor>) =>
    setState((p) => ({ ...p, rows: p.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const addRow = () => {
    setState((p) => ({ ...p, rows: [...p.rows, emptyInstructor()] }));
    requestAnimationFrame(() => document.getElementById(`yog-r${s.rows.length}-naam`)?.focus());
  };

  /** Hours cannot be typed past what is payable, so the box always shows what is calculated. */
  const limitHours = (raw: string, max: number, what: string) => {
    const value = sanitizeDecimal(raw);
    if ((parseFloat(value) || 0) <= max) return value;
    notify(`${what}: अधिकतम ${max} घंटे`);
    return String(max);
  };
  const capped = (v: number | string, max: number) => ((parseFloat(String(v)) || 0) > max ? String(max) : String(v));

  const removeRow = (i: number) => {
    const removed = s.rows[i];
    rowKeysList.remove(i);
    setState((p) => ({ ...p, rows: p.rows.filter((_, j) => j !== i) }));
    notify(`प्रशिक्षक ${i + 1}${removed.naam ? ` (${removed.naam})` : ""} हटाया गया`, "info", {
      label: "वापस लाएँ",
      onClick: () => { rowKeysList.insert(i); setState((p) => ({ ...p, rows: [...p.rows.slice(0, i), removed, ...p.rows.slice(i)] })); },
    });
  };

  const named = s.rows.filter((r) => r.naam.trim()).length;
  const steps: Step[] = [
    { id: "yog-info", label: "रिपोर्ट विवरण", state: s.centerName.trim() && s.date ? "done" : "todo", fields: ["yog-center", "yog-date"] },
    { id: "yog-rows", label: "प्रशिक्षक", meta: `${named}/${s.rows.length}`, state: named === s.rows.length ? "done" : "todo", fields: ["yog-r"] },
  ];

  const editor = (
    <>
      <Section id="yog-info" title="रिपोर्ट विवरण" description="केंद्र और माह की जानकारी">
        <div className="form-grid">
          <TextField id="yog-center" className="span-2" label="केंद्र का नाम" required placeholder="केंद्र का पूरा नाम"
            value={s.centerName} onChange={(e) => set("centerName", e.target.value)} error={errs["yog-center"]} />
          <TextField id="yog-kramank" label="क्रमांक" optional placeholder="123/2026" value={s.kramank} onChange={(e) => set("kramank", e.target.value)} />
          <DateField id="yog-date" label="दिनांक" required value={s.date} onChange={(v) => set("date", v)} error={errs["yog-date"]} />
          <SelectField id="yog-month" label="माह" value={s.monthEnc} onChange={(e) => set("monthEnc", Number(e.target.value))}>
            {monthOptions(s.monthEnc).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </SelectField>
        </div>
      </Section>

      <Section id="yog-rows" title="योग प्रशिक्षक विवरण" flush
        description={`दर ₹${YOGA_RATE_PER_HOUR}/घंटा · अधिकतम पुरुष ${formatRupees(YOGA_CAP.पुरुष)}, महिला ${formatRupees(YOGA_CAP.महिला)} · IEC अधिकतम ${YOGA_MAX_IEC_HOURS_MALE} घंटे (केवल पुरुष)`}
        footer={<>
          <button type="button" className="btn btn--secondary" onClick={addRow}><Plus aria-hidden /> प्रशिक्षक जोड़ें</button>
          <span className="muted" style={{ marginLeft: "auto", alignSelf: "center", fontWeight: 600 }}>कुल भुगतान: <span className="num"><NumberRoll value={yogaTotal(s)} /></span></span>
        </>}>
        <div className="table-scroll">
          <table className="entry-table">
            <caption className="visually-hidden">योग प्रशिक्षक</caption>
            <thead>
              <tr>
                <th className="center">क्र.</th><th>नाम</th><th>महिला / पुरुष</th>
                <th className="center">जन सामान्य घंटे</th><th className="center">IEC घंटे</th>
                <th className="num">कुल घंटे</th><th className="num">भुगतान</th><th><span className="visually-hidden">हटाएँ</span></th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
              {s.rows.map((r, i) => {
                const c = calcYogaRow(r, s.monthEnc);
                const female = r.gender === "महिला";
                const nameErr = errs[`yog-r${i}-naam`];
                return (
                  <m.tr key={rowKeys[i]} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10, transition: { duration: 0.18 } }}>
                    <td className="idx">{i + 1}</td>
                    <td style={{ minWidth: 160 }}>
                      <input id={`yog-r${i}-naam`} className="input" value={r.naam} placeholder="नाम" aria-label={`प्रशिक्षक ${i + 1} का नाम`}
                        aria-invalid={nameErr ? true : undefined} onChange={(e) => setRow(i, { naam: e.target.value })} />
                      {nameErr && <span className="field__error">नाम आवश्यक है</span>}
                    </td>
                    <td style={{ width: 110 }}>
                      <select className="input" value={r.gender} aria-label={`प्रशिक्षक ${i + 1}: महिला / पुरुष`}
                        onChange={(e) => setRow(i, { gender: e.target.value as YogaInstructor["gender"], ...(e.target.value === "महिला" ? { iecHours: 0 } : {}) })}>
                        {YOGA_GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </td>
                    <td style={{ width: 96 }}>
                      <input className="input input--center num" inputMode="decimal" value={capped(r.janHours, c.days)} aria-label={`प्रशिक्षक ${i + 1}: जन सामान्य योग घंटे`}
                        onChange={(e) => setRow(i, { janHours: limitHours(e.target.value, c.days, "इस माह") })} />
                      <span className="field__hint">अधिकतम {c.days}</span>
                    </td>
                    <td style={{ width: 84 }}>
                      {female ? (
                        <input className="input input--center" value="N/A" disabled aria-label="IEC घंटे — महिला प्रशिक्षक हेतु लागू नहीं" />
                      ) : (
                        <input className="input input--center num" inputMode="decimal" value={capped(r.iecHours, YOGA_MAX_IEC_HOURS_MALE)} aria-label={`प्रशिक्षक ${i + 1}: IEC कार्यक्रम घंटे`}
                          onChange={(e) => setRow(i, { iecHours: limitHours(e.target.value, YOGA_MAX_IEC_HOURS_MALE, "IEC") })} />
                      )}
                      {!female && <span className="field__hint">अधिकतम {YOGA_MAX_IEC_HOURS_MALE}</span>}
                    </td>
                    <td className="num result">{c.total}</td>
                    <td className="num result">
                      {formatRupees(c.payment)}
                      {c.capped && <span className="field__hint" style={{ display: "block", fontWeight: 400 }}>सीमा लागू</span>}
                    </td>
                    <td style={{ width: 40 }}>
                      <button type="button" className="btn btn--icon" disabled={s.rows.length <= 1}
                        onClick={() => removeRow(i)}
                        aria-label={`प्रशिक्षक ${i + 1} हटाएँ`}><Trash2 aria-hidden /></button>
                    </td>
                  </m.tr>
                );
              })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </Section>
    </>
  );

  const fileParts = ["Yoga", s.centerName, monthLabel(s.monthEnc)];
  return (
    <ReportWorkspace
      module="yog"
      eyebrow="Yoga Instructor"
      title="योग प्रशिक्षक मानदेय उपस्थिति पत्रक"
      description="घंटों के आधार पर मानदेय की स्वचालित गणना, पुरुष/महिला सीमा सहित, A4 पोर्ट्रेट में।"
      orientation="portrait"
      layout="split"
      editor={editor}
      sections={yogaSections(docState)}
      frameClass="doc-portrait"
      steps={steps}
      progress={yogaProgress(s)}
      pdfTitle={() => `योग प्रशिक्षक मानदेय — ${s.centerName} — ${monthLabel(s.monthEnc)}`}
      resetMessage="इस फ़ॉर्म का सारा डेटा हटा दिया जाएगा। डाउनलोड हो चुकी रिपोर्ट ‘हाल की रिपोर्ट’ में बनी रहेंगी।"
      onExported={draft.markExported}
      validate={() => validateYoga(s)}
      onValidated={(list) => setErrs(Object.fromEntries(list.map((e) => [e.field, e.message])))}
      pdfFileName={() => safeFileName(fileParts, "pdf")}
      historyEntry={() => ({ title: "योग प्रशिक्षक रिपोर्ट", subtitle: s.centerName, period: monthLabel(s.monthEnc), snapshot: JSON.stringify(s) })}
      restored={draft.restored}
      saveFailed={draft.saveFailed}
      reset={draft.reset}
    />
  );
}
