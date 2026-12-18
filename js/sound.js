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
  whoosh(at) { noise(at, 0.45, { filter: 'bandpass', freq: 400, to: 3000, vol: 0.35, q: 2 }); },
  ding(at) {
    tone(NOTE(84), at, 0.5, { type: 'triangle', vol: 0.3 });
    tone(NOTE(91), at + 0.12, 0.7, { type: 'triangle', vol: 0.3 });
  },
  cheer(at) {
    [72, 76, 79, 84].forEach((n, i) => tone(NOTE(n), at + i * 0.09, 0.35, { type: 'square', vol: 0.12 }));
    noise(at + 0.3, 1.0, { filter: 'bandpass', freq: 1800, vol: 0.12, q: 0.6 });
  },
  stamp(at) {
    noise(at, 0.15, { freq: 500, vol: 0.6 });
    tone(110, at, 0.2, { type: 'sine', vol: 0.5, to: 50 });
  },
  boing(at) { tone(180, at, 0.5, { type: 'sine', vol: 0.4, to: 520 }); tone(520, at + 0.25, 0.4, { vol: 0.2, to: 260 }); },
  slide(at) { tone(300, at, 0.6, { type: 'sine', vol: 0.3, to: 1200 }); },
  thud(at) { noise(at, 0.25, { freq: 300, vol: 0.7 }); tone(90, at, 0.3, { vol: 0.5, to: 40 }); },
  coo(at) {
    [0, 0.45].forEach((d) => {
      tone(420, at + d, 0.18, { type: 'sine', vol: 0.25, to: 360 });
      tone(380, at + d + 0.18, 0.25, { type: 'sine', vol: 0.2, to: 330 });
    });
  },
  step(at) { noise(at, 0.06, { freq: 2500, filter: 'highpass', vol: 0.15 }); },
  creak(at) { tone(140, at, 0.5, { type: 'sawtooth', vol: 0.08, to: 260 }); },
  buzzer(at) { tone(110, at, 0.6, { type: 'sawtooth', vol: 0.25 }); tone(116, at, 0.6, { type: 'square', vol: 0.12 }); },
  sting(at) {
    tone(NOTE(62), at, 0.5, { type: 'sawtooth', vol: 0.15 });
    tone(NOTE(61), at + 0.15, 0.5, { type: 'sawtooth', vol: 0.15 });
    tone(NOTE(55), at + 0.3, 0.9, { type: 'sawtooth', vol: 0.18 });
  },
  fuse(at) {
    for (let i = 0; i < 26; i++) noise(at + i * 0.09 + Math.random() * 0.04, 0.05, { filter: 'highpass', freq: 3000, vol: 0.12 });
    noise(at, 2.4, { filter: 'bandpass', freq: 5000, vol: 0.05 });
  },
  boom(at) {
    noise(at, 2.0, { freq: 900, to: 60, vol: 0.9 });
    tone(120, at, 1.2, { type: 'sine', vol: 0.8, to: 28 });
  },
  hat(at) { tone(NOTE(79), at, 0.15, { type: 'square', vol: 0.12 }); noise(at, 0.08, { freq: 800, vol: 0.2 }); },
  fanfare(at) {
    const seq = [[67, 0, 0.15], [67, 0.16, 0.15], [67, 0.32, 0.15], [72, 0.5, 0.8], [76, 0.5, 0.8], [79, 0.5, 0.8], [84, 1.35, 1.0], [79, 1.35, 1.0]];
    seq.forEach(([n, d, len]) => tone(NOTE(n), at + d, len, { type: 'sawtooth', vol: 0.09, attack: 0.03 }));
    noise(at + 1.3, 1.4, { filter: 'bandpass', freq: 2000, vol: 0.1, q: 0.5 });
  },
};

export function playSound(name, at = 0) {
  if (!ctx || isMuted() || !EFFECTS[name]) return;
  EFFECTS[name](at);
}
