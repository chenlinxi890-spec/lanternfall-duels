// cards.js — the four lantern suits, their cycle, and the 36-card duel deck.
// Suits are told apart by colour AND shape: Ember diamond, Tide disc,
// Gale triangle, Root square. The cycle: Ember > Root > Gale > Tide > Ember.

export const SUITS = {
  ember: { id: "ember", name: "Ember", glyph: "◆", color: "#ff7a3c", beats: "root",
           gift: "🔥+2", giftLong: "burns for +2 damage" },
  root:  { id: "root",  name: "Root",  glyph: "■", color: "#58d977", beats: "gale",
           gift: "🛡+3", giftLong: "raises 3 shield" },
  gale:  { id: "gale",  name: "Gale",  glyph: "▲", color: "#ffd23c", beats: "tide",
           gift: "🌀draw", giftLong: "draws 1 and shakes a card loose" },
  tide:  { id: "tide",  name: "Tide",  glyph: "●", color: "#38b6ff", beats: "ember",
           gift: "💧heal2", giftLong: "heals 2 life" },
};
export const SUIT_ORDER = ["ember", "root", "gale", "tide"];

// One named face per value, so a hand reads like a cast of little spirits.
const FACES = {
  ember: ["Spark", "Cinder Fox", "Ember Moth", "Coal Imp", "Lantern Wraith",
          "Pyre Dancer", "Magma Hound", "Sun Herald", "Heart of Ash"],
  tide:  ["Droplet", "Pond Sprite", "Reed Fisher", "Moon Jelly", "Tide Caller",
          "Pearl Diver", "River Serpent", "Storm Whale", "Deep Lantern"],
  gale:  ["Puff", "Kite Runner", "Bell Sparrow", "Dust Devil", "Gale Piper",
          "Cloud Shepherd", "Thunder Roc", "Sky Corsair", "Ninth Wind"],
  root:  ["Sprout", "Moss Turtle", "Briar Cat", "Stone Badger", "Old Gardener",
          "Thorn Knight", "Amber Stag", "Mountain Root", "World Sapling"],
};
const ART = {
  ember: ["✧", "🦊", "🦋", "👹", "🏮", "💃", "🐺", "☀", "❤"],
  tide:  ["💧", "🧚", "🎣", "🪼", "🌊", "🦪", "🐍", "🐋", "🔮"],
  gale:  ["🍃", "🪁", "🐦", "🌪", "🎵", "☁", "🦅", "⛵", "🌀"],
  root:  ["🌱", "🐢", "🐈", "🦡", "🧙", "🌹", "🦌", "⛰", "🌳"],
};

/** Energy cost of a card: values 1-3 cost 1, 4-6 cost 2, 7-9 cost 3. */
export function cardCost(value) { return Math.ceil(value / 3); }

/** Build one card object. id keeps duplicates distinct in the DOM. */
export function makeCard(suit, value, serial) {
  return {
    id: `${suit}-${value}-${serial}`,
    suit, value,
    cost: cardCost(value),
    name: FACES[suit][value - 1],
    art: ART[suit][value - 1],
  };
}

/** The full duel deck: every suit, values 1..9 (36 cards), shuffled by rng. */
export function buildDeck(rng) {
  const deck = [];
  let serial = 0;
  for (const suit of SUIT_ORDER)
    for (let value = 1; value <= 9; value++)
      deck.push(makeCard(suit, value, serial++));
  return shuffle(deck, rng);
}

/** Fisher-Yates with the supplied random source (seeded for screenshots). */
export function shuffle(cards, rng) {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Small deterministic PRNG so screenshot scenes and replays are stable. */
export function seededRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** +3 when suit a beats suit b, -3 when it loses the cycle, else 0. */
export function suitBonus(a, b) {
  if (SUITS[a].beats === b) return 3;
  if (SUITS[b].beats === a) return -3;
  return 0;
}

export function suitLabel(suit) {
  const s = SUITS[suit];
  return `${s.glyph} ${s.name}`;
}
