// Full-screen "bowling alley" cartoon scenes shown after each reveal.
import { playSound, startBus, stopBus } from './sound.js';

const COLORS = { teal: '#14b8a6', amber: '#f59e0b' };
const LABEL = { teal: 'TEAL', amber: 'AMBER' };
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// ---------- original cartoon art ----------
const spy = (color, { armsUp = false } = {}) => `
<svg class="spy" viewBox="0 0 100 170" aria-hidden="true">
  ${armsUp
    ? `<path d="M30 92 L44 4" class="arm"/><path d="M70 92 L56 4" class="arm"/>`
    : `<path d="M27 92 L12 130" class="arm"/><path d="M73 92 L88 130" class="arm"/>`}
  <path d="M25 80 L75 80 L86 160 L14 160 Z" fill="${color}" stroke="#111" stroke-width="3"/>
  <path d="M40 80 L50 106 L60 80" fill="none" stroke="#111" stroke-width="3"/>
  <rect x="19" y="118" width="62" height="8" fill="#111"/>
  <circle cx="50" cy="55" r="24" fill="#f2c9a0" stroke="#111" stroke-width="3"/>
  <rect x="29" y="47" width="42" height="11" rx="5" fill="#111"/>
  <path d="M42 66 Q50 73 58 66" stroke="#111" stroke-width="3" fill="none"/>
  <ellipse cx="50" cy="36" rx="35" ry="7" fill="#1f2937" stroke="#111" stroke-width="3"/>
  <path d="M29 36 Q29 11 50 11 Q71 11 71 36 Z" fill="#1f2937" stroke="#111" stroke-width="3"/>
  <rect x="30" y="27" width="40" height="5" fill="${color}"/>
</svg>`;

const fedora = (color) => `
<svg class="fedora" viewBox="0 0 120 60" aria-hidden="true">
  <ellipse cx="60" cy="48" rx="56" ry="10" fill="#1f2937" stroke="#111" stroke-width="3"/>
  <path d="M28 48 Q28 6 60 6 Q92 6 92 48 Z" fill="#1f2937" stroke="#111" stroke-width="3"/>
  <path d="M48 8 Q60 20 72 8" fill="none" stroke="#0b0f17" stroke-width="3"/>
  <rect x="29" y="34" width="62" height="8" fill="${color}"/>
</svg>`;

const pigeon = `
<svg class="pigeon" viewBox="0 0 170 130" aria-hidden="true">
  <g class="legs">
    <path class="leg leg-a" d="M78 96 L72 122 M72 122 L64 124 M72 122 L80 124" stroke="#e0748c" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path class="leg leg-b" d="M96 96 L102 122 M102 122 L94 124 M102 122 L110 124" stroke="#e0748c" stroke-width="4" fill="none" stroke-linecap="round"/>
  </g>
  <path d="M30 70 L4 60 L10 78 Z" fill="#6b7280" stroke="#111" stroke-width="3"/>
  <ellipse cx="78" cy="76" rx="52" ry="28" fill="#9ca3af" stroke="#111" stroke-width="3"/>
  <path d="M58 70 Q80 58 104 72" fill="none" stroke="#6b7280" stroke-width="5"/>
  <g class="pigeon-head">
    <path d="M112 62 Q118 40 132 36" stroke="#4c9a8a" stroke-width="16" fill="none"/>
    <path d="M112 62 Q118 40 132 36" stroke="#8b6bb0" stroke-width="6" fill="none" opacity=".7"/>
    <circle cx="136" cy="32" r="17" fill="#9ca3af" stroke="#111" stroke-width="3"/>
    <circle cx="141" cy="28" r="4" fill="#fff" stroke="#111" stroke-width="2"/>
    <circle cx="142" cy="28" r="2" fill="#f97316"/>
    <path d="M151 32 L166 36 L151 39 Z" fill="#f59e0b" stroke="#111" stroke-width="2"/>
  </g>
</svg>`;

const disguiseFace = (color) => `
<svg class="mask-face" viewBox="0 0 200 230" aria-hidden="true">
  <path d="M40 230 Q40 170 100 165 Q160 170 160 230 Z" fill="${color}" stroke="#111" stroke-width="4"/>
  <circle cx="100" cy="100" r="70" fill="#f2c9a0" stroke="#111" stroke-width="4"/>
  <path d="M62 74 L88 84 M138 74 L112 84" stroke="#111" stroke-width="7" stroke-linecap="round"/>
  <circle cx="78" cy="98" r="7" fill="#111"/><circle cx="122" cy="98" r="7" fill="#111"/>
  <path d="M78 140 Q100 128 122 140" stroke="#111" stroke-width="5" fill="none" stroke-linecap="round"/>
  <g class="disguise">
    <circle cx="76" cy="96" r="22" fill="rgba(255,255,255,.25)" stroke="#111" stroke-width="6"/>
    <circle cx="124" cy="96" r="22" fill="rgba(255,255,255,.25)" stroke="#111" stroke-width="6"/>
    <path d="M98 96 L102 96" stroke="#111" stroke-width="6"/>
    <path d="M60 70 Q76 56 92 70 M108 70 Q124 56 140 70" stroke="#111" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M92 100 Q100 140 112 122 Q116 112 104 104 Z" fill="#f0a98a" stroke="#111" stroke-width="4"/>
    <path d="M66 136 Q84 124 100 134 Q116 124 134 136 Q118 146 100 140 Q82 146 66 136 Z" fill="#3b2a1a" stroke="#111" stroke-width="3"/>
  </g>
</svg>`;

