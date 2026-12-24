import { useEffect, useState } from "react";
import { ArrowRight, BarChart3, CalendarCheck2, HeartPulse, ShieldCheck, Trash2 } from "lucide-react";
import { DRAFT_KEY, readJson, writeJson, type ModuleId } from "@/storage/local";
import { deleteHistory, loadHistory, type HistoryEntry } from "@/storage/history";
import { navigate } from "@/hooks/useHashRoute";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";

const MODULES: { id: ModuleId; title: string; en: string; desc: string; meta: string; Icon: typeof BarChart3 }[] = [
  { id: "plp", title: "PLP रिपोर्ट", en: "Performance-linked payment", Icon: BarChart3, meta: "A4 पोर्ट्रेट",
    desc: "AHWC के 10 सूचकों के लक्ष्य व प्राप्ति से प्रोत्साहन राशि और कर्मचारीवार भुगतान की गणना।" },
  { id: "att", title: "कार्मिक उपस्थिति पत्रक", en: "Staff attendance", Icon: CalendarCheck2, meta: "A4 लैंडस्केप",
    desc: "31 दिन तक की अवधि का तिथिवार उपस्थिति पत्रक, अवकाश प्रकार और CL गणना सहित।" },
  { id: "yog", title: "योग प्रशिक्षक मानदेय", en: "Yoga instructor honorarium", Icon: HeartPulse, meta: "A4 पोर्ट्रेट",
    desc: "जन सामान्य व IEC घंटों से मानदेय की गणना, पुरुष/महिला अधिकतम सीमा के साथ।" },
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
  useEffect(() => setDrafts({ plp: hasDraft("plp"), att: hasDraft("att"), yog: hasDraft("yog") }), []);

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
      <section className="home-intro">
        <div className="eyebrow">आयुष्मान आरोग्य मंदिर (AHWC) कार्यालयों हेतु</div>
        <h1 tabIndex={-1} id="page-title">सूचना सहायक</h1>
        <p>मासिक रिपोर्ट और पत्रक फ़ॉर्म में भरें, गणना अपने आप होगी, और तैयार दस्तावेज़ को PDF, प्रिंट या Excel में निकालें।</p>
        <div className="notice">
          <ShieldCheck aria-hidden />
          <span>आपका डेटा केवल इसी डिवाइस के ब्राउज़र में सहेजा जाता है — कहीं भेजा नहीं जाता। पहली बार खुलने के बाद ऐप ऑफलाइन भी चलता है।</span>
        </div>
      </section>

      <div className="module-grid">
        {MODULES.map(({ id, title, en, desc, meta, Icon }) => (
          <a key={id} href={`#${id}`} className="module-card">
            <span className="module-card__icon"><Icon aria-hidden /></span>
            <div>
              <h2>{title}</h2>
              <div className="module-card__en">{en}</div>
            </div>
            <p>{desc}</p>
            <div className="module-card__meta">
              <span>{meta} · PDF · Excel</span>
              {drafts[id] && <span className="pill draft-badge">ड्राफ्ट सहेजा है</span>}
            </div>
            <span className="module-card__cta">{drafts[id] ? "ड्राफ्ट जारी रखें" : "नई रिपोर्ट बनाएँ"} <ArrowRight aria-hidden /></span>
          </a>
        ))}
      </div>

      <section className="history" aria-labelledby="history-title">
        <div className="history__head">
          <h2 id="history-title">हाल की रिपोर्ट</h2>
          <span className="muted" style={{ fontSize: 13 }}>PDF डाउनलोड करने पर रिपोर्ट यहाँ सहेजी जाती है (अंतिम 20)</span>
        </div>
        {history.length === 0 ? (
          <div className="empty-state">अभी कोई रिपोर्ट नहीं। PDF डाउनलोड करते ही रिपोर्ट यहाँ दिखेगी और दोबारा खोली जा सकेगी।</div>
        ) : (
          <ul className="history-list">
            {history.map((e) => (
              <li key={e.id} className="history-item">
                <span className="history-item__type">{TYPE_LABEL[e.type]}</span>
                <div style={{ minWidth: 0 }}>
                  <div className="history-item__title">{e.title}{e.subtitle ? ` — ${e.subtitle}` : ""}</div>
                  <div className="history-item__meta">
                    {e.period && <>{e.period} · </>}
                    {e.generatedAt && !Number.isNaN(Date.parse(e.generatedAt)) ? dateFmt.format(new Date(e.generatedAt)) : ""}
                  </div>
                </div>
                <div className="history-item__actions">
                  <button type="button" className="btn btn--secondary btn--sm" onClick={() => open(e)}>खोलें</button>
                  <button type="button" className="btn btn--icon" onClick={() => remove(e)} aria-label={`${e.title} ${e.subtitle} हटाएँ`}><Trash2 aria-hidden /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
