// DOM rendering for the shared-screen board.
export const ICONS = { teal: '◆', amber: '●', bystander: '☺', assassin: '☠' };
const LABEL = { teal: 'TEAL', amber: 'AMBER' };

const $ = (id) => document.getElementById(id);

export function renderBoard(state, onCardTap) {
  const board = $('board');
  board.innerHTML = '';
  board.classList.remove('peek');
  state.cards.forEach((card, i) => {
    const btn = document.createElement('button');
    btn.className = 'card' + (card.revealed ? ' revealed dim' : '');
    btn.dataset.index = i;
    btn.dataset.type = card.type;
    btn.dataset.icon = ICONS[card.type];
    btn.setAttribute('aria-label', card.revealed ? `${card.word}, ${card.type}` : card.word);
    if (card.revealed) btn.setAttribute('aria-disabled', 'true');
    const long = card.word.length >= 9 ? ' long' : '';
    btn.innerHTML = `
      <div class="card-inner">
        <div class="face front"><span class="word${long}">${card.word}</span></div>
        <div class="face back"><span class="icon">${ICONS[card.type]}</span><span class="word${long}">${card.word}</span></div>
      </div>`;
    btn.addEventListener('click', () => onCardTap(i));
    board.appendChild(btn);
  });
}

export function flipCard(index, card) {
  const el = document.querySelector(`.card[data-index="${index}"]`);
  if (!el) return;
  el.classList.add('revealed', 'just-revealed');
  el.setAttribute('aria-label', `${card.word}, ${card.type}`);
  el.setAttribute('aria-disabled', 'true');
}

export function settleCard(index) {
  const el = document.querySelector(`.card[data-index="${index}"]`);
  if (el) { el.classList.remove('just-revealed'); el.classList.add('dim'); }
}

export function renderStatus(state) {
  document.body.dataset.turn = state.turn;
  $('left-teal').textContent = state.remaining.teal;
  $('left-amber').textContent = state.remaining.amber;
  $('score-teal').classList.toggle('active', !state.winner && state.turn === 'teal');
  $('score-amber').classList.toggle('active', !state.winner && state.turn === 'amber');
  $('turn-label').textContent = state.winner
    ? `${LABEL[state.winner]} WINS!`
    : `${LABEL[state.turn]}'S TURN`;
  $('btn-end-turn').textContent = state.winner ? 'Show results 🏆' : 'End turn ⏭';
  $('code-label').textContent = state.code;
}

let toastTimer;
export function toast(text, ms = 2200) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

export const teamLabel = (t) => LABEL[t];
