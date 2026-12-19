// The room is the top floor of a Paris building; the neighbours stand around it.
import * as THREE from 'three';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {put, box, rbox, cyl, dot, ring, rod, lathe, soft, plate, toon, bake} from './models.js';
const {sin, cos, PI, floor, abs} = Math;
const bxs = {}, bx = (w, h, d) => bxs[[w, h, d]] ||= new THREE.BoxGeometry(w, h, d);
// floors line up across the whole city: every cornice sits on the same 3-unit storey grid as ours
const GROUND = -24.31, BAY = 1.6, FLOOR = 3;

function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
// 4 bays by 4 floors of stone, tall windows with iron railings
// one tile is 8 bays by 8 floors, and every house starts it somewhere else, so no two fronts repeat
const BW = 128, BH = 240, NB = 8, NF = 8;
const lit = []; const stoneTex = canvas(BW * NB, BH * NF, (x, w, h) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
  for (let f = 0; f < NF; f++) { const y0 = f * BH; x.fillStyle = '#e4e0dc'; x.fillRect(0, y0 + BH - 14, w, 14); x.fillStyle = '#d6d1cc'; x.fillRect(0, y0 + BH - 16, w, 3);
    for (let i = 0; i < NB; i++) { const a = i * BW + BW / 2, top = y0 + 46, ww = 50, wh = 128;
      x.fillStyle = '#ece8e4'; x.fillRect(a - ww / 2 - 9, top - 9, ww + 18, wh + 14); if (f % 2) { x.beginPath(); x.moveTo(a - ww / 2 - 14, top - 10); x.quadraticCurveTo(a, top - 34, a + ww / 2 + 14, top - 10); x.fill(); }
      // the glass: sky caught at the top, a room behind it, and whatever curtains these people chose
      { const gr = x.createLinearGradient(0, top, 0, top + wh); gr.addColorStop(0, '#8f909b'); gr.addColorStop(.35, '#5d5962'); gr.addColorStop(1, '#46424a'); x.fillStyle = gr; x.beginPath(); x.roundRect(a - ww / 2, top, ww, wh, [8, 8, 0, 0]); x.fill();
        const r = Math.random(), L = a - ww / 2; x.save(); x.beginPath(); x.roundRect(L, top, ww, wh, [8, 8, 0, 0]); x.clip();
        if (r < .4) { x.globalAlpha = .35; x.fillStyle = '#efe9e2'; x.fillRect(L, top, ww, wh); x.globalAlpha = .5; x.strokeStyle = '#ffffff'; x.lineWidth = 1; for (let k = 4; k < ww; k += 6) { x.beginPath(); x.moveTo(L + k, top); x.lineTo(L + k + Math.sin(k) * 2, top + wh); x.stroke(); } }
        else if (r < .75) { x.globalAlpha = .85; x.fillStyle = ['#85504a', '#6d7a6a', '#c9b79a', '#6a6f86', '#b98f86'][Math.floor(Math.random() * 5)]; x.beginPath(); x.moveTo(L, top); x.lineTo(L + ww * .28, top); x.quadraticCurveTo(L + ww * .12, top + wh * .6, L + ww * .2, top + wh); x.lineTo(L, top + wh); x.fill(); x.beginPath(); x.moveTo(L + ww, top); x.lineTo(L + ww * .72, top); x.quadraticCurveTo(L + ww * .88, top + wh * .6, L + ww * .8, top + wh); x.lineTo(L + ww, top + wh); x.fill(); }
        x.restore(); x.globalAlpha = 1; }
      lit.push([a - ww / 2, top, ww, wh, i, f]);
      x.fillStyle = '#ece8e4'; x.fillRect(a - 2, top, 4, wh); x.fillRect(a - ww / 2, top + 44, ww, 3);
      x.strokeStyle = '#2f2a2b'; x.lineWidth = 3; const ry = top + wh - 34; x.strokeRect(a - ww / 2 - 8, ry, ww + 16, 38); x.lineWidth = 2; for (let k = -ww / 2; k < ww / 2 + 8; k += 9) { x.beginPath(); x.moveTo(a + k, ry); x.lineTo(a + k, ry + 38); x.stroke(); } x.beginPath(); x.ellipse(a, ry + 19, 9, 12, 0, 0, 7); x.stroke();
      // geraniums on some sills
      if (Math.random() < .22) { x.fillStyle = '#5f6b4f'; x.fillRect(a - ww / 2 - 6, ry - 6, ww + 12, 8); for (let k = 0; k < 9; k++) { x.fillStyle = ['#b03930', '#c9656b', '#e8ded4', '#5f6b4f', '#71805c'][Math.floor(Math.random() * 5)]; x.beginPath(); x.arc(a - ww / 2 - 2 + k * (ww + 4) / 8, ry - 8 + Math.random() * 4, 4 + Math.random() * 3, 0, 7); x.fill(); } } } }
  x.fillStyle = '#00000010'; for (let i = 0; i < 160; i++) { const u = Math.random() * w; x.fillRect(u, Math.random() * h, 2 + Math.random() * 3, 60 + Math.random() * 160); }
});
// lit windows differ from house to house: how many are on, and what colour the lamps are
const TONES = ['#ffcd88', '#ffe6c2', '#f3d9b1', '#d9dfe8', '#f2bfa4', '#ffd9a3'];
// lamps go on a flat at a time: two to four windows side by side on one floor share a lamp colour,
// a few stray windows glow alone, and the rest of the house is dark
// A lit window glows from inside: the lamp makes a warm pool, a sheer curtain spreads it, the frame and the
// balcony railing stand dark against it, someone's furniture or someone sits low in the room,
// and a little of it spills onto the stone round the opening.
const glows = [.1, .22, .36, .5].map(p => canvas(BW * NB, BH * NF, x => { x.fillStyle = '#000'; x.fillRect(0, 0, BW * NB, BH * NF); const on = new Map();
  for (let f = 0; f < NF; f++) { let i = 0; while (i < NB) { const n = 2 + Math.floor(Math.random() * 3), home = Math.random() < p, tone = TONES[Math.floor(Math.random() * TONES.length)], a = .55 + Math.random() * .45;
    for (let j = i; j < Math.min(NB, i + n); j++) if (home ? Math.random() < .8 : Math.random() < .04) on.set(j + ',' + f, [tone, home ? a : .5 + Math.random() * .4]); i += n; } }
  for (const [L, top, ww, wh, i, f] of lit) { const v = on.get(i + ',' + f); if (!v) continue; const [tone, A] = v, cx = L + ww * (.3 + Math.random() * .4), cy = top + wh * (.25 + Math.random() * .2);
    // spill on the stone
    x.globalAlpha = A * .22; let g = x.createRadialGradient(L + ww / 2, top + wh * .5, ww * .3, L + ww / 2, top + wh * .5, ww * 1.25); g.addColorStop(0, tone); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(L - ww, top - ww * .6, ww * 3, wh + ww * 1.2);
    x.save(); x.beginPath(); x.roundRect(L, top, ww, wh, [8, 8, 0, 0]); x.clip();
    x.globalAlpha = A; g = x.createRadialGradient(cx, cy, 2, cx, cy, wh * .9); g.addColorStop(0, '#fff6e6'); g.addColorStop(.18, tone); g.addColorStop(1, '#2a1d14'); x.fillStyle = g; x.fillRect(L, top, ww, wh);
    if (Math.random() < .5) { x.globalAlpha = A * .35; x.fillStyle = '#fff3e0'; x.fillRect(L, top, ww, wh); } // sheer curtain
    x.globalAlpha = .75; x.fillStyle = '#000'; const fl = top + wh * (.68 + Math.random() * .08); x.beginPath(); x.moveTo(L, top + wh); for (let k = 0; k <= 6; k++) x.lineTo(L + ww * k / 6, fl + Math.sin(k * 2.3 + i) * 6); x.lineTo(L + ww, top + wh); x.fill();
    if (Math.random() < .2) { const px = L + ww * (.25 + Math.random() * .5); x.beginPath(); x.arc(px, fl - 22, 6, 0, 7); x.fill(); x.beginPath(); x.roundRect(px - 9, fl - 15, 18, 30, 7); x.fill(); }
    if (Math.random() < .45) { x.globalAlpha = .55; x.fillStyle = '#000'; x.fillRect(Math.random() < .5 ? L : L + ww * .62, top, ww * .38, wh); } // drawn curtain
    x.restore();
    x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(L + ww / 2 - 2, top, 4, wh); x.fillRect(L, top + 44, ww, 3);
    x.strokeStyle = '#000'; x.lineWidth = 3; const ry = top + wh - 34; x.strokeRect(L - 8, ry, ww + 16, 38); x.lineWidth = 2; for (let k = 0; k < ww + 8; k += 9) { x.beginPath(); x.moveTo(L + k, ry); x.lineTo(L + k, ry + 38); x.stroke(); } x.beginPath(); x.ellipse(L + ww / 2, ry + 19, 9, 12, 0, 0, 7); x.stroke(); }
  x.globalAlpha = 1; }));
