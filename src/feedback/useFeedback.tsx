import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { sounds, type SoundName } from "./sound";
import { vibrate } from "./haptics";

const KEY = "ss_sound";
interface Feedback {
  soundOn: boolean;
  toggleSound: () => void;
  /** Plays a sound (if enabled) and the matching vibration on phones. */
  cue: (name: SoundName) => void;
}
const FeedbackContext = createContext<Feedback>({ soundOn: false, toggleSound: () => {}, cue: () => {} });
export const useFeedback = () => useContext(FeedbackContext);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [soundOn, setSoundOn] = useState(() => { try { return localStorage.getItem(KEY) === "on"; } catch { return false; } });
  const cue = useCallback<Feedback["cue"]>((name) => {
    if (soundOn) sounds[name]?.();
    if (name === "success" || name === "error" || name === "stamp") vibrate(name);
  }, [soundOn]);
  const toggleSound = useCallback(() => {
    setSoundOn((on) => {
      const next = !on;
      try { localStorage.setItem(KEY, next ? "on" : "off"); } catch { /* ignore */ }
      if (next) sounds.toggleOn();
      return next;
    });
  }, []);
  const value = useMemo(() => ({ soundOn, toggleSound, cue }), [soundOn, toggleSound, cue]);
  return <FeedbackContext.Provider value={value}>{children}</FeedbackContext.Provider>;
}
