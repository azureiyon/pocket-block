// Argentum's Apothecary: all drawing, in plain canvas. World units are pixels at zoom 1.
import { ITEMS, RECIPES } from './data.js';

const TAU = Math.PI * 2;

export function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function ell(c, x, y, rx, ry, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } }
function poly(c, pts, fill) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } }
function line(c, pts, col, w) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
export function shadow(c, x, y, rx, ry = rx * 0.32) { ell(c, x, y, rx, ry, 'rgba(40,24,40,.2)'); }
function flower6(c, x, y, r, petal, center, rot = 0) {
  c.fillStyle = petal;
  for (let k = 0; k < 6; k++) { const a = rot + k * TAU / 6; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.26, a, 0, TAU); c.fill(); }
  ell(c, x, y, r * 0.24, r * 0.24, center);
}
function glow(c, x, y, r, col, a = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalAlpha *= a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}

// ---------------------------------------------------------------- Argentum
const G = {
  skin: '#fbe9e2', hair: '#ece4dc', hairSh: '#cbbdb0', hairLn: '#8e7f74', eye: '#d9622b',
  horn: '#e0a83a', hornSh: '#a8701f', hornHi: '#f8d983', black: '#28282d', blackHi: '#3e3e46',
  cream: '#f1e9e2', creamSh: '#d6cbc2', gold: '#e3b04b', goldDk: '#b4802a', rust: '#9a4a22', amber: '#e7b45c',
  flower: '#e0642e', diamond: '#2b2b30',
};
function flower4(c, x, y, r, col) {
  c.fillStyle = col;
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.36, a, 0, TAU); c.fill(); }
  ell(c, x, y, r * 0.22, r * 0.22, '#ffd58a');
}
function diamondCharm(c, x, y, len, s, t, k) {
  const sw = Math.sin(t * 2.2 + k) * 0.8;
  line(c, [[x, y], [x + sw, y + len]], '#5a4a3a', 0.45);
  poly(c, [[x + sw, y + len], [x + sw + s * 0.6, y + len + s], [x + sw, y + len + s * 2.1], [x + sw - s * 0.6, y + len + s]], G.diamond);
}

function argentumTail(c, t, moving) {
  const sway = Math.sin(t * (moving ? 6.5 : 2)) * (moving ? 2.2 : 1.4);
  const tip = [-27 + sway * 0.4, -10 + sway];
  const draw = (w, col) => { c.beginPath(); c.moveTo(-2, -13); c.bezierCurveTo(-14, -11, -18, 0, -23, -2); c.quadraticCurveTo(-27, -4, tip[0], tip[1]); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); };
  draw(5.4, G.hairLn); draw(4, '#ece2da');
  // feathery fins along the tail, cream with gold
  for (const [x, y, r, a] of [[-11, -12, 4.2, -2.2], [-17, -6, 3.6, -2.6]]) {
    c.save(); c.translate(x, y); c.rotate(a); const g = c.createLinearGradient(0, 0, r * 2, 0); g.addColorStop(0, '#efe6de'); g.addColorStop(1, G.amber);
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r, -r * 0.9, r * 2.2, -r * 0.3); c.quadraticCurveTo(r * 1.4, r * 0.2, r * 1.8, r * 0.5); c.quadraticCurveTo(r, r * 0.5, 0, 0); c.fill(); c.restore();
  }
  poly(c, [[-15, -9.5], [-13.8, -8.2], [-15, -6.8], [-16.2, -8.2]], G.diamond);
  poly(c, [[-21.5, -1.8], [-20.6, -0.6], [-21.5, 0.6], [-22.4, -0.6]], G.diamond);
  flower4(c, -8, -12.6, 2.2, G.flower);
  // the gold fan at the tip
  c.save(); c.translate(tip[0], tip[1]); c.rotate(-0.9 + sway * 0.04);
  const g = c.createLinearGradient(0, 0, 0, -12); g.addColorStop(0, '#efe6de'); g.addColorStop(0.5, G.amber); g.addColorStop(1, '#c77a2c');
  c.fillStyle = g; c.beginPath(); c.moveTo(-1.5, 0); c.quadraticCurveTo(-8, -6, -6, -12); c.quadraticCurveTo(-3, -9, -1, -11.5); c.quadraticCurveTo(1, -8, 4, -11); c.quadraticCurveTo(5, -4, 1.5, 0); c.closePath(); c.fill();
  c.restore();
}

function horn(c, s, t) {
  // s = 1 for the near horn, -1 for the far one (mirrored, a little smaller)
  c.save(); c.scale(s, 1);
  const k = s > 0 ? 1 : 0.9;
  const path = () => { c.beginPath(); c.moveTo(4, -44); c.quadraticCurveTo(11.5 * k, -45, 11.5 * k, -50); c.quadraticCurveTo(11.5 * k, -54, 13 * k, -57 * k); };
  path(); c.strokeStyle = G.hornSh; c.lineWidth = 3.4; c.lineCap = 'round'; c.stroke();
  path(); c.strokeStyle = G.horn; c.lineWidth = 2.4; c.stroke();
  c.beginPath(); c.moveTo(6, -45); c.quadraticCurveTo(10.5 * k, -46, 10.8 * k, -50); c.strokeStyle = G.hornHi; c.lineWidth = 0.8; c.stroke();
  line(c, [[11.4 * k, -51], [8.6 * k, -53.5]], G.horn, 1.5);
  c.restore();
  diamondCharm(c, 11.6 * k * s, -48.5, 4, 1.3, t, s);
  flower4(c, 12.2 * k * s, -46.5, 1.8, G.flower);
}

