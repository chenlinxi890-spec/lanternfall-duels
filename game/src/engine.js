// engine.js — duel state and trick resolution: power, chains, suit gifts,
// mirrors, clashes, resting, and the win/loss check. No DOM in here.
import { buildDeck, shuffle, suitBonus, SUITS } from "./cards.js";

export const MAX_LIFE = 30;
export const HAND_SIZE = 5;
export const MAX_ENERGY = 6;

function freshDuelist(name) {
  return {
    name, life: MAX_LIFE, shield: 0, energy: 4,
    hand: [], tricks: 0, chainSuit: null, chain: 0, bestChain: 0,
  };
}

/** A new duel: shared deck, both hands dealt, Keeper intent to be chosen. */
export function newDuel(rng) {
  const state = {
    rng,
    deck: buildDeck(rng),
    discard: [],
    player: freshDuelist("player"),
    keeper: freshDuelist("keeper"),
    trick: 1,
    phase: "choose",        // choose -> reveal -> choose ... -> over
    selected: -1,
    arena: { player: null, keeper: null },
    lastResult: null,
    log: "The Keeper fans its hand open. Read it — then strike.",
    winner: null,
  };
  drawUpTo(state, state.player);
  drawUpTo(state, state.keeper);
  sortHand(state.player);
  sortHand(state.keeper);
  return state;
}

export function sortHand(duelist) {
  const order = { ember: 0, tide: 1, gale: 2, root: 3 };
  duelist.hand.sort((a, b) => order[a.suit] - order[b.suit] || a.value - b.value);
}

/** Draw one card, reshuffling the discard pile when the deck runs dry. */
export function drawCard(state, duelist) {
  if (state.deck.length === 0) {
    if (state.discard.length === 0) return null;
    state.deck = shuffle(state.discard, state.rng);
    state.discard = [];
  }
  const card = state.deck.pop();
  duelist.hand.push(card);
  return card;
}

export function drawUpTo(state, duelist) {
  while (duelist.hand.length < HAND_SIZE) {
    if (!drawCard(state, duelist)) break;
  }
}

/** Power of a card against the opposing card: value plus the suit cycle. */
export function powerOf(card, opposing) {
  return card.value + (opposing ? suitBonus(card.suit, opposing.suit) : 0);
}

function applyDamage(target, amount) {
  const soaked = Math.min(target.shield, amount);
  target.shield -= soaked;
  target.life -= amount - soaked;
  return { dealt: amount - soaked, soaked };
}

function heal(duelist, amount) {
  const before = duelist.life;
  duelist.life = Math.min(MAX_LIFE, duelist.life + amount);
  return duelist.life - before;
}

/**
 * Resolve one trick where both sides committed a card.
 * Returns a result describing everything the renderer should celebrate.
 */
