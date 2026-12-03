// Argentum's Apothecary: a cozy gather / brew / sell / upgrade loop.
import { ITEMS, ITEM_IDS, RECIPES, RECIPE_IDS, UPGRADES, UPGRADE_IDS, FAMILIARS, FAMILIAR_IDS, TIMING } from './data.js';
import * as A from './art.js';

const SAVE_KEY = 'argentumApothecary.v1';
const $ = (id) => document.getElementById(id);
const cv = $('world'); const ctx = cv.getContext('2d');

// ------------------------------------------------------------------ state
function freshState() {
  return {
    v: 1, time: 0, coins: 25, scene: 'shop', px: 224, py: 250, face: 1,
    items: Object.fromEntries(ITEM_IDS.map((id) => [id, 0])),
    stock: Object.fromEntries(RECIPE_IDS.map((id) => [id, 0])),
    brewed: Object.fromEntries(RECIPE_IDS.map((id) => [id, 0])),
    known: RECIPE_IDS.filter((id) => RECIPES[id].scroll === 0),
    up: Object.fromEntries(UPGRADE_IDS.map((id) => [id, 0])),
    fam: [], nodes: {}, cauldron: null, lastRecipe: null,
    spells: {}, customers: [], nextCustomer: 6, earned: 0, served: 0,
  };
}
let S = load() || freshState();
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!s || s.v !== 1) return null;
    const base = freshState();
    for (const k of ['items', 'stock', 'brewed', 'up']) s[k] = { ...base[k], ...s[k] };
    return { ...base, ...s };
  } catch (e) { return null; }
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* private mode: play on */ } }

const upVal = (id) => { const u = UPGRADES[id]; const l = S.up[id]; return l ? u.levels[l - 1].v : u.base; };
const capacity = () => upVal('satchel');
const carried = () => ITEM_IDS.reduce((n, id) => n + S.items[id], 0);
const spellOn = (e) => (S.spells[e] || 0) > S.time;
const hasFam = (id) => S.fam.includes(id);
const famRate = () => (spellOn('lullaby') ? 0.5 : 1);

// ------------------------------------------------------------------ world layout
const GATE_Y = 384;
A.BEDS.length = 0; A.BEDS.push([60, 470, 210, 64], [60, 590, 210, 64], [372, 450, 210, 64]);
Object.assign(A.POND, { x: 482, y: 622, rx: 70, ry: 42 });

const NODES = [
  ...[90, 137, 184, 231].map((x, i) => ({ id: 'mint' + i, item: 'mint', scene: 'garden', x, y: 512 })),
  ...[100, 165, 230].map((x, i) => ({ id: 'glow' + i, item: 'glowcap', scene: 'garden', x, y: 632 })),
  ...[405, 475, 545].map((x, i) => ({ id: 'stat' + i, item: 'statice', scene: 'garden', x, y: 492 })),
  ...[[406, 628], [482, 672], [558, 628]].map(([x, y], i) => ({ id: 'dew' + i, item: 'dew', scene: 'garden', x, y, dew: true })),
  ...[[90, 130], [250, 80], [470, 150], [560, 280], [150, 310]].map(([x, y], i) => ({ id: 'ixia' + i, item: 'ixia', scene: 'garden', x, y, forest: true })),
  ...[[380, 260], [60, 230]].map(([x, y], i) => ({ id: 'fglow' + i, item: 'glowcap', scene: 'garden', x, y, forest: true })),
];
const TREES = [[40, 70], [170, 40], [340, 60], [420, 70], [610, 90], [30, 300], [250, 200], [330, 330], [460, 300], [600, 200], [180, 200], [520, 30], [620, 340], [90, 370]];

const SCENES = {
  shop: {
    name: 'The Shop', W: 448, H: 384, paint: A.paintShop,
    walls: [[0, 0, 194, 62], [254, 0, 194, 62], [0, 0, 10, 384], [438, 0, 10, 384], [0, 374, 192, 10], [256, 374, 192, 10],
      [33, 144, 156, 34], [322, 140, 46, 28], [38, 90, 28, 16], [348, 302, 64, 20]],
    doors: [
      { x: 194, y: 0, w: 60, h: 54, to: 'garden', at: [320, 712], label: 'Garden', sx: 224, sy: 76, tap: [188, 0, 72, 80] },
      { x: 192, y: 376, w: 64, h: 10, to: 'street', at: [384, 120], label: 'Street', sx: 224, sy: 360, tap: [186, 346, 76, 42] },
    ],
  },
  street: {
    name: 'Market Street', W: 768, H: 384, paint: A.paintStreet,
    walls: [[0, 0, 366, 98], [402, 0, 366, 98], [0, 0, 6, 384], [762, 0, 6, 384], [0, 376, 768, 8],
      [62, 236, 96, 22], [252, 286, 96, 22], [472, 236, 96, 22], [632, 286, 96, 22], [38, 128, 6, 6], [728, 128, 6, 6], [298, 170, 6, 6], [470, 170, 6, 6]],
    doors: [{ x: 366, y: 0, w: 36, h: 102, to: 'shop', at: [224, 340], label: 'Shop', sx: 384, sy: 124, tap: [322, 0, 124, 118] }],
  },
  garden: {
    name: 'Back Garden', W: 640, H: 768, paint: (c, W, H) => A.paintGarden(c, W, H, GATE_Y),
    walls: [[0, 0, 6, 768], [634, 0, 6, 768], [0, 0, 640, 6], [0, 744, 290, 24], [350, 744, 290, 24],
      [0, GATE_Y - 12, 286, 16], [354, GATE_Y - 12, 286, 16], [416, 596, 132, 50],
      ...TREES.map(([x, y]) => [x - 6, y - 6, 12, 8])],
    doors: [{ x: 290, y: 750, w: 60, h: 18, to: 'shop', at: [224, 90], label: 'Shop', sx: 320, sy: 730, tap: [282, 724, 76, 44] }],
  },
};
const STALLS = [
  { id: 'bee', x: 110, y: 254, w: 96, stripe: '#f3b545', goods: ['honey', 'honey', 'honey'], item: 'honey', look: 2, label: 'Bee stall' },
  { id: 'salt', x: 300, y: 304, w: 96, stripe: '#ff7a59', goods: ['salt', 'salt', 'salt'], item: 'salt', look: 1, label: 'Salt cart' },
  { id: 'star', x: 520, y: 254, w: 96, stripe: '#8f84e8', goods: ['stardust', 'stardust', 'stardust'], item: 'stardust', look: 5, label: 'Star peddler' },
  { id: 'scroll', x: 680, y: 304, w: 96, stripe: '#5fd3c2', goods: [], scrolls: true, look: 3, label: 'Scroll seller' },
];
const STREET_LAMPS = [[40, 134], [730, 134], [300, 176], [472, 176]];
const QUEUE = [0, 1, 2, 3].map((i) => [74 + i * 34, 214]);
const WANDERERS = [0, 4, 6].map((look, i) => ({ look, x: 200 + i * 180, y: 160 + i * 50, tx: 0, ty: 0, wait: i, face: 1, moving: false }));