export function drawArgentum(c, x, y, t, face = 1, moving = false, opts = {}) {
  const ph = t * 11;
  const step = moving ? Math.sin(ph) : 0;
  const bob = moving ? Math.abs(Math.sin(ph)) * 1.3 : Math.sin(t * 2.2) * 0.45;
  c.save(); c.translate(x, y);
  shadow(c, 0, 0, 12);
  if (opts.glow) glow(c, 0, -22, 34, opts.glow, 0.5);
  c.scale(face, 1);
  argentumTail(c, t, moving);
  c.translate(0, -bob);
  // long coattails, rust fading to gold, behind the legs
  const cape = c.createLinearGradient(0, -17, 0, -1); cape.addColorStop(0, G.rust); cape.addColorStop(1, G.amber);
  const flare = Math.sin(t * 2.5) * 0.6 + step * 0.8;
  poly(c, [[-7, -17], [7, -17], [11 + flare, -1.5], [-12 - flare, -1.5]], cape);
  // legs: black trousers into tall cream boots with gold trim
  for (const [lx, s] of [[-5, step], [1, -step]]) {
    const lift = Math.max(0, s) * 1.6;
    rr(c, lx, -13 - lift, 4, 6, 1.4); c.fillStyle = G.black; c.fill();
    rr(c, lx - 0.3, -8 - lift, 4.6, 7, 1.6); c.fillStyle = G.cream; c.fill();
    poly(c, [[lx + 4.3, -2.8 - lift], [lx + 6.4, -0.6 - lift], [lx - 0.3, -0.6 - lift], [lx - 0.3, -2.8 - lift]], G.cream);
    line(c, [[lx, -3.2 - lift], [lx + 2.2, -4.6 - lift], [lx + 4.3, -3.2 - lift]], G.gold, 0.8);
  }
  // back sleeve (cream, gold cross straps) with a gold claw
  c.save(); c.translate(-7, -23); c.rotate(0.1 - step * 0.18);
  rr(c, -2.6, 0, 4.6, 10, 2); c.fillStyle = G.creamSh; c.fill();
  line(c, [[-2.4, 4], [1.8, 6.5]], G.gold, 0.7); line(c, [[1.8, 4], [-2.4, 6.5]], G.gold, 0.7);
  ell(c, -0.3, 10.8, 1.5, 1.4, G.skin); poly(c, [[-1, 11.6], [0.4, 11.6], [-0.3, 13.6]], G.gold); c.restore();
  // torso: black top and corset, cream ruffle on one shoulder
  rr(c, -7, -25, 14, 13, 3); c.fillStyle = G.black; c.fill();
  rr(c, -7.4, -17, 14.8, 5.5, 1.5); c.fillStyle = '#1e1e22'; c.fill();
  rr(c, -1.6, -16, 3.2, 2.4, 0.6); c.strokeStyle = G.gold; c.lineWidth = 0.7; c.stroke();
  line(c, [[-6.5, -24.5], [5, -12.5]], G.gold, 1.1);
  for (const [rx, ry] of [[-6.4, -24], [-7.4, -21.6], [-6.8, -19.4]]) { c.beginPath(); c.ellipse(rx, ry, 3, 1.8, -0.4, 0, TAU); c.fillStyle = G.cream; c.fill(); c.strokeStyle = G.creamSh; c.lineWidth = 0.5; c.stroke(); }
  flower4(c, -4.6, -22, 1.4, G.flower);
  // front sleeve
  c.save(); c.translate(6.5, -23); c.rotate(-0.08 + step * 0.2);
  rr(c, -2.4, 0, 5, 10.5, 2); c.fillStyle = G.cream; c.fill();
  line(c, [[-2.2, 4.5], [2.4, 7]], G.gold, 0.8); line(c, [[2.4, 4.5], [-2.2, 7]], G.gold, 0.8);
  ell(c, 0.2, 11.3, 1.6, 1.5, G.skin); poly(c, [[-0.6, 12], [1, 12], [0.4, 14.4]], G.gold); poly(c, [[0.9, 11.6], [2, 11.4], [1.9, 13.6]], G.gold); c.restore();
  // high black collar with a gold brooch
  rr(c, -2, -29, 5, 5, 1.2); c.fillStyle = G.black; c.fill();
  ell(c, 0.6, -24.5, 1.5, 1.5, G.gold); ell(c, 0.6, -24.5, 0.8, 0.8, '#c2552a');
  diamondCharm(c, 0.6, -23, 1.6, 0.9, t, 3);
  // hair back mass and long locks
  ell(c, -0.5, -36.5, 12, 11, G.hair);
  poly(c, [[-11, -37], [-7.5, -37], [-6, -26], [-9.5, -27.5]], G.hair);
  line(c, [[-9.8, -33], [-8.6, -27.5]], G.hairSh, 0.7);
  // horns: far one first
  horn(c, -1, t);
  // face
  ell(c, 1.5, -33.5, 8.6, 8.4, G.skin);
  // the visible eye: half-lidded, amber, a little smug
  const blink = (t % 4.6) > 4.48;
  if (blink) line(c, [[-0.6, -32.4], [3, -32.2]], '#6b3a2a', 0.8);
  else {
    ell(c, 1.2, -32.3, 1.8, 1.9, '#fff7f0');
    ell(c, 1.5, -32, 1.3, 1.6, G.eye); ell(c, 1.6, -31.8, 0.55, 0.9, '#5a2414'); ell(c, 2.1, -32.6, 0.45, 0.45, '#ffffff');
    c.fillStyle = G.skin; c.fillRect(-1, -35, 4.6, 2.3);
    line(c, [[-0.8, -33.1], [1.4, -33.6], [3.6, -33]], '#6b3a2a', 0.8);
  }
  c.save(); c.globalAlpha = 0.35; ell(c, -1.2, -29.6, 1.7, 0.8, '#ff9f9f'); c.restore();
  c.beginPath(); c.moveTo(2.4, -29.2); c.quadraticCurveTo(4.2, -28.4, 5.6, -29.6); c.strokeStyle = '#7a4036'; c.lineWidth = 0.6; c.stroke();
  // fringe: a big swoop that hides the other eye
  c.fillStyle = G.hair; c.beginPath();
  c.moveTo(-9.5, -35.5); c.quadraticCurveTo(-7, -46, 2, -45.5); c.quadraticCurveTo(11.5, -45, 10.8, -34);
  c.quadraticCurveTo(10.4, -28.5, 8.6, -26.5); c.quadraticCurveTo(7.6, -30, 4.4, -34.6); c.quadraticCurveTo(3.4, -36, 1.6, -36.6);
  c.lineTo(0.2, -34.8); c.lineTo(-1.6, -37); c.lineTo(-3.6, -34.2); c.lineTo(-5.4, -37.4); c.closePath(); c.fill();
  c.strokeStyle = G.hairSh; c.lineWidth = 0.7;
  for (const p of [[[2, -44], [6, -38], [7.6, -31]], [[-2, -43.5], [-1, -39]], [[6, -44], [9, -37]]]) { c.beginPath(); p.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke(); }
  // wispy strands sticking out
  line(c, [[-9.5, -40], [-12.5, -42]], G.hair, 1.1); line(c, [[10.5, -40], [13, -41.5]], G.hair, 1); line(c, [[-10.5, -35], [-13, -34]], G.hair, 1);
  // near horn last, over the hair
  horn(c, 1, t);
  c.restore();
}

