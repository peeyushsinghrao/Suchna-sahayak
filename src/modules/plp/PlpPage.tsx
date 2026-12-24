import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { NumberRoll } from "@/components/NumberRoll";
import { listItem } from "@/components/Motion";
import { plpProgress } from "@/domain/progress";
import { useListKeys } from "@/hooks/useStableKeys";
import { Copy, Plus, Trash2 } from "lucide-react";
import { HINDI_MONTHS, formatRupees, isValidAccount, isValidIfsc, isValidMobile, sanitizeDecimal, sanitizeDigits } from "@/domain/common";
import {
  PLP_BASE_PAY, PLP_DESIGNATIONS, PLP_INDICATORS, PLP_MAX_TOTAL, createPlpState, emptyPlpStaff, normalizePlp,
  summarizePlp, validatePlp, type PlpStaff, type PlpState,
} from "@/domain/plp";
import {
  copyStaff, hasAnyData, hasStaffData, monthKey, monthLabelFromKey, normalizeMonths, previousRecord, recordForMonth,
  type PlpMonths,
} from "@/domain/plpMonths";
import { plpSheet } from "@/export/sheets";
import { safeFileName } from "@/export/filename";
import { STORAGE_KEYS, readJson, writeJson } from "@/storage/local";
import { useDraft } from "@/hooks/useDraft";
import { ReportWorkspace, type Step } from "@/components/ReportWorkspace";
import { Section } from "@/components/Section";
import { SelectField, TextField } from "@/components/Field";
import { useToast } from "@/components/Toast";
import { useConfirm } from "@/components/ConfirmDialog";
import { plpSections } from "./PlpDocument";

const create = () => createPlpState();
const readMonths = (): PlpMonths => normalizeMonths(readJson(STORAGE_KEYS.plpMonths));
const writeMonths = (m: PlpMonths) => writeJson(STORAGE_KEYS.plpMonths, m);

function pctTone(pct: number) {
  if (pct > 70) return "pill--good";
  if (pct >= 31) return "pill--mid";
  return "pill--none";
}

function yearOptions(current: string): string[] {
  const y = new Date().getFullYear();
  const years = [-2, -1, 0, 1, 2, 3].map((d) => String(y + d));
  return years.includes(current) ? years : [current, ...years];
}

