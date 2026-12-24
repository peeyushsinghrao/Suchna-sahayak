/**
 * PLP — AHWC monthly performance-linked payment report.
 *
 * The formulas below are carried over unchanged from v1 (`public/web-portal.js`)
 * and match the product notes. They have NOT been verified against an official
 * government order; see docs/CALCULATIONS.md before changing anything here.
 */
import {
  HINDI_MONTHS, asRecord, asString, isValidAccount, isValidIfsc, isValidMobile,
  type FieldError,
} from "./common";

export const PLP_INDICATORS = [
  "ओपीडी",
  "प्रकृति परीक्षण",
  "आयुष सुविधा में पेनलबद्ध व्यक्तियों की संख्या",
  "उच्च रक्तचाप हेतु परीक्षित 30 वर्ष से अधिक आयु के व्यक्तियों का अनुपात",
  "मधुमेह हेतु परीक्षित 30 वर्ष से अधिक आयु के व्यक्तियों का अनुपात",
  "आयुष उपचार पा रहे मधुमेह रोगियों का अनुपात",
  "आयुष उपचार पा रहे उच्च रक्तचाप रोगियों का अनुपात",
  "जीवनशैली में परिवर्तन हेतु वर्ष में 06, सात दिवसीय अभियान",
  "परिवारों को वितरित ब्रोशर",
  "जनता की भागीदारी वाली अंतक्षेत्रीय बैठकों का आयोजन / भागीदारी",
] as const;

/** Monthly base amount per designation (₹). */
export const PLP_BASE_PAY = { AMO: 5000, ANM: 2000, ASHA: 1000, "नर्स/कम्पा": 2000 } as const;
export type PlpDesignation = keyof typeof PLP_BASE_PAY;
export const PLP_DESIGNATIONS = Object.keys(PLP_BASE_PAY) as PlpDesignation[];

export const PLP_MAX_PER_INDICATOR = 500;
export const PLP_MAX_TOTAL = PLP_MAX_PER_INDICATOR * PLP_INDICATORS.length; // 5000

export interface PlpIndicatorRow { lakshya: string; prapti: string }
export interface PlpStaff {
  naam: string; pad: string; bank_khataa: string; bank_naam: string; ifsc: string; mobile: string;
}
/** Field names match the v1 localStorage format, so old drafts keep working. */
export interface PlpState {
  ahwcName: string;
  jila: string;
  maah: string;
  varsh: string;
  rows: PlpIndicatorRow[];
  karmachari: PlpStaff[];
}

export const emptyPlpStaff = (): PlpStaff => ({
  naam: "", pad: "", bank_khataa: "", bank_naam: "", ifsc: "", mobile: "",
});

export function createPlpState(now: Date = new Date()): PlpState {
  return {
    ahwcName: "",
    jila: "",
    maah: HINDI_MONTHS[now.getMonth()],
    varsh: String(now.getFullYear()),
    rows: PLP_INDICATORS.map(() => ({ lakshya: "", prapti: "" })),
    karmachari: [emptyPlpStaff()],
  };
}

/** Achievement as a percentage of target, rounded to 2 decimals. 0 when either is missing. */
export function calcPercent(lakshya: string, prapti: string): number {
  const l = parseFloat(lakshya), p = parseFloat(prapti);
  if (!l || !p || l <= 0) return 0;
  return Math.round((p / l) * 10000) / 100;
}

/**
 * Incentive amount for one indicator:
 * below 31% → ₹0 · 31–50% → round(pct% of ₹500) · above 50% up to 70% → ₹375 · above 70% → ₹500.
 */
export function calcIndicatorAmount(pct: number): number {
  if (pct < 31) return 0;
  if (pct <= 50) return Math.round((pct / 100) * PLP_MAX_PER_INDICATOR);
  if (pct <= 70) return 375;
  return PLP_MAX_PER_INDICATOR;
}

export function basePayFor(pad: string): number {
  return (PLP_BASE_PAY as Record<string, number>)[pad] ?? 0;
}

/** Staff payment = overall performance % of the designation's base, never above the base. */
export function calcStaffPayment(pad: string, performancePct: number): number {
  const base = basePayFor(pad);
  return Math.min(Math.round((performancePct / 100) * base), base);
}

export interface PlpSummary {
  indicators: { pct: number; amount: number }[];
  totalAmount: number;
  /** Total amount as a percentage of ₹5000, rounded to 2 decimals. */
  performancePct: number;
  payments: number[];
  totalPayment: number;
}

export function summarizePlp(state: PlpState): PlpSummary {
  const indicators = state.rows.map((r) => {
    const pct = calcPercent(r.lakshya, r.prapti);
    return { pct, amount: calcIndicatorAmount(pct) };
  });
  const totalAmount = indicators.reduce((s, i) => s + i.amount, 0);
  const performancePct = Math.round((totalAmount / PLP_MAX_TOTAL) * 10000) / 100;
  const payments = state.karmachari.map((k) => calcStaffPayment(k.pad, performancePct));
  return {
    indicators, totalAmount, performancePct, payments,
    totalPayment: payments.reduce((s, p) => s + p, 0),
  };
}

export function validatePlp(state: PlpState): FieldError[] {
  const errors: FieldError[] = [];
  if (!state.ahwcName.trim()) errors.push({ field: "plp-ahwc", message: "AHWC का नाम आवश्यक है" });
  if (!state.jila.trim()) errors.push({ field: "plp-jila", message: "जिला आवश्यक है" });
  state.karmachari.forEach((k, i) => {
    const who = `कर्मचारी ${i + 1}`;
    if (!k.pad.trim()) errors.push({ field: `plp-k${i}-pad`, message: `${who}: पद चुनें` });
    if (k.bank_khataa && !isValidAccount(k.bank_khataa))
      errors.push({ field: `plp-k${i}-bank_khataa`, message: `${who}: बैंक खाता कम से कम 9 अंकों का होना चाहिए` });
    if (k.ifsc && !isValidIfsc(k.ifsc))
      errors.push({ field: `plp-k${i}-ifsc`, message: `${who}: IFSC अमान्य है (उदाहरण: SBIN0001234)` });
    if (k.mobile && !isValidMobile(k.mobile))
      errors.push({ field: `plp-k${i}-mobile`, message: `${who}: मोबाइल नंबर 10 अंकों का होना चाहिए` });
  });
  return errors;
}

/** Accepts anything read back from storage and returns a well-formed state. */
export function normalizePlp(raw: unknown, now: Date = new Date()): PlpState {
  const d = asRecord(raw);
  const base = createPlpState(now);
  const rows = Array.isArray(d.rows) && d.rows.length === PLP_INDICATORS.length
    ? d.rows.map((r) => { const o = asRecord(r); return { lakshya: asString(o.lakshya), prapti: asString(o.prapti) }; })
    : base.rows;
  const staff = Array.isArray(d.karmachari) && d.karmachari.length
    ? d.karmachari.map((k) => {
        const o = asRecord(k);
        return {
          naam: asString(o.naam), pad: asString(o.pad), bank_khataa: asString(o.bank_khataa),
          bank_naam: asString(o.bank_naam), ifsc: asString(o.ifsc).toUpperCase(), mobile: asString(o.mobile),
        };
      })
    : base.karmachari;
  const maah = asString(d.maah);
  return {
    ahwcName: asString(d.ahwcName),
    jila: asString(d.jila),
    maah: (HINDI_MONTHS as readonly string[]).includes(maah) ? maah : base.maah,
    varsh: /^\d{4}$/.test(asString(d.varsh)) ? asString(d.varsh) : base.varsh,
    rows,
    karmachari: staff,
  };
}