// ---------------------------------------------------------------- villagers
export const LOOKS = [
  { skin: '#f6d2bd', hair: '#8a4b2a', shirt: '#e98f8f', style: 'bun' },
  { skin: '#d9a47f', hair: '#2d2420', shirt: '#86b8e8', style: 'short' },
  { skin: '#fbe2d3', hair: '#e8c86a', shirt: '#9fd39a', style: 'long' },
  { skin: '#a8714f', hair: '#1f1a1a', shirt: '#f2c46f', style: 'puff' },
  { skin: '#f3c9b1', hair: '#c96b8f', shirt: '#b8a3ea', style: 'short', hat: '#6b8f5a' },
  { skin: '#eac0a0', hair: '#9aa1ad', shirt: '#d98b5f', style: 'bun', hat: '#7b4d8a' },
  { skin: '#c88f6b', hair: '#5a3a2a', shirt: '#7fcfc4', style: 'long' },
];

export function drawPerson(c, x, y, t, face, moving, look, opts = {}) {
  const ph = t * 10; const step = moving ? Math.sin(ph) : 0;
  const bob = moving ? Math.abs(Math.sin(ph)) * 1.1 : Math.sin(t * 2 + x) * 0.35;
  c.save(); c.translate(x, y); shadow(c, 0, 0, 9); c.scale(face, 1); c.translate(0, -bob);
  for (const [lx, s] of [[-4, step], [0.5, -step]]) { const lift = Math.max(0, s) * 1.4; rr(c, lx, -8 - lift, 3.5, 8, 1.4); c.fillStyle = '#4a3b47'; c.fill(); }
  rr(c, -7, -21, 14, 14, 4); c.fillStyle = look.shirt; c.fill();
  if (opts.apron) { rr(c, -4.5, -17, 9, 10, 2); c.fillStyle = opts.apron; c.fill(); }
  ell(c, -6.5 + step, -12.5, 1.8, 1.8, look.skin); ell(c, 6.5 - step, -12.5, 1.8, 1.8, look.skin);
  ell(c, 0.5, -28, 8, 7.8, look.skin);
  c.fillStyle = look.hair;
  if (look.style === 'long') { poly(c, [[-8, -30], [-6, -18], [-2, -22], [-4, -32]], look.hair); }
  c.beginPath(); c.ellipse(0, -31, 8.6, 6.4, 0, Math.PI, TAU); c.fill();
  poly(c, [[-8.5, -31], [-8, -26], [-5, -30]], look.hair);
  if (look.style === 'bun') ell(c, -3, -38, 3.6, 3.4, look.hair);
  if (look.style === 'puff') { ell(c, -4, -35, 5, 4.5, look.hair); ell(c, 3, -36, 5, 4.5, look.hair); }
  if (look.hat) { ell(c, 0, -33.5, 11, 2.6, look.hat); rr(c, -6, -42, 12, 9, 3); c.fillStyle = look.hat; c.fill(); }
  ell(c, 3.2, -27.5, 1, 1.4, '#2b2430'); ell(c, -1, -27.5, 0.9, 1.3, '#2b2430');
  c.save(); c.globalAlpha = 0.35; ell(c, 5.2, -25, 1.5, 0.8, '#ff8fa3'); c.restore();
  c.restore();
}

// ---------------------------------------------------------------- familiars
export function drawFamiliar(c, kind, x, y, t, face = 1) {
  c.save(); c.translate(x, y);
  if (kind === 'frog') {
    const hop = Math.max(0, Math.sin(t * 3)) ** 8 * 3;
    shadow(c, 0, 0, 7); c.translate(0, -hop); c.scale(face, 1);
    ell(c, 0, -5, 7.5, 5.5, '#5cc49a'); ell(c, 0, -3.5, 5, 3, '#d9f5c9');
    ell(c, -3.4, -10, 2.8, 2.8, '#5cc49a'); ell(c, 3.4, -10, 2.8, 2.8, '#5cc49a');
    ell(c, -3.2, -10.2, 1.5, 1.6, '#1f2a2a'); ell(c, 3.6, -10.2, 1.5, 1.6, '#1f2a2a');
    ell(c, -2.8, -10.8, 0.5, 0.5, '#fff'); ell(c, 4, -10.8, 0.5, 0.5, '#fff');
    poly(c, [[-2.4, -6], [0, -5], [-2.4, -4]], '#7c5cc8'); poly(c, [[2.4, -6], [0, -5], [2.4, -4]], '#7c5cc8'); ell(c, 0, -5, 0.8, 0.8, '#5a3ea8');
  } else if (kind === 'moth') {
    const flap = Math.sin(t * 16) * 0.35; const hover = Math.sin(t * 2.4) * 2;
    shadow(c, 0, 0, 5); c.translate(0, -14 + hover);
    glow(c, 0, 0, 16, 'rgba(255,240,190,.7)', 0.6 + Math.sin(t * 3) * 0.2);
    for (const s of [-1, 1]) {
      c.save(); c.scale(s, 1); c.rotate(flap);
      c.beginPath(); c.ellipse(5.5, -2.5, 6, 4.4, -0.4, 0, TAU); c.fillStyle = '#d8c6ff'; c.fill();
      c.beginPath(); c.ellipse(4.5, 3, 4, 3, 0.5, 0, TAU); c.fillStyle = '#c3b0f5'; c.fill();
      ell(c, 6.2, -3, 1.5, 1.5, '#fff6d6'); c.restore();
    }
    ell(c, 0, 0, 3, 5, '#fff3dc'); ell(c, 0, -4, 3.4, 3, '#fffaf0');
    ell(c, -1.2, -4.2, 0.6, 0.7, '#2b2430'); ell(c, 1.2, -4.2, 0.6, 0.7, '#2b2430');
    line(c, [[-1, -6.5], [-3, -10], [-4.5, -10.5]], '#e8d6a8', 0.7); line(c, [[1, -6.5], [3, -10], [4.5, -10.5]], '#e8d6a8', 0.7);
  } else if (kind === 'owl') {
    const tilt = Math.sin(t * 1.3) * 0.12;
    shadow(c, 0, 0, 7); c.rotate(tilt);
    ell(c, 0, -8, 7, 8, '#9b6a48'); ell(c, 0, -6, 4.5, 5, '#e9d3b4');
    ell(c, -2.8, -11, 3, 3, '#fff6e8'); ell(c, 2.8, -11, 3, 3, '#fff6e8');
    const blink = (t % 5) > 4.85;
    if (!blink) { ell(c, -2.8, -11, 1.5, 1.6, '#2b2020'); ell(c, 2.8, -11, 1.5, 1.6, '#2b2020'); }
    c.beginPath(); c.arc(-2.8, -11, 3.1, 0, TAU); c.moveTo(5.9, -11); c.arc(2.8, -11, 3.1, 0, TAU); c.strokeStyle = '#c9a24a'; c.lineWidth = 0.7; c.stroke();
    poly(c, [[-1, -8.6], [1, -8.6], [0, -6.8]], '#f0a63a');
    poly(c, [[-6.5, -15], [-4, -14], [-6, -12]], '#7a5038'); poly(c, [[6.5, -15], [4, -14], [6, -12]], '#7a5038');
    rr(c, 2.5, -6, 6, 5, 1.5); c.fillStyle = '#c0634d'; c.fill(); line(c, [[3, -6], [-4, -14]], '#7a3e30', 0.7);
  } else if (kind === 'salamander') {
    c.scale(face, 1); shadow(c, 0, 0, 8);
    const w = Math.sin(t * 4) * 1.5;
    c.beginPath(); c.moveTo(-6, -3); c.quadraticCurveTo(-12, -2 + w, -13, -8 + w); c.strokeStyle = '#f07a4a'; c.lineWidth = 3; c.lineCap = 'round'; c.stroke();
    glow(c, -13, -9 + w, 8, 'rgba(255,180,80,.9)', 0.7);
    flame(c, -13, -8 + w, 3.5, t);
    ell(c, 0, -4, 7, 3.6, '#f07a4a'); ell(c, 6, -6, 4, 3.4, '#f58a58');
    ell(c, 0, -3, 5, 1.8, '#ffd0a0');
    ell(c, 7.4, -7, 0.9, 1, '#2b1a1a'); ell(c, 7.8, -7.4, 0.3, 0.3, '#fff');
    for (const lx of [-4, 3]) { c.fillStyle = '#d8603a'; c.fillRect(lx, -1.5, 2, 1.8); }
    c.save(); c.globalAlpha = 0.5; ell(c, 8.5, -4.8, 1.2, 0.6, '#ff6f8a'); c.restore();
  }
  c.restore();
}

