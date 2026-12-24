import { formatIsoDate, formatRupees } from "@/domain/common";
import { calcYogaRow, monthLabel, yogaTotal, type YogaState } from "@/domain/yoga";
import type { DocSection } from "@/documents/PagedDocument";

const HEADS = ["क्र.सं.", "नाम योग प्रशिक्षक", "महिला / पुरुष", "दिवस संख्या", "जन सामान्य योग घंटे", "IEC कार्यक्रम घंटे", "कुल घंटे", "दर ₹250/-", "कुल भुगतान राशि (₹)"];
const WIDTHS = ["5%", "20%", "12%", "8%", "12%", "10%", "8%", "10%", "15%"];

/** The printed yoga honorarium sheet as page sections. Wording and layout carried over from v1. */
export function yogaSections(s: YogaState): DocSection[] {
  return [
    { kind: "block", node: (
      <div className="yog-doc-header">
        <div className="yog-doc-main-title">आयुर्वेद विभाग राजस्थान सरकार</div>
        <div className="yog-doc-office">कार्यालय — आयुष्मान आरोग्य मंदिर राजकीय {s.centerName || "—"}</div>
        <div className="yog-doc-meta">
          <span>क्रमांक: {s.kramank || "—"}</span>
          <span>दिनांक: {formatIsoDate(s.date) || "—"}</span>
        </div>
        <div className="yog-doc-report-title">योग प्रशिक्षक मानदेय उपस्थिति पत्रक</div>
        <div className="yog-doc-month-line">माह — {monthLabel(s.monthEnc)}</div>
      </div>
    ) },
    {
      kind: "table",
      className: "yog-doc-table",
      colgroup: <colgroup>{WIDTHS.map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>,
      head: (
        <>
          <tr>{HEADS.map((_, i) => <th key={i}>{i + 1}</th>)}</tr>
          <tr>{HEADS.map((h) => <th key={h}>{h}</th>)}</tr>
        </>
      ),
      rows: s.rows.map((r, i) => {
        const c = calcYogaRow(r, s.monthEnc);
        return (
          <tr key={i}>
            <td>{i + 1}</td>
            <td className="name">{r.naam || "—"}</td>
            <td>{r.gender}</td>
            <td>{c.days}</td>
            <td>{c.jan}</td>
            <td>{r.gender === "महिला" ? "N/A" : c.iec}</td>
            <td>{c.total}</td>
            <td>₹{c.rate}</td>
            <td style={{ fontWeight: 700 }}>{formatRupees(c.payment)}</td>
          </tr>
        );
      }),
      foot: (
        <tr className="total">
          <td colSpan={8} style={{ textAlign: "right" }}>कुल भुगतान:</td>
          <td style={{ color: "#0a6e6e" }}>{formatRupees(yogaTotal(s))}</td>
        </tr>
      ),
    },
    { kind: "block", keepWithNext: true, node: (
      <div className="yog-certify">
        प्रमाणित किया जाता है कि उपर्युक्त टेबल में उल्लेखित दिवसों में योग प्रशिक्षक द्वारा प्रतिदिन एक घंटे से अधिक कार्य संपादित किया
        गया एवं उनके कार्य से संतुष्ट हूँ। कॉलम संख्या 9 में अंकित राशि के भुगतान की अनुशंसा की जाती है।
      </div>
    ) },
    { kind: "block", node: (
      <div className="yog-sig">
        <div className="yog-sig-block">
          <div className="yog-sig-line" />
          <div className="yog-sig-name">हस्ताक्षर प्रभारी अधिकारी</div>
          <div className="yog-sig-office">{s.centerName || "—"}</div>
        </div>
      </div>
    ) },
  ];
}
