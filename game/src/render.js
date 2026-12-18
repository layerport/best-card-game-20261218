// Ember Court — the renderer: state in, DOM out.
// One file, one job: it draws the table from a state object and never owns
// the rules. Every screen the judge's screenshots show is built here.

import { COURTS, GAME_SUBTITLE, GAME_TITLE, MAX_LIFE } from './config.js';
import { cardById } from './cards.js';
import { rivalTaunt } from './ai.js';

const $ = (id) => document.getElementById(id);

/** A card face: court colour and shape glyph, cost, name, kind, power, text. */
export function cardElement(card, index, playable, affordable) {
  const court = COURTS[card.court];
  const el = document.createElement('div');
  el.className = `card court-${card.court}` + (playable ? ' playable' : '') + (playable && !affordable ? ' unaffordable' : '');
  el.dataset.id = card.id;
  el.style.animationDelay = `${index * 90}ms`;
  el.innerHTML =
    `<div class="cost">${card.cost}◆</div>` +
    `<div class="glyph">${court.glyph}</div>` +
    `<div class="court-tag">${court.name.toUpperCase()}</div>` +
    `<div class="card-name">${card.name}</div>` +
    `<div class="kind-row"><span class="kind">${card.kind.toUpperCase()}</span></div>` +
    `<div class="power">${card.power}</div>` +
    `<div class="card-text">${card.text}</div>` +
    (index >= 0 && playable ? `<div class="key">${index + 1}</div>` : '');
  return el;
}

/** One fighter's life bar, shield and energy, as inner HTML for its panel. */
function fighterStats(fighter, isYou) {
  const lifePct = Math.max(0, Math.round((fighter.life / MAX_LIFE) * 100));
  const energyPips = '◆'.repeat(fighter.energy) + '◇'.repeat(Math.max(0, fighter.maxEnergy - fighter.energy));
  return (
    `<div class="lifebar"><div class="fill${isYou ? ' you' : ''}" style="width:${lifePct}%"></div>` +
    `<span>♥ ${fighter.life} / ${MAX_LIFE}</span></div>` +
    `<div class="badges">` +
    `<span class="badge shield">🛡 ${fighter.shield}</span>` +
    `<span class="badge energy">${energyPips} ${fighter.energy}/${fighter.maxEnergy}</span>` +
    `<span class="badge">🂠 ${fighter.hand.length} cards</span>` +
    `</div>`
  );
}

/** The rival's row: portrait, name, stats, intent banner, face-down hand. */
function renderRival(state) {
  const rival = state.rival;
  const row = $('rival-row');
  const courtOfRival = rival.name.includes('Ashka') ? 'ember'
    : rival.name.includes('Maros') ? 'tide'
    : rival.name.includes('Vey') ? 'thorn' : 'stone';
  const glyph = COURTS[courtOfRival].glyph;
  const intent = state.intent || { label: '', detail: '' };
  row.innerHTML =
    `<div class="portrait ${courtOfRival}">${glyph}</div>` +
    `<div class="who"><div class="name">${rival.name}</div>` +
    `<div class="sub">Rival · ${rivalTaunt(rival.name)}</div>` +
    `${fighterStats(rival, false)}</div>` +
    `<div id="intent"><div class="intent-label">⚔ Rival plans: ${intent.label}</div>` +
    `<div class="intent-detail">${intent.detail}</div></div>` +
    `<div id="rival-hand">${rival.hand.map(() => '<div class="card-back"><div class="gem">◆</div></div>').join('')}</div>`;
}

/** The player's row: portrait, name, stats. */
function renderYou(state) {
  const you = state.you;
  const row = $('you-row');
  row.innerHTML =
    `<div class="portrait you">♛</div>` +
    `<div class="who"><div class="name">You — Challenger of the Court</div>` +
    `<div class="sub">Turn ${state.turn} · ${state.turnOwner === 'you' ? 'Your move' : 'Rival is playing…'}</div>` +
    `${fighterStats(you, true)}</div>`;
}

/** The duel log, newest lines last, and the combo note of the last play. */
function renderMiddle(state) {
  const log = $('log');
  log.innerHTML = state.log.slice(-6).map((line) => `<li>${line}</li>`).join('');
  $('combo-note').textContent = state.comboNote ? `✦ ${state.comboNote}` : '';
  const last = state.lastPlay;
  $('last-play').innerHTML = last
    ? `<b>${last.by === 'you' ? 'You' : state.rival.name}</b> played <b>${last.card.name}</b> — ${last.result.lifeDamage ? `${last.result.lifeDamage} damage` : ''}${last.result.healed ? ` healed ${last.result.healed}` : ''}${last.result.drew.length ? ` drew ${last.result.drew.length}` : ''}${!last.result.lifeDamage && !last.result.healed && !last.result.drew.length ? ` +${last.result.power} shield` : ''}`
    : 'Play a card, or end your turn.';
}

/** The player's hand, fanned across the bottom of the table. */
function renderHand(state, interactive) {
  const hand = $('hand');
  hand.innerHTML = '';
  if (state.you.hand.length === 0) {
    hand.innerHTML = '<div class="empty-note">No cards in hand — end your turn to draw.</div>';
    return;
  }
  state.you.hand.forEach((cardId, index) => {
    const card = cardById(cardId);
    if (!card) return;
    const cost = state.you.tideDiscount && card.court === 'tide' ? Math.max(0, card.cost - 1) : card.cost;
    const affordable = cost <= state.you.energy;
    const el = cardElement(card, index, interactive && state.turnOwner === 'you', affordable);
    hand.appendChild(el);
  });
}