const dormRoof = (() => { const g = new THREE.CylinderGeometry(.36, .36, .52, 3, 1); g.rotateX(PI / 2); g.rotateZ(PI / 6 + PI / 2); g.scale(1, .5, 1); return g; })();
// mostly Lutetian limestone, here and there a whiter newer front, a greyer one, an old brick house
const STONE = ['#c8bdb1', '#bfb4aa', '#cdc1b3', '#b9afa8', '#d6d0c8', '#aaa6a2', '#a88f84'], NS = 7, ZINC = '#7e7c88', POT = '#987766';
export const facadeMats = STONE.flatMap(c => glows.map((gl, i) => { const m = toon({color: c, map: stoneTex, emissive: '#ffffff', emissiveMap: gl, emissiveIntensity: 0, polygonOffsetFactor: 1.2, polygonOffsetUnits: 4}); /* the wall gives way to anything laid on it */ m.userData.k = .6 + i * .12; return m; }));

// a box whose windows are the right size on every side
// pull every part up into one group so the whole street draws in a few calls
// many copies of the same baked tree become one mesh per material: a few draw calls instead of thousands
function fuse(p) { p.updateMatrixWorld(true); const inv = p.matrixWorld.clone().invert(), by = new Map();
  p.traverse(o => { if (!(o.isMesh || o.isLineSegments) || !o.geometry.attributes.position) return; const k = o.material.uuid + (o.isLineSegments ? 'L' : 'M'); if (!by.has(k)) by.set(k, {o, list: []}); by.get(k).list.push(o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld))); });
  for (const c of [...p.children]) c.removeFromParent();
  for (const {o, list} of by.values()) { const g = mergeGeometries(list); if (!g) continue; const m = o.isLineSegments ? new THREE.LineSegments(g, o.material) : new THREE.Mesh(g, o.material); m.castShadow = false; m.receiveShadow = false; m.raycast = () => {}; p.add(m); } }
function flat(p) { p.updateMatrixWorld(true); const inv = p.matrixWorld.clone().invert(), parts = []; p.traverse(o => { if (o.isMesh && o.userData.part) parts.push(o); }); for (const m of parts) { const M = inv.clone().multiply(m.matrixWorld); m.removeFromParent(); m.matrix.copy(M); m.matrix.decompose(m.position, m.quaternion, m.scale); p.add(m); } for (const c of [...p.children]) if (c.isGroup) c.removeFromParent(); }
// every face holds a whole number of bays and floors, stretched a little if need be, so no window is ever cut by a corner or a roof
function block(w, H, d) { const g = new THREE.BoxGeometry(w, H, d), uv = g.attributes.uv, whole = (v, u) => Math.max(1, Math.round(v / u)) * u; for (let f = 0; f < 6; f++) { const across = whole(f < 2 ? d : w, BAY), up = f === 2 || f === 3 ? .01 : whole(H, FLOOR), ou = Math.floor(Math.random() * NB) / NB, ov = Math.floor(Math.random() * NF) / NF; for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * across / (BAY * NB) + ou, uv.getY(i) * up / (FLOOR * NF) + ov); } return g; }
// a mansard roof: two slopes (street and courtyard), hipped only where the house turns a corner
function mansard(L, D, rh, i0, i1) { const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const sx = Math.sign(p.getX(i)), sy = Math.sign(p.getY(i)), sz = Math.sign(p.getZ(i));
    if (sy < 0) p.setXYZ(i, sx * L / 2, 0, sz * D / 2); else p.setXYZ(i, sx > 0 ? L / 2 - i1 : -L / 2 + i0, rh, sz * D * .31); }
  g.computeVertexNormals(); return g; }