const banana = `
<svg class="banana" viewBox="0 0 120 60" aria-hidden="true">
  <path d="M60 30 Q40 10 10 22 Q34 26 50 38 Z" fill="#fde047" stroke="#111" stroke-width="3"/>
  <path d="M60 30 Q82 10 112 24 Q88 28 70 40 Z" fill="#facc15" stroke="#111" stroke-width="3"/>
  <path d="M50 38 Q60 56 70 40 Q66 30 60 30 Q54 30 50 38 Z" fill="#fde047" stroke="#111" stroke-width="3"/>
  <rect x="56" y="22" width="8" height="10" rx="2" fill="#7c5a2a" stroke="#111" stroke-width="2"/>
</svg>`;

const bomb = `
<svg class="bomb" viewBox="0 0 300 300" aria-hidden="true">
  <path class="fuse" pathLength="100" d="M196 78 C 220 40, 260 60, 250 20" fill="none" stroke="#c2a36b" stroke-width="7" stroke-linecap="round"/>
  <g class="spark">
    <circle r="16" fill="#f97316" opacity=".55"><animate attributeName="r" values="12;18;11;17;12" dur=".25s" repeatCount="indefinite"/></circle>
    <circle r="8" fill="#fde047"/>
    <animateMotion dur="2.4s" fill="freeze" keyPoints="1;0" keyTimes="0;1" calcMode="linear" path="M196 78 C 220 40, 260 60, 250 20"/>
  </g>
  <rect x="166" y="70" width="40" height="30" rx="6" transform="rotate(35 186 85)" fill="#374151" stroke="#111" stroke-width="4"/>
  <circle cx="140" cy="170" r="100" fill="#1f2937" stroke="#000" stroke-width="5"/>
  <ellipse cx="104" cy="128" rx="26" ry="16" fill="#4b5563" transform="rotate(-35 104 128)"/>
  <text x="140" y="196" text-anchor="middle" font-size="70" fill="#ef4444" font-family="Courier New, monospace" font-weight="700">☠</text>
</svg>`;

const sunburst = (color) => `
<svg class="sunburst" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  ${Array.from({ length: 16 }, (_, i) => `<path d="M0 0 L${(Math.cos((i * 22.5) * Math.PI / 180) * 200).toFixed(1)} ${(Math.sin((i * 22.5) * Math.PI / 180) * 200).toFixed(1)} L${(Math.cos((i * 22.5 + 11) * Math.PI / 180) * 200).toFixed(1)} ${(Math.sin((i * 22.5 + 11) * Math.PI / 180) * 200).toFixed(1)} Z" fill="${color}" opacity=".35"/>`).join('')}
</svg>`;

const flag = (color) => `<svg class="flag" viewBox="0 0 40 60" aria-hidden="true"><path d="M4 0 V60" stroke="#111" stroke-width="3"/><path d="M5 4 L38 12 L5 22 Z" fill="${color}" stroke="#111" stroke-width="2"/></svg>`;

const text = (main, sub = '') =>
  `<div class="scene-text">${main}</div>${sub ? `<div class="scene-sub">${sub}</div>` : ''}`;

