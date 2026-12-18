// opponent.js — the Keeper: an open-hand rival whose intent is honest.
// Each trick it telegraphs a plan (counter your chain, hoard energy, go
// for the kill...) and then mostly follows it, so you can read and counter.
import { SUITS, suitBonus } from "./cards.js";
import { powerOf } from "./engine.js";

const PLANS = [
  { id: "counter", weight: 3 },
  { id: "aggressive", weight: 3 },
  { id: "hoard", weight: 2 },
  { id: "chain", weight: 2 },
  { id: "mirror", weight: 1 },
];

/** Choose this trick's intent from the board: what the Keeper means to do. */
export function chooseIntent(state) {
  const p = state.player, k = state.keeper;
  if (p.life <= 7) return { id: "kill", suit: strongestSuit(k.hand),
    text: "It smells a finish and will swing hard." };
  if (p.chain >= 2 && p.chainSuit)
    return { id: "counter", suit: counterSuit(p.chainSuit),
      text: `It means to break your ${SUITS[p.chainSuit].name} chain.` };
  if (k.energy <= 2)
    return { id: "hoard", suit: cheapestSuit(k.hand),
      text: "Low on energy — it will play cheap and rebuild." };

  let total = 0;
  for (const plan of PLANS) total += plan.weight;
  let roll = state.rng() * total;
  let picked = PLANS[0].id;
  for (const plan of PLANS) { roll -= plan.weight; if (roll <= 0) { picked = plan.id; break; } }

  switch (picked) {
    case "counter": {
      const suit = counterSuit(strongestSuit(p.hand));
      return { id: picked, suit, text: `It favours ${SUITS[suit].name} to counter your strongest suit.` };
    }
    case "aggressive":
      return { id: picked, suit: strongestSuit(k.hand),
        text: "It will lead with raw value this trick." };
    case "chain":
      return { id: picked, suit: k.chainSuit || mostCommonSuit(k.hand),
        text: k.chainSuit ? `It wants to extend its ${SUITS[k.chainSuit].name} chain.`
                         : "It is fishing for a chain of its own." };
    case "mirror":
      return { id: picked, suit: null,
        text: "It watches your values, hoping for a Mirror." };
    default:
      return { id: "hoard", suit: cheapestSuit(k.hand),
        text: "It plays cheap and banks energy." };
  }
}

/**
 * Pick the Keeper's card. The reveal is simultaneous: it never sees the
 * card you committed, only your open hand, your chain, and its own intent.
 * It scores every affordable card on raw power, countering the suits you
 * are likely to lead, extending its chain, and fitting its telegraphed
 * plan — with a little noise so the tell is honest but not a script.
 */
export function chooseKeeperCard(state, intent, unopposed = false) {
  const p = state.player, k = state.keeper;
  const affordable = k.hand.filter((c) => c.cost <= k.energy);
  const pool = affordable.length ? affordable : k.hand.slice();
  const yourLikely = p.hand.filter((c) => c.cost <= p.energy);
  let best = pool[0], bestScore = -Infinity;
  for (const card of pool) {
    let score = state.rng() * 1.3;                        // human wobble
    score += card.value * (unopposed ? 1.15 : 0.95);      // raw power
    // Expected margin against the cards you can actually lead.
    if (!unopposed && yourLikely.length) {
      let margin = 0;
      for (const yours of yourLikely)
        margin += powerOf(card, yours) - powerOf(yours, card);
      score += (margin / yourLikely.length) * 0.85;
    }
    if (k.chainSuit === card.suit) score += 1.4 + k.chain;   // keep the chain
    if (p.chainSuit && SUITS[card.suit].beats === p.chainSuit) score += 1.5;
    if (intent?.suit === card.suit) score += 2.1;            // follow the tell
    if (intent?.id === "hoard") score -= card.cost * 1.9;
    if (intent?.id === "aggressive" || intent?.id === "kill") score += card.value * 0.5;
    if (card.value + 3 >= p.life) score += 2.6;              // smells lethal
    score -= card.cost * 0.42;                               // mild thrift
    if (card.suit === "tide" && k.life <= 14) score += 1.4;  // wants the heal
    if (card.suit === "root" && k.shield === 0) score += 0.8;
    if (card.suit === "ember") score += 0.5;                 // burn is damage
    if (score > bestScore) { bestScore = score; best = card; }
  }
  return best;
}

function counterSuit(suit) {
  return Object.keys(SUITS).find((s) => SUITS[s].beats === suit);
}
function strongestSuit(hand) {
  let best = hand[0];
  for (const c of hand) if (c.value > (best?.value ?? 0)) best = c;
  return best ? best.suit : "ember";
}
function cheapestSuit(hand) {
  let best = hand[0];
  for (const c of hand) if (c.cost < (best?.cost ?? 9)) best = c;
  return best ? best.suit : "tide";
}
function mostCommonSuit(hand) {
  const counts = {};
  for (const c of hand) counts[c.suit] = (counts[c.suit] || 0) + 1;
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || "gale";
}