export function flame(c, x, y, s, t) {
  for (const [col, k] of [['#ff7a3a', 1], ['#ffc45a', 0.65], ['#fff2b0', 0.35]]) {
    const f = Math.sin(t * 13 + k * 5) * 0.15;
    c.beginPath(); c.moveTo(x - s * k, y); c.quadraticCurveTo(x - s * k * 0.9, y - s * 1.6 * k, x + f * s, y - s * 2.6 * k);
    c.quadraticCurveTo(x + s * k * 0.9, y - s * 1.6 * k, x + s * k, y); c.quadraticCurveTo(x, y + s * 0.5 * k, x - s * k, y);
    c.fillStyle = col; c.fill();
  }
}

// ---------------------------------------------------------------- icons
const BOTTLES = [
  (c) => { ell(c, 0, 3, 7, 7); },                                                   // round flask
  (c) => { rr(c, -4.5, -5, 9, 14, 3); },                                           // tall vial
  (c) => { poly(c, [[-3, -4], [3, -4], [8, 9], [-8, 9]]); },                        // conical
  (c) => { c.beginPath(); c.moveTo(0, 10); c.bezierCurveTo(-11, 2, -6, -6, 0, -1.5); c.bezierCurveTo(6, -6, 11, 2, 0, 10); }, // heart
  (c) => { rr(c, -6.5, -3, 13, 12, 5); },                                          // squat jar
  (c) => { c.beginPath(); c.ellipse(0, 3, 5.5, 7.5, 0, 0, TAU); },                  // egg
  (c) => { poly(c, [[0, -5], [7, 2], [0, 10], [-7, 2]]); },                         // diamond
  (c) => { c.beginPath(); c.arc(0, 4, 6.5, 0, TAU); c.moveTo(4, -2); },             // orb
  (c) => { poly(c, [[-4, -5], [4, -5], [6, 0], [4, 10], [-4, 10], [-6, 0]]); },     // hexagon
  (c) => { const p = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * TAU / 10; const r = k % 2 ? 4.5 : 8.5; p.push([Math.cos(a) * r, 2.5 + Math.sin(a) * r]); } poly(c, p); }, // star
];

export function drawPotion(c, id, x, y, s = 1) {
  const r = RECIPES[id];
  c.save(); c.translate(x, y); c.scale(s, s);
  // neck and cork
  rr(c, -2.4, -9, 4.8, 6, 1); c.fillStyle = 'rgba(230,240,255,.9)'; c.fill();
  rr(c, -2.8, -11.5, 5.6, 3.4, 1); c.fillStyle = '#b07a4f'; c.fill();
  BOTTLES[r.shape](c); c.fillStyle = 'rgba(235,245,255,.92)'; c.fill(); c.strokeStyle = '#4a3b5e'; c.lineWidth = 1.1; c.stroke();
  c.save(); BOTTLES[r.shape](c); c.clip();
  c.fillStyle = r.color; c.fillRect(-12, 1, 24, 14);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-12, 1, 24, 1.6);
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-2.8, -0.5, 1.1, 2.4, 0.3, 0, TAU); c.fill();
  if (r.kind === 'spell') { c.fillStyle = '#fff'; star4(c, 5.5, -6, 2.6); }
  c.restore();
}
function star4(c, x, y, r) { c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 - Math.PI / 2; const d = k % 2 ? r * 0.35 : r; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath(); c.fill(); }