// a house: stone body with storey bands, cornice, zinc mansard with dormers, chimney stacks on the party walls.
// o.ax: 'x' if it runs along a street in x (slopes face ±z), 'z' otherwise; o.hip: [low end, high end] turn a corner
function building(root, x, z, w, d, top, k, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); (o.into || root).add(g); const H = top - GROUND, m = o.plain ? toon({color: STONE[k % NS]}) : facadeMats[(k % NS) * 4 + Math.floor(Math.random() * 4)];
  const ax = o.ax || (w >= d ? 'x' : 'z'), hip = o.hip || [true, true], L = ax === 'x' ? w : d, D = ax === 'x' ? d : w;
  // overhangs only on fronts and corners: where a neighbour abuts, the cornice stops flush
  // and on the courtyard side too it stays flush, so the houses round a courtyard never cut into each other;
  // 'flush' is really a hair short of the wall, so a band's end never shares a plane with the stone it sits on
  const fr = o.front || 0, IN = .015, lip = (e, y, h, c, bare) => { const a0 = hip[0] ? e : -IN, a1 = hip[1] ? e : -IN, l = L + a0 + a1, off = (a1 - a0) / 2, dd = D + e * (fr ? 1 : 2) - (fr ? IN : 0), doff = fr * (e + IN) / 2; put(g, ax === 'x' ? bx(l, h, dd) : bx(dd, h, l), c, ax === 'x' ? off : doff, y, ax === 'x' ? doff : off, {cast: false, bare}); };
  if (o.tiny) { const sink = .01 + (FOOT++ * .618034) % 1 * .06; put(g, block(w, H + sink, d), m, 0, GROUND + (H - sink) / 2, 0, {cast: false}); const rf = mansard(L, D, 1.4, hip[0] ? D * .19 : 0, hip[1] ? D * .19 : 0); if (ax === 'z') rf.rotateY(PI / 2); put(g, rf, ZINC, 0, top, 0, {cast: false}); return g; }
  if (!o.plain && !o.nolip) for (let j = Math.round((top - GROUND) / FLOOR) - 1; j > Math.round((top - GROUND) / FLOOR) - 5 && j > 0; j--) lip(.1, GROUND + FLOOR * j + .05, .08, '#d6ccc0');
  { const sink = .01 + (FOOT++ * .618034) % 1 * .06; put(g, block(w, H + sink, d), m, 0, GROUND + (H - sink) / 2, 0, {cast: false}); } // footings at different depths: no two houses share an underside
  if (!o.nolip) { lip(.15, top - .25, .2, STONE[k % NS]); lip(.22, top - .08, .14, STONE[(k + 1) % NS]); } if (o.flat) return g;
  lip(.05, top + .067, .104, '#55525e', 1); // the zinc gutter: lifted off the stone below and tucked under the roof, so no two faces meet
  const rh = o.rh ?? 1.5, run = D * .19; HOUSES.push({x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top, rh, ax, hip, run, L, D}); const _u = 0, i0 = hip[0] ? Math.min(run, L / 2 - .05) : 0, i1 = hip[1] ? Math.min(run, L / 2 - .05) : 0;
  const rf = mansard(L, D, rh, i0, i1); if (ax === 'z') rf.rotateY(PI / 2); put(g, rf, ZINC, 0, top + .12, 0, {cast: false});
  { const tw = L - i0 - i1, td = D * .62, cx = (i0 - i1) / 2; put(g, ax === 'x' ? bx(tw - .04, .06, td - .04) : bx(td - .04, .06, tw - .04), '#6f6d78', ax === 'x' ? cx : 0, top + .14 + rh, ax === 'x' ? 0 : cx, {cast: false}); }
  if (o.simple) return g;
  // dormers in one or two rows on the two long slopes
  for (const sz of [1, -1]) for (const hh of rh > 3.2 ? [.45, rh * .55] : [.45]) { const n = floor((L - i0 - i1) / BAY) - (hh > 1 ? 2 : 1); for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * BAY + (i0 - i1) / 2, half = D / 2 - run * (hh + .45) / rh - .02, dm = new THREE.Group(), s = hh > 1 ? .8 : 1;
    if (ax === 'x') { dm.position.set(u, top + .12 + hh + .2, sz * half); dm.rotation.y = sz < 0 ? PI : 0; } else { dm.position.set(sz * half, top + .12 + hh + .2, u); dm.rotation.y = sz * PI / 2; }
    dm.scale.setScalar(s); g.add(dm); put(dm, bx(.5, .6, .5), STONE[k % NS], 0, 0, 0, {cast: false}); put(dm, dormRoof, ZINC, 0, .38, 0, {cast: false}); put(dm, rbox(.26, .38, .02, .01), '#58545b', 0, -.03, .26, {bare: 1, cast: false}); } }
  // chimney stacks ride the party walls; a corner house keeps one on its ridge
  // the stack sits just inside the gable so its face never shares a plane with the roof end
  const stack = (along0, len) => { const along = along0 - Math.sign(along0) * .03, sw0 = Math.min(D * .42, 2.4) / 2 + .12; STACKS.push(ax === 'x' ? [x + along - .37, x + along + .37, z - sw0, z + sw0] : [x - sw0, x + sw0, z + along - .37, z + along + .37]); POTS.push([x + (ax === 'x' ? along : 0), top + rh + 1.3, z + (ax === 'x' ? 0 : along)]); const sw = Math.min(D * .42, 2.4), sh = rh * .55 + .9, c0 = STONE[(k + 2) % NS], y = top + .12 + rh - sh / 2 + .9; if (ax === 'x') put(g, bx(.5, sh, sw), c0, along, y, 0, {cast: false}); else put(g, bx(sw, sh, .5), c0, 0, y, along, {cast: false});
    const n = Math.max(2, floor(sw / .3)); for (let j = 0; j < n; j++) { const v = -sw / 2 + .2 + j * (sw - .4) / (n - 1); put(g, cyl(.06, .075, .3, 10), POT, ax === 'x' ? along : v, top + rh + 1.17, ax === 'x' ? v : along, {cast: false}); } };
  const st = o.stack || [true, true]; if (!hip[0] && st[0]) stack(-L / 2 + .25); if (!hip[1] && st[1]) stack(L / 2 - .25); if (hip[0] && hip[1] && (o.chim ?? 1)) stack(0);
  return g;
}

