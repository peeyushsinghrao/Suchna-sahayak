import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { HINDI_MONTHS, formatRupees, isValidAccount, isValidIfsc, isValidMobile, sanitizeDecimal, sanitizeDigits } from "@/domain/common";
import {
  PLP_BASE_PAY, PLP_DESIGNATIONS, PLP_INDICATORS, PLP_MAX_TOTAL, createPlpState, emptyPlpStaff, normalizePlp,
  summarizePlp, validatePlp, type PlpStaff, type PlpState,
} from "@/domain/plp";
import { plpSheet } from "@/export/sheets";
import { safeFileName } from "@/export/filename";
import { useDraft } from "@/hooks/useDraft";
import { ReportWorkspace } from "@/components/ReportWorkspace";
import { Section } from "@/components/Section";
import { SelectField, TextField } from "@/components/Field";
import { PlpDocument } from "./PlpDocument";

const create = () => createPlpState();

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
  const sum = useMemo(() => summarizePlp(s), [s]);
  const [errs, setErrs] = useState<Record<string, string>>({});

  const set = <K extends keyof PlpState>(k: K, v: PlpState[K]) => setState((p) => ({ ...p, [k]: v }));
  const setRow = (i: number, field: "lakshya" | "prapti", v: string) =>
    setState((p) => ({ ...p, rows: p.rows.map((r, j) => (j === i ? { ...r, [field]: sanitizeDecimal(v) } : r)) }));
  const setStaff = (i: number, field: keyof PlpStaff, v: string) =>
    setState((p) => ({ ...p, karmachari: p.karmachari.map((k, j) => (j === i ? { ...k, [field]: v } : k)) }));
  const removeStaff = (i: number) => setState((p) => ({ ...p, karmachari: p.karmachari.filter((_, j) => j !== i) }));
  const addStaff = () => {
    setState((p) => ({ ...p, karmachari: [...p.karmachari, emptyPlpStaff()] }));
    requestAnimationFrame(() => document.getElementById(`plp-k${s.karmachari.length}-naam`)?.focus());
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

  const editor = (
    <>
      <Section id="plp-info" title="रिपोर्ट विवरण" description="AHWC और अवधि की जानकारी">
        <div className="form-grid">
          <TextField id="plp-ahwc" className="span-2" label="AHWC नाम" required placeholder="जैसे: AHWC खजूरी बाजार"
            value={s.ahwcName} onChange={(e) => set("ahwcName", e.target.value)} error={errs["plp-ahwc"]} />
          <TextField id="plp-jila" label="जिला" required placeholder="जैसे: जयपुर"
            value={s.jila} onChange={(e) => set("jila", e.target.value)} error={errs["plp-jila"]} />
          <SelectField id="plp-maah" label="माह" value={s.maah} onChange={(e) => set("maah", e.target.value)}>
            {HINDI_MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
          </SelectField>
          <SelectField id="plp-varsh" label="वर्ष" value={s.varsh} onChange={(e) => set("varsh", e.target.value)}>
            {yearOptions(s.varsh).map((y) => <option key={y} value={y}>{y}</option>)}
          </SelectField>
        </div>
      </Section>

      <Section id="plp-t1" title="तालिका 1 — कार्य विवरण एवं प्रदर्शन" flush
        description="प्रत्येक सूचक का लक्ष्य और प्राप्ति भरें; प्रतिशत और राशि अपने आप गणना होती है।">
        <div className="section__body" style={{ paddingBottom: 0 }}>
          <div className="metrics">
            <div className="metric"><div className="metric__label">कुल प्रोत्साहन राशि</div>
              <div className="metric__value">{formatRupees(sum.totalAmount)}</div>
              <div className="metric__note">अधिकतम {formatRupees(PLP_MAX_TOTAL)}</div></div>
            <div className="metric"><div className="metric__label">प्रदर्शन</div>
              <div className="metric__value">{sum.performancePct}%</div>
              <div className="metric__note">कुल राशि ÷ ₹5,000</div></div>
            <div className="metric"><div className="metric__label">कुल कर्मचारी भुगतान</div>
              <div className="metric__value">{formatRupees(sum.totalPayment)}</div>
              <div className="metric__note">{s.karmachari.length} कर्मचारी</div></div>
          </div>
        </div>
        <div className="table-scroll" style={{ padding: "16px 0 0" }}>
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
                  <td style={{ width: 92 }}>
                    <input className="input input--center num" inputMode="decimal" placeholder="0" value={r.lakshya}
                      aria-label={`लक्ष्य`} aria-describedby={`plp-ind-${i}`} onChange={(e) => setRow(i, "lakshya", e.target.value)} />
                  </td>
                  <td style={{ width: 92 }}>
                    <input className="input input--center num" inputMode="decimal" placeholder="0" value={r.prapti}
                      aria-label={`प्राप्ति`} aria-describedby={`plp-ind-${i}`} onChange={(e) => setRow(i, "prapti", e.target.value)} />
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

      <Section id="plp-t2" title="तालिका 2 — कर्मचारी भुगतान विवरण"
        description={`भुगतान = प्रदर्शन % × पद की आधार राशि (${PLP_DESIGNATIONS.map((d) => `${d} ₹${PLP_BASE_PAY[d]}`).join(", ")})`}
        footer={<button type="button" className="btn btn--secondary" onClick={addStaff}><Plus aria-hidden /> कर्मचारी जोड़ें</button>}>
        <div style={{ display: "grid", gap: 16 }}>
          {s.karmachari.map((k, i) => (
            <fieldset key={i} className="staff-card">
              <legend className="visually-hidden">कर्मचारी {i + 1}</legend>
              <div className="staff-card__head">
                <span aria-hidden>कर्मचारी {i + 1}</span>
                <span className="staff-card__pay num" title="भुगतान">{formatRupees(sum.payments[i])}</span>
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
                  onChange={(e) => setStaff(i, "bank_khataa", sanitizeDigits(e.target.value, 20))} error={formatError(i, "bank_khataa")} />
                <TextField id={`plp-k${i}-bank_naam`} label="बैंक का नाम" value={k.bank_naam} onChange={(e) => setStaff(i, "bank_naam", e.target.value)} />
                <TextField id={`plp-k${i}-ifsc`} label="IFSC" placeholder="जैसे: SBIN0001234" maxLength={11} value={k.ifsc}
                  onChange={(e) => setStaff(i, "ifsc", e.target.value.toUpperCase().replace(/\s/g, ""))} error={formatError(i, "ifsc")} />
                <TextField id={`plp-k${i}-mobile`} label="मोबाइल" inputMode="tel" value={k.mobile}
                  onChange={(e) => setStaff(i, "mobile", sanitizeDigits(e.target.value, 10))} error={formatError(i, "mobile")} />
              </div>
            </fieldset>
          ))}
        </div>
      </Section>
    </>
  );

  return (
    <ReportWorkspace
      module="plp"
      eyebrow="PLP Report"
      title="मासिक प्रदर्शन आधारित प्रोत्साहन रिपोर्ट"
      description="AHWC के 10 सूचकों पर प्रोत्साहन राशि और कर्मचारी भुगतान — A4 पोर्ट्रेट PDF, प्रिंट और Excel।"
      orientation="portrait"
      layout="split"
      editor={editor}
      document={<PlpDocument s={s} sum={sum} />}
      validate={() => validatePlp(s)}
      onValidated={(list) => setErrs(Object.fromEntries(list.map((e) => [e.field, e.message])))}
      pdfFileName={() => safeFileName(["PLP", s.ahwcName, s.maah, s.varsh], "pdf")}
      excel={() => ({ ...plpSheet(s), fileName: safeFileName(["PLP", s.ahwcName, s.maah, s.varsh], "xlsx") })}
      historyEntry={() => ({ title: "PLP रिपोर्ट", subtitle: s.ahwcName, period: `${s.maah} ${s.varsh}`, snapshot: JSON.stringify(s) })}
      restored={draft.restored}
      saveFailed={draft.saveFailed}
      markExported={draft.markExported}
      reset={draft.reset}
    />
  );
}