export function PlpPage() {
  const draft = useDraft<PlpState>("plp", normalizePlp, create);
  const { state: s, setState } = draft;
  const notify = useToast();
  const confirm = useConfirm();
  const sum = useMemo(() => summarizePlp(s), [s]);
  const docState = useDeferredValue(s);
  const docSum = useMemo(() => summarizePlp(docState), [docState]);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const key = monthKey(s.maah, s.varsh);
  const staffKeysList = useListKeys(s.karmachari.length);
  const staffKeys = staffKeysList.keys;

  // Keep this month's record in the month archive (it feeds next month's staff list).
  useEffect(() => {
    if (!key || !hasAnyData(s)) return;
    const t = setTimeout(() => { const m = readMonths(); m[key] = s; writeMonths(m); }, 400);
    return () => clearTimeout(t);
  }, [s, key]);

  const set = <K extends keyof PlpState>(k: K, v: PlpState[K]) => setState((p) => ({ ...p, [k]: v }));
  const changePeriod = (maah: string, varsh: string) => {
    const months = readMonths();
    if (key && hasAnyData(s)) months[key] = s;
    writeMonths(months);
    const nextKey = monthKey(maah, varsh);
    const existing = Boolean(nextKey && months[nextKey]);
    const next = recordForMonth(months, s, maah, varsh);
    setState(next);
    if (!existing) {
      const prev = nextKey ? previousRecord(months, nextKey) : null;
      notify(prev
        ? `${maah} ${varsh}: कर्मचारी विवरण ${monthLabelFromKey(prev.key)} से लिया गया। लक्ष्य व प्राप्ति नए भरें।`
        : `${maah} ${varsh} की नई रिपोर्ट`);
    } else {
      notify(`${maah} ${varsh} की सहेजी गई रिपोर्ट खोली गई`);
    }
  };

  const setRow = (i: number, field: "lakshya" | "prapti", v: string) =>
    setState((p) => ({ ...p, rows: p.rows.map((r, j) => (j === i ? { ...r, [field]: sanitizeDecimal(v) } : r)) }));
  const setStaff = (i: number, field: keyof PlpStaff, v: string) =>
    setState((p) => ({ ...p, karmachari: p.karmachari.map((k, j) => (j === i ? { ...k, [field]: v } : k)) }));
  const addStaff = () => {
    setState((p) => ({ ...p, karmachari: [...p.karmachari, emptyPlpStaff()] }));
    requestAnimationFrame(() => document.getElementById(`plp-k${s.karmachari.length}-naam`)?.focus());
  };
  const removeStaff = (i: number) => {
    const removed = s.karmachari[i];
    staffKeysList.remove(i);
    setState((p) => ({ ...p, karmachari: p.karmachari.filter((_, j) => j !== i) }));
    notify(`कर्मचारी ${i + 1}${removed.naam ? ` (${removed.naam})` : ""} हटाया गया`, "info", {
      label: "वापस लाएँ",
      onClick: () => { staffKeysList.insert(i); setState((p) => ({ ...p, karmachari: [...p.karmachari.slice(0, i), removed, ...p.karmachari.slice(i)] })); },
    });
  };

  const copyPreviousStaff = async () => {
    const months = readMonths();
    const prev = key ? previousRecord(months, key) : null;
    if (!prev) { notify("इससे पहले के किसी माह का कर्मचारी विवरण सहेजा नहीं है"); return; }
    if (hasStaffData(s.karmachari)) {
      const ok = await confirm({
        title: `${monthLabelFromKey(prev.key)} का कर्मचारी विवरण कॉपी करें?`,
        message: "तालिका 2 में अभी भरा कर्मचारी विवरण बदल जाएगा। भुगतान राशि इस माह के आँकड़ों से फिर से गणना होगी।",
        confirmLabel: "कॉपी करें",
      });
      if (!ok) return;
    }
    setState((p) => ({ ...p, karmachari: copyStaff(prev.record.karmachari) }));
    notify(`${monthLabelFromKey(prev.key)} का कर्मचारी विवरण कॉपी किया गया`, "success");
  };

  /** Inline message: export-time error first, otherwise a live format check. */
  const formatError = (i: number, field: "bank_khataa" | "ifsc" | "mobile"): string | undefined => {
    const id = `plp-k${i}-${field}`;
    if (errs[id]) return errs[id];
    const v = s.karmachari[i][field];
    if (!v) return undefined;
    if (field === "ifsc" && v.length >= 11 && !isValidIfsc(v)) return "IFSC अमान्य (उदाहरण: SBIN0001234)";
    if (field === "mobile" && v.length === 10 && !isValidMobile(v)) return "10 अंकों का मोबाइल नंबर";
    if (field === "bank_khataa" && v.length >= 9 && !isValidAccount(v)) return "केवल अंक, कम से कम 9";
    return undefined;
  };

  const filled = s.rows.filter((r) => r.lakshya !== "" && r.prapti !== "").length;
  const steps: Step[] = [
    { id: "plp-info", label: "रिपोर्ट विवरण", state: s.ahwcName.trim() && s.jila.trim() ? "done" : "todo", fields: ["plp-ahwc", "plp-jila"] },
    { id: "plp-t1", label: "लक्ष्य व प्राप्ति", meta: `${filled}/10`, state: filled === 10 ? "done" : "todo", fields: [] },
    { id: "plp-t2", label: "कर्मचारी", meta: String(s.karmachari.length),
      state: s.karmachari.every((k) => k.pad) && hasStaffData(s.karmachari) ? "done" : "todo", fields: ["plp-k"] },
  ];

  const editor = (
    <>
      <Section id="plp-info" title="रिपोर्ट विवरण" description="AHWC और माह की जानकारी। हर माह की रिपोर्ट अलग सहेजी जाती है।">
        <div className="form-grid">
          <TextField id="plp-ahwc" className="span-2" label="AHWC नाम" required placeholder="जैसे: AHWC खजूरी बाजार"
            value={s.ahwcName} onChange={(e) => set("ahwcName", e.target.value)} error={errs["plp-ahwc"]} />
          <TextField id="plp-jila" label="जिला" required placeholder="जैसे: जयपुर"
            value={s.jila} onChange={(e) => set("jila", e.target.value)} error={errs["plp-jila"]} />
          <SelectField id="plp-maah" label="माह" value={s.maah} onChange={(e) => changePeriod(e.target.value, s.varsh)}>
            {HINDI_MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
          </SelectField>
          <SelectField id="plp-varsh" label="वर्ष" value={s.varsh} onChange={(e) => changePeriod(s.maah, e.target.value)}>
            {yearOptions(s.varsh).map((y) => <option key={y} value={y}>{y}</option>)}
          </SelectField>
        </div>
      </Section>

      <Section id="plp-t1" title="तालिका 1 — लक्ष्य एवं प्राप्ति" flush
        description="हर माह नए लक्ष्य व प्राप्ति भरें। प्रतिशत और राशि अपने आप गणना होती है। Enter दबाकर अगले खाने पर जाएँ।">
        <div className="section__body" style={{ paddingBottom: 0 }}>
          <div className="metrics">
            <div className="metric"><div className="metric__label">कुल प्रोत्साहन राशि</div>
              <div className="metric__value"><NumberRoll value={sum.totalAmount} /></div>
              <div className="metric__note">अधिकतम {formatRupees(PLP_MAX_TOTAL)}</div></div>
            <div className="metric"><div className="metric__label">प्रदर्शन</div>
              <div className="metric__value"><NumberRoll value={sum.performancePct} kind="percent" /></div>
              <div className="metric__note">कुल राशि ÷ ₹5,000</div></div>
            <div className="metric"><div className="metric__label">कुल कर्मचारी भुगतान</div>
              <div className="metric__value"><NumberRoll value={sum.totalPayment} /></div>
              <div className="metric__note">{s.karmachari.length} कर्मचारी</div></div>
          </div>
        </div>
        <div className="table-scroll" style={{ paddingTop: 16 }}>
          <table className="entry-table">
            <caption className="visually-hidden">प्रदर्शन सूचक</caption>
            <thead>
              <tr><th className="center">क्र.</th><th>कार्य का नाम</th><th>लक्ष्य</th><th>प्राप्ति</th><th className="num">प्रतिशत</th><th className="num">राशि</th></tr>
            </thead>
            <tbody>
              {s.rows.map((r, i) => (
                <tr key={i}>
                  <td className="idx">{i + 1}</td>
                  <td className="label-cell" id={`plp-ind-${i}`}>{PLP_INDICATORS[i]}</td>
                  <td style={{ width: 94 }}>
                    <input className="input input--center num" inputMode="decimal" placeholder="0" value={r.lakshya}
                      aria-label="लक्ष्य" aria-describedby={`plp-ind-${i}`} onChange={(e) => setRow(i, "lakshya", e.target.value)} />
                  </td>
                  <td style={{ width: 94 }}>
                    <input className="input input--center num" inputMode="decimal" placeholder="0" value={r.prapti}
                      aria-label="प्राप्ति" aria-describedby={`plp-ind-${i}`} onChange={(e) => setRow(i, "prapti", e.target.value)} />
                  </td>
                  <td className="num"><span className={`pill ${pctTone(sum.indicators[i].pct)}`}>{sum.indicators[i].pct}%</span></td>
                  <td className="num result">{formatRupees(sum.indicators[i].amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr><td colSpan={4} style={{ textAlign: "right" }}>कुल</td>
                <td className="num">{sum.performancePct}%</td><td className="num">{formatRupees(sum.totalAmount)}</td></tr>
            </tfoot>
          </table>
        </div>
      </Section>

      <Section id="plp-t2" title="तालिका 2 — कर्मचारी विवरण एवं भुगतान"
        description="कर्मचारियों के नाम व बैंक विवरण माह बदलने पर स्वतः सुरक्षित रहते हैं।"
        actions={<button type="button" className="btn btn--secondary btn--sm" onClick={copyPreviousStaff}>
          <Copy aria-hidden /> पिछले माह के कार्मिक विवरण कॉपी करें</button>}
        footer={<>
          <button type="button" className="btn btn--secondary" onClick={addStaff}><Plus aria-hidden /> कर्मचारी जोड़ें</button>
          <span className="muted" style={{ fontSize: 13, marginLeft: "auto" }}>
            भुगतान = प्रदर्शन % × आधार राशि ({PLP_DESIGNATIONS.map((d) => `${d} ₹${PLP_BASE_PAY[d]}`).join(", ")})
          </span>
        </>}>
        <div className="staff-list">
          <AnimatePresence initial={false}>
          {s.karmachari.map((k, i) => (
            <m.div key={staffKeys[i]} className="staff-list__item" {...listItem}>
            <fieldset className="staff-card">
              <legend className="visually-hidden">कर्मचारी {i + 1}</legend>
              <div className="staff-card__head">
                <span aria-hidden>कर्मचारी {i + 1}</span>
                <span className="staff-card__pay num" title="भुगतान"><NumberRoll value={sum.payments[i]} /></span>
                {s.karmachari.length > 1 && (
                  <button type="button" className="btn btn--danger btn--sm" onClick={() => removeStaff(i)}>
                    <Trash2 aria-hidden /> हटाएँ<span className="visually-hidden"> कर्मचारी {i + 1}</span>
                  </button>
                )}
              </div>
              <div className="form-grid">
                <TextField id={`plp-k${i}-naam`} label="नाम" value={k.naam} onChange={(e) => setStaff(i, "naam", e.target.value)} />
                <SelectField id={`plp-k${i}-pad`} label="पद" required value={k.pad} error={errs[`plp-k${i}-pad`]}
                  onChange={(e) => setStaff(i, "pad", e.target.value)}>
                  <option value="">— चुनें —</option>
                  {PLP_DESIGNATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                </SelectField>
                <TextField id={`plp-k${i}-bank_khataa`} label="बैंक खाता संख्या" inputMode="numeric" value={k.bank_khataa}
                  onChange={(e) => setStaff(i, "bank_khataa", sanitizeDigits(e.target.value, 20))} error={formatError(i, "bank_khataa")}
                  valid={isValidAccount(k.bank_khataa)} />
                <TextField id={`plp-k${i}-bank_naam`} label="बैंक का नाम" value={k.bank_naam} onChange={(e) => setStaff(i, "bank_naam", e.target.value)} />
                <TextField id={`plp-k${i}-ifsc`} label="IFSC" placeholder="जैसे: SBIN0001234" maxLength={11} value={k.ifsc}
                  onChange={(e) => setStaff(i, "ifsc", e.target.value.toUpperCase().replace(/\s/g, ""))} error={formatError(i, "ifsc")}
                  valid={isValidIfsc(k.ifsc)} />
                <TextField id={`plp-k${i}-mobile`} label="मोबाइल" inputMode="tel" value={k.mobile}
                  onChange={(e) => setStaff(i, "mobile", sanitizeDigits(e.target.value, 10))} error={formatError(i, "mobile")}
                  valid={isValidMobile(k.mobile)} />
              </div>
            </fieldset>
            </m.div>
          ))}
          </AnimatePresence>
        </div>
      </Section>
    </>
  );

  const fileParts = ["PLP", s.ahwcName, s.maah, s.varsh];
  return (
    <ReportWorkspace
      module="plp"
      eyebrow="PLP Report"
      title="मासिक प्रदर्शन आधारित प्रोत्साहन रिपोर्ट"
      description="AHWC के 10 सूचकों पर प्रोत्साहन राशि और कर्मचारीवार भुगतान, A4 पोर्ट्रेट में।"
      orientation="portrait"
      layout="split"
      editor={editor}
      sections={plpSections(docState, docSum)}
      frameClass="doc-portrait"
      steps={steps}
      progress={plpProgress(s)}
      validate={() => validatePlp(s)}
      onValidated={(list) => setErrs(Object.fromEntries(list.map((e) => [e.field, e.message])))}
      pdfFileName={() => safeFileName(fileParts, "pdf")}
      pdfTitle={() => `PLP रिपोर्ट — ${s.ahwcName} — ${s.maah} ${s.varsh}`}
      excel={() => ({ ...plpSheet(s), fileName: safeFileName(fileParts, "xlsx") })}
      historyEntry={() => ({ title: "PLP रिपोर्ट", subtitle: s.ahwcName, period: `${s.maah} ${s.varsh}`, snapshot: JSON.stringify(s) })}
      restored={draft.restored}
      saveFailed={draft.saveFailed}
      resetMessage={`${s.maah} ${s.varsh} की तालिका 1 और कर्मचारी विवरण हटा दिए जाएँगे। AHWC नाम, जिला और दूसरे माह की रिपोर्ट नहीं बदलेंगी।`}
      reset={() => {
        const m = readMonths();
        if (key) { delete m[key]; writeMonths(m); }
        setState((p) => ({ ...create(), ahwcName: p.ahwcName, jila: p.jila, maah: p.maah, varsh: p.varsh }));
      }}
    />
  );
}
