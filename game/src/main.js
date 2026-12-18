// Ember Court — the controller: screens, input and the turn flow.
// One file, one job: it wires the state and the renderer together and owns
// the timing (the AI thinking, the card-by-card rival turn, the floaters).
// It never owns the rules (state.js) or the drawing (render.js).

import { AI_CARD_MS, AI_THINK_MS, RIVAL_NAMES, SHOT_SEED } from './config.js';
import { cardById } from './cards.js';
import { effectiveCost, newGame, playCard, startPlayerTurn } from './state.js';
import { chooseAiCard } from './ai.js';
import { renderEnd, renderTable, renderTitle, spawnFloater } from './render.js';
import { buildShotScene, RIVAL_FOR_SHOTS } from './shots.js';

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

let state = null;
let pickedRival = RIVAL_FOR_SHOTS;
let busy = false;

/** Remove every overlay (title / end) from the stage. */
function clearOverlays() {
  document.querySelectorAll('#stage .overlay').forEach((el) => el.remove());
  const confetti = $('confetti');
  if (confetti) confetti.innerHTML = '';
}

/** Start a fresh duel against the picked rival, with a random seed. */
function beginDuel(seed) {
  clearOverlays();
  const useSeed = seed ?? Math.floor(Math.random() * 1000000);
  state = newGame(useSeed, pickedRival);
  busy = false;
  renderTable(state, true);
}

/** Show the title screen over the table. */
function showTitle() {
  clearOverlays();
  state = null;
  renderTitle(pickedRival, (name) => {
    pickedRival = name;
    showTitle();
  }, () => beginDuel());
}

/** A floater over the fighter who was just hit, healed or shielded. */
function showResultFloater(result, byRival) {
  const x = 320;
  const y = byRival ? 610 : 110;
  if (result.lifeDamage > 0) spawnFloater(`-${result.lifeDamage}`, x, y, '');
  else if (result.healed > 0) spawnFloater(`+${result.healed}`, x, y, 'heal');
  else if (result.power > 0 && result.card.kind === 'guard') spawnFloater(`+${result.power} 🛡`, x, y, 'shield');
}

/** Play one of the player's cards, then redraw. Returns true when played. */
function playPlayerCard(cardId) {
  if (!state || busy || state.phase !== 'play' || state.turnOwner !== 'you') return false;
  const card = cardById(cardId);
  if (!card) return false;
  if (effectiveCost(card, state.you) > state.you.energy) return false;
  const result = playCard(state, state.you, state.rival, cardId);
  if (!result) return false;
  showResultFloater(result, false);
  renderTable(state, true);
  if (state.phase !== 'play') showEnd();
  return true;
}

/** The rival's turn, one card at a time so the table can show each play. */
async function runRivalTurnAnimated() {
  busy = true;
  state.turnOwner = 'rival';
  renderTable(state, false);
  await sleep(AI_THINK_MS);
  let guard = 0;
  while (guard < 12) {
    guard += 1;
    const card = chooseAiCard(state.rival.hand, state.rival.energy, state.rival, state.you);
    if (!card) break;
    await sleep(AI_THINK_MS);
    const result = playCard(state, state.rival, state.you, card.id);
    if (!result) break;
    showResultFloater(result, true);
    renderTable(state, false);
    if (state.phase !== 'play') break;
    await sleep(AI_CARD_MS);
  }
  if (state.phase === 'play') {
    startPlayerTurn(state);
    renderTable(state, true);
  } else {
    showEnd();
  }
  busy = false;
}

/** End the player's turn: the rival answers, then a new turn begins. */
function endTurn() {
  if (!state || busy || state.phase !== 'play' || state.turnOwner !== 'you') return;
  void runRivalTurnAnimated();
}

/** The win or loss screen over the finished table. */
function showEnd() {
  renderTable(state, false);
  renderEnd(state, () => beginDuel(), () => showTitle());
}

/** Click a card in the hand to play it. */
function wireHand() {
  $('hand').addEventListener('click', (event) => {
    const cardEl = event.target.closest('.card');
    if (!cardEl) return;
    playPlayerCard(cardEl.dataset.id);
  });
  $('end-turn').addEventListener('click', endTurn);
  $('to-title').addEventListener('click', showTitle);
}

/** Keyboard: 1–7 play a hand card, Enter ends the turn, R restarts. */
function wireKeyboard() {
  document.addEventListener('keydown', (event) => {
    if (!state) {
      if (event.key === 'Enter') beginDuel();
      return;
    }
    if (state.phase !== 'play') {
      if (event.key === 'r' || event.key === 'R' || event.key === 'Enter') beginDuel();
      return;
    }
    if (event.key >= '1' && event.key <= '7') {
      const index = Number(event.key) - 1;
      const cardId = state.you.hand[index];
      if (cardId) playPlayerCard(cardId);
    } else if (event.key === 'Enter') {
      endTurn();
    }
  });
}

/** A screenshot scene: render one fixed frame, no input, no animation. */
function runShotScene(name) {
  document.body.classList.add('shot');
  const scene = buildShotScene(name);
  if (scene.screen === 'title') {
    renderTitle(RIVAL_FOR_SHOTS, () => {}, () => {});
  } else {
    state = scene.state;
    renderTable(state, false);
    if (scene.screen === 'win' || scene.screen === 'loss') {
      renderEnd(state, () => {}, () => {});
    }
  }
  window.__shotReady = true;
}

function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    runShotScene(shot);
    return;
  }
  // The table behind the title screen: a fresh duel, so the first frame
  // already looks like a game even before Begin is pressed.
  pickedRival = RIVAL_NAMES[0];
  state = newGame(SHOT_SEED, pickedRival);
  renderTable(state, false);
  showTitle();
  wireHand();
  wireKeyboard();
}

boot();
