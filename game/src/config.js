// Ember Court — tuning constants and the four courts.
// One file, one job: every number the rest of the game balances on lives here,
// so a balance pass touches this file and nothing else.

export const GAME_TITLE = 'Ember Court';
export const GAME_SUBTITLE = 'Duel of the Four Courts';

// Life, energy and hand limits.
export const STARTING_LIFE = 30;
export const MAX_LIFE = 30;
export const STARTING_ENERGY = 3;
export const MAX_ENERGY = 6;
export const ENERGY_GROWTH_TURN = 2; // from this turn on, max energy grows by 1
export const OPENING_HAND = 5;
export const DRAW_PER_TURN = 2;
export const MAX_HAND = 7;
export const DECK_SIZE = 24;

// Combo bonuses — the three ways cards combine.
export const CHAIN_BONUS = 2; // a card played after another of the same suit this turn
export const BULWARK_BONUS = 2; // strike power while the attacker holds any shield
export const FLOW_DISCOUNT = 1; // a Tide card discounts the next Tide card this turn

// The four courts. Colour AND shape tell them apart, never text alone:
// Ember is a red triangle, Tide a blue circle, Thorn a green diamond,
// Stone a gold square. Every card face, pip and banner uses both.
export const COURTS = {
  ember: {
    id: 'ember',
    name: 'Ember',
    color: '#e0533a',
    dark: '#8f2417',
    light: '#ffb199',
    glyph: '▲',
    shape: 'triangle',
    motto: 'Burn bright, strike first.',
  },
  tide: {
    id: 'tide',
    name: 'Tide',
    color: '#3a8fd9',
    dark: '#174a75',
    light: '#a8d4f5',
    glyph: '●',
    shape: 'circle',
    motto: 'Flow around every wall.',
  },
  thorn: {
    id: 'thorn',
    name: 'Thorn',
    color: '#3fae62',
    dark: '#1d5c33',
    light: '#a9e6bd',
    glyph: '◆',
    shape: 'diamond',
    motto: 'Grow back sharper.',
  },
  stone: {
    id: 'stone',
    name: 'Stone',
    color: '#d9a521',
    dark: '#7a5a08',
    light: '#f5d97a',
    glyph: '■',
    shape: 'square',
    motto: 'Nothing moves the mountain.',
  },
};

export const COURT_IDS = ['ember', 'tide', 'thorn', 'stone'];

// Rival names — the AI takes one each duel, announced on the title screen.
export const RIVAL_NAMES = ['Ashka the Cinder Queen', 'Maros of the Deep', 'Bramble King Vey', 'Gorum Stoneheart'];

// Scoring: damage you deal is your score, so aggressive play and clever
// combos both pay. A win banks a bonus; a loss keeps what you earned.
export const SCORE_PER_DAMAGE = 1;
export const SCORE_WIN_BONUS = 50;
export const SCORE_COMBO_BONUS = 5; // each chained or bulwark-boosted card

// Animation pacing (milliseconds). The dealt hand has weight because the
// cards land one after another, not all at once.
export const DEAL_STAGGER_MS = 90;
export const AI_THINK_MS = 650;
export const AI_CARD_MS = 520;
export const FLOATER_MS = 1100;
export const WIN_CONFETTI_PIECES = 90;

// Deterministic demo seeds, so screenshots are reproducible.
export const SHOT_SEED = 20261218;
