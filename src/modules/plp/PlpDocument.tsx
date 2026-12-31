import { formatRupees } from "@/domain/common";
import { PLP_INDICATORS, type PlpState, type PlpSummary } from "@/domain/plp";
import type { DocSection } from "@/documents/PagedDocument";

/** The printed PLP report as page sections. Wording and layout carried over from v1. */
export function plpSections(s: PlpState, sum: PlpSummary): DocSection[] {
  const period = `${s.maah} ${s.varsh}`;
  return [
    { kind: "block", node: (
      <div className="doc-header">
        <div className="doc-title-top">आयुष्मान आरोग्य मंदिर (AHWC)</div>
        <div className="doc-title-main">मासिक प्रदर्शन आधारित प्रोत्साहन रिपोर्ट (PLP)</div>
      </div>
    ) },
    { kind: "block", node: (
      <div className="doc-info-row">
        <div className="doc-info-item"><span className="dil">AHWC नाम:</span><span className="dival">{s.ahwcName || "________________________"}</span></div>
        <div className="doc-info-item"><span className="dil">जिला:</span><span className="dival">{s.jila || "____________"}</span></div>
        <div className="doc-info-item"><span className="dil">माह एवं वर्ष:</span><span className="dival">{period}</span></div>
      </div>
    ) },
    {
      kind: "table",
      className: "doc-table",
      title: <div className="doc-tbl-title">तालिका 1 — कार्य विवरण एवं प्रदर्शन</div>,
      head: (
        <tr>
          <th style={{ width: 40 }}>क्र.</th><th>कार्य का नाम</th><th style={{ width: 70 }}>लक्ष्य</th>
          <th style={{ width: 70 }}>प्राप्ति</th><th style={{ width: 80 }}>प्रतिशत</th><th style={{ width: 70 }}>राशि (₹)</th>
        </tr>
      ),
      rows: s.rows.map((r, i) => (
        <tr key={i}>
          <td className="sn">{i + 1}</td>
          <td className="karya">{PLP_INDICATORS[i]}</td>
          <td className="c">{r.lakshya || "—"}</td>
          <td className="c">{r.prapti || "—"}</td>
          <td className="pct">{sum.indicators[i].pct}%</td>
          <td className="amt">{formatRupees(sum.indicators[i].amount)}</td>
        </tr>
      )),
      foot: (
        <tr>
          <td colSpan={4} style={{ textAlign: "right" }}>कुल:</td>
          <td className="pct">{sum.performancePct}%</td>
          <td className="amt">{formatRupees(sum.totalAmount)}</td>
        </tr>
      ),
    },
    {
      kind: "table",
      className: "doc-table",
      title: <div className="doc-tbl-title">तालिका 2 — कर्मचारी भुगतान विवरण</div>,
      head: (
        <tr>
          <th style={{ width: 24 }}>क्र.</th><th>नाम</th><th style={{ width: 62 }}>पद</th><th style={{ width: 108 }}>बैंक खाता</th>
          <th style={{ width: 138 }}>बैंक नाम</th><th style={{ width: 88 }}>IFSC</th><th style={{ width: 76 }}>मोबाइल</th><th style={{ width: 56 }}>भुगतान (₹)</th>
        </tr>
      ),
      rows: s.karmachari.map((k, i) => (
        <tr key={i}>
          <td className="sn">{i + 1}</td>
          <td className="wrap">{k.naam || "—"}</td>
          <td className="c">{k.pad || "—"}</td>
          <td className="c">{k.bank_khataa || "—"}</td>
          <td className="wrap">{k.bank_naam || "—"}</td>
          <td className="c">{k.ifsc || "—"}</td>
          <td className="c">{k.mobile || "—"}</td>
          <td className="amt">{formatRupees(sum.payments[i])}</td>
        </tr>
      )),
      foot: (
        <tr>
          <td colSpan={7} style={{ textAlign: "right" }}>कुल भुगतान:</td>
          <td className="amt">{formatRupees(sum.totalPayment)}</td>
        </tr>
      ),
    },
    { kind: "block", keepWithNext: true, node: (
      <div className="doc-certify">
        प्रमाणित किया जाता है कि उपर्युक्त सूची में अंकित AMO, नर्स-कंपाउंडर, ए.एन.एम. व आशा कार्मिकों द्वारा माह {period} में
        मूल्यांकन सूचकों के अनुसार कार्य संपादित किया गया है एवं इससे संबंधित रिकॉर्ड सुरक्षित रख लिया गया है। अतः संबंधित को
        निर्धारित मासिक दर से पी.एल.पी. का भुगतान किए जाने की अनुशंसा की जाती है।
      </div>
    ) },
    { kind: "block", node: (
      <div className="doc-sig">
        <div className="doc-sig-block">
          <div className="doc-sig-line" />
          <div className="doc-sig-text">हस्ताक्षर प्रभारी अधिकारी / AHWC - {s.ahwcName || "______________"}</div>
        </div>
      </div>
    ) },
  ];
}
