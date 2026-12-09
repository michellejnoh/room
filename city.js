// The room is the top floor of a Paris building; the neighbours stand around it.
import * as THREE from 'three';
import {put, box, rbox, cyl, dot, ring, rod, lathe, soft, toon, bake} from './models.js';
const {sin, cos, PI, floor, abs} = Math;
const GROUND = -26, BAY = 1.6, FLOOR = 3;

function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
// 4 bays by 4 floors of stone, tall windows with iron railings
const BW = 128, BH = 240;
const lit = []; const stoneTex = canvas(BW * 4, BH * 4, (x, w, h) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
  for (let f = 0; f < 4; f++) { const y0 = f * BH; x.fillStyle = '#e4e0dc'; x.fillRect(0, y0 + BH - 14, w, 14); x.fillStyle = '#d6d1cc'; x.fillRect(0, y0 + BH - 16, w, 3);
    for (let i = 0; i < 4; i++) { const a = i * BW + BW / 2, top = y0 + 46, ww = 50, wh = 128;
      x.fillStyle = '#ece8e4'; x.fillRect(a - ww / 2 - 9, top - 9, ww + 18, wh + 14); if (f % 2) { x.beginPath(); x.moveTo(a - ww / 2 - 14, top - 10); x.quadraticCurveTo(a, top - 34, a + ww / 2 + 14, top - 10); x.fill(); }
      x.fillStyle = '#58545b'; x.beginPath(); x.roundRect(a - ww / 2, top, ww, wh, [8, 8, 0, 0]); x.fill(); lit.push([a - ww / 2, top, ww, wh]);
      x.fillStyle = '#ece8e4'; x.fillRect(a - 2, top, 4, wh); x.fillRect(a - ww / 2, top + 44, ww, 3);
      x.strokeStyle = '#2f2a2b'; x.lineWidth = 3; const ry = top + wh - 34; x.strokeRect(a - ww / 2 - 8, ry, ww + 16, 38); x.lineWidth = 2; for (let k = -ww / 2; k < ww / 2 + 8; k += 9) { x.beginPath(); x.moveTo(a + k, ry); x.lineTo(a + k, ry + 38); x.stroke(); } x.beginPath(); x.ellipse(a, ry + 19, 9, 12, 0, 0, 7); x.stroke(); } }
  x.fillStyle = '#00000010'; for (let i = 0; i < 40; i++) { const u = Math.random() * w; x.fillRect(u, Math.random() * h, 2 + Math.random() * 3, 60 + Math.random() * 160); }
});
// lit windows differ from house to house: how many are on, and what colour the lamps are
const TONES = ['#ffcd88', '#ffe6c2', '#f3d9b1', '#d9dfe8', '#f2bfa4', '#ffd9a3'];
const glows = [.12, .3, .5, .7].map(p => canvas(BW * 4, BH * 4, x => { x.fillStyle = '#000'; x.fillRect(0, 0, BW * 4, BH * 4); for (const [a, b, w, h] of lit) if (Math.random() < p) { x.fillStyle = TONES[Math.floor(Math.random() * TONES.length)]; x.globalAlpha = .45 + Math.random() * .55; x.beginPath(); x.roundRect(a, b, w, h - 30, [8, 8, 0, 0]); x.fill(); if (Math.random() < .5) { x.globalAlpha = .55; x.fillStyle = '#3c3537'; x.fillRect(a + (Math.random() < .5 ? 0 : w * .6), b, w * .4, h - 30); } } x.globalAlpha = 1; }));
const STONE = ['#c8bdb1', '#bfb4aa', '#cdc1b3', '#b9afa8'], ZINC = '#7e7c88', POT = '#987766';
export const facadeMats = STONE.flatMap(c => glows.map((gl, i) => { const m = toon({color: c, map: stoneTex, emissive: '#ffffff', emissiveMap: gl, emissiveIntensity: 0}); m.userData.k = .6 + i * .12; return m; }));

