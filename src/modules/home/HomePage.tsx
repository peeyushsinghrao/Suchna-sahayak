import { useEffect, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Greeting } from "./Greeting";
import { DraftCards, readDrafts } from "./DraftCards";
import { TiltLink } from "./TiltLink";
import { HowItWorks } from "./HowItWorks";
import { EmptyIllustration } from "./EmptyIllustration";
import { BarChart3, CalendarCheck2, HeartPulse, ShieldCheck, Trash2 } from "lucide-react";
import { HeroWindow } from "./HeroWindow";
import { DRAFT_KEY, readJson, writeJson, type ModuleId } from "@/storage/local";
import { deleteHistory, loadHistory, type HistoryEntry } from "@/storage/history";
import { navigate } from "@/hooks/useHashRoute";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";

const MODULES: { id: ModuleId; title: string; en: string; desc: string; page: string; Icon: typeof BarChart3 }[] = [
  { id: "plp", title: "PLP रिपोर्ट", en: "Performance-linked payment", Icon: BarChart3, page: "A4 पोर्ट्रेट",
    desc: "10 सूचकों के लक्ष्य व प्राप्ति से प्रोत्साहन राशि और कर्मचारीवार भुगतान। हर माह का रिकॉर्ड अलग, कर्मचारी विवरण अगले माह में अपने आप।" },
  { id: "att", title: "कार्मिक उपस्थिति पत्रक", en: "Staff attendance", Icon: CalendarCheck2, page: "A4 लैंडस्केप",
    desc: "31 दिन तक का तिथिवार पत्रक, 13 प्रकार की स्थिति और CL गणना।" },
  { id: "yog", title: "योग प्रशिक्षक मानदेय", en: "Yoga instructor honorarium", Icon: HeartPulse, page: "A4 पोर्ट्रेट",
    desc: "जन सामान्य व IEC घंटों से मानदेय, पुरुष/महिला अधिकतम सीमा के साथ।" },
];

