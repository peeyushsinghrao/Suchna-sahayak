/**
 * Devanagari → plain Roman letters (no diacritics), for file names that work on
 * every device, portal and email client. Readable rather than scholarly:
 * "खजूरी बाजार" → "Khajuri Bajar", "आयुर्वेद" → "Ayurved".
 */
import { HINDI_MONTHS } from "./common";

const ENGLISH_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH_WORDS = new Map<string, string>([
  ...HINDI_MONTHS.map((m, i) => [m, ENGLISH_MONTHS[i]] as [string, string]),
  ["सितम्बर", "September"], ["नवम्बर", "November"], ["दिसम्बर", "December"], ["अक्तूबर", "October"],
]);

const CONSONANTS: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "n", च: "ch", छ: "chh", ज: "j", झ: "jh", ञ: "n",
  ट: "t", ठ: "th", ड: "d", ढ: "dh", ण: "n", त: "t", थ: "th", द: "d", ध: "dh", न: "n",
  प: "p", फ: "ph", ब: "b", भ: "bh", म: "m", य: "y", र: "r", ल: "l", ळ: "l", व: "v",
  श: "sh", ष: "sh", स: "s", ह: "h",
  "\u0958": "q", "\u0959": "kh", "\u095A": "gh", "\u095B": "z", "\u095C": "r", "\u095D": "rh", "\u095E": "f", "\u095F": "y",
};
/** Consonant + nukta (़) spelled as two code points. */
const NUKTA: Record<string, string> = { क: "q", ख: "kh", ग: "gh", ज: "z", ड: "r", ढ: "rh", फ: "f", य: "y" };
const VOWELS: Record<string, string> = {
  अ: "a", आ: "a", इ: "i", ई: "i", उ: "u", ऊ: "u", ऋ: "ri", ए: "e", ऐ: "ai", ओ: "o", औ: "au", ऑ: "o", ऍ: "e",
};
const MATRAS: Record<string, string> = {
  "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o", "ॅ": "e",
};
const VIRAMA = "्", NUKTA_SIGN = "़";
const SIGNS: Record<string, string> = { "ं": "n", "ँ": "n", "ः": "h" };

interface Unit { cons: string; vowel: string; inherent: boolean; tail: string }

function word(w: string): string {
  const month = MONTH_WORDS.get(w);
  if (month) return month;
  const units: Unit[] = [];
  const chars = [...w];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (CONSONANTS[c] !== undefined) {
      let cons = CONSONANTS[c];
      if (chars[i + 1] === NUKTA_SIGN) { cons = NUKTA[c] ?? cons; i++; }
      const next = chars[i + 1];
      if (next === VIRAMA) { units.push({ cons, vowel: "", inherent: false, tail: "" }); i++; }
      else if (next && MATRAS[next] !== undefined) { units.push({ cons, vowel: MATRAS[next], inherent: false, tail: "" }); i++; }
      else units.push({ cons, vowel: "a", inherent: true, tail: "" });
    } else if (VOWELS[c] !== undefined) {
      units.push({ cons: "", vowel: VOWELS[c], inherent: false, tail: "" });
    } else if (SIGNS[c] !== undefined && units.length) {
      units[units.length - 1].tail += SIGNS[c];
    } else if (c >= "०" && c <= "९") {
      units.push({ cons: String(c.charCodeAt(0) - 0x966), vowel: "", inherent: false, tail: "" });
    } else if (!/[\u0900-\u097F]/.test(c)) {
      units.push({ cons: c, vowel: "", inherent: false, tail: "" });
    }
  }
  // Hindi schwa deletion: drop the inherent "a" in V C(a) C V and at the end of a word.
  units.forEach((u, i) => {
    if (!u.inherent || u.tail || i === 0) return;
    const prev = units[i - 1], next = units[i + 1];
    const prevVowel = prev.vowel !== "";
    if (!next) { if (units.length > 1) u.vowel = ""; return; }
    // Keep it before a final consonant that itself loses its schwa (औषधालय → aushdhalay).
    const nextLosesFinal = next.inherent && i + 1 === units.length - 1;
    if (prevVowel && next.cons && next.vowel && !nextLosesFinal) u.vowel = "";
  });
  return units.map((u) => u.cons + u.vowel + u.tail).join("");
}

export function transliterate(text: string): string {
  return text
    .replace(/[।॥]/g, " ")
    .split(/(\s+)/)
    .map((part) => (/^\s+$/.test(part) || !/[\u0900-\u097F]/.test(part) ? part : capitalize(word(part))))
    .join("");
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