export function drawItem(c, id, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const col = ITEMS[id].color;
  if (id === 'mint') {
    for (const [a, d] of [[-0.6, 1], [0.6, 1], [0, 1.2]]) { c.save(); c.rotate(a); c.beginPath(); c.ellipse(0, -5 * d, 3.6, 6 * d, 0, 0, TAU); c.fillStyle = col; c.fill(); line(c, [[0, 0], [0, -9 * d]], '#4d9a5a', 0.8); c.restore(); }
  } else if (id === 'glowcap') {
    glow(c, 0, -2, 11, 'rgba(255,220,120,.8)', 0.6);
    rr(c, -2, -1, 4, 8, 1.5); c.fillStyle = '#fff0d6'; c.fill();
    c.beginPath(); c.ellipse(0, -2, 7.5, 5, 0, Math.PI, TAU); c.fillStyle = col; c.fill();
    ell(c, -3, -4.4, 1.2, 0.9, '#fff7d6'); ell(c, 2.5, -5, 1, 0.8, '#fff7d6');
  } else if (id === 'statice') {
    line(c, [[0, 8], [0, -2]], '#6fa35f', 1.2); line(c, [[0, 3], [-4, -3]], '#6fa35f', 1); line(c, [[0, 2], [4, -4]], '#6fa35f', 1);
    for (const [px, py] of [[-4, -4], [4, -5], [0, -3], [-2, -7], [2, -8]]) { ell(c, px, py, 2.6, 2.4, col); ell(c, px, py, 1, 1, '#f3edff'); }
  } else if (id === 'dew') {
    c.beginPath(); c.moveTo(0, -8); c.bezierCurveTo(6, -1, 6, 7, 0, 7); c.bezierCurveTo(-6, 7, -6, -1, 0, -8); c.fillStyle = col; c.fill();
    ell(c, -2, 1, 1.3, 2.2, 'rgba(255,255,255,.8)');
  } else if (id === 'ixia') {
    line(c, [[0, 8], [0, 0]], '#3f8a6a', 1.2);
    flower6(c, 0, -2, 7.5, col, '#1d4a50', 0.25);
  } else if (id === 'honey') {
    for (const [hx, hy] of [[-3.4, -2], [3.4, -2], [0, 3.8]]) { const p = []; for (let k = 0; k < 6; k++) p.push([hx + Math.cos(k * TAU / 6) * 3.8, hy + Math.sin(k * TAU / 6) * 3.8]); poly(c, p, col); c.strokeStyle = '#b77a1f'; c.lineWidth = 0.8; c.stroke(); }
    ell(c, 1, 8, 1.4, 2, '#f3b545');
  } else if (id === 'salt') {
    glow(c, 0, 0, 10, 'rgba(255,140,90,.7)', 0.5);
    poly(c, [[0, -8], [5, -1], [2, 7], [-3, 7], [-5, -1]], col); poly(c, [[0, -8], [5, -1], [0, 0]], '#ffb196'); poly(c, [[-5, -1], [0, 0], [-3, 7]], '#e0583a');
  } else if (id === 'stardust') {
    glow(c, 0, 0, 11, 'rgba(210,200,255,.9)', 0.7);
    c.fillStyle = col; star4(c, -2, 1, 6); c.fillStyle = '#fff'; star4(c, 4, -4, 3.4); star4(c, 3.5, 5, 2.2);
  }
  c.restore();
}

/** A small offscreen-rendered icon as a data URL, for the DOM panels. */
const iconCache = new Map();
export function iconURL(kind, id, px = 44) {
  const key = kind + id + px;
  if (iconCache.has(key)) return iconCache.get(key);
  const cv = document.createElement('canvas'); cv.width = cv.height = px * 2; const c = cv.getContext('2d');
  c.scale(px * 2 / 24, px * 2 / 24);
  if (kind === 'item') drawItem(c, id, 12, 13, 1);
  else if (kind === 'potion') drawPotion(c, id, 12, 12.5, 0.92);
  else if (kind === 'fam') drawFamiliar(c, FAM_KIND[id] || id, 12, 21, 1.2);
  else if (kind === 'hero') { c.translate(12, 23); c.scale(0.36, 0.36); drawArgentum(c, 0, 26, 0.3, 1, false); }
  const url = cv.toDataURL(); iconCache.set(key, url); return url;
}
const FAM_KIND = { pip: 'frog', lumen: 'moth', tuft: 'owl', cinder: 'salamander' };

// ---------------------------------------------------------------- props
export function drawCauldron(c, x, y, t, brewing, liquid) {
  c.save(); c.translate(x, y);
  shadow(c, 0, 4, 24, 7);
  glow(c, 0, 0, 40, 'rgba(255,150,70,.55)', 0.6 + Math.sin(t * 9) * 0.1);
  for (const lx of [-13, 13]) { c.fillStyle = '#2a2430'; c.fillRect(lx - 2, -6, 4, 9); }
  c.save(); c.translate(0, 2); for (let k = -1; k <= 1; k++) flame(c, k * 6, 0, 3.6 + (k ? 0 : 1), t + k); c.restore();
  ell(c, 0, -16, 21, 18, '#2c2734'); ell(c, -6, -22, 9, 7, 'rgba(255,255,255,.06)');
  ell(c, 0, -29, 19, 6, '#3d3646'); ell(c, 0, -29, 16, 4.4, liquid);
  if (brewing) {
    for (let k = 0; k < 4; k++) { const u = (t * 0.8 + k * 0.25) % 1; ell(c, -9 + k * 6, -29 - u * 2, 1.6 + u * 1.4, 1.2 + u, 'rgba(255,255,255,' + (0.6 - u * 0.5) + ')'); }
    for (let k = 0; k < 3; k++) { const u = (t * 0.35 + k / 3) % 1; c.save(); c.globalAlpha = (1 - u) * 0.45; ell(c, Math.sin(u * 6 + k) * 6, -36 - u * 30, 5 + u * 6, 4 + u * 5, liquid); c.restore(); }
  }
  c.restore();
}

export function drawCounter(c, x, y, w, t) {
  c.save(); c.translate(x, y);
  shadow(c, w / 2, 26, w * 0.55, 6);
  rr(c, 0, 0, w, 26, 4); c.fillStyle = '#8a5a3c'; c.fill();
  for (let k = 1; k < 5; k++) { c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect((w / 5) * k, 8, 2, 18); }
  rr(c, -3, -6, w + 6, 10, 3); c.fillStyle = '#c99566'; c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, -5, w, 2);
  // bell, ledger, plant
  ell(c, 18, -6, 6, 1.6, '#8a6b2a'); c.beginPath(); c.arc(18, -7, 5, Math.PI, TAU); c.fillStyle = '#e8c45a'; c.fill(); ell(c, 18, -12.5, 1.2, 1.2, '#e8c45a');
  rr(c, w - 44, -10, 18, 6, 1); c.fillStyle = '#5a6fb0'; c.fill(); c.fillStyle = '#f4ead8'; c.fillRect(w - 43, -10, 16, 2);
  rr(c, w - 18, -12, 9, 8, 2); c.fillStyle = '#c0634d'; c.fill();
  for (const a of [-0.6, 0, 0.6]) { c.save(); c.translate(w - 13.5, -12); c.rotate(a); ell(c, 0, -4, 2, 4.5, '#6fbf73'); c.restore(); }
  c.restore();
}

