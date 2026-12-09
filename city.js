// The room is the top floor of a Paris building; the neighbours stand around it.
import * as THREE from 'three';
import {put, box, rbox, cyl, dot, lathe, soft, toon, bake} from './models.js';
const {sin, cos, PI, floor, abs} = Math;
const GROUND = -26, BAY = 1.6, FLOOR = 3;

function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
// 4 bays by 4 floors of stone, tall windows with iron railings
const BW = 128, BH = 240;
const lit = []; const facade = canvas(BW * 4, BH * 4, (x, w, h) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
  for (let f = 0; f < 4; f++) { const y0 = f * BH; x.fillStyle = '#e4e0dc'; x.fillRect(0, y0 + BH - 14, w, 14); x.fillStyle = '#d6d1cc'; x.fillRect(0, y0 + BH - 16, w, 3);
    for (let i = 0; i < 4; i++) { const a = i * BW + BW / 2, top = y0 + 46, ww = 50, wh = 128;
      x.fillStyle = '#ece8e4'; x.fillRect(a - ww / 2 - 9, top - 9, ww + 18, wh + 14); if (f % 2) { x.beginPath(); x.moveTo(a - ww / 2 - 14, top - 10); x.quadraticCurveTo(a, top - 34, a + ww / 2 + 14, top - 10); x.fill(); }
      x.fillStyle = '#58545b'; x.beginPath(); x.roundRect(a - ww / 2, top, ww, wh, [8, 8, 0, 0]); x.fill(); lit.push([a - ww / 2, top, ww, wh]);
      x.fillStyle = '#ece8e4'; x.fillRect(a - 2, top, 4, wh); x.fillRect(a - ww / 2, top + 44, ww, 3);
      x.strokeStyle = '#2f2a2b'; x.lineWidth = 3; const ry = top + wh - 34; x.strokeRect(a - ww / 2 - 8, ry, ww + 16, 38); x.lineWidth = 2; for (let k = -ww / 2; k < ww / 2 + 8; k += 9) { x.beginPath(); x.moveTo(a + k, ry); x.lineTo(a + k, ry + 38); x.stroke(); } x.beginPath(); x.ellipse(a, ry + 19, 9, 12, 0, 0, 7); x.stroke(); } }
  x.fillStyle = '#00000010'; for (let i = 0; i < 40; i++) { const u = Math.random() * w; x.fillRect(u, Math.random() * h, 2 + Math.random() * 3, 60 + Math.random() * 160); }
});
const glow = canvas(BW * 4, BH * 4, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, BW * 4, BH * 4); for (const [a, b, w, h] of lit) if (Math.random() < .42) { x.fillStyle = Math.random() < .6 ? '#ffcf8a' : '#ffe2b4'; x.globalAlpha = .6 + Math.random() * .4; x.beginPath(); x.roundRect(a, b, w, h - 30, [8, 8, 0, 0]); x.fill(); } });
const STONE = ['#c8bdb1', '#bfb4aa', '#cdc1b3', '#b9afa8'], ZINC = '#7e7c88', POT = '#987766';
export const facadeMats = STONE.map(c => toon({color: c, map: facade, emissive: '#ffd090', emissiveMap: glow, emissiveIntensity: 0}));

// a box whose windows are the right size on every side
function block(w, H, d) { const g = new THREE.BoxGeometry(w, H, d), uv = g.attributes.uv; for (let f = 0; f < 6; f++) { const across = f < 2 ? d : w, up = f === 2 || f === 3 ? .01 : H; for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * across / (BAY * 4), uv.getY(i) * up / (FLOOR * 4)); } return g; }
function building(root, x, z, w, d, top, k, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); const H = top - GROUND, m = facadeMats[k % 4];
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

export function makeCity(scene) {
  const root = new THREE.Group(); scene.add(root);
  // our own building: the room is its top floor, opened up like a doll's house
  building(root, .12, .12, 9.5, 9.5, -.31, 0, {flat: true});
  // street lamps and plane trees far below
  const rnd = (() => { let s = 23; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  // neighbours sharing our walls, then the blocks across the streets, then the city beyond
  const lots = [[-9.4, .12, 9.3, 9.5, -1.4, 1, {skip: ['1,0']}], [.12, -9.4, 9.5, 9.3, -1.1, 2, {skip: ['0,1']}], [-9.4, -9.4, 9.3, 9.3, -1.6, 3],
    [-9.4, 9.9, 9.3, 6.5, -5.8, 2], [-3, 16.5, 9, 6.4, -4.4, 1], [6.8, 16.5, 8.4, 6.4, -6.6, 3], [15.4, 16.5, 7, 6.4, -3.7, 0],
    [17.2, 6.4, 6.4, 8.6, -5.2, 2], [17.2, -3.2, 6.4, 9.2, -3.9, 1], [17.2, -12.5, 6.4, 8, -6.3, 3], [10.2, -9.4, 5.4, 9.3, -3.2, 0], [10.2, 1.3, 5.4, 7.6, -7, 1]];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { if (abs(i) < 2 && abs(j) < 2) continue; const x = i * 12 + (rnd() - .5) * 2, z = j * 12 + (rnd() - .5) * 2; if (x > 10 && z > 10 && abs(i) < 3 && abs(j) < 3) continue; lots.push([x, z, 8 + rnd() * 3, 8 + rnd() * 3, (i + j < 0 ? -6.5 : -10) + rnd() * 5, floor(rnd() * 4)]); }
  for (const [x, z, w, d, t, k, o] of lots) building(root, x, z, w, d, t, k, o);
  // a hazy dome and spire on the skyline
  { const g = new THREE.Group(); g.position.set(-34, 0, -30); root.add(g); put(g, cyl(4.2, 4.2, 30, 24), STONE[2], 0, GROUND + 15 + 4, 0, {cast: false}); put(g, lathe([4.4, 0, 4.2, 1.6, 3.2, 3.8, 1.4, 5.2, .6, 5.6, .5, 6.2, .55, 7.5, .001, 8.2], 24, 3), '#8f8e98', 0, 8.6, 0, {cast: false}); }
  { const g = new THREE.Group(); g.position.set(-14, 0, -40); root.add(g); put(g, box(3.4, 34, 3.4), STONE[1], 0, GROUND + 17 + 2, 0, {cast: false}); put(g, lathe([1.9, 0, 1.5, 2, .6, 7, .001, 10], 8, 2), '#8f8e98', 0, 10, 0, {cast: false}); }
  // street below, dimly seen
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), toon({color: '#6f6866'})); g.rotation.x = -PI / 2; g.position.y = GROUND; root.add(g); }
  for (const [x0, z0, dx, dz, n] of [[6.2, -20, 0, 2.6, 16], [-20, 6.2, 2.6, 0, 16], [13.45, -20, 0, 2.6, 16]]) for (let i = 0; i < n; i++) { const g = new THREE.Group(); g.position.set(x0 + dx * i, GROUND, z0 + dz * i); root.add(g); put(g, cyl(.15, .2, 5, 8), '#6f6359', 0, 2.5, 0, {cast: false, bare: 1}); for (let k = 0; k < 4; k++) put(g, dot(1.5 + rnd() * .5), k % 2 ? '#6f775f' : '#7a826a', (rnd() - .5) * 1.4, 5.6 + rnd(), (rnd() - .5) * 1.4, {cast: false}); }
  root.traverse(o => { if (o.isMesh) o.frustumCulled = true; });
  bake(root);
  return root;
}
