// shots.js — deterministic scenes for screenshots (?shot=table|title|win|loss).
// Each scene is the real game in a real state: a mid-duel table with both
// hands open and a chain burning, the title, and both end screens.
import { makeCard, seededRng } from "./cards.js";
import { newDuel, resolveTrick } from "./engine.js";
import { renderTable, renderEnd, showScreen, showBanner } from "./render.js";

/** Build a rich mid-duel: trick 7, chain live, arena cards just resolved. */
function tableScene() {
  const state = newDuel(seededRng(20261218));
  state.trick = 7;
  state.player.life = 22; state.keeper.life = 22;
  state.player.energy = 5; state.keeper.energy = 4;
  state.player.shield = 3; state.keeper.shield = 0;
  state.player.tricks = 4; state.keeper.tricks = 2;
  state.player.chain = 1; state.player.chainSuit = "ember";
  state.player.bestChain = 2;
  state.player.hand = [
    makeCard("ember", 9, 501), makeCard("tide", 6, 502), makeCard("gale", 8, 503),
    makeCard("root", 5, 504), makeCard("tide", 3, 505),
  ];
  state.keeper.hand = [
    makeCard("tide", 8, 601), makeCard("root", 7, 602), makeCard("gale", 4, 603),
    makeCard("ember", 5, 604), makeCard("root", 2, 605),
  ];
  state.discard = state.deck.slice(14, 24);
  state.deck = state.deck.slice(0, 14);
  // The trick that just landed: Ember 8 devours Root 6 (chain x2, burn).
  const mine = makeCard("ember", 8, 701);
  const theirs = makeCard("root", 6, 702);
  state.player.hand.push(mine); state.keeper.hand.push(theirs);
  const result = resolveTrick(state, mine, theirs);
  // Stage the next decision: trick won, chain burning, energy refilled,
  // arena cards still face up under the banner, intent already telegraphed.
  state.phase = "choose";
  state.player.life = 22; state.keeper.life = 11;   // after the burn lands
  state.player.energy = 5; state.keeper.energy = 4;
  state.player.tricks = 5; state.keeper.tricks = 2;
  state.selected = 0;
  state.log = "Ember devours Root: power 11 vs 3, chain ×2, burn +2. " +
              "The Keeper must answer with Tide — or bleed again.";
  const intent = { id: "counter", suit: "tide",
    text: "It means to break your Ember chain." };
  showScreen("screen-table");
  renderTable(state, intent);
  showBanner(result.banner, "#ffb45e");
  return state;
}

function endScene(won) {
  const state = newDuel(seededRng(won ? 777 : 888));
  state.trick = won ? 11 : 9;
  state.player.tricks = won ? 8 : 3;
  state.keeper.tricks = won ? 3 : 6;
  state.player.bestChain = won ? 4 : 2;
  state.player.life = won ? 14 : 0;
  state.keeper.life = won ? 0 : 19;
  state.winner = won ? "player" : "keeper";
  state.phase = "over";
  showScreen("screen-end");
  renderEnd(state);
  return state;
}

/** If the URL asks for a screenshot scene, stage it and return true. */
export function stageShotScene(params) {
  const shot = params.get("shot");
  if (!shot) return false;
  if (shot === "title") { showScreen("screen-title"); return true; }
  if (shot === "table") { tableScene(); return true; }
  if (shot === "win") { endScene(true); return true; }
  if (shot === "loss") { endScene(false); return true; }
  return false;
}
