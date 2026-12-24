import { formatIsoDate } from "@/domain/common";
import { attTone, dateRange, monthGroups, summarizeStaff, valueFor, type AttState } from "@/domain/attendance";

/** The printed staff attendance sheet (A4 landscape). Layout and wording carried over from v1. */
export function AttendanceDocument({ s }: { s: AttState }) {
  const range = dateRange(s.fromDate, s.toDate);
  const dates = range.ok ? range.dates : [];
  return (
    <div className="doc-sheet doc-landscape">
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

      {dates.length === 0 ? (
        <div className="att-empty">तालिका देखने के लिए उपस्थिति अवधि (From – To, अधिकतम 31 दिन) चुनें</div>
      ) : (
        <table className="att-table">
          <thead>
            <tr>
              <th className="th-no" rowSpan={2}>क्र.सं.</th>
              <th className="th-name" rowSpan={2}>कार्मिक का नाम मय पद</th>
              {monthGroups(dates).map((g) => <th key={g.label} className="month-head" colSpan={g.count}>{g.label}</th>)}
              {["CL (वर्तमान)", "CL (पूर्व अवधि)", "कुल CL"].map((h) => (
                <th key={h} className="th-sum" rowSpan={2}><div className="att-rot att-rot--head"><span>{h}</span></div></th>
              ))}
            </tr>
            <tr>
              {dates.map((d) => <th key={d} className="th-day"><span>{Number(d.slice(8))}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {s.staff.map((st, i) => {
              const sum = summarizeStaff(s, i, dates);
              return (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td className="name">{st.naam || "—"}</td>
                  {dates.map((d) => {
                    const v = valueFor(s, i, d);
                    return (
                      <td key={d} className="att-day-cell">
                        <div className={`att-rot att-rot--cell att-c-${attTone(v)}`}><span>{v}</span></div>
                      </td>
                    );
                  })}
                  <td className="sum cl">{sum.clCurrent}</td>
                  <td className="sum">{sum.clPrevious}</td>
                  <td className="sum">{sum.clTotal}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {s.note.trim() && <div className="att-note"><strong>नोट: </strong>{s.note}</div>}

      <div className="att-certify">
        प्रमाणित किया जाता है कि उपस्थिति पत्रक का मिलान उपस्थिति पंजिका से कर लिया गया है, साथ ही कोई भी कार्मिक बिना सक्षम स्तर से
        अवकाश स्वीकृत कराए उपस्थिति पत्रक में उल्लिखित अवधि के दौरान अनुपस्थित नहीं रहा है।
      </div>
      <div className="att-sig-area">
        <div className="att-sig-block">
          <div className="att-sig-line" />
          <div className="att-sig-label">हस्ताक्षर प्रभारी अधिकारी</div>
          <div className="att-sig-name">{s.office}</div>
        </div>
      </div>
    </div>
  );
}
