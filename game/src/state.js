// Ember Court — game state and the turn flow.
// One file, one job: the rules. It owns the two fighters, the piles, the
// energy, the combos and the score, and it answers one question for the
// renderer: "what is true right now?" It never touches the DOM.

import {
  BULWARK_BONUS,
  CHAIN_BONUS,
  DRAW_PER_TURN,
  ENERGY_GROWTH_TURN,
  FLOW_DISCOUNT,
  MAX_ENERGY,
  MAX_HAND,
  MAX_LIFE,
  OPENING_HAND,
  SCORE_COMBO_BONUS,
  SCORE_PER_DAMAGE,
  SCORE_WIN_BONUS,
  STARTING_ENERGY,
  STARTING_LIFE,
} from './config.js';
import { cardById } from './cards.js';
import { dealOpeningHand, drawCards, makeRng } from './deck.js';
import { chooseAiCard, planAiIntent } from './ai.js';

/** A fresh fighter: life, shield, hand, piles and this turn's combo memory. */
export function makeFighter(name, isRival) {
  return {
    name,
    isRival,
    life: STARTING_LIFE,
    shield: 0,
    hand: [],
    drawPile: [],
    discardPile: [],
    energy: STARTING_ENERGY,
    maxEnergy: STARTING_ENERGY,
    playedCourtsThisTurn: [],
    tideDiscount: false,
    lastDamage: 0,
    cardsPlayed: 0,
  };
}

/**
 * Start a duel. `seed` deals both hands deterministically; `rivalName`
 * picks which rival sits across the table.
 */
export function newGame(seed, rivalName) {
  const rng = makeRng(seed);
  const you = makeFighter('You', false);
  const rival = makeFighter(rivalName, true);
  const yourDeal = dealOpeningHand(seed, OPENING_HAND);
  const rivalDeal = dealOpeningHand(seed + 101, OPENING_HAND);
  you.hand = yourDeal.hand;
  you.drawPile = yourDeal.drawPile;
  rival.hand = rivalDeal.hand;
  rival.drawPile = rivalDeal.drawPile;
  const state = {
    phase: 'play', // title | play | win | loss
    turn: 1,
    turnOwner: 'you',
    you,
    rival,
    score: 0,
    log: [],
    intent: null,
    rng,
    seed,
    winner: null,
    lastPlay: null,
    comboNote: '',
  };
  state.intent = planAiIntent(rival.hand, rival.energy, rival, you);
  addLog(state, `Turn 1 — your move. The rival plans: ${state.intent.label}.`);
  return state;
}

