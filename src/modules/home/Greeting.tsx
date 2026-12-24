import { greeting } from "@/domain/progress";
import { NumberRoll } from "@/components/NumberRoll";
import type { HistoryEntry } from "@/storage/history";

const dateFmt = new Intl.DateTimeFormat("hi-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** Time-of-day greeting with today's date and this month's activity. */
export function Greeting({ history, drafts }: { history: HistoryEntry[]; drafts: number }) {
  const now = new Date();
  const thisMonth = history.filter((h) => {
    const d = new Date(h.generatedAt);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length;
  return (
    <div className="greeting">
      <span className="greeting__hello">{greeting(now.getHours())}</span>
      <span className="greeting__date">{dateFmt.format(now)}</span>
      <span className="greeting__stats">
        <span><b><NumberRoll value={thisMonth} kind="plain" /></b> रिपोर्ट इस माह</span>
        <span><b><NumberRoll value={drafts} kind="plain" /></b> अधूरे ड्राफ्ट</span>
      </span>
    </div>
  );
}
