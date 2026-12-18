// main.js — boot and the duel loop: title -> choose -> reveal -> choose,
// with the Keeper's intent chosen fresh each trick and effects on impact.
import { seededRng, SUITS } from "./cards.js";
import { newDuel, resolveTrick, resolveRest, finishTrick } from "./engine.js";
import { chooseIntent, chooseKeeperCard } from "./opponent.js";
import {
  renderTitleFan, renderCycleWheel, renderTable, renderEnd,
  showScreen, showBanner, hideBanner,
} from "./render.js";
import { initEffects, burst, lanternRain, floatNumber, sfx, toggleMute } from "./effects.js";
import { bindInput } from "./input.js";
import { stageShotScene } from "./shots.js";

const stage = document.getElementById("stage");
let state = null;
let intent = null;
let busy = false;

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  stage.style.transform = `scale(${scale})`;
}
window.addEventListener("resize", fitStage);
fitStage();

initEffects(document.getElementById("fx"));
renderTitleFan();
renderCycleWheel();

const params = new URLSearchParams(location.search);
const isShot = stageShotScene(params);
if (!isShot) showScreen("screen-title");

function startDuel() {
  const seed = Number(params.get("seed")) || (Date.now() % 100000000);
  state = newDuel(seededRng(seed));
  intent = chooseIntent(state);
  preselectAffordable();
  busy = false;
  hideBanner();
  showScreen("screen-table");
  renderTable(state, intent);
  sfx.deal();
}

/** Pre-select the strongest affordable card so Enter alone plays a turn. */
function preselectAffordable() {
  let best = -1;
  state.player.hand.forEach((card, i) => {
    if (card.cost <= state.player.energy &&
        (best < 0 || card.value > state.player.hand[best].value)) best = i;
  });
  state.selected = best;
}

function select(index) {
  if (!state || state.phase !== "choose" || busy) return;
  const card = state.player.hand[index];
  if (!card) return;
  state.selected = index;
  sfx.select();
  renderTable(state, intent);
}

function moveSelection(step) {
  if (!state || state.phase !== "choose") return;
  const n = state.player.hand.length;
  const next = ((state.selected < 0 ? 0 : state.selected + step) % n + n) % n;
  select(next);
}

function confirm() {
  if (!state || document.getElementById("screen-title").classList.contains("hidden") === false
      || state.phase === "over") { startDuel(); return; }
  play();
}

function play() {
  if (!state || state.phase !== "choose" || busy) return;
  const card = state.player.hand[state.selected];
  if (!card || card.cost > state.player.energy) return;
  busy = true;
  state.phase = "reveal";
  const keeperCard = chooseKeeperCard(state, intent);
  const result = resolveTrick(state, card, keeperCard);
  state.log = result.notes.join(" ") || defaultLog(result);
  renderTable(state, intent);
  celebrate(result);
  setTimeout(advance, 1900);
}

function rest() {
  if (!state || state.phase !== "choose" || busy) return;
  busy = true;
  state.phase = "reveal";
  const keeperCard = chooseKeeperCard(state, intent, true);
  const result = resolveRest(state, keeperCard);
  state.log = result.notes.join(" ");
  renderTable(state, intent);
  celebrate(result);
  setTimeout(advance, 1700);
}

function defaultLog(result) {
  if (result.winner === "player")
    return `Power ${result.pPower} vs ${result.kPower}. The Keeper's lantern dims.`;
  if (result.winner === "keeper")
    return `Power ${result.pPower} vs ${result.kPower}. Your lanterns gutter.`;
  return "Neither lantern yields.";
}

function celebrate(result) {
  const color = result.winner === "player" ? "#ffb45e"
    : result.winner === "keeper" ? "#c9a7ff" : "#ffe9c4";
  showBanner(result.banner, color);
  sfx.play();
  const arena = document.getElementById("arena");
  if (result.winner === "clash") {
    sfx.clash();
    burst(640, 400, "#ffe9c4", 60, 5);
  } else if (result.winner === "player") {
    sfx.hit();
    burst(640, 360, SUITS[result.playerCard.suit].color, 64, 5.2);
    floatNumber(stage, document.getElementById("keeper-bar"),
      `−${result.damage}`, "#ffb45e");
    if (state.player.chain >= 2) sfx.chain(state.player.chain);
  } else {
    sfx.hurt();
    burst(640, 440, SUITS[result.keeperCard.suit].color, 54, 4.6);
    floatNumber(stage, document.getElementById("player-bar"),
      `−${result.damage}`, "#c9a7ff");
    arena.classList.add("shake");
    setTimeout(() => arena.classList.remove("shake"), 480);
  }
  if (result.soaked > 0)
    state.log += ` Shield soaked ${result.soaked}.`;
}

function advance() {
  hideBanner();
  const winner = finishTrick(state);
  busy = false;
  if (winner) {
    showScreen("screen-end");
    renderEnd(state);
    if (winner === "player") { sfx.win(); lanternRain(); }
    else sfx.lose();
    return;
  }
  intent = chooseIntent(state);
  preselectAffordable();
  state.log = `Trick ${state.trick}. ${intent.text}`;
  renderTable(state, intent);
  sfx.deal();
}

bindInput({
  start: startDuel,
  select, moveSelection, play, rest, confirm,
  help: () => document.getElementById("screen-help").classList.remove("hidden"),
  closeHelp: () => document.getElementById("screen-help").classList.add("hidden"),
  mute: () => { state && (state.log = toggleMute() ? "Sound off (M)." : "Sound on (M).");
                state && renderTable(state, intent); },
});