function nodeState(n) { return S.nodes[n.id] || 0; } // game time it is ready at
function nodeReady(n) { return nodeState(n) <= S.time; }
function regrowTime(n) { return n.dew ? TIMING.dewCooldown : n.item === 'ixia' ? TIMING.ixiaRegrow : upVal('soil'); }
function inForest(y) { return y < GATE_Y - 4; }

// ------------------------------------------------------------------ helpers
function addItem(id, n) { const room = capacity() - carried(); const got = Math.max(0, Math.min(n, room)); S.items[id] += got; return got; }
function canBrew(id) { const r = RECIPES[id]; return Object.entries(r.needs).every(([k, n]) => S.items[k] >= n); }
function priceOf(id) { return Math.round(RECIPES[id].price * (1 + 0.1 * upVal('sign')) * (spellOn('silver') ? 1.5 : 1)); }
const floaters = [];
function floatText(scene, x, y, text, color = '#fff') { floaters.push({ scene, x, y, text, color, t: 0 }); }
let toastTimer = 0;
function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), Math.min(5000, 1800 + msg.length * 40)); }

// tiny synth blips
let actx = null;
function blip(f = 660, d = 0.08, type = 'sine', vol = 0.06) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(); const g = actx.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(vol, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + d);
  } catch (e) { /* no audio */ }
}
const sfx = { pick: () => { blip(880, 0.07); setTimeout(() => blip(1175, 0.08), 60); }, coin: () => { blip(1318, 0.06, 'triangle'); setTimeout(() => blip(1760, 0.1, 'triangle'), 70); }, brew: () => blip(330, 0.25, 'triangle', 0.05), no: () => blip(220, 0.12, 'square', 0.03), magic: () => [660, 880, 1100, 1320].forEach((f, i) => setTimeout(() => blip(f, 0.12, 'sine', 0.05), i * 70)) };

// ------------------------------------------------------------------ actions
function gather(n, byFamiliar = false) {
  if (!nodeReady(n)) return false;
  const amount = n.dew || n.item === 'ixia' ? 1 : TIMING.gatherPlant;
  const got = addItem(n.item, amount);
  if (!got) { if (!byFamiliar) { toast('Your satchel is full. Brew something, or upgrade it.'); sfx.no(); } return false; }
  S.nodes[n.id] = S.time + regrowTime(n);
  if (S.scene === 'garden') floatText('garden', n.x, n.y - 22, (byFamiliar ? 'Lumen: ' : '') + '+' + got + ' ' + ITEMS[n.item].name, ITEMS[n.item].color);
  if (!byFamiliar) sfx.pick();
  return true;
}

function startBrew(id, byFamiliar = false) {
  if (S.cauldron || !canBrew(id)) return false;
  for (const [k, n] of Object.entries(RECIPES[id].needs)) S.items[k] -= n;
  const l = S.up.cauldron; const batch = l && UPGRADES.cauldron.levels[l - 1].batch ? 2 : 1;
  S.cauldron = { id, end: S.time + upVal('cauldron'), dur: upVal('cauldron'), batch };
  S.lastRecipe = id;
  if (!byFamiliar) sfx.brew();
  else if (S.scene === 'shop') floatText('shop', 345, 110, 'Cinder stirs: ' + RECIPES[id].name, '#ffc45a');
  return true;
}

function finishBrew() {
  const { id, batch } = S.cauldron; S.cauldron = null;
  const first = S.brewed[id] === 0;
  S.stock[id] += batch; S.brewed[id] += batch;
  if (S.scene === 'shop') floatText('shop', 345, 110, '+' + batch + ' ' + RECIPES[id].name, RECIPES[id].color);
  if (first) { toast('New potion for your book: ' + RECIPES[id].name + '!'); sfx.magic(); } else sfx.pick();
  refreshPanel();
}

function servable() { return S.customers.find((c) => c.state === 'wait' && S.stock[c.want] > 0); }
function stockList() {
  const ids = RECIPE_IDS.filter((id) => RECIPES[id].kind === 'sell' && S.stock[id] > 0);
  return ids.length ? ids.map((id) => RECIPES[id].name + ' ×' + S.stock[id]).join(', ') : 'nothing yet';
}
/** Serve `target` (or the first customer whose order is in stock). A mismatch only explains; nothing is used up. */
function serve(byFamiliar = false, target = null) {
  const c = target && target.state === 'wait' ? (S.stock[target.want] > 0 ? target : null) : servable();
  if (!c) {
    if (!byFamiliar) {
      const w = target && target.state === 'wait' ? target : S.customers.find((x) => x.state === 'wait');
      if (w) { toast('They want ' + RECIPES[w.want].name + '. In stock: ' + stockList() + '.'); floatText('shop', w.x, w.y - 64, 'Wants ' + RECIPES[w.want].name, '#fff1c7'); }
      else toast('No one is waiting right now.');
      sfx.no();
    }
    return false;
  }
  S.stock[c.want] -= 1;
  const quick = c.tutorial || c.patience > TIMING.patience * 0.6;
  const pay = Math.round(priceOf(c.want) * (quick ? 1.2 : 1));
  S.coins += pay; S.earned += pay; S.served++;
  c.state = 'leave'; c.happy = 1.5;
  if (S.scene === 'shop') floatText('shop', c.x, c.y - 52, '+' + pay + (quick ? ' (tip!)' : ''), '#ffe27a');
  if (byFamiliar && S.scene === 'shop') floatText('shop', 52, 120, 'Pip!', '#9ff0c0');
  if (!byFamiliar) toast('Served ' + RECIPES[c.want].name + ': +' + pay + ' coins' + (S.served === 1 ? '. Your first sale!' : '.'));
  sfx.coin();
  return true;
}

function drink(id) {
  const r = RECIPES[id]; if (!S.stock[id] || r.kind !== 'spell') return;
  S.stock[id]--;
  if (r.effect === 'bloom') { for (const n of NODES) S.nodes[n.id] = 0; toast('Bloomcall! Every plant is ready again.'); }
  else { S.spells[r.effect] = Math.max(S.time, S.spells[r.effect] || 0) + r.dur; toast(r.name + ': ' + r.desc); }
  sfx.magic(); refreshPanel();
}

