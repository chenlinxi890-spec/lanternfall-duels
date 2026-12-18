// render.js — every pixel of the table: cards, hands, life bars, energy
// pips, the suit-cycle wheel, intent, banner, title fan and end screens.
import { SUITS, SUIT_ORDER, makeCard } from "./cards.js";
import { MAX_LIFE, MAX_ENERGY } from "./engine.js";

const $ = (id) => document.getElementById(id);

/** One card element. size: "" (hand), "small" (Keeper), "big" (arena). */
export function cardElement(card, size = "", opts = {}) {
  const suit = SUITS[card.suit];
  const el = document.createElement("div");
  el.className = `card suit-${card.suit} ${size}`;
  el.dataset.cardId = card.id;
  el.title = `${card.value} ${suit.name} — ${card.name}. Cost ${card.cost}. On a win it ${suit.giftLong}.`;
  const pips = "<i></i>".repeat(card.cost);
  el.innerHTML =
    `<span class="value">${card.value}</span>` +
    `<span class="glyph">${suit.glyph}</span>` +
    `<span class="cost">${pips}</span>` +
    `<span class="art">${card.art}</span>` +
    `<span class="name">${card.name}</span>` +
    `<span class="ability">${suit.glyph} ${suit.name} · ${suit.gift}</span>` +
    (opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : "");
  return el;
}

export function renderTitleFan() {
  const fan = $("title-fan");
  fan.innerHTML = "";
  const showcase = [
    makeCard("tide", 7, 91), makeCard("gale", 8, 92), makeCard("ember", 9, 93),
    makeCard("root", 8, 94), makeCard("ember", 6, 95),
  ];
  showcase.forEach((card, i) => {
    const el = cardElement(card);
    const angle = (i - 2) * 13;
    el.style.transform = `rotate(${angle}deg) translateY(${Math.abs(i - 2) * 16}px)`;
    el.style.zIndex = String(10 - Math.abs(i - 2));
    fan.appendChild(el);
  });
}

export function renderCycleWheel() {
  const wheel = $("cycle-wheel");
  const arrows = [
    ["➜", "right:16px;top:6px;transform:rotate(38deg)"],
    ["➜", "right:16px;bottom:6px;transform:rotate(128deg)"],
    ["➜", "left:16px;bottom:6px;transform:rotate(218deg)"],
    ["➜", "left:16px;top:6px;transform:rotate(308deg)"],
  ];
  wheel.innerHTML =
    SUIT_ORDER.map((s) =>
      `<div class="node node-${s}" title="${SUITS[s].name} beats ${SUITS[SUITS[s].beats].name}">${SUITS[s].glyph}</div>`
    ).join("") +
    arrows.map(([g, style]) => `<span class="wheel-arrow" style="${style}">${g}</span>`).join("") +
    `<div class="wheel-label">SUIT<br>CYCLE</div>`;
}

function pipsHtml(duelist) {
  let out = "Energy ";
  for (let i = 0; i < MAX_ENERGY; i++)
    out += `<span class="${i < duelist.energy ? "pip-on" : "pip-off"}">●</span>`;
  out += ` ${duelist.energy}/${MAX_ENERGY}`;
  if (duelist.shield > 0) out += ` &nbsp;<span class="shield">🛡 Shield ${duelist.shield}</span>`;
  return out;
}

function renderDuelist(prefix, duelist) {
  const pct = Math.max(0, Math.min(100, (duelist.life / MAX_LIFE) * 100));
  $(`${prefix}-life-fill`).style.width = `${pct}%`;
  $(`${prefix}-life-text`).textContent = `♥ ${Math.max(0, duelist.life)} / ${MAX_LIFE}`;
  $(`${prefix}-pips`).innerHTML = pipsHtml(duelist);
  $(`${prefix}-tricks`).textContent = `· tricks ${duelist.tricks}`;
}