export function drawLectern(c, x, y, t) {
  c.save(); c.translate(x, y); shadow(c, 0, 2, 13, 4);
  c.fillStyle = '#7a4f35'; c.fillRect(-3, -16, 6, 18); rr(c, -9, 0, 18, 4, 2); c.fill();
  poly(c, [[-15, -22], [15, -22], [12, -14], [-12, -14]], '#8f5e3f');
  poly(c, [[-13, -26], [0, -22], [0, -15], [-11, -18]], '#f6eedb'); poly(c, [[13, -26], [0, -22], [0, -15], [11, -18]], '#fff8e8');
  line(c, [[-10, -22], [-3, -20]], '#c9b8a0', 0.6); line(c, [[-10, -20], [-3, -18]], '#c9b8a0', 0.6); line(c, [[3, -20], [10, -22]], '#c9b8a0', 0.6);
  glow(c, 0, -22, 18, 'rgba(120,240,220,.6)', 0.35 + Math.sin(t * 2) * 0.15);
  c.restore();
}

export function drawWorkbench(c, x, y, t) {
  c.save(); c.translate(x, y); shadow(c, 0, 4, 32, 6);
  c.fillStyle = '#6e4a33'; c.fillRect(-26, -6, 4, 10); c.fillRect(22, -6, 4, 10);
  rr(c, -30, -14, 60, 10, 3); c.fillStyle = '#a8764f'; c.fill(); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(-28, -13, 56, 2);
  // tools: a hammer, a jar of nails, a rolled blueprint
  c.save(); c.translate(-14, -18); c.rotate(-0.4); c.fillStyle = '#7a5038'; c.fillRect(-1, -2, 2, 10); c.fillStyle = '#8b93a3'; c.fillRect(-4, -4, 8, 3.5); c.restore();
  rr(c, 4, -24, 8, 10, 2); c.fillStyle = 'rgba(200,230,255,.7)'; c.fill();
  rr(c, 14, -20, 12, 5, 2.5); c.fillStyle = '#8fb8e8'; c.fill(); ell(c, 14, -17.5, 1.5, 2.5, '#6c94c8');
  c.restore();
}

export function drawRuneCircle(c, x, y, t, r = 30) {
  c.save(); c.translate(x, y); c.scale(1, 0.5);
  const a = 0.55 + Math.sin(t * 2) * 0.2;
  glow(c, 0, 0, r * 1.4, 'rgba(95,211,194,.5)', a);
  c.strokeStyle = 'rgba(95,211,194,' + (0.6 + a * 0.4) + ')'; c.lineWidth = 2;
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.lineWidth = 1; c.beginPath(); c.arc(0, 0, r * 0.72, 0, TAU); c.stroke();
  c.rotate(t * 0.3);
  for (let k = 0; k < 6; k++) { const ang = k * TAU / 6; c.save(); c.rotate(ang); c.translate(r * 0.86, 0); c.fillStyle = 'rgba(200,255,245,.9)'; c.fillRect(-1, -3, 2, 6); c.fillRect(-3, -1, 6, 2); c.restore(); }
  c.beginPath(); for (let k = 0; k <= 6; k++) { const ang = k * 2 * TAU / 6; c.lineTo(Math.cos(ang) * r * 0.72, Math.sin(ang) * r * 0.72); } c.stroke();
  c.restore();
}

export function drawStall(c, x, y, w, stripe, goods, t) {
  c.save(); c.translate(x, y); shadow(c, 0, 4, w * 0.6, 6);
  c.fillStyle = '#6e4a33'; c.fillRect(-w / 2 + 2, -66, 4, 70); c.fillRect(w / 2 - 6, -66, 4, 70);
  rr(c, -w / 2, -12, w, 16, 3); c.fillStyle = '#a8764f'; c.fill();
  rr(c, -w / 2 - 2, -16, w + 4, 6, 2); c.fillStyle = '#c99566'; c.fill();
  // goods on the table
  goods.forEach((id, i) => drawItem(c, id, -w / 2 + 14 + i * ((w - 28) / Math.max(1, goods.length - 1)), -20, 0.9));
  // striped awning with a scalloped edge
  const n = 6; const sw = (w + 12) / n;
  for (let k = 0; k < n; k++) { c.fillStyle = k % 2 ? '#fff6ea' : stripe; c.fillRect(-w / 2 - 6 + k * sw, -82, sw, 16); c.beginPath(); c.arc(-w / 2 - 6 + k * sw + sw / 2, -66, sw / 2, 0, Math.PI); c.fill(); }
  c.restore();
}

export function drawLamp(c, x, y, t) {
  c.save(); c.translate(x, y); shadow(c, 0, 1, 6);
  c.fillStyle = '#3b3446'; c.fillRect(-1.5, -44, 3, 44); rr(c, -4, -2, 8, 3, 1); c.fill();
  glow(c, 0, -48, 30, 'rgba(255,210,130,.75)', 0.6 + Math.sin(t * 3 + x) * 0.08);
  rr(c, -5, -54, 10, 10, 2); c.fillStyle = '#ffe2a0'; c.fill(); c.strokeStyle = '#3b3446'; c.lineWidth = 1.5; c.stroke();
  poly(c, [[-7, -54], [0, -60], [7, -54]], '#3b3446');
  c.restore();
}

export function drawTree(c, x, y, t, dark) {
  c.save(); c.translate(x, y); shadow(c, 0, 0, 20, 6);
  c.fillStyle = '#6b4632'; c.fillRect(-4, -20, 8, 20);
  const g = dark ? ['#2f5a4c', '#3c6e5a', '#4f8a6c'] : ['#4f8a5a', '#67a865', '#86c37a'];
  const sway = Math.sin(t * 0.9 + x * 0.1) * 1.2;
  ell(c, sway, -36, 22, 18, g[0]); ell(c, -8 + sway, -44, 14, 12, g[1]); ell(c, 9 + sway, -42, 13, 11, g[1]); ell(c, 1 + sway, -52, 12, 10, g[2]);
  c.restore();
}