// ------------------------------------------------------------------ interactables
function interactables() {
  const out = [];
  if (S.scene === 'shop') {
    const next = servable(); const w = S.customers.find((c) => c.state === 'wait');
    out.push({ x: 111, y: 168, r: 64, key: 'counter', label: next ? 'Serve ' + RECIPES[next.want].name : w ? 'Counter: wants ' + RECIPES[w.want].name : 'Counter',
      icon: next ? next.want : null, act: () => serve() });
    out.push({ x: 345, y: 160, r: 62, key: 'cauldron', label: S.cauldron ? 'Cauldron (' + Math.ceil(S.cauldron.end - S.time) + 's)' : 'Brew', act: () => openPanel('brew') });
    out.push({ x: 52, y: 104, r: 44, label: 'Recipe book', act: () => openPanel('book') });
    out.push({ x: 380, y: 316, r: 54, key: 'workbench', label: 'Upgrades', act: () => openPanel('upgrades') });
    out.push({ x: 90, y: 318, r: 46, label: 'Familiars', act: () => openPanel('familiars') });
  } else if (S.scene === 'street') {
    for (const s of STALLS) out.push({ x: s.x, y: s.y, r: 64, key: s.id, label: s.scrolls ? 'Recipe scrolls' : 'Buy ' + ITEMS[s.item].name, act: () => openPanel(s.scrolls ? 'scrolls' : 'vendor', s) });
  } else if (S.scene === 'garden') {
    for (const n of NODES) {
      if (!nodeReady(n) || (n.forest && !S.up.lantern)) continue;
      out.push({ x: n.x, y: n.y, r: 30, hit: 22, label: (n.dew ? 'Collect ' : 'Gather ') + ITEMS[n.item].name, act: () => gather(n) });
    }
    if (!S.up.lantern) out.push({ x: 320, y: GATE_Y + 14, r: 46, label: 'Forest gate', act: () => { toast('Too dark to go in. A Moth lantern from the workbench would light the way.'); sfx.no(); } });
  }
  return out;
}

// ------------------------------------------------------------------ simulation
const P = { tx: null, ty: null, pending: null, moving: false, door: null, doorPhase: 0 };
const keys = new Set();
let focus = null;

function walls() {
  const w = SCENES[S.scene].walls.slice();
  if (S.scene === 'garden' && !S.up.lantern) w.push([286, GATE_Y - 12, 68, 16]);
  return w;
}
function blocked(x, y, ws) {
  const sc = SCENES[S.scene];
  if (x < 4 || x > sc.W - 4 || y < 4 || y > sc.H + 4) return true;
  for (const [rx, ry, rw, rh] of ws) if (x + 6 > rx && x - 6 < rx + rw && y + 3 > ry && y - 4 < ry + rh) return true;
  return false;
}

function changeScene(door) {
  S.scene = door.to; [S.px, S.py] = door.at; P.tx = P.ty = null; P.pending = null; P.door = null;
  $('place').textContent = SCENES[S.scene].name;
  save();
}

function update(dt) {
  S.time += dt;
  const ws = walls();
  // movement: keys, else walk to a tapped point
  let dx = 0; let dy = 0;
  if (keys.has('ArrowLeft') || keys.has('a')) dx -= 1; if (keys.has('ArrowRight') || keys.has('d')) dx += 1;
  if (keys.has('ArrowUp') || keys.has('w')) dy -= 1; if (keys.has('ArrowDown') || keys.has('s')) dy += 1;
  if ((dx || dy) && !panelOpen) { P.tx = P.ty = null; P.pending = null; P.door = null; }
  else if (P.tx !== null && !panelOpen) { const ex = P.tx - S.px; const ey = P.ty - S.py; const d = Math.hypot(ex, ey); if (d < 3) { P.tx = P.ty = null; } else { dx = ex / d; dy = ey / d; } }
  if (panelOpen) { dx = dy = 0; }
  const len = Math.hypot(dx, dy);
  P.moving = len > 0;
  if (len) {
    const sp = 96 * upVal('boots') * (spellOn('swift') ? 1.6 : 1) * dt;
    const nx = S.px + (dx / len) * sp; const ny = S.py + (dy / len) * sp;
    let moved = false;
    if (!blocked(nx, S.py, ws)) { S.px = nx; moved = true; }
    if (!blocked(S.px, ny, ws)) { S.py = ny; moved = true; }
    if (Math.abs(dx) > 0.2) S.face = dx > 0 ? 1 : -1;
    if (!moved) { P.tx = P.ty = null; P.moving = false; if (P.door) { changeScene(P.door); return; } }
  }
  if (P.door && P.tx === null) {
    const d = P.door;
    if (P.doorPhase === 0) { P.doorPhase = 1; P.tx = d.x + d.w / 2; P.ty = d.y + d.h / 2; } else { changeScene(d); return; }
  }
  // doors
  for (const d of SCENES[S.scene].doors) if (S.px > d.x && S.px < d.x + d.w && S.py > d.y && S.py < d.y + d.h) { changeScene(d); break; }
  // focus and pending tap-to-interact
  const its = interactables(); focus = null; let best = 1e9;
  for (const it of its) { const d = Math.hypot(it.x - S.px, it.y - S.py); if (d <= it.r && d < best) { best = d; focus = it; } }
  if (P.pending) {
    const it = its.find((i) => Math.hypot(i.x - P.pending.x, i.y - P.pending.y) < 1);
    if (!it) P.pending = null;
    else if (Math.hypot(it.x - S.px, it.y - S.py) <= it.r * 0.85 || (!P.moving && Math.hypot(it.x - S.px, it.y - S.py) <= it.r)) { const then = P.pending.then; P.pending = null; P.tx = P.ty = null; (then || it.act)(); }
    else if (!P.moving && P.tx === null) P.pending = null;
  }

  // cauldron
  if (S.cauldron && S.time >= S.cauldron.end) finishBrew();
  // customers
  S.nextCustomer -= dt;
  const qmax = TIMING.queueMax[upVal('sign')];
  const active = S.customers.filter((c) => c.state !== 'leave');
  if (S.nextCustomer <= 0 && !S.served) {
    S.nextCustomer = 3;
    if (!active.some((c) => c.tutorial)) S.customers.push({ look: 2, x: 224, y: 392, state: 'enter', want: 'mending', patience: TIMING.patience, face: -1, happy: 0, tutorial: true });
  } else if (S.nextCustomer <= 0) {
    S.nextCustomer = TIMING.customerEvery[upVal('sign')] * (0.75 + Math.random() * 0.5);
    if (active.length < qmax) {
      const sells = S.known.filter((id) => RECIPES[id].kind === 'sell');
      const weights = sells.map((id) => (S.stock[id] > 0 ? 2 : 1) / Math.sqrt(RECIPES[id].price / 14));
      let r = Math.random() * weights.reduce((a, b) => a + b, 0); let want = sells[0];
      for (let i = 0; i < sells.length; i++) { r -= weights[i]; if (r <= 0) { want = sells[i]; break; } }
      S.customers.push({ look: Math.floor(Math.random() * A.LOOKS.length), x: 224, y: 392, state: 'enter', want, patience: TIMING.patience, face: -1, happy: 0 });
    }
  }
  let slot = 0;
  for (const c of S.customers) {
    let tx; let ty;
    if (c.state === 'leave') { tx = 224; ty = 400; } else { [tx, ty] = QUEUE[Math.min(slot, QUEUE.length - 1)]; slot++; }
    const ex = tx - c.x; const ey = ty - c.y; const d = Math.hypot(ex, ey);
    c.moving = d > 2;
    if (c.moving) { const sp = Math.min(d, 55 * dt); c.x += (ex / d) * sp; c.y += (ey / d) * sp; if (Math.abs(ex) > 1) c.face = ex > 0 ? 1 : -1; }
    else if (c.state === 'enter') c.state = 'wait';
    if (c.state === 'wait') { c.face = 1; if (!c.tutorial) c.patience -= dt; if (c.patience <= 0) { c.state = 'leave'; c.sad = 1.5; } }
    if (c.happy > 0) c.happy -= dt; if (c.sad > 0) c.sad -= dt;
  }
  S.customers = S.customers.filter((c) => !(c.state === 'leave' && c.y > 390));

  // familiars
  famTick('pip', TIMING.pipEvery, () => serve(true));
  famTick('lumen', TIMING.lumenEvery, () => { const ready = NODES.filter((n) => nodeReady(n) && (!n.forest || S.up.lantern)); if (ready.length) gather(ready[Math.floor(Math.random() * ready.length)], true); });
  famTick('tuft', TIMING.tuftEvery, () => {
    const needed = new Set(); for (const id of S.known) for (const k of Object.keys(RECIPES[id].needs)) needed.add(k);
    const buyable = ['honey', 'salt', 'stardust'].filter((id) => needed.has(id)).sort((a, b) => S.items[a] - S.items[b]);
    const id = buyable[0]; if (!id) return;
    if (S.coins >= ITEMS[id].price + 20 && addItem(id, 1)) { S.coins -= ITEMS[id].price; floatText(S.scene, S.px, S.py - 60, 'Tuft brought ' + ITEMS[id].name, '#e9d3b4'); }
  });
  famTick('cinder', TIMING.cinderEvery, () => { if (!S.cauldron && S.lastRecipe) startBrew(S.lastRecipe, true); });

  // wanderers in the street
  for (const w of WANDERERS) {
    if (w.wait > 0) { w.wait -= dt; w.moving = false; if (w.wait <= 0) { w.tx = 30 + Math.random() * 700; w.ty = 120 + Math.random() * 90; } continue; }
    const ex = w.tx - w.x; const ey = w.ty - w.y; const d = Math.hypot(ex, ey);
    if (d < 2) { w.wait = 2 + Math.random() * 4; continue; }
    w.moving = true; w.face = ex > 0 ? 1 : -1; w.x += (ex / d) * 34 * dt; w.y += (ey / d) * 34 * dt;
  }
  for (const f of floaters) f.t += dt;
  for (let i = floaters.length - 1; i >= 0; i--) if (floaters[i].t > 1.6) floaters.splice(i, 1);
}
const famClock = {};
function famTick(id, every, fn) {
  if (!hasFam(id)) return;
  famClock[id] = (famClock[id] || 0) + 1 / 60;
  if (famClock[id] >= every * famRate()) { famClock[id] = 0; fn(); }
}

