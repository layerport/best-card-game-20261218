// Ember Court — every card in the game, as plain data.
// One file, one job: card definitions only. The rules that resolve them
// live in state.js, so a new card is one object here, nothing else.
//
// Card fields:
//   id    — stable key, also used for the card art seed
//   name  — shown on the card face
//   court — one of ember | tide | thorn | stone
//   cost  — energy to play
//   kind  — strike | guard | draw | heal | hybrid
//   power — damage, shield, healing or cards drawn, by kind
//   text  — the rules line printed on the card
//   extra — optional second effect { heal, draw, shield } applied with it

export const CARDS = [
  // ---- Ember: the aggressive court. Big numbers, no defence. ----
  {
    id: 'cinder-slash', name: 'Cinder Slash', court: 'ember', cost: 2,
    kind: 'strike', power: 6, text: 'Deal 6 damage.',
  },
  {
    id: 'wildfire', name: 'Wildfire', court: 'ember', cost: 3,
    kind: 'strike', power: 9, text: 'Deal 9 damage.',
  },
  {
    id: 'flame-lick', name: 'Flame Lick', court: 'ember', cost: 1,
    kind: 'strike', power: 3, text: 'Deal 3 damage.',
  },
  {
    id: 'ignite', name: 'Ignite', court: 'ember', cost: 2,
    kind: 'strike', power: 5, text: 'Deal 5 damage. Chain: +2 more.',
  },
  {
    id: 'phoenix-rise', name: 'Phoenix Rise', court: 'ember', cost: 3,
    kind: 'hybrid', primary: 'damage', power: 7, text: 'Deal 7 damage. Heal 3.',
    extra: { heal: 3 },
  },
  {
    id: 'ember-guard', name: 'Ember Guard', court: 'ember', cost: 1,
    kind: 'guard', power: 4, text: 'Gain 4 shield.',
  },

  // ---- Tide: the flowing court. Draws cards, discounts its own chain. ----
  {
    id: 'tidal-push', name: 'Tidal Push', court: 'tide', cost: 2,
    kind: 'strike', power: 5, text: 'Deal 5 damage.',
  },
  {
    id: 'flood', name: 'Flood', court: 'tide', cost: 3,
    kind: 'strike', power: 8, text: 'Deal 8 damage.',
  },
  {
    id: 'ripple', name: 'Ripple', court: 'tide', cost: 1,
    kind: 'hybrid', primary: 'damage', power: 2, text: 'Deal 2 damage. Draw 1 card.',
    extra: { draw: 1 },
  },
  {
    id: 'deep-current', name: 'Deep Current', court: 'tide', cost: 1,
    kind: 'draw', power: 2, text: 'Draw 2 cards.',
  },
  {
    id: 'still-water', name: 'Still Water', court: 'tide', cost: 1,
    kind: 'guard', power: 5, text: 'Gain 5 shield.',
  },
  {
    id: 'moon-pool', name: 'Moon Pool', court: 'tide', cost: 2,
    kind: 'heal', power: 5, text: 'Heal 5 life.',
  },

  // ---- Thorn: the patient court. Shields that bite back. ----
  {
    id: 'thorn-whip', name: 'Thorn Whip', court: 'thorn', cost: 2,
    kind: 'strike', power: 5, text: 'Deal 5 damage.',
  },
  {
    id: 'thornstorm', name: 'Thornstorm', court: 'thorn', cost: 3,
    kind: 'strike', power: 8, text: 'Deal 8 damage.',
  },
  {
    id: 'venom-dart', name: 'Venom Dart', court: 'thorn', cost: 1,
    kind: 'strike', power: 4, text: 'Deal 4 damage.',
  },
  {
    id: 'bramble-wall', name: 'Bramble Wall', court: 'thorn', cost: 2,
    kind: 'guard', power: 6, text: 'Gain 6 shield.',
  },
  {
    id: 'root-snare', name: 'Root Snare', court: 'thorn', cost: 1,
    kind: 'hybrid', primary: 'shield', power: 3, text: 'Gain 3 shield. Draw 1 card.',
    extra: { draw: 1 },
  },
  {
    id: 'bloom', name: 'Bloom', court: 'thorn', cost: 2,
    kind: 'hybrid', primary: 'heal', power: 4, text: 'Heal 4. Gain 3 shield.',
    extra: { shield: 3 },
  },

  // ---- Stone: the immovable court. The biggest shields, the heaviest hits. ----
  {
    id: 'stone-fist', name: 'Stone Fist', court: 'stone', cost: 2,
    kind: 'strike', power: 6, text: 'Deal 6 damage.',
  },
  {
    id: 'boulder', name: 'Boulder', court: 'stone', cost: 3,
    kind: 'strike', power: 9, text: 'Deal 9 damage.',
  },
  {
    id: 'avalanche', name: 'Avalanche', court: 'stone', cost: 3,
    kind: 'strike', power: 10, text: 'Deal 10 damage.',
  },
  {
    id: 'granite-guard', name: 'Granite Guard', court: 'stone', cost: 1,
    kind: 'guard', power: 6, text: 'Gain 6 shield.',
  },
  {
    id: 'fortify', name: 'Fortify', court: 'stone', cost: 2,
    kind: 'guard', power: 8, text: 'Gain 8 shield.',
  },
  {
    id: 'quarry', name: 'Quarry', court: 'stone', cost: 1,
    kind: 'hybrid', primary: 'shield', power: 2, text: 'Gain 2 shield. Draw 1 card.',
    extra: { draw: 1 },
  },
];

/** Look a card up by id. */
export function cardById(id) {
  return CARDS.find((card) => card.id === id);
}

/** All cards of one court, in definition order. */
export function cardsOfCourt(court) {
  return CARDS.filter((card) => card.court === court);
}

/** A one-line summary for the log and the judge's outline. */
export function cardSummary(card) {
  return `${card.name} (${card.court} ${card.cost}◆ ${card.power})`;
}