// ---------- scene catalogue ----------
// Each scene: duration (ms), sounds [[name, seconds]], html(color, team), confetti count.
const SCENES = {
  correct: [
    {
      name: 'rope', duration: 2300, confetti: 70,
      sounds: [['whoosh', 0], ['ding', 0.55], ['cheer', 0.65]],
      html: (c) => `
        <div class="target"></div>
        <div class="rope-wrap"><div class="swing"><div class="rope"></div>${spy(c, { armsUp: true })}</div></div>
        ${text('BULLSEYE!', 'Agent located')}`,
    },
    {
      name: 'stamp', duration: 2300, confetti: 40,
      sounds: [['whoosh', 0], ['stamp', 0.7], ['ding', 0.85]],
      html: () => `
        <div class="folder"></div>
        <div class="magnifier"><div class="lens"></div><div class="handle"></div></div>
        <div class="stamp">AGENT<br>FOUND!</div>`,
    },
  ],
  bystander: [
    {
      name: 'pigeon', duration: 2600,
      sounds: [['coo', 0.3], ...[0.2, 0.5, 0.8, 1.1, 1.4, 1.7, 2.0].map((t) => ['step', t])],
      html: () => `<div class="ground"></div><div class="pigeon-walk">${pigeon}</div>
        ${text('Just a civilian…', 'Turn over')}`,
    },
    {
      name: 'door', duration: 2400,
      sounds: [['creak', 0.2], ['thud', 1.55]],
      html: () => `
        <div class="doorway">
          <div class="behind"><span class="huh">?</span>${spy('#a8a29e')}</div>
          <div class="door"><div class="knob"></div><div class="plate">PRIVATE</div></div>
        </div>
        ${text('Wrong door!', 'Just a bystander. Turn over')}`,
    },
  ],
  opponent: [
    {
      name: 'mask', duration: 2600,
      sounds: [['whoosh', 0.6], ['sting', 0.75]],
      html: (c) => `<div class="flash"></div>${disguiseFace(c)}${text('DOUBLE AGENT!', 'That one was theirs')}`,
    },
    {
      name: 'banana', duration: 2600,
      sounds: [['slide', 0.75], ['boing', 0.9], ['thud', 1.45]],
      html: (c) => `<div class="flash"></div><div class="ground"></div>${banana}
        <div class="runner">${spy('#e5e7eb')}</div>${text('OOPS!', 'That one was theirs')}`,
    },
  ],
  assassin: [
    {
      name: 'assassin', duration: 4400,
      sounds: [['fuse', 0], ['boom', 2.45]],
      html: () => `
        <div class="bomb-wrap">${bomb}</div>
        <div class="blast"></div>
        <div class="whiteout"></div>
        ${text('BOOM!', 'You found the assassin')}`,
    },
  ],
  hattrick: [
    {
      name: 'hattrick', duration: 2500, confetti: 80,
      sounds: [['hat', 0.25], ['hat', 0.55], ['hat', 0.85], ['cheer', 1.05]],
      html: (c) => `<div class="hat-stack">${fedora(c)}${fedora(c)}${fedora(c)}</div>
        ${text('HAT TRICK!', 'Three in a row')}`,
    },
  ],
  victory: [
    {
      name: 'victory', duration: 3800, confetti: 140,
      sounds: [['fanfare', 0.2]],
      html: (c, team) => `${sunburst('#fff')}
        <div class="parade">${Array.from({ length: 6 }, () => `<div class="marcher">${flag(c)}${spy(c)}</div>`).join('')}</div>
        ${text(`${LABEL[team]} WINS!`, 'Mission accomplished')}`,
    },
  ],
};

const BANNERS = {
  correct: 'Agent found!',
  hattrick: 'Hat trick!',
  bystander: 'Just a bystander',
  opponent: 'Double agent! That one was theirs',
  assassin: 'The assassin!',
  victory: 'wins!',
};

// Plain-language outcome for screen readers (the scenes themselves are visual).
function announce(event, team) {
  const el = document.getElementById('announcer');
  if (!el) return;
  const words = {
    correct: 'Agent found!',
    hattrick: 'Hat trick! Three in a row.',
    bystander: 'Just a bystander. Turn over.',
    opponent: "Double agent! That one was the other team's. Turn over.",
    assassin: 'The assassin! Game over.',
    victory: `${LABEL[team]} wins!`,
  };
  el.textContent = '';
  requestAnimationFrame(() => { el.textContent = words[event] || ''; });
}

function confetti(root, count, color) {
  const palette = [color, '#ffffff', '#fde047', '#f472b6', '#60a5fa', color];
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    p.className = 'confetti';
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = pick(palette);
    p.style.animationDelay = (Math.random() * 0.9).toFixed(2) + 's';
    p.style.animationDuration = (1.4 + Math.random() * 1.4).toFixed(2) + 's';
    p.style.setProperty('--spin', (Math.random() * 1440 - 720).toFixed(0) + 'deg');
    p.style.setProperty('--drift', (Math.random() * 30 - 15).toFixed(1) + 'vw');
    frag.appendChild(p);
  }
  root.appendChild(frag);
}

let current = null; // { finish }

/**
 * Play the full-screen scene for an event. Resolves when the scene ends or is skipped.
 * @param {'correct'|'hattrick'|'bystander'|'opponent'|'assassin'|'victory'} event
 * @param {'teal'|'amber'} team colour to theme the scene with
 */
export function playScene(event, team) {
  if (current) current.finish();
  const root = document.getElementById('scene-root');
  const color = COLORS[team] || '#9ca3af';
  const el = document.createElement('div');
  el.style.setProperty('--team', color);

  let duration;
  let scene = null;
  if (reducedMotion()) {
    el.className = `scene scene-banner ev-${event}`;
    el.innerHTML = `<div class="banner-text">${event === 'victory' ? `${LABEL[team]} ${BANNERS.victory}` : BANNERS[event]}</div>`;
    duration = 1200;
  } else {
    scene = pick(SCENES[event]);
    el.className = `scene ev-${event} sc-${scene.name}`;
    el.innerHTML = scene.html(color, team) + '<div class="skip-hint">tap to skip</div>';
    duration = scene.duration;
    if (scene.confetti) confetti(el, scene.confetti, color);
  }
  root.appendChild(el);
  announce(event, team);

  startBus();
  if (scene) scene.sounds.forEach(([name, at]) => playSound(name, at));
  else playSound(event === 'assassin' || event === 'opponent' ? 'buzzer' : event === 'bystander' ? 'thud' : 'ding');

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
      setTimeout(() => { el.remove(); resolve(); }, 250);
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