/** Draw the whole table from state. Handlers attach in input.js via delegation. */
export function renderTable(state, intent) {
  renderDuelist("keeper", state.keeper);
  renderDuelist("player", state.player);

  const keeperHand = $("keeper-hand");
  keeperHand.className = "hand hand-keeper" + (state.keeper.hand.length > 5 ? " many" : "");
  keeperHand.innerHTML = "";
  state.keeper.hand.forEach((card) => {
    const el = cardElement(card, "small");
    if (card.cost > state.keeper.energy) el.classList.add("unaffordable");
    keeperHand.appendChild(el);
  });

  const playerHand = $("player-hand");
  playerHand.className = "hand hand-player" +
    (state.player.hand.length >= 7 ? " many7" : state.player.hand.length === 6 ? " many" : "");
  playerHand.innerHTML = "";
  state.player.hand.forEach((card, i) => {
    const el = cardElement(card, "", { keyHint: String(i + 1) });
    const affordable = card.cost <= state.player.energy;
    if (!affordable) el.classList.add("unaffordable");
    if (state.phase === "choose" && affordable) el.classList.add("playable");
    if (i === state.selected) el.classList.add("selected");
    el.dataset.index = String(i);
    playerHand.appendChild(el);
  });

  renderArena(state);
  $("round-label").textContent = `TRICK ${state.trick}`;

  const chain = $("chain-meter");
  const parts = [];
  if (state.player.chain >= 2)
    parts.push(`<span style="color:${SUITS[state.player.chainSuit].color}">Your chain ×${state.player.chain} ${SUITS[state.player.chainSuit].glyph}</span>`);
  if (state.keeper.chain >= 2)
    parts.push(`<span style="color:#c9a7ff">Keeper chain ×${state.keeper.chain} ${SUITS[state.keeper.chainSuit].glyph}</span>`);
  chain.innerHTML = parts.join("<br>") ||
    `<span style="color:#cdbfa5;font-size:16px">Win tricks in one<br>suit to chain</span>`;

  const intentEl = $("intent");
  if (intent && state.phase === "choose") {
    const suitHtml = intent.suit
      ? `<span class="intent-suit" style="color:${SUITS[intent.suit].color}">${SUITS[intent.suit].glyph} ${SUITS[intent.suit].name}</span> `
      : "";
    intentEl.innerHTML = `<b>KEEPER'S INTENT</b><br>${suitHtml}${intent.text}`;
  } else {
    intentEl.innerHTML = `<b>KEEPER'S INTENT</b><br>The lanterns flare…`;
  }

  $("piles").innerHTML =
    `<span>🂠 Deck ${state.deck.length}</span><span>Discard ${state.discard.length}</span>`;
  $("log-line").textContent = state.log;

  const canPlay = state.phase === "choose" && state.selected >= 0 &&
    state.player.hand[state.selected]?.cost <= state.player.energy;
  $("btn-play").disabled = !canPlay;
  $("btn-rest").disabled = state.phase !== "choose";
  $("btn-play").textContent = canPlay
    ? `Play ${state.player.hand[state.selected].name} ⏎` : "Pick a card, then Play ⏎";
}

function renderArena(state) {
  const keeperSlot = $("arena-keeper");
  const playerSlot = $("arena-player");
  keeperSlot.innerHTML = "";
  playerSlot.innerHTML = "";
  const result = state.lastResult;
  if (state.arena.keeper) {
    const el = cardElement(state.arena.keeper, "big");
    el.classList.add("flip-in");
    if (result?.winner === "keeper") el.classList.add("winner");
    if (result?.winner === "player") el.classList.add("loser");
    keeperSlot.appendChild(el);
  }
  if (state.arena.player) {
    const el = cardElement(state.arena.player, "big");
    el.classList.add("flip-in");
    if (result?.winner === "player") el.classList.add("winner");
    if (result?.winner === "keeper") el.classList.add("loser");
    playerSlot.appendChild(el);
  }
}

export function showBanner(text, color = "#ffe9c4") {
  const banner = $("banner");
  banner.textContent = text;
  banner.style.color = color;
  banner.classList.remove("hidden");
  banner.style.animation = "none";
  void banner.offsetWidth;              // restart the pop animation
  banner.style.animation = "";
}
export function hideBanner() { $("banner").classList.add("hidden"); }

/** Win/loss screen with the duel's numbers. */
export function renderEnd(state) {
  const won = state.winner === "player";
  const screen = $("screen-end");
  screen.className = `screen ${won ? "won" : "lost"}`;
  $("end-title").textContent = won ? "VICTORY" : "DEFEAT";
  $("end-line").textContent = won
    ? "The Keeper's last lantern gutters and goes dark. The table is yours, Lamplighter."
    : "Your lanterns sink into the dark water. The Keeper keeps its table — this time.";
  const stats = [
    [state.trick, "TRICKS"],
    [`${state.player.tricks}–${state.keeper.tricks}`, "TRICKS WON"],
    [`×${Math.max(1, state.player.bestChain)}`, "BEST CHAIN"],
    [`♥ ${Math.max(0, state.player.life)}`, "YOUR LIFE LEFT"],
  ];
  $("end-stats").innerHTML = stats.map(([num, label]) =>
    `<div class="stat-box"><div class="stat-num">${num}</div>` +
    `<div class="stat-label">${label}</div></div>`).join("");

  const lanterns = $("end-lanterns");
  lanterns.innerHTML = "";
  const classes = ["l-ember", "l-tide", "l-gale", "l-root"];
  for (let i = 0; i < 14; i++) {
    const el = document.createElement("span");
    el.className = `lantern ${classes[i % 4]}`;
    el.style.left = `${40 + i * 88}px`;
    el.style.top = `${won ? 46 + (i % 3) * 34 : 620 + (i % 2) * 40}px`;
    el.style.animationDelay = `${-i * 0.35}s`;
    lanterns.appendChild(el);
  }
}

export function showScreen(id) {
  for (const screenId of ["screen-title", "screen-table", "screen-end"])
    $(screenId).classList.toggle("hidden", screenId !== id);
}