/** Append a line to the duel log, newest last, capped for the panel. */
export function addLog(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

/** The discounted cost of a card for this fighter this turn (Flow). */
export function effectiveCost(card, fighter) {
  if (fighter.tideDiscount && card.court === 'tide') {
    return Math.max(0, card.cost - FLOW_DISCOUNT);
  }
  return card.cost;
}

/**
 * Damage after shield: shield absorbs first, the rest hits life.
 * Returns the life damage actually dealt, for scoring and floaters.
 */
export function dealDamage(target, amount) {
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  const lifeDamage = amount - absorbed;
  target.life = Math.max(0, target.life - lifeDamage);
  target.lastDamage = lifeDamage;
  return { absorbed, lifeDamage };
}

/**
 * Play one card from a fighter's hand against the other fighter.
 * Applies the three combos — Chain, Bulwark and Flow — then the card's own
 * effect, then moves the card to the discard pile. Returns a result object
 * the renderer uses for floaters and sounds, or null when the play is illegal.
 */
export function playCard(state, fighter, target, cardId) {
  const handIndex = fighter.hand.indexOf(cardId);
  if (handIndex === -1) return null;
  const card = cardById(cardId);
  if (!card) return null;
  const cost = effectiveCost(card, fighter);
  if (cost > fighter.energy) return null;

  fighter.energy -= cost;
  fighter.hand.splice(handIndex, 1);
  fighter.discardPile.push(cardId);
  fighter.cardsPlayed += 1;

  // The combos, in the order the table reads them.
  const chained = fighter.playedCourtsThisTurn.includes(card.court);
  const dealsDamage = card.kind === 'strike' || (card.kind === 'hybrid' && card.primary === 'damage');
  const bulwark = fighter.shield > 0 && dealsDamage;
  const flowUsed = fighter.tideDiscount && card.court === 'tide';
  if (card.court === 'tide') fighter.tideDiscount = true;
  fighter.playedCourtsThisTurn.push(card.court);

  let power = card.power;
  if (chained) power += CHAIN_BONUS;
  if (bulwark) power += BULWARK_BONUS;

  const result = { card, cost, power, chained, bulwark, flowUsed, absorbed: 0, lifeDamage: 0, healed: 0, drew: [] };

  // Resolve the card. A hybrid card's `primary` says which number `power`
  // is — damage, shield or healing — and `extra` carries the second effect.
  const primary = card.kind === 'hybrid' ? (card.primary || 'damage') : card.kind;
  if (primary === 'strike' || primary === 'damage') {
    const hit = dealDamage(target, power);
    result.absorbed = hit.absorbed;
    result.lifeDamage = hit.lifeDamage;
    if (!fighter.isRival) {
      state.score += hit.lifeDamage * SCORE_PER_DAMAGE;
      if (chained || bulwark) state.score += SCORE_COMBO_BONUS;
    }
  }
  if (primary === 'guard' || primary === 'shield') {
    fighter.shield += power;
  }
  if (primary === 'heal') {
    const healed = Math.min(power, MAX_LIFE - fighter.life);
    fighter.life += healed;
    result.healed = healed;
  }
  if (primary === 'draw') {
    // Draws are counted below with any extra draw.
  }
  if (card.extra && card.extra.shield) fighter.shield += card.extra.shield;
  if (card.extra && card.extra.heal) {
    const healed = Math.min(card.extra.heal, MAX_LIFE - fighter.life);
    fighter.life += healed;
    result.healed += healed;
  }
  const draws = (primary === 'draw' ? power : 0) + (card.extra && card.extra.draw ? card.extra.draw : 0);
  if (draws > 0) {
    const pile = { drawPile: fighter.drawPile, discardPile: fighter.discardPile };
    const drawn = drawCards(pile, draws, state.rng);
    fighter.drawPile = pile.drawPile;
    fighter.discardPile = pile.discardPile;
    fighter.hand.push(...drawn.slice(0, Math.max(0, MAX_HAND - fighter.hand.length)));
    result.drew = drawn;
  }

  const comboWords = [chained ? 'Chain +' + CHAIN_BONUS : '', bulwark ? 'Bulwark +' + BULWARK_BONUS : '', flowUsed ? 'Flow −1 cost' : '']
    .filter(Boolean)
    .join(' · ');
  state.comboNote = comboWords;
  state.lastPlay = { by: fighter.isRival ? 'rival' : 'you', card, result };
  addLog(state, logLineForPlay(fighter, card, result));
  checkEnd(state);
  return result;
}

/** One log line for a play, readable at a glance. */
export function logLineForPlay(fighter, card, result) {
  const who = fighter.isRival ? fighter.name : 'You';
  if (card.kind === 'strike') return `${who} played ${card.name} — ${result.lifeDamage} damage${result.absorbed ? ` (${result.absorbed} soaked by shield)` : ''}.`;
  if (card.kind === 'guard') return `${who} played ${card.name} — +${result.power} shield.`;
  if (card.kind === 'draw') return `${who} played ${card.name} — drew ${result.drew.length}.`;
  if (card.kind === 'heal') return `${who} played ${card.name} — healed ${result.healed}.`;
  const parts = [];
  if (result.lifeDamage) parts.push(`${result.lifeDamage} damage`);
  if (card.primary === 'shield' || (card.extra && card.extra.shield)) parts.push(`+${card.primary === 'shield' ? result.power : card.extra.shield} shield`);
  if (result.healed) parts.push(`healed ${result.healed}`);
  if (result.drew.length) parts.push(`drew ${result.drew.length}`);
  return `${who} played ${card.name} — ${parts.join(', ') || 'played'}.`;
}

/** End the duel when a fighter hits 0 life: set the phase, the winner and the win bonus. */
export function checkEnd(state) {
  if (state.phase === 'win' || state.phase === 'loss') return;
  if (state.rival.life <= 0) {
    state.phase = 'win';
    state.winner = 'you';
    state.score += SCORE_WIN_BONUS;
    addLog(state, `Victory! ${state.rival.name} falls. +${SCORE_WIN_BONUS} win bonus.`);
  } else if (state.you.life <= 0) {
    state.phase = 'loss';
    state.winner = 'rival';
    addLog(state, `Defeat. ${state.rival.name} takes the court.`);
  }
}

/**
 * The rival's whole turn, played out at once by the rules: it keeps playing
 * its best affordable card until none is left, then stops. Returns the plays
 * in order so the table can show them one at a time.
 */
export function runRivalTurn(state) {
  const plays = [];
  state.turnOwner = 'rival';
  state.rival.playedCourtsThisTurn = [];
  state.rival.tideDiscount = false;
  // The rival refills like the player: max energy grows from turn 2 on.
  if (state.turn >= ENERGY_GROWTH_TURN) state.rival.maxEnergy = Math.min(MAX_ENERGY, state.rival.maxEnergy + 1);
  state.rival.energy = state.rival.maxEnergy;
  // And it draws like the player — one card, not two, or its hand would
  // outgrow the player's and the duel would tilt the other way.
  const pile = { drawPile: state.rival.drawPile, discardPile: state.rival.discardPile };
  const drawn = drawCards(pile, 1, state.rng);
  state.rival.drawPile = pile.drawPile;
  state.rival.discardPile = pile.discardPile;
  state.rival.hand.push(...drawn.slice(0, Math.max(0, MAX_HAND - state.rival.hand.length)));
  let card = chooseAiCard(state.rival.hand, state.rival.energy, state.rival, state.you);
  while (card) {
    const result = playCard(state, state.rival, state.you, card.id);
    if (!result) break;
    plays.push({ card, result });
    if (state.phase !== 'play') break;
    card = chooseAiCard(state.rival.hand, state.rival.energy, state.rival, state.you);
  }
  return plays;
}

/**
 * Start the player's next turn: the turn count rises, max energy grows from
 * ENERGY_GROWTH_TURN on, energy refills, the player draws, the combos reset
 * and the rival announces its next intent.
 */
export function startPlayerTurn(state) {
  state.turn += 1;
  state.turnOwner = 'you';
  const you = state.you;
  you.playedCourtsThisTurn = [];
  you.tideDiscount = false;
  if (state.turn >= ENERGY_GROWTH_TURN) you.maxEnergy = Math.min(MAX_ENERGY, you.maxEnergy + 1);
  you.energy = you.maxEnergy;
  const pile = { drawPile: you.drawPile, discardPile: you.discardPile };
  const drawn = drawCards(pile, DRAW_PER_TURN, state.rng);
  you.drawPile = pile.drawPile;
  you.discardPile = pile.discardPile;
  you.hand.push(...drawn.slice(0, Math.max(0, MAX_HAND - you.hand.length)));
  // The intent previews the rival's next turn, so it is scored on the energy
  // the rival will have then — its refilled max — not what it has left now.
  state.intent = planAiIntent(state.rival.hand, state.rival.maxEnergy, state.rival, state.you);
  addLog(state, `Turn ${state.turn} — your move. The rival plans: ${state.intent.label}.`);
}