const TYPE_LABEL: Record<ModuleId, string> = { plp: "PLP", att: "उपस्थिति", yog: "योग" };
const dateFmt = new Intl.DateTimeFormat("hi-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export function HomePage() {
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const confirm = useConfirm();
  const notify = useToast();
  const hasDraft = (id: ModuleId) => readJson(DRAFT_KEY[id]) !== null;
  // Read after mount: a module that was just closed saves or clears its draft in its
  // unmount effect, which React runs before this page's effects.
  const [drafts, setDrafts] = useState<Record<ModuleId, boolean>>({ plp: false, att: false, yog: false });
  const [draftList, setDraftList] = useState<ReturnType<typeof readDrafts>>([]);
  useEffect(() => {
    setDrafts({ plp: hasDraft("plp"), att: hasDraft("att"), yog: hasDraft("yog") });
    setDraftList(readDrafts());
  }, []);

  const open = async (e: HistoryEntry) => {
    if (hasDraft(e.type)) {
      const ok = await confirm({
        title: "पुरानी रिपोर्ट खोलें?",
        message: "इस मॉड्यूल में एक ड्राफ्ट पहले से है। रिपोर्ट खोलने पर वह ड्राफ्ट इस रिपोर्ट से बदल जाएगा।",
        confirmLabel: "रिपोर्ट खोलें",
      });
      if (!ok) return;
    }
    try {
      writeJson(DRAFT_KEY[e.type], JSON.parse(e.snapshot));
      navigate(e.type);
    } catch {
      notify("यह रिपोर्ट खोली नहीं जा सकी (डेटा क्षतिग्रस्त है)", "error");
    }
  };

  const remove = async (e: HistoryEntry) => {
    const ok = await confirm({
      title: "रिपोर्ट सूची से हटाएँ?",
      message: `“${e.title}${e.subtitle ? ` — ${e.subtitle}` : ""}” इस डिवाइस से हटा दी जाएगी। डाउनलोड की गई PDF फ़ाइल पर असर नहीं पड़ेगा।`,
      confirmLabel: "हटाएँ",
      danger: true,
    });
    if (ok) setHistory(deleteHistory(e.id));
  };

  return (
    <div className="page page--narrow">
      <section className="hero">
        <div className="hero__copy">
          <Greeting history={history} drafts={draftList.length} />
          <h1 tabIndex={-1} id="page-title" className="hero__title">
            {["सूचना", "सहायक"].map((w, i) => <span key={w} className="hero__word" style={{ ["--w" as string]: i }}>{w}</span>)}
          </h1>
          <p className="hero__lede">
            AHWC कार्यालय की मासिक रिपोर्ट <strong>फ़ॉर्म भरते ही तैयार</strong>: गणना अपने आप, दस्तावेज़ हूबहू सरकारी प्रारूप में,
            PDF, प्रिंट या Excel में।
          </p>
          <div className="notice hero__notice">
            <ShieldCheck aria-hidden />
            <span>डेटा केवल इसी डिवाइस पर रहता है, कहीं भेजा नहीं जाता। एक बार खुलने के बाद ऐप इंटरनेट के बिना भी चलता है।</span>
          </div>
        </div>
        <HeroWindow />
      </section>

      <DraftCards drafts={draftList} />

      <div className="modules">
        {MODULES.map(({ id, title, en, desc, page, Icon }, i) => (
          <TiltLink key={id} href={`#${id}`} index={i} className={`module ${i === 0 ? "module--lead" : ""}`}
            onActivate={(el) => { const h = el.querySelector("h2"); if (h) h.style.viewTransitionName = "page-title"; }}>
            <span className="module__icon"><Icon aria-hidden /></span>
            <h2>{title}</h2>
            <div className="module__en">{en}</div>
            <p>{desc}</p>
            <div className="module__formats" aria-label="प्रारूप">
              <span>{page}</span><span>PDF</span><span>Excel</span>
              {drafts[id] && <span className="pill draft-badge">ड्राफ्ट सहेजा है</span>}
            </div>
            <span className="module__cta">{drafts[id] ? "ड्राफ्ट जारी रखें" : "रिपोर्ट बनाएँ"}</span>
          </TiltLink>
        ))}
      </div>

      <HowItWorks />

      <section className="history" aria-labelledby="history-title">
        <div className="history__head">
          <h2 id="history-title">हाल की रिपोर्ट</h2>
          <span className="muted" style={{ fontSize: 14 }}>हर PDF डाउनलोड यहाँ सहेजी जाती है (अंतिम 20), दोबारा खोलकर बदलाव करें</span>
        </div>
        {history.length === 0 ? (
          <div className="empty-state">
            <EmptyIllustration />
            <p>अभी कोई रिपोर्ट नहीं। PDF डाउनलोड करते ही रिपोर्ट यहाँ दिखेगी और दोबारा खोली जा सकेगी।</p>
          </div>
        ) : (
          <ul className="history-list">
            <AnimatePresence initial={false}>
            {history.map((e, i) => (
              <m.li key={e.id} className="history-item" layout
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 8) * 0.04 } }}
                exit={{ opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0, transition: { duration: 0.25 } }}>
                <span className="history-item__type">{TYPE_LABEL[e.type]}</span>
                <div style={{ minWidth: 0 }}>
                  <div className="history-item__title">{e.title}{e.subtitle ? ` — ${e.subtitle}` : ""}</div>
                  <div className="history-item__meta">
                    {e.period && <>{e.period}, </>}
                    {e.generatedAt && !Number.isNaN(Date.parse(e.generatedAt)) ? dateFmt.format(new Date(e.generatedAt)) : ""}
                  </div>
                </div>
                <div className="history-item__actions">
                  <button type="button" className="btn btn--secondary btn--sm" onClick={() => open(e)}>खोलें</button>
                  <button type="button" className="btn btn--icon" onClick={() => remove(e)} aria-label={`${e.title} ${e.subtitle} हटाएँ`}><Trash2 aria-hidden /></button>
                </div>
              </m.li>
            ))}
            </AnimatePresence>
          </ul>
        )}
      </section>
    </div>
  );
}
