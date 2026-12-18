// Shared-screen controller: start screen, board, turns, spymaster link, game over.
import {
  makeCode, codeFromHash, generateGame, newState, revealCard, endTurn, otherTeam, isValidState, updateRecent,
} from './game.js';
import { renderBoard, renderStatus, flipCard, settleCard, toast, teamLabel } from './board.js';
import { playScene } from './scenes.js';
import { unlockAudio, isMuted, setMuted } from './sound.js';

const $ = (id) => document.getElementById(id);
const STORE = 'undercover:';
const RECENT_KEY = STORE + 'recent';
const KEEP_GAMES = 10;
const FLIP_MS = 650;
const AFTER_SCENE_GRACE_MS = 700; // ignore stray taps from people tapping to skip a scene

let state = null;
let busy = false;
let ignoreTapsUntil = 0;

// ---------- persistence ----------
function save() {
  try { localStorage.setItem(STORE + state.code, JSON.stringify(state)); } catch { /* private mode */ }
}
function load(code) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE + code));
    return isValidState(saved) ? saved : null; // ignore corrupt or old-format saves
  } catch { return null; }
}
// Keep only the most recent games in storage.
function rememberGame(code) {
  try {
    let list;
    try { list = JSON.parse(localStorage.getItem(RECENT_KEY)); } catch { list = []; }
    const { recent } = updateRecent(list, code, KEEP_GAMES);
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
    const keep = new Set(recent);
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      const saved = key && key.startsWith(STORE) ? key.slice(STORE.length) : null;
      if (saved && /^[A-Z0-9]{6}$/.test(saved) && !keep.has(saved)) localStorage.removeItem(key);
    }
  } catch { /* storage unavailable */ }
}

// ---------- screens ----------
function showGame() {
  $('start').hidden = true;
  $('game').hidden = false;
  renderBoard(state, onCardTap);
  renderStatus(state);
}

function startNewGame() {
  if (busy) return; // a card is mid-flip or its scene is playing
  unlockAudio();
  closeAll();
  const code = makeCode();
  state = newState(generateGame(code));
  save();
  rememberGame(code);
  history.replaceState(null, '', '#' + code);
  showGame();
  openSpymaster(() => toast(`${teamLabel(state.startingTeam)} goes first · 9 agents to find`, 3200));
}

function restore() {
  const code = codeFromHash(location.hash);
  if (!code) return false;
  state = load(code) || newState(generateGame(code));
  save();
  rememberGame(code);
  showGame();
  if (state.winner) showGameOver();
  return true;
}

// ---------- turns ----------
function sceneTeam(outcome) {
  switch (outcome.event) {
    case 'victory': return outcome.winner;
    case 'opponent': return otherTeam(outcome.team);
    default: return outcome.team;
  }
}

async function onCardTap(index) {
  if (busy || !state || state.winner || Date.now() < ignoreTapsUntil) return;
  const { state: next, outcome } = revealCard(state, index);
  if (!outcome) return;
  busy = true;
  unlockAudio();
  state = next;
  if (outcome.winner) state.reason = reasonFor(outcome);
  save();
  flipCard(index, state.cards[index]);
  await wait(FLIP_MS);
  await playScene(outcome.event, sceneTeam(outcome));
  ignoreTapsUntil = Date.now() + AFTER_SCENE_GRACE_MS;
  settleCard(index);
  renderStatus(state);
  if (state.winner) showGameOver();
  else if (outcome.endsTurn) toast(`Turn passes to ${teamLabel(state.turn)}`);
  busy = false;
}

function onEndTurn() {
  if (busy || !state) return;
  if (state.winner) { showGameOver(); return; } // button reads "Show results" once the game is over
  state = endTurn(state);
  save();
  renderStatus(state);
  toast(`Turn passes to ${teamLabel(state.turn)}`);
}

function reasonFor(outcome) {
  const winner = teamLabel(outcome.winner);
  const loser = teamLabel(otherTeam(outcome.winner));
  if (outcome.event === 'assassin') return `${loser} found the assassin. 💀`;
  if (outcome.team === outcome.winner) return `${winner} found all of their agents!`;
  return `${loser} revealed ${winner}'s last agent. Oops!`;
}

function showGameOver() {
  const title = $('gameover-title');
  title.textContent = `${teamLabel(state.winner)} WINS!`;
  title.className = state.winner;
  $('gameover-reason').textContent = state.reason || '';
  if (!$('gameover').open) $('gameover').showModal();
}

// ---------- dialogs ----------
function closeAll() {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
}

function openSpymaster(onClose) {
  const url = new URL('key.html#' + state.code, location.href).href;
  $('key-url').value = url;
  $('code-label-2').textContent = state.code;
  const host = location.hostname;
  $('localhost-warn').hidden = !(host === 'localhost' || host === '127.0.0.1' || location.protocol === 'file:');
  const qrBox = $('qr');
  qrBox.innerHTML = '';
  if (window.qrcode) {
    const qr = window.qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    qrBox.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  }
  const dlg = $('spymaster');
  if (onClose) dlg.addEventListener('close', onClose, { once: true });
  dlg.showModal();
}

function wireDialogs() {
  document.querySelectorAll('dialog').forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg && dlg.id !== 'gameover') dlg.close(); // backdrop
      if (e.target.closest('[data-close]')) dlg.close();
    });
  });
}

// ---------- sound toggle ----------
function renderSound() {
  $('btn-sound').textContent = isMuted() ? '🔇 Sound off' : '🔊 Sound on';
}

// ---------- boot ----------
function confirmNewGame() {
  if (busy) return;
  const inProgress = state && !state.winner && state.cards.some((c) => c.revealed);
  if (inProgress && !confirm('Start a new game? The current game will end.')) return;
  startNewGame();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

wireDialogs();
// Esc shouldn't dismiss the results: "Reveal all" and "New game" live there.
$('gameover').addEventListener('cancel', (e) => e.preventDefault());
$('btn-start').addEventListener('click', startNewGame);
$('btn-rules').addEventListener('click', () => $('rules').showModal());
$('btn-rules-2').addEventListener('click', () => $('rules').showModal());
$('btn-end-turn').addEventListener('click', onEndTurn);
$('btn-spymaster').addEventListener('click', () => openSpymaster());
$('btn-new').addEventListener('click', confirmNewGame);
$('btn-new-2').addEventListener('click', startNewGame);
$('btn-reveal-all').addEventListener('click', () => {
  $('gameover').close();
  $('board').classList.add('peek');
});
$('btn-copy').addEventListener('click', async () => {
  const input = $('key-url');
  try { await navigator.clipboard.writeText(input.value); } catch { input.select(); document.execCommand('copy'); }
  $('btn-copy').textContent = 'Copied!';
  setTimeout(() => { $('btn-copy').textContent = 'Copy'; }, 1500);
});
$('btn-sound').addEventListener('click', () => { unlockAudio(); setMuted(!isMuted()); renderSound(); });
renderSound();
restore();
