// Full-screen reveal cut-ins: fast, high-contrast, comic-book style.
// Black and white plus the acting team's colour; red only for the assassin.
import { playSound, startBus, stopBus } from './sound.js';

const COLORS = { teal: '#14b8a6', amber: '#f59e0b' };
const LABEL = { teal: 'TEAL', amber: 'AMBER' };
const RED = '#ef4444';
const LEAVE_MS = 120;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- art ----------
// Original fedora-and-trench-coat spy silhouette (fills with currentColor).
const silhouette = (cls = '') => `
<svg class="x-sil ${cls}" viewBox="0 0 100 170" aria-hidden="true">
  <path fill="currentColor" d="M50 92c-16 0-30 6-36 16L4 170h92l-10-62c-6-10-20-16-36-16z"/>
  <path fill="currentColor" d="M50 90c-12 0-21-10-21-24s9-22 21-22 21 9 21 22-9 24-21 24z"/>
  <ellipse fill="currentColor" cx="50" cy="44" rx="40" ry="7"/>
  <path fill="currentColor" d="M27 44c0-20 6-31 23-31s23 11 23 31z"/>
  <path fill="currentColor" d="M36 98l14 24 14-24-6 40h-16z" opacity=".55"/>
</svg>`;

// A tilted black slab with a heavy word on it. Options: t (start, s), y (top %), dir (1|-1),
// size (vw cap), fg (text colour), accent (shadow colour), rot (deg).
function slab(text, { t = 0, y = 50, dir = 1, size = 12, fg = '#fff', accent = 'var(--team)', rot = -4 } = {}) {
  return `<div class="x-slab" style="--t:${t}s;--y:${y}%;--dir:${dir};--size:${size};--fg:${fg};--accent:${accent};--rot:${rot}deg"><span>${text}</span></div>`;
}
const tag = (text, { t = 0, y = 80 } = {}) =>
  `<div class="x-tag" style="--t:${t}s;--y:${y}%">${text}</div>`;

// Shards that tile the screen: a jittered 4x3 grid of quads.
function shards() {
  const cols = 4;
  const rows = 3;
  const pts = [];
  for (let r = 0; r <= rows; r++) {
    pts.push([]);
    for (let c = 0; c <= cols; c++) {
      const edgeX = c === 0 || c === cols;
      const edgeY = r === 0 || r === rows;
      const x = (c / cols) * 100 + (edgeX ? 0 : (Math.random() - 0.5) * 14);
      const y = (r / rows) * 100 + (edgeY ? 0 : (Math.random() - 0.5) * 18);
      pts[r].push([x.toFixed(1), y.toFixed(1)]);
    }
  }
  let html = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const q = [pts[r][c], pts[r][c + 1], pts[r + 1][c + 1], pts[r + 1][c]];
      const poly = q.map(([x, y]) => `${x}% ${y}%`).join(',');
      const cx = (q.reduce((s, p) => s + +p[0], 0) / 4).toFixed(1);
      const cy = (q.reduce((s, p) => s + +p[1], 0) / 4).toFixed(1);
      const dx = ((+cx - 50) * 0.6).toFixed(1);
      const rot = ((Math.random() - 0.5) * 120).toFixed(0);
      const delay = (1.42 + Math.random() * 0.18).toFixed(2);
      const shade = 88 + Math.floor(Math.random() * 12);
      html += `<div class="x-shard" style="clip-path:polygon(${poly});--ox:${cx}%;--oy:${cy}%;--dx:${dx}vw;--r:${rot}deg;--d:${delay}s;background:hsl(0 0% ${shade}%)"></div>`;
    }
  }
  return html;
}

