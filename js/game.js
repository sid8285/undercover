// Pure game logic for Undercover. Runs in the browser and in Node.
import { WORDS } from './words.js';

export const TEAMS = ['teal', 'amber'];
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

export const otherTeam = (team) => (team === 'teal' ? 'amber' : 'teal');

export function makeCode() {
  let code = '';
  const bytes = new Uint32Array(CODE_LENGTH);
  globalThis.crypto.getRandomValues(bytes);
  for (const b of bytes) code += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return code;
}

export function normalizeCode(raw) {
  if (typeof raw !== 'string') return null;
  const code = raw.trim().toUpperCase();
  if (code.length !== CODE_LENGTH) return null;
  for (const ch of code) if (!CODE_ALPHABET.includes(ch)) return null;
  return code;
}

// Reads a game code from a URL hash, tolerating links mangled by messaging apps.
export function codeFromHash(hash) {
  const raw = String(hash || '').replace(/^#/, '');
  let decoded;
  try { decoded = decodeURIComponent(raw); } catch { return null; }
  return normalizeCode(decoded);
}

// xmur3 string hash -> mulberry32 generator.
export function createRng(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  let a = (h ^= h >>> 16) >>> 0;
  return function mulberry32() {
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, rng) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function generateGame(code) {
  const rng = createRng(code);
  const startingTeam = rng() < 0.5 ? 'teal' : 'amber';
  const words = shuffle(WORDS, rng).slice(0, 25);
  const types = shuffle([
    ...Array(9).fill(startingTeam),
    ...Array(8).fill(otherTeam(startingTeam)),
    ...Array(7).fill('bystander'),
    'assassin',
  ], rng);
  return { code, startingTeam, cards: words.map((word, i) => ({ word, type: types[i] })) };
}

export function newState(game) {
  const count = (t) => game.cards.filter((c) => c.type === t).length;
  return {
    code: game.code,
    startingTeam: game.startingTeam,
    cards: game.cards.map((c) => ({ ...c, revealed: false })),
    turn: game.startingTeam,
    remaining: { teal: count('teal'), amber: count('amber') },
    streak: 0,
    winner: null,
  };
}

export function revealCard(state, index) {
  const card = state.cards[index];
  if (!card || card.revealed || state.winner) return { state, outcome: null };

  const team = state.turn;
  const opp = otherTeam(team);
  const s = {
    ...state,
    cards: state.cards.map((c, i) => (i === index ? { ...c, revealed: true } : c)),
    remaining: { ...state.remaining },
  };
  const outcome = { event: null, type: card.type, team, endsTurn: false, winner: null };

  if (card.type === team) {
    s.remaining[team]--;
    s.streak = state.streak + 1;
    if (s.remaining[team] === 0) {
      outcome.event = 'victory';
      outcome.winner = team;
    } else {
      outcome.event = s.streak === 3 ? 'hattrick' : 'correct';
    }
  } else if (card.type === 'assassin') {
    outcome.event = 'assassin';
    outcome.winner = opp;
  } else {
    if (card.type === opp) s.remaining[opp]--;
    if (card.type === opp && s.remaining[opp] === 0) {
      outcome.event = 'victory';
      outcome.winner = opp;
    } else {
      outcome.event = card.type === opp ? 'opponent' : 'bystander';
      outcome.endsTurn = true;
      s.turn = opp;
      s.streak = 0;
    }
  }

  if (outcome.winner) s.winner = outcome.winner;
  return { state: s, outcome };
}

export function endTurn(state) {
  if (state.winner) return state;
  return { ...state, turn: otherTeam(state.turn), streak: 0 };
}

const CARD_TYPES = ['teal', 'amber', 'bystander', 'assassin'];

// True only for a saved state this version of the game can safely render.
export function isValidState(s) {
  if (!s || typeof s !== 'object') return false;
  if (normalizeCode(s.code) !== s.code) return false;
  if (!TEAMS.includes(s.turn) || !TEAMS.includes(s.startingTeam)) return false;
  if (s.winner !== null && !TEAMS.includes(s.winner)) return false;
  if (!s.remaining || !Number.isInteger(s.remaining.teal) || !Number.isInteger(s.remaining.amber)) return false;
  if (!Number.isInteger(s.streak)) return false;
  if (!Array.isArray(s.cards) || s.cards.length !== 25) return false;
  return s.cards.every((c) => c && typeof c.word === 'string'
    && CARD_TYPES.includes(c.type) && typeof c.revealed === 'boolean');
}

// Most-recent-first list of saved game codes, capped at `max`; returns the codes to delete.
export function updateRecent(list, code, max = 10) {
  const prev = Array.isArray(list) ? list.filter((c) => typeof c === 'string' && c !== code) : [];
  const all = [code, ...prev];
  return { recent: all.slice(0, max), removed: all.slice(max) };
}
