// Argentum's Apothecary: game data. Everything tunable lives here.

export const ITEMS = {
  mint:     { name: 'Mintleaf',      color: '#7fd38a', where: 'Garden beds, out the back door' },
  glowcap:  { name: 'Glowcap',       color: '#f6c86a', where: 'Garden beds, out the back door' },
  statice:  { name: 'Statice sprig', color: '#b79cf0', where: 'Garden beds, out the back door' },
  dew:      { name: 'Dewdrop',       color: '#8fd8ff', where: 'The garden pond' },
  ixia:     { name: 'Jade Ixia',     color: '#5fe0c8', where: 'The forest past the gate (needs a lantern)' },
  honey:    { name: 'Honeycomb',     color: '#f3b545', where: 'Street: the bee stall', price: 4 },
  salt:     { name: 'Ember salt',    color: '#ff7a59', where: 'Street: the salt cart', price: 6 },
  stardust: { name: 'Stardust',      color: '#cfc6ff', where: 'Street: the star peddler', price: 10 },
};
export const ITEM_IDS = Object.keys(ITEMS);

// kind 'sell' potions are what customers ask for; 'spell' potions you drink.
// shape picks the bottle drawing. scroll = price of the recipe scroll (0 = known from the start).
export const RECIPES = {
  mending:  { name: 'Mending Draught',     kind: 'sell',  price: 14,  scroll: 0,   shape: 0, color: '#ff8fa3', needs: { mint: 2, dew: 1 } },
  glow:     { name: 'Glowcap Tonic',       kind: 'sell',  price: 18,  scroll: 0,   shape: 1, color: '#ffd36b', needs: { glowcap: 2, dew: 1 } },
  swift:    { name: 'Swiftstep Tonic',     kind: 'spell', price: 20,  scroll: 45,  shape: 2, color: '#7fe0ff', needs: { mint: 1, glowcap: 1, salt: 1 },
              effect: 'swift', dur: 60, desc: 'Walk 60% faster for 60s.' },
  sleep:    { name: 'Statice Sleep Syrup', kind: 'sell',  price: 32,  scroll: 50,  shape: 3, color: '#b79cf0', needs: { statice: 2, honey: 1 } },
  bloom:    { name: 'Bloomcall Mist',      kind: 'spell', price: 30,  scroll: 70,  shape: 4, color: '#9cf0a8', needs: { dew: 2, stardust: 1 },
              effect: 'bloom', dur: 0, desc: 'Every plant and pond spot regrows instantly.' },
  fortune:  { name: 'Fortune Fizz',        kind: 'sell',  price: 58,  scroll: 90,  shape: 5, color: '#ffb86b', needs: { honey: 1, stardust: 1, statice: 1 } },
  silver:   { name: 'Silvertongue Philter',kind: 'spell', price: 40,  scroll: 120, shape: 6, color: '#e6e9ff', needs: { salt: 1, honey: 1, ixia: 1 },
              effect: 'silver', dur: 90, desc: 'Customers pay 50% more for 90s.' },
  lullaby:  { name: "Familiar's Lullaby",  kind: 'spell', price: 40,  scroll: 140, shape: 7, color: '#ffc4e6', needs: { statice: 1, honey: 1, ixia: 1 },
              effect: 'lullaby', dur: 90, desc: 'Familiars work twice as fast for 90s.' },
  jade:     { name: 'Jade Ixia Elixir',    kind: 'sell',  price: 115, scroll: 160, shape: 8, color: '#5fe0c8', needs: { ixia: 2, stardust: 1, dew: 1 } },
  starbloom:{ name: 'Starbloom Elixir',    kind: 'sell',  price: 260, scroll: 320, shape: 9, color: '#a8b4ff', needs: { ixia: 2, statice: 2, stardust: 2 } },
};
export const RECIPE_IDS = Object.keys(RECIPES);

// Each upgrade: list of levels after the base one, with cost and value.
export const UPGRADES = {
  satchel:  { name: 'Satchel',        what: 'Holds more ingredients', base: 12,  levels: [{ cost: 30, v: 20 }, { cost: 90, v: 32 }, { cost: 220, v: 50 }], fmt: (v) => v + ' slots' },
  boots:    { name: 'Comfy boots',    what: 'Walk faster',            base: 1,   levels: [{ cost: 40, v: 1.2 }, { cost: 130, v: 1.4 }], fmt: (v) => Math.round(v * 100) + '% speed' },
  cauldron: { name: 'Cauldron',       what: 'Brew faster, then two at once', base: 6, levels: [{ cost: 60, v: 4 }, { cost: 210, v: 3, batch: 2 }], fmt: (v, l) => v + 's a brew' + (l && l.batch ? ', ×2' : '') },
  soil:     { name: 'Fertile soil',   what: 'Plants regrow faster',   base: 20,  levels: [{ cost: 50, v: 14 }, { cost: 150, v: 9 }], fmt: (v) => v + 's regrow' },
  lantern:  { name: 'Moth lantern',   what: 'Opens the forest gate',  base: 0,   levels: [{ cost: 100, v: 1 }], fmt: (v) => (v ? 'forest open' : 'gate locked') },
  sign:     { name: 'Shop sign',      what: 'More customers, +10% prices per level', base: 0, levels: [{ cost: 80, v: 1 }, { cost: 260, v: 2 }], fmt: (v) => (v ? 'level ' + v : 'plain door') },
};
export const UPGRADE_IDS = Object.keys(UPGRADES);

export const FAMILIARS = {
  pip:    { name: 'Pip',    kind: 'frog',       job: 'Runs the counter: serves a waiting customer every few seconds.', cost: 120 },
  lumen:  { name: 'Lumen',  kind: 'moth',       job: 'Gathers ready plants in the garden (and forest) for you.',       cost: 150 },
  tuft:   { name: 'Tuft',   kind: 'owl',        job: 'Flies to the street and buys whatever you are lowest on.',       cost: 180 },
  cinder: { name: 'Cinder', kind: 'salamander', job: 'Keeps the cauldron going: re-brews your last recipe.',           cost: 220 },
};
export const FAMILIAR_IDS = Object.keys(FAMILIARS);

export const TIMING = {
  pipEvery: 3, lumenEvery: 9, tuftEvery: 18, cinderEvery: 2,
  customerEvery: [14, 10, 7], queueMax: [3, 4, 4], patience: 75,
  dewCooldown: 7, ixiaRegrow: 30, gatherPlant: 2,
};
