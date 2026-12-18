// Synthesized sound effects (Web Audio). No audio files.
const MUTE_KEY = 'undercover:muted';
let ctx = null;
let master = null;
let bus = null;
let noiseBuf = null;

export function isMuted() {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
}
export function setMuted(m) {
  try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch { /* ignore */ }
  if (master) master.gain.value = m ? 0 : 0.6;
}

// Must be called from a user gesture before sounds can play.
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = isMuted() ? 0 : 0.6;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}

// A bus per scene so a skipped scene can be silenced.
export function startBus() {
  if (!ctx) return;
  bus = ctx.createGain();
  bus.connect(master);
}
export function stopBus() {
  if (!ctx || !bus) return;
  const b = bus;
  b.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
  setTimeout(() => b.disconnect(), 400);
  bus = null;
}

// ---------- primitives ----------
function out() { return bus || master; }

function tone(freq, start, dur, { type = 'sine', vol = 0.3, to = null, attack = 0.01 } = {}) {
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out());
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(start, dur, { vol = 0.3, filter = 'lowpass', freq = 1200, to = null, q = 1 } = {}) {
  const t = ctx.currentTime + start;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(out());
  src.start(t);
  src.stop(t + dur + 0.05);
}

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI -> Hz

// ---------- named effects ----------
const EFFECTS = {
  // fast high-to-low swish
  slash(at) {
    noise(at, 0.22, { filter: 'bandpass', freq: 6000, to: 700, vol: 0.45, q: 1.4 });
    noise(at, 0.08, { filter: 'highpass', freq: 4000, vol: 0.2 });
  },
  // punchy low impact
  hit(at) {
    tone(150, at, 0.35, { type: 'sine', vol: 0.9, to: 42 });
    noise(at, 0.12, { freq: 1800, to: 200, vol: 0.5 });
    tone(NOTE(48), at, 0.18, { type: 'square', vol: 0.08 });
  },
  // record-scratch style wobble
  scratch(at) {
    noise(at, 0.12, { filter: 'bandpass', freq: 900, to: 2600, vol: 0.45, q: 3 });
    noise(at + 0.12, 0.16, { filter: 'bandpass', freq: 2600, to: 500, vol: 0.45, q: 3 });
  },
  // stuttered digital blips
  glitch(at) {
    [0, 0.05, 0.09, 0.16, 0.2, 0.29].forEach((d, i) =>
      tone(i % 2 ? 1400 : 220, at + d, 0.04, { type: 'square', vol: 0.14 }));
    noise(at + 0.1, 0.2, { filter: 'highpass', freq: 2500, vol: 0.15 });
  },
  // glass breaking
  shatter(at) {
    for (let i = 0; i < 14; i++) {
      noise(at + Math.random() * 0.25, 0.05 + Math.random() * 0.08, { filter: 'highpass', freq: 3500 + Math.random() * 4000, vol: 0.18 });
    }
    tone(2400, at, 0.5, { type: 'triangle', vol: 0.06, to: 700 });
  },
  tick(at) { noise(at, 0.03, { filter: 'highpass', freq: 3000, vol: 0.35 }); tone(1800, at, 0.03, { type: 'square', vol: 0.05 }); },
  // fuse hiss under the ticks
  fuse(at) { noise(at, 1.4, { filter: 'bandpass', freq: 5000, vol: 0.06 }); },
  // short punchy chord for the win
  stinger(at) {
    [[60, 0], [67, 0], [72, 0], [76, 0.02]].forEach(([n, d]) =>
      tone(NOTE(n), at + d, 0.9, { type: 'sawtooth', vol: 0.08, attack: 0.01 }));
    tone(NOTE(36), at, 0.6, { type: 'sine', vol: 0.6 });
  },
};

export function playSound(name, at = 0) {
  if (!ctx || isMuted() || !EFFECTS[name]) return;
  EFFECTS[name](at);
}