// ------------------------------------------------------------------ rendering
let dpr = 1; let zoom = 1.5; let vw = 0; let vh = 0; const cam = { x: 0, y: 0 };
const SAFE_BOTTOM = 92; let safeTop = 120; // px covered by the HUD
function measureSafeTop() { const r = $('hud').getBoundingClientRect(); safeTop = Math.min(vh * 0.3, r.bottom + 6); }
const bgCache = {};
function resize() {
  dpr = Math.min(3, window.devicePixelRatio || 1);
  vw = window.innerWidth; vh = window.innerHeight;
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  zoom = Math.max(1.3, Math.min(2.6, Math.min(vw / 255, vh / 470)));
  for (const k in bgCache) delete bgCache[k];
}
function background(id) {
  const sc = SCENES[id]; const q = Math.min(3, Math.ceil(zoom * dpr));
  const key = id + q;
  if (!bgCache[key]) { const b = document.createElement('canvas'); b.width = sc.W * q; b.height = sc.H * q; const c = b.getContext('2d'); c.scale(q, q); sc.paint(c, sc.W, sc.H); bgCache[key] = b; }
  return bgCache[key];
}

function render() {
  const sc = SCENES[S.scene]; const t = S.time;
  // keep the room inside the band between the top HUD and the bottom buttons, so doors at the edges stay tappable
  const ww = vw / zoom; const top = safeTop / zoom; const band = (vh - safeTop - SAFE_BOTTOM) / zoom;
  const tx = sc.W < ww ? (sc.W - ww) / 2 : Math.max(0, Math.min(sc.W - ww, S.px - ww / 2));
  const ty = sc.H < band ? (sc.H - band) / 2 - top : Math.max(-top, Math.min(sc.H - band - top, S.py - band / 2 - top - 10));
  cam.x += (tx - cam.x) * 0.2; cam.y += (ty - cam.y) * 0.2;
  if (Math.abs(cam.x - tx) > 300 || Math.abs(cam.y - ty) > 300) { cam.x = tx; cam.y = ty; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = { shop: '#2a1d2e', street: '#3b3446', garden: '#24402f' }[S.scene]; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, -cam.x * dpr * zoom, -cam.y * dpr * zoom);
  ctx.drawImage(background(S.scene), 0, 0, sc.W, sc.H);

  const sprites = [];
  const add = (y, fn) => sprites.push({ y, fn });
  add(S.py, () => A.drawArgentum(ctx, S.px, S.py, t, S.face, P.moving, { glow: S.scene === 'garden' && inForest(S.py) ? 'rgba(255,230,160,.9)' : spellOn('swift') ? 'rgba(127,224,255,.8)' : null }));

  if (S.scene === 'shop') {
    A.drawShelfStock(ctx, 104, 32, 86, S.stock, t); A.drawShelfStock(ctx, 260, 32, 86, Object.fromEntries(Object.entries(S.stock).reverse()), t);
    for (const sx of [100, 256]) { ctx.fillStyle = '#4b3150'; ctx.fillRect(sx, 38, 92, 4); }
    A.drawRuneCircle(ctx, 90, 318, t, 30);
    sign(ctx, 224, 66, 'Garden ↑'); sign(ctx, 224, 360, 'Street ↓');
    add(178, () => A.drawCounter(ctx, 36, 150, 150, t));
    if (hasFam('pip')) add(179, () => A.drawFamiliar(ctx, 'frog', 52, 148, t));
    add(168, () => {
      const liquid = S.cauldron ? RECIPES[S.cauldron.id].color : '#5f9e94';
      A.drawCauldron(ctx, 345, 168, t, !!S.cauldron, liquid);
      if (S.cauldron) progressRing(ctx, 345, 110, 1 - (S.cauldron.end - t) / S.cauldron.dur, RECIPES[S.cauldron.id].color);
    });
    if (hasFam('cinder')) add(172, () => A.drawFamiliar(ctx, 'salamander', 380, 172, t, -1));
    add(106, () => A.drawLectern(ctx, 52, 106, t));
    add(322, () => A.drawWorkbench(ctx, 380, 322, t));
    if (hasFam('tuft')) add(300, () => A.drawFamiliar(ctx, 'owl', 398, 300, t));
    if (hasFam('lumen')) add(40, () => A.drawFamiliar(ctx, 'moth', 90 + Math.sin(t * 0.8) * 14, 318 + Math.cos(t * 1.1) * 6, t));
    for (const [px, py] of [[26, 360], [422, 360], [422, 86]]) add(py, () => pot(ctx, px, py, t));
    for (const c of S.customers) add(c.y, () => {
      A.drawPerson(ctx, c.x, c.y, t, c.face, c.moving, A.LOOKS[c.look]);
      if (c.state === 'wait') thought(ctx, c.x, c.y - 48, c.want, c.patience / TIMING.patience, t);
      if (c.happy > 0) heart(ctx, c.x, c.y - 50 - (1.5 - c.happy) * 14, c.happy / 1.5);
      if (c.sad > 0) { ctx.save(); ctx.globalAlpha = c.sad / 1.5; ctx.fillStyle = '#8fb8e8'; ctx.font = 'bold 12px ui-rounded, system-ui'; ctx.textAlign = 'center'; ctx.fillText('…', c.x, c.y - 50); ctx.restore(); }
    });
  } else if (S.scene === 'street') {
    for (const s of STALLS) {
      add(s.y - 16, () => A.drawPerson(ctx, s.x, s.y - 16, t, 1, false, A.LOOKS[s.look], { apron: '#fff6ea' }));
      add(s.y, () => { A.drawStall(ctx, s.x, s.y, s.w, s.stripe, s.goods, t); if (s.scrolls) scrollsOnTable(ctx, s.x, s.y - 18); });
    }
    for (const [lx, ly] of STREET_LAMPS) add(ly, () => A.drawLamp(ctx, lx, ly, t));
    for (const w of WANDERERS) add(w.y, () => A.drawPerson(ctx, w.x, w.y, t, w.face, w.moving, A.LOOKS[w.look]));
    sign(ctx, 384, 108, 'Shop ↑');
  } else if (S.scene === 'garden') {
    for (const n of NODES) {
      if (n.dew) { A.drawDewSpot(ctx, n.x, n.y - 4, t, nodeReady(n)); continue; }
      const ready = nodeReady(n); const g = ready ? 1 : 1 - (nodeState(n) - t) / regrowTime(n);
      add(n.y, () => A.drawPlant(ctx, n.item, n.x, n.y, t, ready, Math.max(0, g)));
    }
    for (const [x, y] of TREES) add(y, () => A.drawTree(ctx, x, y, t, true));
    if (!S.up.lantern) add(GATE_Y, () => gate(ctx, 320, GATE_Y));
    sign(ctx, 320, 742, 'Shop ↓'); sign(ctx, 384, GATE_Y + 26, S.up.lantern ? 'Forest ↑' : 'Forest (dark)');
    if (hasFam('lumen')) { const lx = 320 + Math.sin(t * 0.37) * 200; const ly = 560 + Math.sin(t * 0.61) * 120; add(ly, () => A.drawFamiliar(ctx, 'moth', lx, ly, t)); }
  }
  sprites.sort((a, b) => a.y - b.y).forEach((s) => s.fn());

  // forest gloom with a lantern glow around Argentum
  if (S.scene === 'garden') {
    const top = 0; const bottom = GATE_Y - 10;
    if (cam.y < bottom) {
      ctx.save(); ctx.fillStyle = 'rgba(14,20,40,.38)'; ctx.fillRect(0, top, sc.W, bottom);
      for (let k = 0; k < 14; k++) { const fx = (k * 97 + Math.sin(t * 0.5 + k) * 30) % sc.W; const fy = 30 + ((k * 53) % 320) + Math.cos(t * 0.7 + k) * 12; const a = 0.5 + Math.sin(t * 3 + k * 2) * 0.5; ctx.globalAlpha = a; ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(fx, fy, 1.6, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
  }
  // next-station marker: a soft gold ring and chevron, or an arrow at the screen edge
  const mk = !panelOpen && markerPoint();
  if (mk) {
    const sx = (mk.x - cam.x) * zoom; const sy = (mk.y - 40 - cam.y) * zoom;
    const top = safeTop + 8; const bottom = vh - SAFE_BOTTOM - 8; const inView = sx > 16 && sx < vw - 16 && sy > top && sy < bottom;
    const pulse = 0.5 + Math.sin(t * 3) * 0.5;
    if (inView && !(focus && Math.hypot(focus.x - mk.x, focus.y - mk.y) < 2)) {
      ctx.save(); ctx.globalAlpha = 0.55 + pulse * 0.3; ctx.strokeStyle = '#f0bd5c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(mk.x, mk.y + (mk.door ? 6 : 2), 18 + pulse * 3, 7 + pulse, 0, 0, Math.PI * 2); ctx.stroke();
      const cy = mk.y - (mk.door ? 22 : 64) + Math.sin(t * 4) * 2;
      ctx.fillStyle = '#f0bd5c'; ctx.beginPath(); ctx.moveTo(mk.x - 6, cy - 4); ctx.lineTo(mk.x + 6, cy - 4); ctx.lineTo(mk.x, cy + 3); ctx.closePath(); ctx.fill(); ctx.restore();
    } else if (!inView) {
      const cx = vw / 2; const cy = (top + bottom) / 2; const ang = Math.atan2(sy - cy, sx - cx);
      const k = Math.min((vw / 2 - 28) / Math.abs(Math.cos(ang) || 1e-6), ((bottom - top) / 2 - 10) / Math.abs(Math.sin(ang) || 1e-6));
      const ex = cx + Math.cos(ang) * k; const ey = cy + Math.sin(ang) * k;
      ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.translate(ex, ey);
      ctx.globalAlpha = 0.8 + pulse * 0.2; ctx.fillStyle = 'rgba(42,29,46,.72)'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f0bd5c'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.rotate(ang); ctx.fillStyle = '#f0bd5c';
      ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4, -6); ctx.lineTo(-1, 0); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, -cam.x * dpr * zoom, -cam.y * dpr * zoom);
    }
  }
  // focus marker
  if (focus && !panelOpen) { const b = Math.sin(t * 6) * 2; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2c2f52'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(focus.x - 5, focus.y - 66 + b); ctx.lineTo(focus.x + 5, focus.y - 66 + b); ctx.lineTo(focus.x, focus.y - 59 + b); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // tap target marker
  if (P.tx !== null) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(P.tx, P.ty, 6, 2.5, 0, 0, Math.PI * 2); ctx.stroke(); }
  // floating text
  ctx.textAlign = 'center'; ctx.font = '800 9px ui-rounded, "Nunito", system-ui, sans-serif';
  ctx.lineJoin = 'round';
  for (const f of floaters) {
    if (f.scene !== S.scene) continue;
    const a = 1 - Math.max(0, f.t - 1) / 0.6; ctx.globalAlpha = a; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(30,20,40,.7)';
    const half = ctx.measureText(f.text).width / 2 + 6; const ww = vw / zoom;
    const x = Math.max(cam.x + half, Math.min(cam.x + ww - half, f.x)); const y = f.y - f.t * 18;
    ctx.strokeText(f.text, x, y); ctx.fillStyle = f.color; ctx.fillText(f.text, x, y);
  }
  ctx.globalAlpha = 1;
}

function sign(c, x, y, text) {
  c.save(); c.font = '800 7px ui-rounded, system-ui, sans-serif'; const w = c.measureText(text).width + 10;
  A.rr(c, x - w / 2, y - 6, w, 12, 4); c.fillStyle = 'rgba(30,22,40,.55)'; c.fill();
  c.fillStyle = '#fff6e8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 0.5); c.restore();
}
function progressRing(c, x, y, p, col) {
  c.save(); c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fillStyle = 'rgba(30,22,40,.7)'; c.fill();
  c.beginPath(); c.arc(x, y, 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, p))); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); c.restore();
}
function thought(c, x, y, want, p, t) {
  c.save(); const b = Math.sin(t * 3 + x) * 1;
  c.fillStyle = '#fffaf2'; c.strokeStyle = 'rgba(60,40,70,.35)'; c.lineWidth = 1;
  c.beginPath(); c.arc(x, y + b, 11, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.arc(x - 6, y + 13 + b, 2.4, 0, Math.PI * 2); c.fill();
  A.drawPotion(c, want, x, y + b, 0.62);
  c.beginPath(); c.arc(x, y + b, 13.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); c.strokeStyle = p > 0.6 ? '#6fd39a' : p > 0.3 ? '#f3c86a' : '#ff8f8f'; c.lineWidth = 2; c.stroke();
  if (S.stock[want] > 0) { c.fillStyle = '#6fd39a'; c.beginPath(); c.arc(x + 10, y - 9 + b, 3.4, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 8.4, y - 9 + b); c.lineTo(x + 9.6, y - 7.6 + b); c.lineTo(x + 11.8, y - 10.6 + b); c.stroke(); }
  c.restore();
}
function heart(c, x, y, a) { c.save(); c.globalAlpha = a; c.fillStyle = '#ff8fa3'; c.beginPath(); c.moveTo(x, y + 4); c.bezierCurveTo(x - 8, y - 2, x - 4, y - 8, x, y - 3); c.bezierCurveTo(x + 4, y - 8, x + 8, y - 2, x, y + 4); c.fill(); c.restore(); }
function pot(c, x, y, t) { A.shadow(c, x, y, 9); A.rr(c, x - 7, y - 12, 14, 12, 3); c.fillStyle = '#c0634d'; c.fill(); for (const a of [-0.7, -0.2, 0.3, 0.8]) { c.save(); c.translate(x, y - 12); c.rotate(a + Math.sin(t + x) * 0.04); c.beginPath(); c.ellipse(0, -8, 3, 9, 0, 0, Math.PI * 2); c.fillStyle = '#5fae6c'; c.fill(); c.restore(); } }
function gate(c, x, y) { c.save(); c.fillStyle = '#8a5a3c'; for (let k = -30; k < 30; k += 10) { A.rr(c, x + k + 1, y - 22, 8, 26, 2); c.fill(); } c.fillRect(x - 32, y - 14, 64, 3); c.fillRect(x - 32, y - 4, 64, 3); A.rr(c, x - 5, y - 14, 10, 9, 2); c.fillStyle = '#e8c45a'; c.fill(); c.restore(); }
function scrollsOnTable(c, x, y) { for (let k = 0; k < 4; k++) { const sx = x - 30 + k * 20; A.rr(c, sx - 7, y - 5, 14, 6, 3); c.fillStyle = '#f6eedb'; c.fill(); c.fillStyle = ['#c0634d', '#5fd3c2', '#8f84e8', '#f3b545'][k]; c.fillRect(sx - 1, y - 5, 2, 6); } }

// ------------------------------------------------------------------ HUD
const STARTER = RECIPES.mending.needs;
function missingStarter() { return Object.entries(STARTER).filter(([k, n]) => S.items[k] < n).map(([k, n]) => [k, n - S.items[k]]); }
function nextScroll() { return RECIPE_IDS.filter((id) => !S.known.includes(id)).sort((a, b) => RECIPES[a].scroll - RECIPES[b].scroll)[0] || null; }
const STATION = { counter: ['shop', 111, 168], cauldron: ['shop', 345, 160], workbench: ['shop', 380, 316], scroll: ['street', 680, 304] };
/** The current goal: hint text and, if there is one, where the next station is. */
function guide() {
  const at = (k) => STATION[k];
  if (!S.served) {
    if (S.cauldron) return { text: 'Brewing ' + RECIPES[S.cauldron.id].name + '… ' + Math.max(0, Math.ceil(S.cauldron.end - S.time)) + 's', target: null };
    if (S.stock.mending > 0) return { text: 'Your Mending Draught is ready. Serve it at the counter.', target: at('counter') };
    if (canBrew('mending')) return { text: 'You have everything. Brew a Mending Draught at the cauldron.', target: at('cauldron') };
    const miss = missingStarter();
    const list = miss.map(([k, n]) => ITEMS[k].name + ' ×' + n).join(' and ');
    const where = S.scene === 'garden' ? (miss.length > 1 ? 'Mintleaf grows in the beds; Dewdrops are at the pond.' : miss[0][0] === 'dew' ? 'Dewdrops sparkle at the pond.' : 'Mintleaf grows in the left bed.') : 'Out the back door to the garden.';
    const want = new Set(miss.map(([k]) => k));
    const near = NODES.filter((n) => !n.forest && want.has(n.item) && nodeReady(n)).sort((a, b) => Math.hypot(a.x - S.px, a.y - S.py) - Math.hypot(b.x - S.px, b.y - S.py))[0];
    return { text: 'For a Mending Draught you still need ' + list + '. ' + where, target: near ? ['garden', near.x, near.y] : null };
  }
  if (!S.up.satchel) return S.coins >= 30 ? { text: 'You have 30 coins: upgrade your satchel at the workbench.', target: at('workbench') } : { text: 'Keep brewing and selling. A bigger satchel costs 30 coins (' + (30 - S.coins) + ' to go).', target: null };
  const goal = nextScroll();
  if (goal && S.known.length < 3) {
    const cost = RECIPES[goal].scroll; const need = cost - S.coins;
    return need > 0 ? { text: 'Optional goal: the ' + RECIPES[goal].name + ' scroll on Market Street costs ' + cost + '. ' + need + ' coins to go.', target: null }
      : { text: 'You can afford the ' + RECIPES[goal].name + ' scroll (' + cost + ' coins). The scroll seller is on Market Street.', target: at('scroll') };
  }
  if (!S.fam.length && S.coins >= 120) return { text: 'Summon a familiar at the rune circle. Pip the frog can mind the counter.', target: null };
  if (!S.up.lantern && S.coins >= 100) return { text: 'A Moth lantern (workbench) opens the forest, where Jade Ixia grows.', target: null };
  const missing = RECIPE_IDS.filter((id) => !S.brewed[id]).length;
  return { text: missing ? missing + ' potions left to discover for your book.' : 'Every potion discovered. You are the best apothecary on the street.', target: null };
}
function hint() { return guide().text; }
/** Where the marker should point in this scene: the station, or the door that leads toward it. */
function markerPoint() {
  const g = guide(); if (!g.target) return null;
  const [scene, x, y] = g.target;
  if (scene === S.scene) return { x, y };
  const doors = SCENES[S.scene].doors; const d = doors.find((k) => k.to === scene) || doors.find((k) => k.to === 'shop') || doors[0];
  return { x: d.sx, y: d.sy, door: true };
}
let hudKey = '';
function hud() {
  const spells = Object.entries(S.spells).filter(([, until]) => until > S.time).map(([e, until]) => `<span class="chip">${{ swift: 'Swiftstep', silver: 'Silvertongue', lullaby: 'Lullaby' }[e]} ${Math.ceil(until - S.time)}s</span>`).join('');
  const key = [S.coins, carried(), capacity(), spells, hint(), focus && focus.label, focus && focus.icon, panelOpen].join('|');
  if (key === hudKey) return; hudKey = key;
  $('coins').innerHTML = `<i class="coin"></i>${S.coins}`;
  $('bag-count').textContent = `Satchel ${carried()}/${capacity()}`;
  $('spells').innerHTML = spells;
  $('hint').textContent = hint();
  const act = $('btn-act'); act.hidden = !focus || panelOpen; if (focus) act.innerHTML = (focus.icon ? `<img src="${A.iconURL('potion', focus.icon, 30)}" alt="">` : '') + `<span>${focus.label}</span>`; act.classList.toggle('serve', !!(focus && focus.icon));
}

// ------------------------------------------------------------------ panels
let panelOpen = null; let panelArg = null;
const needsHTML = (needs) => Object.entries(needs).map(([k, n]) => `<span class="need ${S.items[k] >= n ? 'ok' : 'lack'}"><img src="${A.iconURL('item', k, 18)}" alt="">${ITEMS[k].name} <b>${S.items[k]}/${n}</b></span>`).join('');
function openPanel(kind, arg = null) { panelOpen = kind; panelArg = arg; refreshPanel(); $('panel').hidden = false; P.tx = P.ty = null; P.pending = null; }
function closePanel() { panelOpen = null; $('panel').hidden = true; save(); }
function refreshPanel() {
  if (!panelOpen) return;
  const body = $('panel-body'); let title = ''; let html = '';
  if (panelOpen === 'brew') {
    title = 'Cauldron';
    if (S.cauldron) html += `<p class="note">Brewing ${RECIPES[S.cauldron.id].name}… ${Math.ceil(S.cauldron.end - S.time)}s. You can walk away, it keeps going.</p>`;
    html += S.known.map((id) => { const r = RECIPES[id]; const ok = canBrew(id) && !S.cauldron;
      return `<div class="row"><img class="ic" src="${A.iconURL('potion', id)}" alt=""><div class="grow"><b>${r.name}</b><small>${r.kind === 'spell' ? r.desc : 'Sells for ' + priceOf(id) + ' coins.'} In stock: ${S.stock[id]}</small><div class="needs">${needsHTML(r.needs)}</div></div><button data-brew="${id}" ${ok ? '' : 'disabled'}>Brew</button></div>`; }).join('');
  } else if (panelOpen === 'vendor') {
    const s = panelArg; const it = ITEMS[s.item]; title = s.label;
    html += `<p class="note">Satchel ${carried()}/${capacity()}</p>`;
    html += `<div class="row"><img class="ic" src="${A.iconURL('item', s.item)}" alt=""><div class="grow"><b>${it.name}</b><small>${it.price} coins each · you have ${S.items[s.item]}</small></div><button data-buy="${s.item}" data-n="1" ${S.coins >= it.price && carried() < capacity() ? '' : 'disabled'}>Buy 1</button><button data-buy="${s.item}" data-n="5" ${S.coins >= it.price * 5 && carried() + 5 <= capacity() ? '' : 'disabled'}>Buy 5</button></div>`;
  } else if (panelOpen === 'scrolls') {
    title = 'Recipe scrolls';
    const left = RECIPE_IDS.filter((id) => !S.known.includes(id));
    html += left.length ? left.map((id) => { const r = RECIPES[id]; const forest = r.needs.ixia && !S.up.lantern;
      return `<div class="row"><img class="ic" src="${A.iconURL('potion', id)}" alt=""><div class="grow"><b>${r.name}</b><small>${r.kind === 'spell' ? 'Spell: ' + r.desc : 'Sells for ' + priceOf(id)}${forest ? ' · needs Jade Ixia from the forest' : ''}</small><div class="needs">${needsHTML(r.needs)}</div></div><button data-scroll="${id}" ${S.coins >= r.scroll ? '' : 'disabled'}>${r.scroll}<i class="coin"></i></button></div>`; }).join('') : '<p class="note">You know every recipe the seller has.</p>';
  } else if (panelOpen === 'upgrades') {
    title = 'Workbench';
    html += UPGRADE_IDS.map((id) => { const u = UPGRADES[id]; const l = S.up[id]; const next = u.levels[l];
      const cur = u.fmt(upVal(id), l ? u.levels[l - 1] : null);
      return `<div class="row"><div class="grow"><b>${u.name}</b><small>${u.what}<br>${cur}${next ? ' → ' + u.fmt(next.v, next) : ''}</small></div>${next ? `<button data-up="${id}" ${S.coins >= next.cost ? '' : 'disabled'}>${next.cost}<i class="coin"></i></button>` : '<span class="done">Max</span>'}</div>`; }).join('');
  } else if (panelOpen === 'familiars') {
    title = 'Rune circle';
    html += '<p class="note">Familiars are little helpers who work while you are busy elsewhere.</p>';
    html += FAMILIAR_IDS.map((id) => { const f = FAMILIARS[id]; const have = hasFam(id);
      return `<div class="row"><img class="ic fam" src="${A.iconURL('fam', id)}" alt=""><div class="grow"><b>${f.name} the ${f.kind}</b><small>${f.job}</small></div>${have ? '<span class="done">Working</span>' : `<button data-fam="${id}" ${S.coins >= f.cost ? '' : 'disabled'}>${f.cost}<i class="coin"></i></button>`}</div>`; }).join('');
  } else if (panelOpen === 'book') {
    title = 'Recipe book';
    const found = RECIPE_IDS.filter((id) => S.brewed[id]).length;
    html += `<p class="note">${found} of ${RECIPE_IDS.length} potions discovered · ${S.served} customers served · ${S.earned} coins earned</p><div class="grid">`;
    html += RECIPE_IDS.map((id) => { const r = RECIPES[id]; const seen = S.brewed[id] > 0; const known = S.known.includes(id);
      return `<div class="card-p ${seen ? '' : 'locked'}"><img src="${A.iconURL('potion', id)}" alt=""><b>${known || seen ? r.name : '???'}</b><small>${seen ? (r.kind === 'spell' ? r.desc : 'Sells for ' + r.price) + ' · brewed ' + S.brewed[id] : known ? 'Known, not brewed yet' : 'Recipe scroll on Market Street'}</small></div>`; }).join('') + '</div>';
  } else if (panelOpen === 'bag') {
    title = 'Satchel';
    html += `<p class="note">Ingredients ${carried()}/${capacity()}</p><div class="grid small">`;
    html += ITEM_IDS.map((id) => `<div class="card-p ${S.items[id] ? '' : 'dim'}" title="${ITEMS[id].where}"><img src="${A.iconURL('item', id)}" alt=""><b>${ITEMS[id].name}</b><small>${S.items[id]} · ${ITEMS[id].where}</small></div>`).join('') + '</div>';
    const pots = RECIPE_IDS.filter((id) => S.stock[id] > 0);
    html += '<h3>Potions</h3>' + (pots.length ? pots.map((id) => { const r = RECIPES[id];
      return `<div class="row"><img class="ic" src="${A.iconURL('potion', id)}" alt=""><div class="grow"><b>${r.name} ×${S.stock[id]}</b><small>${r.kind === 'spell' ? r.desc : 'Customers pay ' + priceOf(id)}</small></div>${r.kind === 'spell' ? `<button data-drink="${id}">Drink</button>` : ''}</div>`; }).join('') : '<p class="note">No potions yet. Brew some at the cauldron.</p>');
  }
  $('panel-title').textContent = title;
  body.innerHTML = html;
}
$('panel-body').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.brew) { if (startBrew(b.dataset.brew)) { closePanel(); toast('Brewing ' + RECIPES[b.dataset.brew].name + '…'); } }
  else if (b.dataset.buy) { const id = b.dataset.buy; const n = Number(b.dataset.n); const cost = ITEMS[id].price * n; if (S.coins >= cost) { const got = addItem(id, n); S.coins -= ITEMS[id].price * got; if (got) sfx.coin(); } }
  else if (b.dataset.scroll) { const id = b.dataset.scroll; const r = RECIPES[id]; if (S.coins >= r.scroll) { S.coins -= r.scroll; S.known.push(id); sfx.magic(); toast('Learned ' + r.name + '!'); } }
  else if (b.dataset.up) { const id = b.dataset.up; const next = UPGRADES[id].levels[S.up[id]]; if (next && S.coins >= next.cost) { S.coins -= next.cost; S.up[id]++; sfx.magic(); toast(UPGRADES[id].name + ' upgraded!'); if (id === 'lantern') toast('The forest gate swings open. Mind the fireflies.'); } }
  else if (b.dataset.fam) { const id = b.dataset.fam; const f = FAMILIARS[id]; if (S.coins >= f.cost && !hasFam(id)) { S.coins -= f.cost; S.fam.push(id); sfx.magic(); toast(f.name + ' the ' + f.kind + ' joins the shop!'); } }
  else if (b.dataset.drink) drink(b.dataset.drink);
  save(); refreshPanel();
});
$('panel-close').addEventListener('click', closePanel);
$('panel').addEventListener('click', (e) => { if (e.target.id === 'panel') closePanel(); });
$('btn-bag').addEventListener('click', () => (panelOpen === 'bag' ? closePanel() : openPanel('bag')));
$('btn-book').addEventListener('click', () => (panelOpen === 'book' ? closePanel() : openPanel('book')));
$('btn-act').addEventListener('click', () => { if (focus) focus.act(); });