// ---------- scenes ----------
const SCENES = {
  correct: {
    duration: 1300,
    sounds: [['slash', 0], ['hit', 0.35]],
    html: () => `
      <div class="x-halftone"></div>
      <div class="x-band"><div class="x-band-lines"></div>${silhouette('x-band-sil')}</div>
      <div class="x-burst"></div>
      ${slab('CORRECT', { t: 0.35, y: 64, size: 14 })}`,
  },
  bystander: {
    duration: 1500,
    sounds: [['scratch', 0.2]],
    html: () => `
      <svg class="x-crack" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <polyline pathLength="100" points="-4,38 22,44 35,36 59,52 77,47 93,60 114,53 133,66 164,61"/>
        <polyline class="x-crack-2" pathLength="100" points="59,52 64,64 54,78"/>
        <polyline class="x-crack-2" pathLength="100" points="114,53 122,40 144,34"/>
      </svg>
      ${slab('MISS...', { t: 0.45, y: 40, size: 11, accent: '#9ca3af', dir: 1 })}
      ${slab('CIVILIAN', { t: 0.55, y: 60, size: 11, accent: '#9ca3af', dir: -1, rot: -2 })}
      ${tag('TURN OVER', { t: 0.7, y: 79 })}`,
  },
  opponent: {
    duration: 1500,
    sounds: [['glitch', 0], ['hit', 0.45]],
    html: () => `
      <div class="x-scan"></div>
      ${Array.from({ length: 8 }, (_, i) => `<div class="x-tear" style="--k:${i};--s:${i % 2 ? 1 : -1}"></div>`).join('')}
      ${slab('INTERCEPTED', { t: 0.45, y: 48, size: 12, fg: 'var(--team)', accent: '#fff' })}
      ${tag('TURN OVER', { t: 0.7, y: 70 })}`,
  },
  assassin: {
    duration: 2600,
    sounds: [['fuse', 0], ['tick', 0], ['tick', 0.35], ['tick', 0.7], ['tick', 1.05], ['shatter', 1.4], ['hit', 1.4]],
    html: () => `
      <div class="x-push">
        <svg class="x-fuse" viewBox="0 0 400 300" aria-hidden="true">
          <circle cx="300" cy="190" r="70" fill="none" stroke="#fff" stroke-width="6"/>
          <path class="x-fuse-line" pathLength="100" d="M40 70 C 120 10, 180 140, 240 90 S 280 120, 262 132" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
          <g>
            <circle r="15" fill="${RED}" opacity=".45"><animate attributeName="r" values="11;17;12;16;11" dur=".2s" repeatCount="indefinite"/></circle>
            <circle r="6" fill="#fff"/>
            <animateMotion dur="1.4s" fill="freeze" path="M40 70 C 120 10, 180 140, 240 90 S 280 120, 262 132"/>
          </g>
        </svg>
      </div>
      <div class="x-flash"></div>
      ${shards()}
      ${slab('MISSION', { t: 1.6, y: 42, size: 13, fg: RED, accent: '#fff' })}
      ${slab('FAILED', { t: 1.7, y: 62, size: 13, fg: RED, accent: '#fff', dir: -1, rot: -2 })}`,
  },
  victory: {
    duration: 2800,
    sounds: [['slash', 0], ['slash', 0.2], ['slash', 0.4], ['stinger', 0.9]],
    html: (team) => `
      <div class="x-panel p1" style="--dir:-1;--pt:0s"><div class="x-halftone dark"></div>${silhouette('x-panel-sil')}</div>
      <div class="x-panel p2" style="--dir:1;--pt:.12s"><div class="x-speed"></div></div>
      <div class="x-panel p3" style="--dir:-1;--pt:.24s"><div class="x-halftone"></div></div>
      <div class="x-panel p4" style="--dir:1;--pt:.36s"><div class="x-speed light"></div>${silhouette('x-panel-sil')}</div>
      ${slab(LABEL[team], { t: 0.9, y: 44, size: 18 })}
      ${slab('MISSION COMPLETE', { t: 1.2, y: 66, size: 8, dir: -1, rot: -2 })}`,
  },
};

const BANNERS = {
  correct: () => 'CORRECT',
  bystander: () => 'MISS... CIVILIAN · TURN OVER',
  opponent: () => 'INTERCEPTED · TURN OVER',
  assassin: () => 'MISSION FAILED',
  victory: (team) => `${LABEL[team]} · MISSION COMPLETE`,
};
const BANNER_SOUND = { correct: 'hit', bystander: 'scratch', opponent: 'glitch', assassin: 'shatter', victory: 'stinger' };

// Plain-language outcome for screen readers (the scenes themselves are visual).
function announce(event, team) {
  const el = document.getElementById('announcer');
  if (!el) return;
  const words = {
    correct: 'Correct.',
    bystander: 'Miss. Civilian. Turn over.',
    opponent: "Intercepted. That was the other team's card. Turn over.",
    assassin: 'Mission failed. That was the assassin.',
    victory: `${LABEL[team]} wins. Mission complete.`,
  };
  el.textContent = '';
  requestAnimationFrame(() => { el.textContent = words[event] || ''; });
}

let current = null; // { finish }

/**
 * Play the full-screen scene for an event. Resolves when the scene ends or is skipped.
 * @param {'correct'|'bystander'|'opponent'|'assassin'|'victory'} event
 * @param {'teal'|'amber'} team colour to theme the scene with
 */
export function playScene(event, team) {
  if (current) current.finish();
  const root = document.getElementById('scene-root');
  const el = document.createElement('div');
  el.style.setProperty('--team', COLORS[team] || '#9ca3af');

  const scene = reducedMotion() ? null : SCENES[event];
  let duration;
  if (!scene) {
    el.className = `scene scene-banner ev-${event}`;
    el.innerHTML = `<div class="banner-text">${(BANNERS[event] || (() => ''))(team)}</div>`;
    duration = 1200;
  } else {
    el.className = `scene x-scene x-${event}`;
    el.innerHTML = scene.html(team) + '<div class="skip-hint">tap to skip</div>';
    duration = scene.duration;
  }
  root.appendChild(el);
  announce(event, team);

  startBus();
  if (scene) scene.sounds.forEach(([name, at]) => playSound(name, at));
  else playSound(BANNER_SOUND[event]);

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      el.removeEventListener('click', onSkip);
      document.removeEventListener('keydown', onKey);
      stopBus();
      el.classList.add('leaving');
      current = null;
      setTimeout(() => { el.remove(); resolve(); }, LEAVE_MS);
    };
    const onSkip = (e) => { e.stopPropagation(); finish(); };
    const onKey = (e) => {
      if (['Escape', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); finish(); }
    };
    const timer = setTimeout(finish, duration);
    el.addEventListener('click', onSkip);
    document.addEventListener('keydown', onKey);
    current = { finish };
  });
}