const POTS = [], HOUSES = []; let FOOT = 0; // counts houses, to give each its own footing depth
// the height of the roof surface at a point, for cats walking over the city; null over a street or courtyard
// chimney stacks, so a cat on the roofs walks round them instead of through them
const STACKS = [];
export const stackAt = (x, z) => STACKS.some(s => x > s[0] && x < s[1] && z > s[2] && z < s[3]);
export function roofY(x, z) { let best = null; for (const h of HOUSES) { if (x < h.x0 || x > h.x1 || z < h.z0 || z > h.z1) continue;
  const across = h.ax === 'x' ? Math.min(z - h.z0, h.z1 - z) : Math.min(x - h.x0, h.x1 - x), along = h.ax === 'x' ? [x - h.x0, h.x1 - x] : [z - h.z0, h.z1 - z];
  let k = Math.min(1, across / h.run); if (h.hip[0]) k = Math.min(k, along[0] / h.run); if (h.hip[1]) k = Math.min(k, along[1] / h.run);
  const y = h.top + .12 + k * h.rh + (k >= 1 ? .06 : 0); if (best === null || y > best) best = y; } return best; }
const AWN = ['#5e6b5d', '#8a342f', '#37445e', '#b0874d', '#6b4a5a'];
// our own facade, built for real: recessed windows, carved surrounds, balconies
// our own lit windows get the same room-behind-the-glass light, tinted by each lamp
const roomLight = [0, 1, 2].map(v => { const t = canvas(64, 160, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); const cx = w * (.35 + v * .15), cy = h * (.3 + v * .05), g = x.createRadialGradient(cx, cy, 2, cx, cy, h * .85); g.addColorStop(0, '#ffffff'); g.addColorStop(.2, '#d9d0c4'); g.addColorStop(1, '#241c18'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  if (v !== 1) { x.globalAlpha = .3; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); } x.globalAlpha = .8; x.fillStyle = '#000'; x.beginPath(); x.moveTo(0, h); for (let k = 0; k <= 4; k++) x.lineTo(w * k / 4, h * .72 + Math.sin(k * 2 + v) * 5); x.lineTo(w, h); x.fill(); if (v === 2) { x.globalAlpha = .5; x.fillRect(0, 0, w * .35, h); } });
  t.repeat.set(1 / .78, 1 / 1.95); t.offset.set(.5, 0); return t; });
