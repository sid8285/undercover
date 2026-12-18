// Spymaster key view: rebuilds the secret key from the game code in the URL.
import { normalizeCode, codeFromHash, generateGame } from './game.js';
import { ICONS } from './board.js';

const $ = (id) => document.getElementById(id);
const keyParts = ['k-starts', 'k-grid'];

function showKey(code) {
  const game = generateGame(code);
  $('k-form').hidden = true;
  keyParts.forEach((id) => { $(id).hidden = false; });
  document.querySelector('.k-legend').hidden = false;
  document.querySelector('.k-fine').hidden = false;
  $('k-code').textContent = code;
  const starts = $('k-starts');
  starts.className = `k-starts ${game.startingTeam}`;
  starts.textContent = `${game.startingTeam.toUpperCase()} STARTS · 9 agents`;
  const grid = $('k-grid');
  grid.className = `k-grid ${game.startingTeam}`;
  grid.innerHTML = game.cards
    .map((c) => `<div class="k-card ${c.type}${c.word.length >= 10 ? ' xlong' : c.word.length >= 8 ? ' long' : ''}" aria-label="${c.word}: ${c.type}"><span class="ic">${ICONS[c.type]}</span>${c.word}</div>`)
    .join('');
}

function showForm(hadCode) {
  keyParts.forEach((id) => { $(id).hidden = true; });
  document.querySelector('.k-legend').hidden = true;
  document.querySelector('.k-fine').hidden = true;
  $('k-form').hidden = false;
  $('k-code').textContent = '——————';
  $('k-error').hidden = !hadCode;
  $('k-input').focus();
}

function route() {
  const code = codeFromHash(location.hash);
  if (code) showKey(code);
  else showForm(location.hash.length > 1);
}

$('k-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = normalizeCode($('k-input').value);
  if (!code) { $('k-error').hidden = false; return; }
  location.hash = code; // triggers hashchange -> route
});
window.addEventListener('hashchange', route);
route();