// ------------------------------------------------------------------ input
window.addEventListener('keydown', (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'Escape' && panelOpen) { closePanel(); return; }
  if ((k === 'e' || k === ' ' || k === 'Enter') && !panelOpen) { if (focus) focus.act(); e.preventDefault(); return; }
  if (k === 'b') { panelOpen === 'bag' ? closePanel() : openPanel('bag'); return; }
  keys.add(k); if (k.startsWith('Arrow')) e.preventDefault();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
window.addEventListener('blur', () => keys.clear());
cv.addEventListener('pointerdown', (e) => {
  if (panelOpen) return;
  const wx = cam.x + e.clientX / zoom; const wy = cam.y + e.clientY / zoom;
  // a door's art or its label: walk through in one tap
  for (const d of SCENES[S.scene].doors) {
    const [rx, ry, rw, rh] = d.tap;
    if (wx >= rx && wx <= rx + rw && wy >= ry && wy <= ry + rh) { P.pending = null; P.door = d; P.doorPhase = 0; P.tx = d.sx; P.ty = d.sy; return; }
  }
  P.door = null;
  // a customer or their order bubble: same as the counter, for that customer
  if (S.scene === 'shop') {
    const c = S.customers.find((k) => k.state === 'wait' && (Math.hypot(k.x - wx, k.y - 48 - wy) < 18 || (Math.abs(k.x - wx) < 12 && wy < k.y + 2 && wy > k.y - 38)));
    if (c) {
      const counter = interactables().find((i) => i.key === 'counter');
      if (Math.hypot(counter.x - S.px, counter.y - S.py) <= counter.r) { serve(false, c); return; }
      P.pending = { x: counter.x, y: counter.y, then: () => serve(false, c) }; P.tx = counter.x + 40; P.ty = counter.y + 30; return;
    }
  }
  const its = interactables(); let hit = null; let best = 1e9;
  for (const it of its) { const d = Math.hypot(it.x - wx, it.y - 10 - wy); if (d < (it.hit || 34) && d < best) { best = d; hit = it; } }
  if (hit) {
    if (Math.hypot(hit.x - S.px, hit.y - S.py) <= hit.r) { hit.act(); return; }
    P.pending = { x: hit.x, y: hit.y }; P.tx = hit.x; P.ty = hit.y + 14;
  } else { P.pending = null; P.tx = wx; P.ty = wy; }
});

// ------------------------------------------------------------------ loop
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
setInterval(save, 5000);
resize();
$('place').textContent = SCENES[S.scene].name;
let last = performance.now(); let acc = 0;
function frame(now) {
  acc += Math.min(0.25, (now - last) / 1000); last = now;
  while (acc >= 1 / 60) { update(1 / 60); acc -= 1 / 60; }
  render(); hud(); measureSafeTop();
  if (panelOpen === 'brew' && S.cauldron) { const n = $('panel-body').querySelector('.note'); if (n) n.textContent = `Brewing ${RECIPES[S.cauldron.id].name}… ${Math.ceil(S.cauldron.end - S.time)}s. You can walk away, it keeps going.`; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// for testing from the console / Playwright
window.__apothecary = { get state() { return S; }, toScreen(x, y) { return { x: (x - cam.x) * zoom, y: (y - cam.y) * zoom }; }, get band() { return [safeTop, vh - SAFE_BOTTOM]; }, get hint() { return hint(); }, get marker() { return markerPoint(); }, reset() { S = freshState(); save(); location.reload(); }, give(id, n = 5) { S.items[id] += n; }, coins(n) { S.coins += n; }, go(scene, x, y) { S.scene = scene; S.px = x; S.py = y; $('place').textContent = SCENES[scene].name; } };