// a box whose windows are the right size on every side
function block(w, H, d) { const g = new THREE.BoxGeometry(w, H, d), uv = g.attributes.uv; for (let f = 0; f < 6; f++) { const across = f < 2 ? d : w, up = f === 2 || f === 3 ? .01 : H; for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * across / (BAY * 4), uv.getY(i) * up / (FLOOR * 4)); } return g; }
function building(root, x, z, w, d, top, k, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); const H = top - GROUND, m = o.plain ? toon({color: STONE[k % 4]}) : facadeMats[(k % 4) * 4 + Math.floor(Math.random() * 4)];
  if (!o.plain) for (let j = floor((top - .6 - GROUND) / FLOOR); j > floor((top - .6 - GROUND) / FLOOR) - 4 && j > 0; j--) put(g, box(w + .2, .08, d + .2), '#d6ccc0', 0, GROUND + FLOOR * j + .05, 0, {cast: false});
  put(g, block(w, H, d), m, 0, GROUND + H / 2, 0, {cast: false});
  put(g, box(w + .3, .2, d + .3), STONE[k % 4], 0, top - .25, 0, {cast: false}); put(g, box(w + .44, .14, d + .44), STONE[(k + 1) % 4], 0, top - .08, 0, {cast: false}); if (o.flat) return g;
  put(g, box(w + .1, .12, d + .1), '#3c3638', 0, top + .06, 0, {cast: false, bare: 1});
  const rf = new THREE.CylinderGeometry(.7071 * .62, .7071, 1, 4, 1); rf.rotateY(PI / 4); const rh = 1.5;
  put(g, rf, ZINC, 0, top + .12 + rh / 2, 0, {s: [w, rh, d], cast: false}); put(g, box(w * .62 - .04, .06, d * .62 - .04), '#6f6d78', 0, top + .14 + rh, 0, {cast: false});
  // dormers on the slopes, chimneys on the ridge
  for (const [ax, len, sx, sz] of [[0, w, 0, 1], [0, w, 0, -1], [1, d, 1, 0], [1, d, -1, 0]]) { if (o.skip?.includes(sx + ',' + sz)) continue; const n = floor(len / BAY) - 1; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * BAY, half = (ax ? w : d) / 2 - .32, dm = new THREE.Group(); dm.position.set(ax ? sx * half : u, top + .65, ax ? u : sz * half); dm.rotation.y = ax ? sx * PI / 2 : sz < 0 ? PI : 0; g.add(dm); put(dm, box(.5, .6, .5), STONE[k % 4], 0, 0, 0, {cast: false}); put(dm, soft('dorm', .5, .02, s => { s.moveTo(-.3, 0); s.quadraticCurveTo(0, .34, .3, 0); s.lineTo(-.3, 0); }), ZINC, 0, .3, 0, {r: [0, 0, 0], cast: false}); put(dm, rbox(.26, .38, .02, .01), '#58545b', 0, -.03, .26, {bare: 1, cast: false}); } }
  for (let i = 0; i < (o.chim ?? 2); i++) { const cx = (i ? .3 : -.3) * w, cz = (i % 2 ? -.18 : .2) * d; put(g, box(.9, 1.1, .38), STONE[(k + 2) % 4], cx, top + rh + .5, cz, {cast: false}); for (let j = 0; j < 4; j++) put(g, cyl(.06, .075, .3, 10), POT, cx - .3 + j * .2, top + rh + 1.2, cz, {cast: false}); }
  return g;
}

