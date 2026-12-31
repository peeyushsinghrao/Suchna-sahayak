import { formatIsoDate } from "@/domain/common";
import { absenceRanges, attTone, dateRange, formatRanges, monthGroups, summarizeStaff, valueFor, type AttState } from "@/domain/attendance";
import type { DocSection } from "@/documents/PagedDocument";

/** The printed staff attendance sheet (A4 landscape) as page sections. Wording and layout carried over from v1. */
export function attendanceSections(s: AttState): DocSection[] {
  const range = dateRange(s.fromDate, s.toDate);
  const dates = range.ok ? range.dates : [];
  // Willful absences are named in the certificate, in bold.
  const absent = s.staff.flatMap((st, i) => {
    const ranges = absenceRanges(s, i, dates);
    return ranges.length ? [{ i, name: st.naam.trim() || `क्र.सं. ${i + 1} के कार्मिक`, when: formatRanges(ranges) }] : [];
  });
  const sections: DocSection[] = [
    { kind: "block", node: (
      <>
        <div className="att-doc-header">
          <div className="att-doc-h1">आयुर्वेद विभाग राजस्थान सरकार</div>
          <div className="att-doc-h2">कार्यालय राजकीय {s.office}</div>
        </div>
        <div className="att-meta-row">
          <span>क्रमांक - उपस्थिति / {s.kramank || "—"}</span>
          <span>CODE No.: {s.codeno || "—"}</span>
          <span>दिनांक: {formatIsoDate(s.date) || "—"}</span>
        </div>
        <div className="att-main-title">उपस्थिति पत्रक</div>
        <div className="att-period-row">
          उपस्थिति अवधि: {formatIsoDate(s.fromDate) || "—"} से {formatIsoDate(s.toDate) || "—"} तक
        </div>
      </>
    ) },
  ];

  if (!dates.length) {
    sections.push({ kind: "block", node: <div className="att-empty">तालिका देखने के लिए उपस्थिति अवधि (From – To, अधिकतम 31 दिन) चुनें</div> });
  } else {
    sections.push({
      kind: "table",
      className: "att-table",
      head: (
        <>
          <tr>
            <th className="th-no" rowSpan={2}>क्र.सं.</th>
            <th className="th-name" rowSpan={2}>कार्मिक का नाम मय पद</th>
            {monthGroups(dates).map((g) => <th key={g.label} className="month-head" colSpan={g.count}>{g.label}</th>)}
            {["CL (वर्तमान)", "CL (पूर्व अवधि)", "कुल CL"].map((h) => (
              <th key={h} className="th-sum" rowSpan={2}><div className="att-rot att-rot--head"><span>{h}</span></div></th>
            ))}
          </tr>
          <tr>{dates.map((d) => <th key={d} className="th-day"><div className="att-rot att-rot--day"><span>{Number(d.slice(8))}</span></div></th>)}</tr>
        </>
      ),
      rows: s.staff.map((st, i) => {
        const sum = summarizeStaff(s, i, dates);
        // Rows are only as tall as their longest status needs (long ones wrap to two lines).
        const long = dates.some((d) => valueFor(s, i, d).length > 9);
        return (
          <tr key={i} className={long ? "att-row--long" : undefined}>
            <td>{i + 1}</td>
            <td className="name">{st.naam || "—"}</td>
            {dates.map((d) => {
              const v = valueFor(s, i, d);
              return (
                <td key={d} className="att-day-cell">
                  <div className={`att-rot att-rot--cell att-c-${attTone(v)} ${v === "--" ? "att-rot--flat" : ""}`}><span>{v}</span></div>
                </td>
              );
            })}
            <td className="sum cl">{sum.clCurrent}</td>
            <td className="sum">{sum.clPrevious}</td>
            <td className="sum">{sum.clTotal}</td>
          </tr>
        );
      }),
    });
  }

  if (s.note.trim()) sections.push({ kind: "block", keepWithNext: true, node: <div className="att-note"><strong>नोट: </strong>{s.note}</div> });
  sections.push(
    { kind: "block", keepWithNext: true, node: (
      <div className={`att-certify ${absent.length ? "att-certify--absence" : ""}`}>
        {absent.length === 0 ? (
          <>
            प्रमाणित किया जाता है कि उपस्थिति पत्रक का मिलान उपस्थिति पंजिका से कर लिया गया है, साथ ही कोई भी कार्मिक बिना सक्षम स्तर से
            अवकाश स्वीकृत कराए उपस्थिति पत्रक में उल्लिखित अवधि के दौरान अनुपस्थित नहीं रहा है।
          </>
        ) : (
          <>
            प्रमाणित किया जाता है कि उपस्थिति पत्रक का मिलान उपस्थिति पंजिका से कर लिया गया है।{" "}
            {absent.map((a) => <strong key={a.i}>{a.name} दिनांक {a.when} स्वेच्छा से अनुपस्थित है।{" "}</strong>)}
            इसके अतिरिक्त कोई भी कार्मिक बिना सक्षम स्तर से अवकाश स्वीकृत कराए उपस्थिति पत्रक में उल्लिखित अवधि के दौरान अनुपस्थित नहीं
            रहा है।
          </>
        )}
      </div>
    ) },
    { kind: "block", node: (
      <div className="att-sig-area">
        <div className="att-sig-block">
          <div className="att-sig-line" />
          <div className="att-sig-label">हस्ताक्षर प्रभारी अधिकारी</div>
          <div className="att-sig-name">{s.office}</div>
        </div>
      </div>
    ) },
  );
  return sections;
}
