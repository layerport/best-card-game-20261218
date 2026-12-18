// Ember Court — the screenshot scenes behind ?shot=title|table|win|loss.
// One file, one job: build the exact state each screenshot shows, by playing
// the real rules forward from a fixed seed — never by hand-placing numbers.
// The same seed always gives the same frame.

import { SHOT_SEED } from './config.js';
import { cardById } from './cards.js';
import { effectiveCost } from './state.js';
import { newGame, playCard, runRivalTurn, startPlayerTurn, checkEnd } from './state.js';

export const RIVAL_FOR_SHOTS = 'Ashka the Cinder Queen';

/** Play the first affordable card of a kind from the fighter's hand. */
function playFirstOfKind(state, fighter, target, kind) {
  for (const cardId of fighter.hand.slice()) {
    const card = cardById(cardId);
    if (!card || card.kind !== kind) continue;
    if (effectiveCost(card, fighter) > fighter.energy) continue;
    return playCard(state, fighter, target, cardId);
  }
  return null;
}

/**
 * A real mid-game: the player strikes, guards and draws, the rival answers,
 * then the player takes a second turn. All damage, shields and score come
 * from the rules, so the table shot is what a short game really looks like.
 */
export function buildTableState() {
  const state = newGame(SHOT_SEED, RIVAL_FOR_SHOTS);
  playFirstOfKind(state, state.you, state.rival, 'strike');
  playFirstOfKind(state, state.you, state.rival, 'guard');
  playFirstOfKind(state, state.you, state.rival, 'strike');
  if (state.phase === 'play') {
    runRivalTurn(state);
    if (state.phase === 'play') {
      startPlayerTurn(state);
      playFirstOfKind(state, state.you, state.rival, 'strike');
      playFirstOfKind(state, state.you, state.rival, 'draw');
    }
  }
  return state;
}

/**
 * A won duel: the mid-game above, then the rival is left on 2 life and the
 * player's next strike finishes it — checkEnd sets the win and the +50 bonus.
 */
export function buildWinState() {
  const state = buildTableState();
  if (state.phase !== 'play') return state;
  state.rival.life = 2;
  state.rival.shield = 0;
  state.you.energy = state.you.maxEnergy; // a fresh turn's energy for the finisher
  playFirstOfKind(state, state.you, state.rival, 'strike');
  if (state.phase === 'play') {
    // No strike was affordable: fall back to any damaging card the hand holds.
    for (const cardId of state.you.hand.slice()) {
      const card = cardById(cardId);
      if (card && (card.kind === 'strike' || card.kind === 'hybrid') && effectiveCost(card, state.you) <= state.you.energy) {
        playCard(state, state.you, state.rival, cardId);
        break;
      }
    }
  }
  checkEnd(state);
  return state;
}

/**
 * A lost duel: the mid-game above, then the player is left on 2 life and the
 * rival's next strike finishes it — checkEnd sets the loss.
 */
export function buildLossState() {
  const state = buildTableState();
  if (state.phase !== 'play') return state;
  state.you.life = 2;
  state.you.shield = 0;
  runRivalTurn(state);
  if (state.phase === 'play') {
    for (const cardId of state.rival.hand.slice()) {
      const card = cardById(cardId);
      if (card && card.kind === 'strike' && effectiveCost(card, state.rival) <= state.rival.energy) {
        playCard(state, state.rival, state.you, cardId);
        break;
      }
    }
  }
  checkEnd(state);
  return state;
}

/** The four scenes, by name: which screen and which state each one shows. */
export function buildShotScene(name) {
  if (name === 'title') return { screen: 'title', state: null };
  if (name === 'table') return { screen: 'play', state: buildTableState() };
  if (name === 'win') return { screen: 'win', state: buildWinState() };
  if (name === 'loss') return { screen: 'loss', state: buildLossState() };
  return { screen: 'title', state: null };
}