export function drawPlant(c, item, x, y, t, ready, grow) {
  c.save(); c.translate(x, y);
  ell(c, 0, 1, 11, 4, '#7a4a30');
  if (!ready) {
    const s = 0.4 + grow * 0.5;
    for (const a of [-0.5, 0.5]) { c.save(); c.rotate(a); ell(c, 0, -4 * s, 2 * s, 4 * s, '#7fbf6a'); c.restore(); }
    c.restore(); return;
  }
  const bob = Math.sin(t * 2 + x) * 0.6;
  if (item === 'mint') { for (const [a, d] of [[-0.8, 1], [-0.3, 1.2], [0.3, 1.15], [0.8, 1]]) { c.save(); c.rotate(a + bob * 0.03); c.beginPath(); c.ellipse(0, -7 * d, 4, 7 * d, 0, 0, TAU); c.fillStyle = '#6cc47f'; c.fill(); line(c, [[0, 0], [0, -12 * d]], '#3f8f52', 0.8); c.restore(); } }
  else if (item === 'glowcap') { drawItem(c, 'glowcap', -5, -6 + bob, 0.9); drawItem(c, 'glowcap', 5, -4, 0.7); }
  else if (item === 'statice') { drawItem(c, 'statice', -4, -7 + bob, 1); drawItem(c, 'statice', 5, -6, 0.85); }
  else if (item === 'ixia') { glow(c, 0, -8, 16, 'rgba(95,224,200,.7)', 0.5 + Math.sin(t * 2 + x) * 0.2); drawItem(c, 'ixia', -4, -8 + bob, 1); drawItem(c, 'ixia', 5, -6, 0.8); }
  // a little sparkle so ready plants read at a glance
  const s = (t * 0.7 + x * 0.013) % 1;
  if (s < 0.25) { c.fillStyle = 'rgba(255,255,255,' + (1 - s * 4) + ')'; star4(c, 8, -14, 2.5 * (1 - s * 2)); }
  c.restore();
}

export function drawDewSpot(c, x, y, t, ready) {
  if (!ready) return;
  const u = (t * 0.9 + x * 0.01) % 1;
  c.save(); c.translate(x, y);
  c.strokeStyle = 'rgba(255,255,255,' + (0.7 - u * 0.6) + ')'; c.lineWidth = 1;
  c.beginPath(); c.ellipse(0, 0, 4 + u * 10, (4 + u * 10) * 0.4, 0, 0, TAU); c.stroke();
  drawItem(c, 'dew', 0, -6 + Math.sin(t * 3) * 1.5, 0.7);
  c.restore();
}

export function drawShelfStock(c, x, y, w, stock, t) {
  // potions currently in stock, lined up on the wall shelf
  const ids = Object.keys(stock).filter((id) => stock[id] > 0);
  let k = 0;
  for (const id of ids) for (let n = 0; n < Math.min(stock[id], 3); n++) { if (k >= Math.floor(w / 11)) return; drawPotion(c, id, x + 6 + k * 11, y, 0.55); k++; }
}

// ---------------------------------------------------------------- backgrounds
function noise(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function paintShop(c, W, H) {
  const rnd = noise(7);
  c.fillStyle = '#c38f5d'; c.fillRect(0, 0, W, H);
  for (let y = 60; y < H; y += 16) { c.fillStyle = 'rgba(90,50,25,.18)'; c.fillRect(0, y, W, 1.5); for (let x = (y / 16 % 2) * 40; x < W; x += 80) c.fillRect(x, y, 1.5, 16); }
  for (let k = 0; k < 80; k++) { c.fillStyle = 'rgba(255,230,200,.06)'; c.fillRect(rnd() * W, 60 + rnd() * H, 18, 1); }
  // back wall: plum plaster, wainscot, shelves
  c.fillStyle = '#6d4a73'; c.fillRect(0, 0, W, 60);
  c.fillStyle = '#5a3c60'; c.fillRect(0, 44, W, 16); c.fillStyle = '#4b3150'; c.fillRect(0, 58, W, 3);
  for (let x = 8; x < W; x += 28) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x, 44, 2, 14); }
  // windows with moonlit blue
  for (const wx of [36, W - 96]) {
    rr(c, wx, 8, 60, 30, 4); c.fillStyle = '#2f3f72'; c.fill(); c.fillStyle = '#7a8fd0'; c.fillRect(wx + 4, 12, 52, 22);
    c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(wx + 44, 19, 4, 0, TAU); c.fill(); c.fillStyle = '#7a8fd0'; c.beginPath(); c.arc(wx + 46, 18, 3.4, 0, TAU); c.fill();
    c.fillStyle = '#4b3150'; c.fillRect(wx + 29, 8, 2, 30); c.fillRect(wx, 22, 60, 2);
  }
  // back door frame
  rr(c, W / 2 - 30, 4, 60, 58, 6); c.fillStyle = '#3b2638'; c.fill(); rr(c, W / 2 - 25, 9, 50, 52, 4); c.fillStyle = '#7fcf8a'; c.fill();
  c.fillStyle = '#5fae6c'; for (let k = 0; k < 6; k++) ell(c, W / 2 - 20 + k * 8, 50 + (k % 2) * 4, 7, 6);
  // rug
  rr(c, W / 2 - 70, 200, 140, 90, 18); c.fillStyle = '#3f8f8a'; c.fill(); rr(c, W / 2 - 62, 208, 124, 74, 14); c.strokeStyle = '#f2e0b8'; c.lineWidth = 2; c.stroke();
  rr(c, W / 2 - 50, 220, 100, 50, 10); c.strokeStyle = 'rgba(242,224,184,.6)'; c.lineWidth = 1; c.stroke();
  // front door mat
  rr(c, W / 2 - 30, H - 26, 60, 18, 4); c.fillStyle = '#b5603e'; c.fill();
  // walls
  c.fillStyle = '#4b3150'; c.fillRect(0, 0, 10, H); c.fillRect(W - 10, 0, 10, H);
  c.fillRect(0, H - 10, W / 2 - 32, 10); c.fillRect(W / 2 + 32, H - 10, W / 2 - 32, 10);
  // hanging herbs from a beam
  c.fillStyle = '#5a3c2a'; c.fillRect(0, 62, W, 4);
  for (let x = 30; x < W; x += 46) { if (Math.abs(x - W / 2) < 40) continue; line(c, [[x, 66], [x, 74]], '#8a6a4a', 0.8); for (const a of [-0.5, 0, 0.5]) { c.save(); c.translate(x, 74); c.rotate(a); ell(c, 0, 5, 2.4, 6, x % 3 ? '#7fae6a' : '#b79cf0'); c.restore(); } }
}

