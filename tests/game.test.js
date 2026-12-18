import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  makeCode, normalizeCode, codeFromHash, isValidState, updateRecent, createRng, generateGame, newState, revealCard, endTurn,
} from '../js/game.js';
import { WORDS } from '../js/words.js';

const other = (t) => (t === 'teal' ? 'amber' : 'teal');
const indexOf = (state, type, from = 0) =>
  state.cards.findIndex((c, i) => i >= from && c.type === type && !c.revealed);

test('makeCode returns 6 valid characters', () => {
  for (let i = 0; i < 20; i++) {
    const code = makeCode();
    assert.match(code, /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
  }
});

test('createRng is deterministic and in [0,1)', () => {
  const a = createRng('ABC123');
  const b = createRng('ABC123');
  for (let i = 0; i < 100; i++) {
    const x = a();
    assert.equal(x, b());
    assert.ok(x >= 0 && x < 1);
  }
});

test('same code gives identical game', () => {
  assert.deepEqual(generateGame('QWERTY'), generateGame('QWERTY'));
});

test('different codes differ', () => {
  assert.notDeepEqual(generateGame('AAAAAA').cards, generateGame('BBBBBB').cards);
});

test('board has 25 unique words and 9/8/7/1 split', () => {
  for (const code of ['AAAAAA', 'ZZZZZZ', 'K3M9PQ', '234567']) {
    const g = generateGame(code);
    assert.equal(g.cards.length, 25);
    assert.equal(new Set(g.cards.map((c) => c.word)).size, 25);
    const count = (t) => g.cards.filter((c) => c.type === t).length;
    assert.equal(count(g.startingTeam), 9);
    assert.equal(count(other(g.startingTeam)), 8);
    assert.equal(count('bystander'), 7);
    assert.equal(count('assassin'), 1);
  }
});

test('starting team varies across codes', () => {
  const starts = new Set();
  for (let i = 0; i < 50; i++) starts.add(generateGame(makeCode()).startingTeam);
  assert.deepEqual([...starts].sort(), ['amber', 'teal']);
});

test('normalizeCode', () => {
  assert.equal(normalizeCode(' ab3k7q '), 'AB3K7Q');
  assert.equal(normalizeCode('ab'), null);
  assert.equal(normalizeCode(''), null);
  assert.equal(normalizeCode('AB3K7!'), null);
  assert.equal(normalizeCode(undefined), null);
});

test('newState starts with starting team, 9/8 remaining, no winner', () => {
  const g = generateGame('AAAAAA');
  const s = newState(g);
  assert.equal(s.turn, g.startingTeam);
  assert.equal(s.remaining[g.startingTeam], 9);
  assert.equal(s.remaining[other(g.startingTeam)], 8);
  assert.equal(s.winner, null);
  assert.equal('streak' in s, false);
  assert.ok(s.cards.every((c) => c.revealed === false));
});

test('correct reveal keeps turn and decrements remaining', () => {
  const s = newState(generateGame('AAAAAA'));
  const { state, outcome } = revealCard(s, indexOf(s, s.turn));
  assert.equal(outcome.event, 'correct');
  assert.equal(outcome.endsTurn, false);
  assert.equal(state.turn, s.turn);
  assert.equal(state.remaining[s.turn], 8);
  assert.equal(s.remaining[s.turn], 9, 'original state not mutated');
});

test('consecutive correct reveals stay correct', () => {
  let s = newState(generateGame('AAAAAA'));
  const events = [];
  for (let i = 0; i < 4; i++) {
    const r = revealCard(s, indexOf(s, s.turn));
    s = r.state;
    events.push(r.outcome.event);
  }
  assert.deepEqual(events, ['correct', 'correct', 'correct', 'correct']);
});

test('bystander ends turn', () => {
  const s = newState(generateGame('AAAAAA'));
  const { state, outcome } = revealCard(s, indexOf(s, 'bystander'));
  assert.equal(outcome.event, 'bystander');
  assert.equal(outcome.endsTurn, true);
  assert.equal(state.turn, other(s.turn));
});

test('opponent card ends turn and decrements opponent', () => {
  const s = newState(generateGame('AAAAAA'));
  const opp = other(s.turn);
  const { state, outcome } = revealCard(s, indexOf(s, opp));
  assert.equal(outcome.event, 'opponent');
  assert.equal(outcome.endsTurn, true);
  assert.equal(outcome.team, s.turn);
  assert.equal(state.turn, opp);
  assert.equal(state.remaining[opp], 7);
});

test('assassin makes other team win', () => {
  const s = newState(generateGame('AAAAAA'));
  const { state, outcome } = revealCard(s, indexOf(s, 'assassin'));
  assert.equal(outcome.event, 'assassin');
  assert.equal(outcome.winner, other(s.turn));
  assert.equal(state.winner, other(s.turn));
});

test('revealing your last card is victory', () => {
  let s = newState(generateGame('AAAAAA'));
  const team = s.turn;
  let outcome;
  for (let i = 0; i < 9; i++) {
    ({ state: s, outcome } = revealCard(s, indexOf(s, team)));
  }
  assert.equal(outcome.event, 'victory');
  assert.equal(outcome.winner, team);
  assert.equal(s.winner, team);
});

test('opponent revealing your last card makes you win', () => {
  let s = newState(generateGame('AAAAAA'));
  const starter = s.turn;
  const opp = other(starter);
  // Starter reveals 7 of opponent's 8 cards across turns (each ends the turn; pass back).
  for (let i = 0; i < 7; i++) {
    if (s.turn !== starter) s = endTurn(s);
    s = revealCard(s, indexOf(s, opp)).state;
  }
  if (s.turn !== starter) s = endTurn(s);
  const { state, outcome } = revealCard(s, indexOf(s, opp));
  assert.equal(outcome.event, 'victory');
  assert.equal(outcome.winner, opp);
  assert.equal(state.winner, opp);
});

test('ignores revealed and post-game taps', () => {
  const s = newState(generateGame('AAAAAA'));
  const idx = indexOf(s, s.turn);
  const after = revealCard(s, idx).state;
  const again = revealCard(after, idx);
  assert.equal(again.outcome, null);
  assert.deepEqual(again.state, after);

  const over = revealCard(s, indexOf(s, 'assassin')).state;
  const post = revealCard(over, indexOf(over, 'bystander'));
  assert.equal(post.outcome, null);
  assert.deepEqual(post.state, over);
  assert.equal(revealCard(s, 99).outcome, null);
});

test('endTurn switches team', () => {
  const s = newState(generateGame('AAAAAA'));
  const mid = revealCard(s, indexOf(s, s.turn)).state;
  const e = endTurn(mid);
  assert.equal(e.turn, other(s.turn));
  const over = revealCard(s, indexOf(s, 'assassin')).state;
  assert.deepEqual(endTurn(over), over);
});

test('WORDS has >= 300 unique entries', () => {
  assert.ok(WORDS.length >= 300, `only ${WORDS.length}`);
  assert.equal(new Set(WORDS).size, WORDS.length);
  assert.ok(WORDS.every((w) => /^[A-Z]+$/.test(w)));
});

test('codeFromHash tolerates mangled links', () => {
  assert.equal(codeFromHash('#mcn9nb'), 'MCN9NB');
  assert.equal(codeFromHash('#%20MCN9NB'), 'MCN9NB');
  assert.equal(codeFromHash('#%'), null);
  assert.equal(codeFromHash('#K7Q%2'), null);
  assert.equal(codeFromHash(''), null);
});

test('isValidState accepts a fresh or played state', () => {
  const s = newState(generateGame('AAAAAA'));
  assert.equal(isValidState(s), true);
  assert.equal(isValidState(revealCard(s, 3).state), true);
});

test('isValidState rejects corrupt or old saves', () => {
  const s = newState(generateGame('AAAAAA'));
  assert.equal(isValidState(null), false);
  assert.equal(isValidState('nope'), false);
  assert.equal(isValidState({ ...s, cards: s.cards.slice(0, 24) }), false);
  assert.equal(isValidState({ ...s, remaining: undefined }), false);
  assert.equal(isValidState({ ...s, turn: 'purple' }), false);
  assert.equal(isValidState({ ...s, code: 'bad' }), false);
  assert.equal(isValidState({ ...s, cards: s.cards.map((c, i) => (i === 0 ? { word: 'X' } : c)) }), false);
});

test('updateRecent keeps the newest codes first and reports the ones to drop', () => {
  const r1 = updateRecent(['B', 'C'], 'A', 3);
  assert.deepEqual(r1, { recent: ['A', 'B', 'C'], removed: [] });
  const r2 = updateRecent(['A', 'B', 'C'], 'D', 3);
  assert.deepEqual(r2, { recent: ['D', 'A', 'B'], removed: ['C'] });
  const r3 = updateRecent(['A', 'B', 'C'], 'B', 3);
  assert.deepEqual(r3, { recent: ['B', 'A', 'C'], removed: [] });
  const r4 = updateRecent('garbage', 'A', 3);
  assert.deepEqual(r4, { recent: ['A'], removed: [] });
});

test('isValidState accepts an old save with streak', () => {
  assert.equal(isValidState({ ...newState(generateGame('AAAAAA')), streak: 2 }), true);
});
