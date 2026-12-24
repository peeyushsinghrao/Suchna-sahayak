/** Short vibration patterns for phones that support it (mostly Android). */
const PATTERNS = { press: 8, success: [18, 40, 18], error: [30, 50, 30, 50, 30], stamp: 26 } as const;
export type HapticName = keyof typeof PATTERNS;

export function vibrate(name: HapticName) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator && !document.hidden) navigator.vibrate(PATTERNS[name] as number | number[]);
  } catch { /* unsupported */ }
}
