import { AnimatePresence, m } from "motion/react";
import { DRAFT_KEY, DRAFT_META_KEY, readJson, type ModuleId } from "@/storage/local";
import { normalizePlp } from "@/domain/plp";
import { normalizeAtt } from "@/domain/attendance";
import { normalizeYoga, monthLabel } from "@/domain/yoga";
import { attProgress, plpProgress, relativeTime, yogaProgress } from "@/domain/progress";
import { formatIsoDate } from "@/domain/common";
import { ProgressRing } from "@/components/ProgressRing";

interface Draft { id: ModuleId; title: string; detail: string; progress: number; savedAt?: number }

export function readDrafts(): Draft[] {
  const meta = (readJson(DRAFT_META_KEY) ?? {}) as Partial<Record<ModuleId, number>>;
  const out: Draft[] = [];
  const plp = readJson(DRAFT_KEY.plp);
  if (plp !== null) { const s = normalizePlp(plp); out.push({ id: "plp", title: "PLP रिपोर्ट", detail: [s.ahwcName, `${s.maah} ${s.varsh}`].filter(Boolean).join(", "), progress: plpProgress(s), savedAt: meta.plp }); }
  const att = readJson(DRAFT_KEY.att);
  if (att !== null) { const s = normalizeAtt(att); out.push({ id: "att", title: "उपस्थिति पत्रक", detail: [s.office, s.fromDate && `${formatIsoDate(s.fromDate)} से`].filter(Boolean).join(", "), progress: attProgress(s), savedAt: meta.att }); }
  const yog = readJson(DRAFT_KEY.yog);
  if (yog !== null) { const s = normalizeYoga(yog); out.push({ id: "yog", title: "योग प्रशिक्षक मानदेय", detail: [s.centerName, monthLabel(s.monthEnc)].filter(Boolean).join(", "), progress: yogaProgress(s), savedAt: meta.yog }); }
  return out.sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0));
}

/** "Continue where you left off" — one card per module with a saved draft. */
export function DraftCards({ drafts }: { drafts: Draft[] }) {
  if (!drafts.length) return null;
  return (
    <section className="drafts" aria-labelledby="drafts-title">
      <h2 id="drafts-title" className="drafts__title">जहाँ छोड़ा था, वहीं से शुरू करें</h2>
      <div className="drafts__list">
        <AnimatePresence initial={true}>
          {drafts.map((d, i) => (
            <m.a key={d.id} href={`#${d.id}`} className="draft-card"
              initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.15 + i * 0.07, duration: 0.4 } }}
              whileTap={{ scale: 0.98 }}>
              <ProgressRing value={d.progress} label={`${d.title} पूर्णता`} size={48} />
              <span className="draft-card__text">
                <b>{d.title}</b>
                <span>{d.detail || "बिना नाम का ड्राफ्ट"}</span>
                {d.savedAt && <small>{relativeTime(d.savedAt)} सहेजा</small>}
              </span>
              <span className="draft-card__go">जारी रखें</span>
            </m.a>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