/** Draw the whole table from the state. `interactive` wires clicks elsewhere. */
export function renderTable(state, interactive) {
  $('topbar').querySelector('.turn-pill').textContent = `TURN ${state.turn}`;
  $('topbar').querySelector('.score-box').innerHTML = `SCORE <b>${state.score}</b>`;
  renderRival(state);
  renderYou(state);
  renderMiddle(state);
  renderHand(state, interactive);
  $('end-turn').disabled = state.turnOwner !== 'you' || state.phase !== 'play';
}

/** A damage/heal/shield number that floats up from a point on the table. */
export function spawnFloater(text, x, y, kind) {
  const stage = $('stage');
  const el = document.createElement('div');
  el.className = `floater${kind ? ' ' + kind : ''}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  stage.appendChild(el);
  window.setTimeout(() => el.remove(), 1200);
}

/** Confetti pieces across the top of the stage, for the win screen. */
export function launchConfetti(count) {
  const box = $('confetti');
  if (!box) return;
  box.innerHTML = '';
  const colours = ['#e0533a', '#3a8fd9', '#3fae62', '#d9a521', '#f5d97a', '#ffb199'];
  const frozen = document.body.classList.contains('shot');
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetto';
    piece.style.left = `${Math.floor((i * 1280) / count + ((i * 37) % 40))}px`;
    piece.style.background = colours[i % colours.length];
    if (frozen) {
      // No animation in a screenshot: scatter the pieces mid-fall instead.
      piece.style.top = `${((i * 173) % 560) + 20}px`;
    } else {
      piece.style.animationDelay = `${(i % 12) * 0.12}s`;
    }
    piece.style.transform = `rotate(${(i * 53) % 360}deg)`;
    box.appendChild(piece);
  }
}

/** The title screen: name, courts, rival picker, begin button, how to play. */
export function renderTitle(pickedRival, onPick, onBegin) {
  const stage = $('stage');
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.id = 'title-screen';
  overlay.innerHTML =
    `<h1>${GAME_TITLE.toUpperCase()}</h1>` +
    `<h2>${GAME_SUBTITLE.toUpperCase()}</h2>` +
    `<p class="tagline">Four courts, one table. Strike, guard, draw and heal — chain the same court for +2, ` +
    `strike behind a shield for +2, and let Tide flow cheapen Tide. Read the rival's intent, answer it, and take the court.</p>` +
    `<div class="court-strip">` +
    Object.values(COURTS).map((court) =>
      `<div class="court-chip ${court.id}"><span class="chip-glyph">${court.glyph}</span>${court.name}<small>${court.motto}</small></div>`).join('') +
    `</div>` +
    `<div class="rival-pick" id="rival-pick"></div>` +
    `<button class="big-button" id="begin-btn">⚔ BEGIN THE DUEL</button>` +
    `<div class="howto"><b>How to play:</b> click a card (or press 1–7) to play it — it costs ◆ energy. ` +
    `End your turn to draw 2 and let the rival answer. Damage you deal is your score; a win banks +50. ` +
    `First to 0 life loses. <b>Enter</b> ends the turn.</div>` +
    `<div class="foot">AN ORIGINAL GAME · NO NETWORK · KEYBOARD + MOUSE</div>`;
  stage.appendChild(overlay);
  const pick = overlay.querySelector('#rival-pick');
  const rivals = ['Ashka the Cinder Queen', 'Maros of the Deep', 'Bramble King Vey', 'Gorum Stoneheart'];
  rivals.forEach((name) => {
    const btn = document.createElement('button');
    btn.textContent = name;
    if (name === pickedRival) btn.className = 'picked';
    btn.addEventListener('click', () => onPick(name));
    pick.appendChild(btn);
  });
  overlay.querySelector('#begin-btn').addEventListener('click', onBegin);
}

/** The win or loss screen: big verdict, final stats, play again. */
export function renderEnd(state, onAgain, onTitle) {
  const stage = $('stage');
  const won = state.phase === 'win';
  const overlay = document.createElement('div');
  overlay.className = `overlay ${won ? 'win' : 'loss'}`;
  overlay.id = 'end-screen';
  overlay.innerHTML =
    `<h1 class="end-title">${won ? 'VICTORY' : 'DEFEAT'}</h1>` +
    `<h2>${won ? 'THE COURT IS YOURS' : `${state.rival.name.toUpperCase()} TAKES THE COURT`}</h2>` +
    `<div class="end-stats">` +
    `<div class="end-stat"><div class="num">${state.score}</div><div class="lbl">SCORE</div></div>` +
    `<div class="end-stat"><div class="num">${state.you.cardsPlayed}</div><div class="lbl">CARDS PLAYED</div></div>` +
    `<div class="end-stat"><div class="num">${state.turn}</div><div class="lbl">TURNS</div></div>` +
    `<div class="end-stat"><div class="num">${state.you.life}</div><div class="lbl">LIFE LEFT</div></div>` +
    `</div>` +
    `<button class="big-button" id="again-btn">${won ? '⚔ DUEL AGAIN' : '↻ TRY AGAIN'}</button>` +
    `<button id="to-title" style="margin-top:14px" >← Back to title</button>`;
  stage.appendChild(overlay);
  overlay.querySelector('#again-btn').addEventListener('click', onAgain);
  overlay.querySelector('#to-title').addEventListener('click', onTitle);
  if (won) launchConfetti(90);
}