export function paintStreet(c, W, H) {
  const rnd = noise(11);
  c.fillStyle = '#b8b0a4'; c.fillRect(0, 0, W, H);
  for (let y = 96; y < H; y += 12) for (let x = (y / 12 % 2) * 9; x < W; x += 18) { rr(c, x + 1, y + 1, 15 + rnd() * 2, 9, 3.5); c.fillStyle = rnd() < 0.5 ? '#c7c0b4' : '#aaa296'; c.fill(); }
  // building facades
  const cols = ['#f2dcc0', '#cfe3c8', '#f0c9c9', '#d6d0ef', '#f4e6b8'];
  const spans = []; const left = W / 2 - 64; let x = 0; let k = 0;
  while (x < left) { const w = Math.min(96 + (k % 3) * 16, left - x); spans.push([x, w, k++]); x += w; }
  spans.push([left, 128, -1]); x = W / 2 + 64;
  while (x < W) { const w = 96 + (k % 3) * 16; spans.push([x, w, k++]); x += w; }
  for (const [fx, fw, kk] of spans) {
    const ours = kk < 0;
    c.fillStyle = ours ? '#2a2a30' : cols[kk % cols.length]; c.fillRect(fx, 0, fw, 96);
    poly(c, [[fx - 2, 18], [fx + fw / 2, -10], [fx + fw + 2, 18]], ours ? '#e3b04b' : ['#c0634d', '#6a8fb0', '#8a6b9a'][kk % 3]);
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(fx, 88, fw, 8); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(fx, 0, 1.5, 96);
    if (!ours && fw >= 70) for (const wx of [fx + 14, fx + fw - 38]) { rr(c, wx, 34, 24, 22, 3); c.fillStyle = '#ffe9b0'; c.fill(); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(wx + 11, 34, 2, 22); ell(c, wx + 12, 60, 14, 4, '#7fb06a'); for (let f = 0; f < 4; f++) ell(c, wx + 2 + f * 7, 58, 2.2, 2.2, ['#ff9fb2', '#fff', '#ffd36b', '#b79cf0'][f]); }
    if (!ours && fw >= 70) { rr(c, fx + fw / 2 - 11, 54, 22, 42, 5); c.fillStyle = 'rgba(80,50,40,.55)'; c.fill(); }
    if (ours) {
      rr(c, fx + 12, 30, 34, 30, 4); c.fillStyle = '#ffe2a0'; c.fill(); rr(c, fx + fw - 46, 30, 34, 30, 4); c.fill();
      for (let p = 0; p < 3; p++) drawPotion(c, ['mending', 'glow', 'jade'][p], fx + 20 + p * 9, 52, 0.45);
      rr(c, fx + fw / 2 - 48, 8, 96, 17, 5); c.fillStyle = '#1e1e22'; c.fill(); c.strokeStyle = '#e3b04b'; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = '#f8d983'; c.font = 'bold 7px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText("ARGENTUM'S APOTHECARY", fx + fw / 2, 17);
      rr(c, fx + fw / 2 - 18, 40, 36, 56, 6); c.fillStyle = '#5a3c60'; c.fill(); rr(c, fx + fw / 2 - 14, 44, 28, 52, 4); c.fillStyle = '#7a5280'; c.fill();
      ell(c, fx + fw / 2 + 8, 72, 1.6, 1.6, '#f3c86a');
    }
  }
  // gutter line
  c.fillStyle = '#8d867a'; c.fillRect(0, 96, W, 3);
}

export function paintGarden(c, W, H, gateY) {
  const rnd = noise(5);
  c.fillStyle = '#8cc46c'; c.fillRect(0, gateY, W, H - gateY);
  c.fillStyle = '#3e6b52'; c.fillRect(0, 0, W, gateY);
  for (let k = 0; k < 500; k++) { const x = rnd() * W; const y = rnd() * H; const f = y < gateY; c.fillStyle = f ? 'rgba(120,190,150,.25)' : 'rgba(60,120,50,.28)'; c.fillRect(x, y, 1.5, 4); c.fillRect(x + 2, y + 1, 1.5, 3); }
  for (let k = 0; k < 40; k++) { const x = rnd() * W; const y = gateY + 20 + rnd() * (H - gateY - 40); ell(c, x, y, 1.6, 1.6, ['#fff', '#ffd36b', '#ff9fb2'][k % 3]); }
  // path from the back door up to the gate
  c.fillStyle = '#d8c39a'; c.beginPath(); c.moveTo(W / 2 - 26, H); c.bezierCurveTo(W / 2 - 40, H - 140, W / 2 + 30, gateY + 140, W / 2 - 22, gateY); c.lineTo(W / 2 + 22, gateY); c.bezierCurveTo(W / 2 + 70, gateY + 140, W / 2, H - 140, W / 2 + 26, H); c.fill();
  // shop back wall at the bottom
  c.fillStyle = '#6d4a73'; c.fillRect(0, H - 24, W, 24); rr(c, W / 2 - 30, H - 30, 60, 30, 5); c.fillStyle = '#3b2638'; c.fill();
  // garden beds
  for (const b of BEDS) { rr(c, b[0], b[1], b[2], b[3], 8); c.fillStyle = '#8a5a3c'; c.fill(); rr(c, b[0] + 4, b[1] + 4, b[2] - 8, b[3] - 8, 6); c.fillStyle = '#6e4430'; c.fill(); }
  // pond
  ell(c, POND.x, POND.y, POND.rx + 6, POND.ry + 5, '#7aa86a'); ell(c, POND.x, POND.y, POND.rx, POND.ry, '#5aa8d8'); ell(c, POND.x - 10, POND.y - 8, POND.rx * 0.6, POND.ry * 0.5, '#7cc4ea');
  for (const [lx, ly] of [[-30, 10], [25, -12], [40, 14]]) { c.beginPath(); c.moveTo(POND.x + lx, POND.y + ly); c.arc(POND.x + lx, POND.y + ly, 7, 0.3, TAU - 0.3); c.fillStyle = '#6fbf73'; c.fill(); }
  ell(c, POND.x + 25, POND.y - 14, 2.5, 2.5, '#ffc4e6');
  // forest floor details
  for (let k = 0; k < 30; k++) { const x = rnd() * W; const y = 20 + rnd() * (gateY - 40); drawItem(c, 'glowcap', x, y, 0.4); }
  // fence with a gate gap
  c.fillStyle = '#a8764f';
  for (let x = 0; x < W; x += 14) { if (Math.abs(x + 3 - W / 2) < 34) continue; rr(c, x, gateY - 14, 6, 20, 2); c.fill(); }
  c.fillRect(0, gateY - 8, W / 2 - 34, 3); c.fillRect(W / 2 + 34, gateY - 8, W / 2 - 34, 3);
  c.fillRect(0, gateY - 1, W / 2 - 34, 3); c.fillRect(W / 2 + 34, gateY - 1, W / 2 - 34, 3);
}
export const BEDS = [[60, 0, 200, 64], [60, 0, 200, 64]]; // filled in by the world (positions depend on map size)
export const POND = { x: 0, y: 0, rx: 70, ry: 42 };