export function resolveTrick(state, playerCard, keeperCard) {
  const p = state.player, k = state.keeper;
  p.energy -= playerCard.cost;
  k.energy -= keeperCard.cost;
  removeFromHand(p, playerCard);
  removeFromHand(k, keeperCard);
  state.arena = { player: playerCard, keeper: keeperCard };

  const pPower = powerOf(playerCard, keeperCard);
  const kPower = powerOf(keeperCard, playerCard);
  const mirror = playerCard.value === keeperCard.value;
  const result = {
    playerCard, keeperCard, pPower, kPower, mirror,
    winner: null, damage: 0, soaked: 0, notes: [], banner: "",
  };

  if (pPower === kPower) {
    result.winner = "clash";
    result.banner = "⚔ CLASH! Both take 2";
    applyDamage(p, 2); applyDamage(k, 2);
    p.chain = 0; p.chainSuit = null; k.chain = 0; k.chainSuit = null;
    result.notes.push("Dead-even power — both lanterns crack.");
  } else {
    const playerWins = pPower > kPower;
    const winner = playerWins ? p : k;
    const loser = playerWins ? k : p;
    const winCard = playerWins ? playerCard : keeperCard;
    result.winner = playerWins ? "player" : "keeper";

    // Chain: consecutive trick wins with the same suit.
    if (winner.chainSuit === winCard.suit) winner.chain += 1;
    else { winner.chainSuit = winCard.suit; winner.chain = 1; }
    winner.bestChain = Math.max(winner.bestChain, winner.chain);
    loser.chain = 0; loser.chainSuit = null;
    winner.tricks += 1;

    let damage = Math.max(1, Math.abs(pPower - kPower));
    if (winner.chain >= 2) damage += winner.chain - 1;
    if (mirror) damage += 2;
    if (winCard.suit === "ember") damage += 2; // Ember gift: burn

    const hit = applyDamage(loser, damage);
    result.damage = hit.dealt; result.soaked = hit.soaked;

    // The other suit gifts.
    if (winCard.suit === "tide") {
      const healed = heal(winner, 2);
      if (healed) result.notes.push(`${label(winner)} mends ${healed} life.`);
    }
    if (winCard.suit === "root") {
      winner.shield += 3;
      result.notes.push(`${label(winner)} raises 3 shield.`);
    }
    if (winCard.suit === "gale") {
      drawCard(state, winner);
      const shaken = shakeRandomCard(state, loser);
      result.notes.push(shaken
        ? `Gale draws for ${label(winner)} and shakes ${shaken.name} loose.`
        : `Gale draws a card for ${label(winner)}.`);
    }
    if (winner.chain === 2) { drawCard(state, winner); result.notes.push("Chain ×2 — draw a card."); }
    if (winner.chain >= 3) { heal(winner, 3); result.notes.push(`Chain ×${winner.chain} — heal 3.`); }

    const verb = { ember: "devours", root: "stills", gale: "scatters", tide: "drowns" };
    const beats = SUITS[winCard.suit].beats === (playerWins ? keeperCard : playerCard).suit;
    result.banner = playerWins
      ? (beats ? `${SUITS[winCard.suit].glyph} ${SUITS[winCard.suit].name} ${verb[winCard.suit]}! −${hit.dealt}`
               : `Your ${winCard.name} takes the trick! −${hit.dealt}`)
      : (beats ? `${SUITS[winCard.suit].glyph} ${SUITS[winCard.suit].name} ${verb[winCard.suit]} you! −${hit.dealt}`
               : `The Keeper's ${winCard.name} takes the trick! −${hit.dealt}`);
    if (mirror) result.notes.unshift("Mirror values — the winner strikes +2 harder, both draw.");
  }

  if (mirror) { drawCard(state, p); drawCard(state, k); }
  state.discard.push(playerCard, keeperCard);
  state.lastResult = result;
  return result;
}

/** Resting: draw and regain energy while the Keeper strikes unopposed. */
export function resolveRest(state, keeperCard) {
  const p = state.player, k = state.keeper;
  k.energy -= keeperCard.cost;
  removeFromHand(k, keeperCard);
  state.arena = { player: null, keeper: keeperCard };
  const damage = Math.max(1, Math.ceil(keeperCard.value / 2));
  const hit = applyDamage(p, damage);
  drawCard(state, p);
  p.energy = Math.min(MAX_ENERGY, p.energy + 3);
  p.chain = 0; p.chainSuit = null;
  k.tricks += 1;
  state.discard.push(keeperCard);
  const result = {
    playerCard: null, keeperCard, pPower: 0, kPower: keeperCard.value,
    mirror: false, winner: "keeper", damage: hit.dealt, soaked: hit.soaked,
    notes: ["You rest: draw a card, +3 energy."],
    banner: `You rest — the Keeper strikes for ${hit.dealt}`,
  };
  state.lastResult = result;
  return result;
}

/** After the reveal: refill hands and energy, advance the trick, check end. */
export function finishTrick(state) {
  const p = state.player, k = state.keeper;
  state.arena = { player: null, keeper: null };
  state.selected = -1;
  if (p.life <= 0 || k.life <= 0) {
    state.phase = "over";
    state.winner = k.life <= 0 && p.life > 0 ? "player" : "keeper";
    return state.winner;
  }
  p.energy = Math.min(MAX_ENERGY, p.energy + 2);
  k.energy = Math.min(MAX_ENERGY, k.energy + 2);
  drawUpTo(state, p);
  drawUpTo(state, k);
  sortHand(p); sortHand(k);
  state.trick += 1;
  state.phase = "choose";
  return null;
}

function removeFromHand(duelist, card) {
  const i = duelist.hand.findIndex((c) => c.id === card.id);
  if (i >= 0) duelist.hand.splice(i, 1);
}

function shakeRandomCard(state, duelist) {
  if (duelist.hand.length === 0) return null;
  const i = Math.floor(state.rng() * duelist.hand.length);
  const [card] = duelist.hand.splice(i, 1);
  state.discard.push(card);
  return card;
}

function label(duelist) { return duelist.name === "player" ? "You" : "The Keeper"; }
