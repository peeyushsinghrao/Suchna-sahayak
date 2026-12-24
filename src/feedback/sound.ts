/**
 * Soft interface sounds, synthesised with WebAudio (no audio files). Off by
 * default; enabled from the header. The AudioContext is created lazily on the
 * first sound, which always follows a user gesture.
 */
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined" || document.hidden) return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, { at = 0, dur = 0.16, gain = 0.05, type = "sine" as OscillatorType } = {}) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function thud() {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  const len = Math.floor(a.sampleRate * 0.12);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const g = a.createGain();
  g.gain.value = 0.5;
  src.connect(filter).connect(g).connect(a.destination);
  src.start(t);
  tone(92, { dur: 0.18, gain: 0.08, type: "sine" });
}

export const sounds = {
  tick: () => tone(1320, { dur: 0.05, gain: 0.018, type: "triangle" }),
  success: () => { tone(659, { dur: 0.22 }); tone(880, { at: 0.09, dur: 0.24 }); tone(1175, { at: 0.18, dur: 0.38, gain: 0.045 }); },
  error: () => { tone(392, { dur: 0.16, type: "triangle", gain: 0.05 }); tone(294, { at: 0.12, dur: 0.24, type: "triangle", gain: 0.05 }); },
  stamp: () => thud(),
  toggleOn: () => { tone(880, { dur: 0.09, gain: 0.03 }); tone(1320, { at: 0.06, dur: 0.12, gain: 0.03 }); },
};
export type SoundName = keyof typeof sounds;