const litWins = TONES.map((t, i) => { const m = toon({color: '#4c474d', emissive: t, emissiveMap: roomLight[i % 3], emissiveIntensity: 0}); m.userData.k = .8 + (i % 3) * .25; facadeMats.push(m); return m; });
function facade(root, cx, cz, rot, span, o = {}) { const l = o.l ?? .15, r = o.r ?? .15, mid = (r - l) / 2, len = span + l + r;
  const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = rot; g.translateZ(.05); root.add(g); const n = Math.max(1, Math.round(span / 1.9)), bw = span / n, IR = '#352f30', ST = '#d2c7ba', ST2 = '#c4b8ab';
  const surround = (key, w, h, arch) => plate('sr' + key, .05, s => { const shp = (q, W, H) => { q.moveTo(-W / 2, 0); q.lineTo(W / 2, 0); q.lineTo(W / 2, H - (arch ? W / 2 : 0)); if (arch) q.absarc(0, H - W / 2, W / 2, 0, PI, false); else q.lineTo(-W / 2, H); q.lineTo(-W / 2, 0); }; shp(s, w + .2, h + .1); const p = new THREE.Path(); shp(p, w, h); s.holes.push(p); });
  const glass = (arch, w, h) => plate('gl' + arch, .03, s => { s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - (arch ? w / 2 : 0)); if (arch) s.absarc(0, h - w / 2, w / 2, 0, PI, false); else s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0); });
  // street level: shop windows under a band, one tall carriage door (porte-cochère) into the courtyard
  { const top = -.31 - 7 * FLOOR, low = GROUND; put(g, bx(len, .3, .22), ST2, mid, top - .2, .06, {cast: false}); for (let i = 0; i < n; i++) { const u = -span / 2 + bw * (i + .5), door = o.door === i;
      put(g, rbox(bw * .78, door ? 2.6 : 2.2, .06, .02), door ? '#3d3532' : litWins[i % litWins.length], u, low + (door ? 1.3 : 1.35), -.01, {cast: false, bare: 1}); if (!door) put(g, rbox(bw * .86, .34, .5, .05), AWN[(i + (o.door ?? 0)) % AWN.length], u, low + 2.62, .26, {cast: false}); } }
  for (let f = 0; f < 7; f++) { const top = -.31 - f * FLOOR, low = top - FLOOR, arch = f % 2 === 0;
    put(g, bx(len, .16, .2), ST2, mid, top - .3, .08, {cast: false}); put(g, bx(len + .04, .06, .26), ST, mid, top - .2, .1, {cast: false});
    for (let i = 0; i < n; i++) { const u = -span / 2 + bw * (i + .5), wy = low + .55, ww = .78, wh = 1.95;
      put(g, glass(arch, ww, wh), Math.random() < .45 ? litWins[Math.floor(Math.random() * litWins.length)] : '#4c474d', u, wy, -.005, {cast: false, bare: 1});
      put(g, surround(arch + '', ww, wh, arch), ST, u, wy, .02, {cast: false});
      put(g, rbox(.035, wh - .05, .04, .01), ST, u, wy + wh / 2 - .03, .01, {cast: false, bare: 1}); put(g, rbox(ww, .03, .04, .01), ST, u, wy + wh * .7, .01, {cast: false, bare: 1});
      if (!arch) { put(g, soft('ped', .16, .02, s => { s.moveTo(-.55, 0); s.lineTo(.55, 0); s.quadraticCurveTo(0, .32, -.55, 0); }), ST, u, wy + wh + .12, .06, {cast: false}); }
      else put(g, soft('key', .1, .015, s => { s.moveTo(-.07, 0); s.lineTo(.07, 0); s.lineTo(.1, .2); s.lineTo(-.1, .2); s.lineTo(-.07, 0); }), ST, u, wy + wh - .08, .05, {cast: false});
      if (f === 1 || f === 4 || f === 6) continue; // two floors share one long balcony; the entresol has none
      put(g, rbox(1.1, .08, .3, .03), ST, u, wy, .15, {cast: false}); for (let b = 0; b < 9; b++) put(g, cyl(.007, .007, .5, 5), IR, u - .45 + b * .1125, wy + .28, .27, {cast: false, bare: 1}); put(g, rod([[u - .52, wy + .53, .27], [u + .52, wy + .53, .27]], .014, .014, 2), IR, 0, 0, 0, {cast: false});
    }
    if (f === 1 || f === 4) { const y = low + .55; put(g, rbox(span - .01, .1, .4, .02), ST, 0, y, .2, {cast: false}); const nb = Math.round(span * 9); for (let b = 0; b <= nb; b++) put(g, cyl(.007, .007, .5, 5), IR, -span / 2 + .02 + b * (span - .04) / nb, y + .3, .37, {cast: false, bare: 1}); put(g, rod([[-span / 2, y + .56, .37], [span / 2, y + .56, .37]], .016, .016, 2), IR, 0, 0, 0, {cast: false}); for (let b = 0; b < 12; b++) put(g, soft('brk', .04, .01, s => { s.moveTo(0, 0); s.lineTo(.2, 0); s.quadraticCurveTo(.05, -.05, 0, -.25); s.lineTo(0, 0); }), ST2, -span / 2 + .2 + b * (span - .4) / 11, y - .05, .02, {r: [0, -PI / 2, 0], cast: false}); }
  }
}
// an iron lattice tower and a domed church on the skyline
function tower(root, x, z, H) {
  const g = new THREE.Group(); g.position.set(x, GROUND, z); root.add(g); const W = y => 7.5 * (1 - y / H) ** 2.3 + .35, IR = '#6e6762', lat = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const P = []; for (let i = 0; i <= 12; i++) { const y = H * .93 * i / 12; P.push([sx * W(y), y, sz * W(y)]); } put(g, rod(P, .5, .12, 30), IR, 0, 0, 0, {cast: false}); }
  for (let i = 0; i < 26; i++) { const y0 = H * .93 * i / 26, y1 = H * .93 * (i + 1) / 26, a = W(y0), b = W(y1); for (const [p, q] of [[[a, -a], [b, b]], [[-a, -a], [b, -b]]]) for (const [s1, s2] of [[1, 1], [-1, 1]]) { lat.push(s1 * a, y0, s2 * a * (p[1] < 0 ? -1 : 1), -s1 * b, y1, s2 * b * (p[1] < 0 ? -1 : 1)); lat.push(s2 * a * (p[1] < 0 ? -1 : 1), y0, s1 * a, s2 * b * (p[1] < 0 ? -1 : 1), y1, -s1 * b); } }
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lat, 3)), new THREE.LineBasicMaterial({color: IR})); g.add(l);
  for (const [t, k] of [[.13, 1.25], [.38, 1.12], [.75, 1.3]]) { const y = H * t, w = W(y) * 2 * k; put(g, bx(w, .55, w), IR, 0, y, 0, {cast: false}); put(g, bx(w * 1.04, .12, w * 1.04), '#857c75', 0, y + .32, 0, {cast: false}); }
  for (const [sx, sz, r] of [[0, 1, 0], [0, -1, 0], [1, 0, PI / 2], [-1, 0, PI / 2]]) { const a = new THREE.Group(); a.position.set(sx * W(H * .06), 0, sz * W(H * .06)); a.rotation.y = r; g.add(a); put(a, ring(W(H * .06) * .8, .22, PI), IR, 0, 0, 0, {cast: false, s: [1, .75, 1]}); }
  put(g, cyl(.25, .5, H * .07, 8), IR, 0, H * .965, 0, {cast: false}); put(g, cyl(.05, .1, H * .06, 6), IR, 0, H * 1.03, 0, {cast: false, bare: 1});
}
function church(root, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); const S = '#c7bcb0', Z = '#8f8e98', base = 2.69; building(root, x, z, 14, 14, base, 2, {flat: true});
  put(g, cyl(4.4, 4.4, 4.5, 32), S, 0, base + 2.4, 0, {cast: false}); put(g, cyl(4.9, 4.9, .4, 32), '#d6ccc0', 0, base + 4.8, 0, {cast: false}); for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; put(g, cyl(.22, .26, 4.2, 10), '#d6ccc0', cos(a) * 4.7, base + 2.4, sin(a) * 4.7, {cast: false}); if (i % 2) put(g, rbox(.9, 2.2, .1, .05), '#5a565c', cos(a) * 4.42, base + 2.6, sin(a) * 4.42, {cast: false, bare: 1, r: [0, -a + PI / 2, 0]}); }
  put(g, lathe([4.4, 0, 4.25, 1.4, 3.6, 3, 2.4, 4.3, 1.1, 5, .6, 5.15], 32, 3), Z, 0, base + 5, 0, {cast: false}); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, P = [[4.42, 0], [4.28, 1.4], [3.63, 3], [2.43, 4.3], [1.12, 5]].map(([r, y]) => [cos(a) * r, y, sin(a) * r]); put(g, rod(P, .09, .07, 16), '#a9a6ae', 0, base + 5, 0, {cast: false}); }
  put(g, cyl(.7, .75, 1.6, 12), S, 0, base + 10.9, 0, {cast: false}); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; put(g, cyl(.08, .08, 1.5, 6), '#d6ccc0', cos(a) * .78, base + 10.9, sin(a) * .78, {cast: false, bare: 1}); } put(g, lathe([.8, 0, .6, .5, .2, .9, .08, 1.3, .03, 2], 16, 3), Z, 0, base + 11.7, 0, {cast: false}); put(g, dot(.15), '#b5a37c', 0, base + 13.8, 0, {cast: false});
}
export function makeCity(scene) {
  const root = new THREE.Group(); scene.add(root);
  const rnd = (() => { let s = 23; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const near = new THREE.Group(), far = new THREE.Group(); root.add(near, far);
  // Streets are not a ruler grid: blocks differ in size, most streets are narrow rues, a few are tree-lined boulevards.
  // Our block's two streets are fixed: a quiet rue to the east (x), a boulevard to the south (z).
  const lanes = (first) => { const s = [[4.87 - 24, 4.87]], w = []; for (let i = 1; i <= 7; i++) { const g = i === 1 ? first : rnd() < .3 ? 10 : 5 + rnd() * 1.5, a = s[s.length - 1][1] + g; w.push(g); s.push([a, a + 15 + rnd() * 8]); }
    for (let i = 1; i <= 8; i++) { const g = rnd() < .3 ? 10 : 5 + rnd() * 1.5, b = s[0][0] - g; w.unshift(g); s.unshift([b - 15 - rnd() * 8, b]); } return {s, w}; };
  const X = lanes(5.4), Z = lanes(10.5), OX = 8, OZ = 8; // index of our block in each list
  // tops sit on the storey grid: most houses share a cornice with their street, some are a storey up or down
  const storey = () => -.31 + FLOOR * (rnd() < .2 ? -1 : rnd() < .25 ? 1 : 0);
  const split = (a, b, min = 6.5) => { const out = []; let x = a; while (b - x > min + 4.5) { const w = min + rnd() * 3.5; out.push([x, x + w]); x += w; } out.push([x, b]); return out; };
  const house = (into, x0, x1, z0, z1, top, ax, hip, extra = {}) => building(root, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 - .02, z1 - z0 - .02, top, rnd() < .07 ? 6 : floor(rnd() * 6), {into, ax, hip, rh: 1.4 + rnd() * 1.3, ...extra});

  // our own building, L-shaped round a courtyard: the room is the corner room of a top-floor flat.
  // The door leads on along the boulevard wing; the window looks across the courtyard to the roofs.
  const CY = -4.64, CN = -10.9, EW = 2.6; // courtyard runs from our back wall to CN; the rue wing is EW..4.87 wide
  building(root, .12, .12, 9.5, 9.5, -.31, 0, {flat: true, plain: true, nolip: true});
  { const m = facadeMats[1]; const p = new THREE.Mesh(block(9.5, -.31 - GROUND, .04), m); p.position.set(.12, (GROUND - .31) / 2, -4.66); root.add(p); }
  facade(root, .12, 4.87, 0, 9.5, {l: 0, r: .22}); facade(root, 4.87, .12, PI / 2, 9.5, {door: 2, l: 0, r: 0});
  // the rest of our flat is the same height as the room, so the door opens into the next room, not into a roof;
  // both wings are hipped where they meet the room, so a roof never stands as a wall against ours
// the wings stop a little below the top of our walls, so their roofs meet the walls cleanly instead of sitting on them
const UP = 4.37, band = (w, x, z, r) => { const p = new THREE.Mesh(block(w, UP + .31, .04), facadeMats[1]); p.position.set(x, (UP - .31) / 2, z); p.rotation.y = r; root.add(p); };
  // boulevard wing: our flat continues west for two bays, then the neighbours
  const wx = -4.72 - 4.2; house(near, wx, -4.64, -4.63, 4.87, UP, 'x', [false, true], {rh: 1.7, plain: true, nolip: true, stack: [true, false]}); facade(root, (wx - 4.63) / 2, 4.87, 0, -4.63 - wx, {l: .15, r: 0, door: 1});
  // our wings show windows to the courtyard as well
  const yard = (w, x, z, r) => { const p = new THREE.Mesh(block(w, -.31 - GROUND, .04), facadeMats[1]); p.position.set(x, (GROUND - .31) / 2, z); p.rotation.y = r; root.add(p); };
  yard(-4.66 - wx, (wx - 4.64) / 2, -4.65, 0); yard(CY - CN - .02, EW - .03, (CN + CY) / 2, PI / 2);
  band(-4.66 - wx, (wx - 4.64) / 2, 4.9, 0); band(-4.66 - wx, (wx - 4.64) / 2, -4.65, 0); band(CY - CN - .02, 4.9, (CN + CY) / 2, PI / 2); band(CY - CN - .02, EW - .03, (CN + CY) / 2, PI / 2);
  { const B = X.s[OX]; for (const [a, b] of split(B[0], wx)) house(near, a, b, -4.63, 4.87, 2.69, 'x', [a === B[0], false], {front: 1}); } // our row keeps one cornice line, a storey below our flat's
  // rue wing behind our back wall, then the next houses up the rue
  house(near, EW, 4.87, CN, CY, UP, 'z', [false, true], {rh: 1.7, plain: true, nolip: true, stack: [true, false]}); facade(root, 4.87, (CN - 4.63) / 2, PI / 2, -4.63 - CN, {l: 0, r: .15});
  { const B = Z.s[OZ]; for (const [a, b] of split(B[0], CN)) house(near, EW - 4, 4.87, a, b, 2.69, 'z', [a === B[0], false], b === CN ? {stack: [true, false], front: 1} : {front: 1}); }
  // the far side of the courtyard: a deep house on the next street, and a low wing closing it to the west
  { const B = X.s[OX], Bz = Z.s[OZ]; for (const [a, b] of split(B[0], EW - 4)) house(near, a, b, Bz[0], CN, storey(), 'x', [a === B[0], false], {front: -1});
    house(near, B[0], -4.72 - 8, CN, -4.63, storey() - FLOOR, 'z', [false, false], {front: -1}); }

  for (let i = 0; i < X.s.length; i++) for (let j = 0; j < Z.s.length; j++) { if (i === OX && j === OZ) continue;
    const [x0, x1] = X.s[i], [z0, z1] = Z.s[j], ring = Math.max(abs(i - OX), abs(j - OZ)), close = ring <= 1, into = close ? near : far, opt = {simple: !close, tiny: ring > 3};
    if (Math.hypot((x0 + x1) / 2, (z0 + z1) / 2) > 230) continue;
    if (i === OX - 1 && j === OZ - 2) { church(root, (x0 + x1) / 2, (z0 + z1) / 2); continue; }
    const half = (z1 - z0) / 2 - 1.5, D1 = Math.min(7 + rnd() * 3, half), D2 = Math.min(7 + rnd() * 3, half), t = storey();
    // a ring of houses round a courtyard; the corner houses turn the corner with a hipped roof
    for (const [a, b] of close ? split(x0, x1) : [[x0, x1]]) { house(into, a, b, z0, z0 + D1, t + (rnd() < .3 ? FLOOR * (rnd() < .5 ? -1 : 1) : 0), 'x', [a === x0, b === x1], {...opt, front: -1}); house(into, a, b, z1 - D2, z1, t + (rnd() < .3 ? FLOOR * (rnd() < .5 ? -1 : 1) : 0), 'x', [a === x0, b === x1], {...opt, front: 1}); }
    for (const [a, b] of close ? split(z0 + D1, z1 - D2) : [[z0 + D1, z1 - D2]]) { const d = Math.min(6.5 + rnd() * 2, (x1 - x0) / 2 - 1.5); house(into, x0, x0 + d, a, b, t, 'z', [false, false], {...opt, front: -1}); house(into, x1 - d, x1, a, b, t, 'z', [false, false], {...opt, front: 1}); }
  }
  // far houses keep their outline but drop the pencil lines, which only crawl at that size
  far.traverse(o => { if (o.userData.part) o.userData.part.o = {...o.userData.part.o, nolines: 1}; });

  flat(near); flat(far);
  // street below, dimly seen
  // the street: asphalt road, stone pavements with a granite kerb, wider ones along the boulevards
  { const g = new THREE.Mesh(new THREE.CircleGeometry(340, 64), toon({color: '#5d5859'})); g.rotation.x = -PI / 2; g.position.y = GROUND; root.add(g); }
  const walks = new THREE.Group(); root.add(walks); const lampGlass = toon({color: '#f0dcb0', emissive: '#ffd59a', emissiveIntensity: 0}); lampGlass.userData.k = 1.6; facadeMats.push(lampGlass);
  for (let i = 0; i < X.s.length; i++) for (let j = 0; j < Z.s.length; j++) { const [x0, x1] = X.s[i], [z0, z1] = Z.s[j]; if (Math.hypot((x0 + x1) / 2, (z0 + z1) / 2) > 240) continue;
    const m = (W, k) => W[k] === undefined ? 1.6 : W[k] >= 8 ? 2.6 : 1.4, l = m(X.w, i - 1), r = m(X.w, i), f = m(Z.w, j - 1), b = m(Z.w, j);
    // each block's pavement and kerb stand on their own hair of a footing, so neighbouring slabs never share their undersides
    const ft = .002 + ((i * 7 + j * 3) % 9) * .002;
    put(walks, bx(x1 - x0 + l + r, .16 - ft - .001, z1 - z0 + f + b), '#a79f97', (x1 + r - x0 + l) / 2 + x0 - l, GROUND + .08 + (ft + .001) / 2, (z1 + b - z0 + f) / 2 + z0 - f, {cast: false});
    put(walks, bx(x1 - x0 + l + r + .2, .14 - ft, z1 - z0 + f + b + .2), '#8d8781', (x1 + r - x0 + l) / 2 + x0 - l, GROUND + .07 + ft / 2, (z1 + b - z0 + f) / 2 + z0 - f, {cast: false});
    // lamp posts every few metres round the nearer blocks
    if (Math.max(abs(i - OX), abs(j - OZ)) <= 1) { const lamp = (x, z) => { put(walks, cyl(.05, .09, 3.4, 8), '#2f2b2c', x, GROUND + 1.86, z, {cast: false}); put(walks, lathe([.0, 0, .16, .05, .2, .32, .12, .42, .0, .5], 6), '#3a3536', x, GROUND + 3.55, z, {cast: false}); put(walks, cyl(.13, .1, .26, 6), lampGlass, x, GROUND + 3.72, z, {cast: false}); };
      for (let t = x0 + 3; t < x1 - 2; t += 7.5) { lamp(t, z0 - f + .45); lamp(t, z1 + b - .45); } for (let t = z0 + 3; t < z1 - 2; t += 7.5) { lamp(x0 - l + .45, t); lamp(x1 + r - .45, t); } } }
  // zebra crossings at our corner, and a Morris column on the pavement
  { // stripes run with the traffic and step across the road
    const zz = (x, z, along, road) => { const n = Math.floor(road / .8 / 2); for (let k = -n; k <= n; k++) put(walks, along === 'z' ? bx(.42, .02, 2.2) : bx(2.2, .02, .42), '#e6e1da', x + (along === 'z' ? k * .8 : 0), GROUND + .01, z + (along === 'z' ? 0 : k * .8), {cast: false}); };
    const ex = X.s[OX][1], sz = Z.s[OZ][1]; const pv = w => w >= 8 ? 2.6 : 1.4;
    // a zebra on every arm of every crossing in sight
    for (let i = 0; i < X.w.length; i++) for (let j = 0; j < Z.w.length; j++) { const xa = X.s[i][1], xb = X.s[i + 1][0], za = Z.s[j][1], zb = Z.s[j + 1][0], cx = (xa + xb) / 2, cz = (za + zb) / 2; if (Math.hypot(cx, cz) > 150) continue;
      const rx = xb - xa - 2 * pv(X.w[i]), rz = zb - za - 2 * pv(Z.w[j]); zz(cx, (i + j) % 2 ? za - 1.5 : zb + 1.5, 'z', rx); zz((i + j) % 2 ? xb + 1.5 : xa - 1.5, cz, 'x', rz); } // one zebra across each street at a crossing
    const mc = new THREE.Group(); mc.position.set(ex + 1.2, GROUND, sz + 1.6); walks.add(mc); put(mc, cyl(.55, .6, .3, 20), '#3f5244', 0, .3, 0); put(mc, cyl(.5, .5, 2.6, 20), '#e4d8c4', 0, 1.75, 0); for (let k = 0; k < 6; k++) put(mc, rbox(.36, .9 + (k % 3) * .3, .02, .01), ['#964e46', '#546877', '#c7a45a'][k % 3], cos(k) * .5, 1.75, sin(k) * .5, {r: [0, -k + PI / 2, 0], bare: 1}); put(mc, cyl(.58, .5, .18, 20), '#3f5244', 0, 3.1, 0); put(mc, lathe([.56, 0, .45, .3, .12, .55, .04, .8], 20), '#3f5244', 0, 3.2, 0); }
  const lump = [0, 1, 2].map(v => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, q = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const n = 1 + .18 * sin(q.x * 4 + v) * cos(q.y * 5 - v) + .12 * sin(q.z * 7 + v * 2); p.setXYZ(i, q.x * n, q.y * n * .8, q.z * n); } g.computeVertexNormals(); return g; });
  const trees = [0, 1, 2].map(v => { const g = new THREE.Group(), P = (x, y, z) => [x, y, z]; put(g, rod([P(0, 0, 0), P(.15, 1.6, 0), P(-.1, 3.2, .1)], .32, .2, 8), '#6f6359', 0, 0, 0, {cast: false}); for (let k = 0; k < 4; k++) { const a = k * 1.6 + v, r = 1.2 + rnd() * .6; put(g, rod([P(-.1, 3.1, .1), P(cos(a) * r * .5, 4 + rnd(), sin(a) * r * .5), P(cos(a) * r, 5 + rnd() * .8, sin(a) * r)], .16, .07, 8), '#6f6359', 0, 0, 0, {cast: false}); } for (let k = 0; k < 5; k++) { const a = k * 2.4 + v, r = k ? 1.4 + rnd() * .5 : 0; put(g, lump[(k + v) % 3], ['#6f775f', '#7a826a', '#687058', '#838b72'][k % 4], cos(a) * r, 5.6 + (k ? rnd() * 1.2 : 1.1), sin(a) * r, {s: [1.5 + rnd() * .5, 1.3 + rnd() * .4, 1.5 + rnd() * .5], r: [rnd(), rnd() * 6, rnd()], cast: false}); } bake(g); return g; });
  // plane trees line the boulevards on both pavements; the rues stay bare
  // plane trees on both pavements of the boulevards, a thinner single row along the rues
  const avenue = (S, W, ax) => { for (let i = 0; i < W.length; i++) { const a = S[i][1], b = S[i + 1][0], wide = W[i] >= 8, reach = wide ? 125 : 80; for (const s0 of wide ? [a + 1.3, b - 1.3] : [b - .7]) for (let t = -reach; t < reach; t += (wide ? 7 : 9) + rnd() * 1.5) { const [x, z] = ax ? [s0, t] : [t, s0]; if (Math.hypot(x, z) > reach) continue;
      // keep the crossings and their zebras clear
      if (!(ax ? Z.s : X.s).some(([p, q]) => t > p + 1.5 && t < q - 1.5)) continue;
      const tr = trees[floor(rnd() * 3)].clone(); tr.position.set(x, GROUND, z); tr.rotation.y = rnd() * 6; tr.scale.setScalar(wide ? .85 + rnd() * .3 : .6 + rnd() * .15); const key = Math.floor(x / 40) + ',' + Math.floor(z / 40); if (!groves.has(key)) { const g = new THREE.Group(); root.add(g); groves.set(key, g); } groves.get(key).add(tr); } } };
  const groves = new Map(); avenue(X.s, X.w, 1); avenue(Z.s, Z.w, 0); groves.forEach(fuse); // in tiles, so the ones out of view are skipped
  root.traverse(o => { if (o.isMesh) o.frustumCulled = true; });
  bake(root); root.traverse(o => { if (o.isMesh) o.receiveShadow = false; }); // no shadow-map acne on the stone
  // far away a building is a few pixels tall and its pencil edges already outline it: the thick ink shell behind it is dropped there
  { const far = [], c = new THREE.Vector3(); root.updateMatrixWorld(true); root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.material.side === THREE.BackSide) { o.geometry.computeBoundingSphere(); c.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); if (Math.hypot(c.x, c.z) > 45) far.push(o); } }); far.forEach(o => { o.removeFromParent(); o.geometry.dispose(); }); }
  root.userData.streets = {X, Z, OX, OZ, GROUND, pots: POTS};
  return root;
}
