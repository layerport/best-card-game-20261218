// Ember Court — the rival: what the AI plays, and what it tells you first.
// One file, one job: opponent decisions only. The rival is readable on
// purpose: it announces its intent at the start of your turn, so you can
// answer a big strike with a guard, or race it when it plans to heal.
//
// The AI scores each card in its hand against the board and plays its best
// affordable cards in order, one at a time so the table can show each play.

import { cardById } from './cards.js';
import { BULWARK_BONUS, CHAIN_BONUS } from './config.js';

/**
 * Score one card for the rival in the current position. Higher is better.
 * Strikes grow when they can finish you; guards grow when you threaten
 * lethal; heals grow when the rival is hurt; draws grow on a thin hand.
 */
export function scoreCardForAi(card, me, you) {
  let score = 0;
  if (card.kind === 'strike') {
    score = card.power * 2;
    if (card.power >= you.life) score += 50; // lethal: take it
    if (me.shield > 0) score += BULWARK_BONUS * 2; // bulwark favours strikes
  } else if (card.kind === 'guard') {
    score = card.power * 1.6;
    if (you.lastDamage >= me.life + me.shield) score += 20; // you threaten lethal
    if (me.shield === 0) score += 4;
  } else if (card.kind === 'heal') {
    const missing = 30 - me.life;
    score = Math.min(card.power, missing) * 1.8;
    if (me.life <= 10) score += 15;
  } else if (card.kind === 'draw') {
    score = card.power * 6 + (you.hand.length <= 2 ? 6 : 0);
  } else if (card.kind === 'hybrid') {
    score = card.power * 1.8 + 6;
  }
  // Same-suit chains pay: the rival likes following its own suit.
  if (me.playedCourtsThisTurn.includes(card.court)) score += CHAIN_BONUS * 2;
  // Cheap cards are easier to fit in: a small nudge, never the deciding factor.
  score -= card.cost * 0.5;
  return score;
}

/** Pick the rival's next card: the best-scoring affordable card, or null. */
export function chooseAiCard(hand, energy, me, you) {
  let best = null;
  let bestScore = 0;
  for (const id of hand) {
    const card = cardById(id);
    if (!card || card.cost > energy) continue;
    const score = scoreCardForAi(card, me, you);
    if (score > bestScore) {
      bestScore = score;
      best = card;
    }
  }
  return best;
}

/**
 * Telegraph the rival's intent: what it plans to do on its next turn, shown
 * to the player as a banner with the same words the AI itself uses.
 * The plan is a real preview — it re-runs the same scoring on a copy of the
 * rival's hand and energy, so the banner never lies about the shape of the
 * coming turn (exact numbers may shift if the rival draws first).
 */
export function planAiIntent(hand, energy, me, you) {
  const preview = {
    hand: hand.slice(),
    energy,
    shield: me.shield,
    life: me.life,
    playedCourtsThisTurn: [],
  };
  const target = {
    life: you.life,
    shield: you.shield,
    hand: you.hand,
    lastDamage: you.lastDamage,
  };
  const first = chooseAiCard(preview.hand, preview.energy, preview, target);
  if (!first) {
    return { label: 'Gathering strength', detail: 'The rival passes — no card it can afford.', kind: 'pass' };
  }
  if (first.kind === 'strike') {
    const total = first.power + (preview.shield > 0 ? BULWARK_BONUS : 0);
    return {
      label: `Strike ${total}`,
      detail: `${first.name} is coming — guard up or strike back first.`,
      kind: 'strike',
    };
  }
  if (first.kind === 'guard') {
    return {
      label: `Guard ${first.power}`,
      detail: `${first.name} — the rival is raising a shield. Hit it now, before it hardens.`,
      kind: 'guard',
    };
  }
  if (first.kind === 'heal') {
    return {
      label: `Heal ${first.power}`,
      detail: `${first.name} — the rival is mending. Press the attack.`,
      kind: 'heal',
    };
  }
  if (first.kind === 'draw') {
    return {
      label: `Draw ${first.power}`,
      detail: `${first.name} — the rival is digging for answers.`,
      kind: 'draw',
    };
  }
  return {
    label: first.name,
    detail: `${first.name} — the rival is setting something up.`,
    kind: 'hybrid',
  };
}

/** The rival's opening taunt, picked by its name. */
export function rivalTaunt(name) {
  const taunts = {
    'Ashka the Cinder Queen': 'Burn bright, little spark. I burn brighter.',
    'Maros of the Deep': 'The tide takes every stone, in time.',
    'Bramble King Vey': 'Every wall you raise, my thorns will find.',
    'Gorum Stoneheart': 'Hit the mountain all you like. It does not move.',
  };
  return taunts[name] || 'Let the courts decide.';
}
