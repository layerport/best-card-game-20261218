// Ember Court — the deck: build, shuffle, draw, discard.
// One file, one job: pile management only. It never decides what a card does.

import { CARDS } from './cards.js';

/** A tiny deterministic RNG (mulberry32) so ?shot= states and replays agree. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build a fresh 24-card deck: one of every card, in definition order. */
export function buildDeck() {
  return CARDS.map((card) => card.id);
}

/** Fisher–Yates shuffle with the given RNG. Returns a new array. */
export function shuffleDeck(deck, rng) {
  const pile = deck.slice();
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const held = pile[i];
    pile[i] = pile[j];
    pile[j] = held;
  }
  return pile;
}

/**
 * Draw up to `count` cards from the draw pile into a hand. When the draw
 * pile runs dry the discard pile is shuffled back in; when both are empty
 * nothing more can be drawn. Returns the drawn card ids.
 */
export function drawCards(state, count, rng) {
  const drawn = [];
  for (let n = 0; n < count; n++) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) break;
      state.drawPile = shuffleDeck(state.discardPile, rng);
      state.discardPile = [];
    }
    drawn.push(state.drawPile.pop());
  }
  return drawn;
}

/** Move a played card id to the discard pile. */
export function discardCard(state, cardId) {
  state.discardPile.push(cardId);
}

/** Cards left to draw, counting a reshuffle of the discard pile. */
export function cardsRemaining(state) {
  return state.drawPile.length + state.discardPile.length;
}

/**
 * Deal an opening hand: shuffle a fresh deck and draw the opening count.
 * The same seed always deals the same hand — screenshots rely on it.
 */
export function dealOpeningHand(seed, openingCount) {
  const rng = makeRng(seed);
  const drawPile = shuffleDeck(buildDeck(), rng);
  const hand = drawPile.splice(drawPile.length - openingCount, openingCount);
  return { drawPile, hand, rng };
}