// our own facade, built for real: recessed windows, carved surrounds, balconies
const litWins = TONES.map((t, i) => { const m = toon({color: '#4c474d', emissive: t, emissiveIntensity: 0}); m.userData.k = .55 + (i % 3) * .2; facadeMats.push(m); return m; });
function facade(root, cx, cz, rot, span) {
  const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = rot; root.add(g); const n = 5, bw = span / n, IR = '#352f30', ST = '#d2c7ba', ST2 = '#c4b8ab';
  const surround = (key, w, h, arch) => soft('sr' + key, .02, .02, s => { const shp = (q, W, H) => { q.moveTo(-W / 2, 0); q.lineTo(W / 2, 0); q.lineTo(W / 2, H - (arch ? W / 2 : 0)); if (arch) q.absarc(0, H - W / 2, W / 2, 0, PI, false); else q.lineTo(-W / 2, H); q.lineTo(-W / 2, 0); }; shp(s, w + .2, h + .1); const p = new THREE.Path(); shp(p, w, h); s.holes.push(p); });
  for (let f = 0; f < 6; f++) { const top = -.31 - f * FLOOR, low = top - FLOOR, arch = f % 2 === 0;
    put(g, box(span + .3, .16, .2), ST2, 0, top - .3, .08, {cast: false}); put(g, box(span + .36, .06, .26), ST, 0, top - .2, .1, {cast: false});
    for (let i = 0; i < n; i++) { const u = -span / 2 + bw * (i + .5), wy = low + .55, ww = .78, wh = 1.95;
      put(g, rbox(ww, wh, .03, .01), Math.random() < .45 ? litWins[Math.floor(Math.random() * litWins.length)] : '#4c474d', u, wy + wh / 2, -.005, {cast: false, bare: 1});
      put(g, surround(arch + '', ww, wh, arch), ST, u, wy, .02, {cast: false});
      put(g, rbox(.035, wh - .05, .04, .01), ST, u, wy + wh / 2 - .03, .01, {cast: false, bare: 1}); put(g, rbox(ww, .03, .04, .01), ST, u, wy + wh * .7, .01, {cast: false, bare: 1});
      if (!arch) { put(g, soft('ped', .16, .02, s => { s.moveTo(-.55, 0); s.lineTo(.55, 0); s.quadraticCurveTo(0, .32, -.55, 0); }), ST, u, wy + wh + .12, .06, {cast: false}); }
      else put(g, soft('key', .1, .015, s => { s.moveTo(-.07, 0); s.lineTo(.07, 0); s.lineTo(.1, .2); s.lineTo(-.1, .2); s.lineTo(-.07, 0); }), ST, u, wy + wh - .08, .05, {cast: false});
      if (f === 1 || f === 4) continue; // these floors share one long balcony
      put(g, rbox(1.1, .08, .3, .03), ST, u, wy, .15, {cast: false}); for (let b = 0; b < 9; b++) put(g, cyl(.007, .007, .5, 5), IR, u - .45 + b * .1125, wy + .28, .27, {cast: false, bare: 1}); put(g, rod([[u - .52, wy + .53, .27], [u + .52, wy + .53, .27]], .014, .014, 2), IR, 0, 0, 0, {cast: false});
    }
    if (f === 1 || f === 4) { const y = low + .55; put(g, rbox(span + .2, .1, .4, .04), ST, 0, y, .2, {cast: false}); for (let b = 0; b < 86; b++) put(g, cyl(.007, .007, .5, 5), IR, -span / 2 + b * span / 85, y + .3, .37, {cast: false, bare: 1}); put(g, rod([[-span / 2 - .1, y + .56, .37], [span / 2 + .1, y + .56, .37]], .016, .016, 2), IR, 0, 0, 0, {cast: false}); for (let b = 0; b < 12; b++) put(g, soft('brk', .04, .01, s => { s.moveTo(0, 0); s.lineTo(.2, 0); s.quadraticCurveTo(.05, -.05, 0, -.25); s.lineTo(0, 0); }), ST2, -span / 2 + .2 + b * (span - .4) / 11, y - .05, .02, {r: [0, -PI / 2, 0], cast: false}); }
  }
}
// an iron lattice tower and a domed church on the skyline
function tower(root, x, z, H) {
  const g = new THREE.Group(); g.position.set(x, GROUND, z); root.add(g); const W = y => 7.5 * (1 - y / H) ** 2.3 + .35, IR = '#6e6762', lat = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const P = []; for (let i = 0; i <= 12; i++) { const y = H * .93 * i / 12; P.push([sx * W(y), y, sz * W(y)]); } put(g, rod(P, .5, .12, 30), IR, 0, 0, 0, {cast: false}); }
  for (let i = 0; i < 26; i++) { const y0 = H * .93 * i / 26, y1 = H * .93 * (i + 1) / 26, a = W(y0), b = W(y1); for (const [p, q] of [[[a, -a], [b, b]], [[-a, -a], [b, -b]]]) for (const [s1, s2] of [[1, 1], [-1, 1]]) { lat.push(s1 * a, y0, s2 * a * (p[1] < 0 ? -1 : 1), -s1 * b, y1, s2 * b * (p[1] < 0 ? -1 : 1)); lat.push(s2 * a * (p[1] < 0 ? -1 : 1), y0, s1 * a, s2 * b * (p[1] < 0 ? -1 : 1), y1, -s1 * b); } }
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lat, 3)), new THREE.LineBasicMaterial({color: IR})); g.add(l);
  for (const [t, k] of [[.13, 1.25], [.38, 1.12], [.75, 1.3]]) { const y = H * t, w = W(y) * 2 * k; put(g, box(w, .55, w), IR, 0, y, 0, {cast: false}); put(g, box(w * 1.04, .12, w * 1.04), '#857c75', 0, y + .32, 0, {cast: false}); }
  for (const [sx, sz, r] of [[0, 1, 0], [0, -1, 0], [1, 0, PI / 2], [-1, 0, PI / 2]]) { const a = new THREE.Group(); a.position.set(sx * W(H * .06), 0, sz * W(H * .06)); a.rotation.y = r; g.add(a); put(a, ring(W(H * .06) * .8, .22, PI), IR, 0, 0, 0, {cast: false, s: [1, .75, 1]}); }
  put(g, cyl(.25, .5, H * .07, 8), IR, 0, H * .965, 0, {cast: false}); put(g, cyl(.05, .1, H * .06, 6), IR, 0, H * 1.03, 0, {cast: false, bare: 1});
}
function church(root, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); const S = '#c7bcb0', Z = '#8f8e98', base = -2.5; building(root, x, z, 14, 14, base, 2, {flat: true});
  put(g, cyl(4.4, 4.4, 4.5, 32), S, 0, base + 2.4, 0, {cast: false}); put(g, cyl(4.9, 4.9, .4, 32), '#d6ccc0', 0, base + 4.8, 0, {cast: false}); for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; put(g, cyl(.22, .26, 4.2, 10), '#d6ccc0', cos(a) * 4.7, base + 2.4, sin(a) * 4.7, {cast: false}); if (i % 2) put(g, rbox(.9, 2.2, .1, .05), '#5a565c', cos(a) * 4.42, base + 2.6, sin(a) * 4.42, {cast: false, bare: 1, r: [0, -a + PI / 2, 0]}); }
  put(g, lathe([4.4, 0, 4.25, 1.4, 3.6, 3, 2.4, 4.3, 1.1, 5, .6, 5.15], 32, 3), Z, 0, base + 5, 0, {cast: false}); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, P = [[4.42, 0], [4.28, 1.4], [3.63, 3], [2.43, 4.3], [1.12, 5]].map(([r, y]) => [cos(a) * r, y, sin(a) * r]); put(g, rod(P, .09, .07, 16), '#a9a6ae', 0, base + 5, 0, {cast: false}); }
  put(g, cyl(.7, .75, 1.6, 12), S, 0, base + 10.9, 0, {cast: false}); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; put(g, cyl(.08, .08, 1.5, 6), '#d6ccc0', cos(a) * .78, base + 10.9, sin(a) * .78, {cast: false, bare: 1}); } put(g, lathe([.8, 0, .6, .5, .2, .9, .08, 1.3, .03, 2], 16, 3), Z, 0, base + 11.7, 0, {cast: false}); put(g, dot(.15), '#b5a37c', 0, base + 13.8, 0, {cast: false});
}
export function makeCity(scene) {
  const root = new THREE.Group(); scene.add(root);
  // our own building: the room is its top floor, opened up like a doll's house
  building(root, .12, .12, 9.5, 9.5, -.31, 0, {flat: true, plain: true}); facade(root, .12, 4.87, 0, 9.5); facade(root, 4.87, .12, PI / 2, 9.5);
  // street lamps and plane trees far below
  const rnd = (() => { let s = 23; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  // neighbours sharing our walls, then the blocks across the streets, then the city beyond
  const lots = [[-9.4, .12, 9.3, 9.5, -1.4, 1, {skip: ['1,0']}], [.12, -9.4, 9.5, 9.3, -1.1, 2, {skip: ['0,1']}], [-9.4, -9.4, 9.3, 9.3, -1.6, 3],
    [-9.4, 9.9, 9.3, 6.5, -5.8, 2], [-3, 16.5, 9, 6.4, -4.4, 1], [6.8, 16.5, 8.4, 6.4, -6.6, 3], [15.4, 16.5, 7, 6.4, -3.7, 0],
    [17.2, 6.4, 6.4, 8.6, -5.2, 2], [17.2, -3.2, 6.4, 9.2, -3.9, 1], [17.2, -12.5, 6.4, 8, -6.3, 3], [10.2, -9.4, 5.4, 9.3, -3.2, 0], [10.2, 1.3, 5.4, 7.6, -7, 1]];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { if (abs(i) < 2 && abs(j) < 2) continue; const x = i * 12 + (rnd() - .5) * 2, z = j * 12 + (rnd() - .5) * 2; if (x > 10 && z > 10 && abs(i) < 3 && abs(j) < 3) continue; lots.push([x, z, 8 + rnd() * 3, 8 + rnd() * 3, (i + j < 0 ? -6.5 : -10) + rnd() * 5, floor(rnd() * 4)]); }
  for (const [x, z, w, d, t, k, o] of lots) building(root, x, z, w, d, t, k, o);
  church(root, -36, -24);
  // street below, dimly seen
  { const g = new THREE.Mesh(new THREE.CircleGeometry(75, 48), toon({color: '#6f6866'})); g.rotation.x = -PI / 2; g.position.y = GROUND; root.add(g); }
  for (const [x0, z0, dx, dz, n] of [[6.2, -20, 0, 2.6, 16], [-20, 6.2, 2.6, 0, 16], [13.45, -20, 0, 2.6, 16]]) for (let i = 0; i < n; i++) { const g = new THREE.Group(); g.position.set(x0 + dx * i, GROUND, z0 + dz * i); root.add(g); put(g, cyl(.15, .2, 5, 8), '#6f6359', 0, 2.5, 0, {cast: false, bare: 1}); for (let k = 0; k < 4; k++) put(g, dot(1.5 + rnd() * .5), k % 2 ? '#6f775f' : '#7a826a', (rnd() - .5) * 1.4, 5.6 + rnd(), (rnd() - .5) * 1.4, {cast: false}); }
  root.traverse(o => { if (o.isMesh) o.frustumCulled = true; });
  bake(root);
  return root;
}
