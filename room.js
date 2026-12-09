import * as THREE from 'three';
import {put, box, cyl, ball, ring, cut, ink, toon, bake, build, kindOf, HANG} from './models.js';
import {makeCat} from './cat.js';
const $ = id => document.getElementById(id), {sin, cos, PI, min, max, abs, exp} = Math;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => min(b, max(a, v)), ease = t => 1 - (1 - t) ** 3;

/* ---------- saved list ---------- */
const KEY = 'shopping.room.v1', CATS = {makeup: 'Makeup', stationery: 'Stationery', food: 'Food', clothes: 'Clothes', etc: 'Etc.'};
const thing = (cat, name) => ({id: Math.random().toString(36).slice(2) + Date.now().toString(36), cat, name, price: null, got: false});
let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (!S || !Array.isArray(S.items)) S = {demo: true, items: [['makeup', 'Lipstick'], ['makeup', 'Cushion'], ['makeup', 'Perfume'], ['stationery', 'Notebook'], ['stationery', 'Blue pen'], ['stationery', 'Stickers'], ['food', 'Milk'], ['food', 'Strawberries'], ['food', 'Bread'], ['food', 'Ramen'], ['clothes', 'Navy shirt'], ['clothes', 'Jeans'], ['clothes', 'Black coat'], ['clothes', 'Sneakers'], ['etc', 'Candle'], ['etc', 'Headphones'], ['etc', 'Vinyl']].map(a => thing(...a))};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

/* ---------- stage ---------- */
let R; try { R = new THREE.WebGLRenderer({canvas: $('room'), antialias: true, alpha: true}); } catch { $('where').textContent = 'This browser cannot show 3D.'; throw new Error('no WebGL'); }
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 60);
const hemi = new THREE.HemisphereLight('#ffffff', '#cfc4ba', 2.1), sun = new THREE.DirectionalLight('#fff4e6', 1.2), lampLight = new THREE.PointLight('#ffcf96', 0, 14, 1.4);
sun.position.set(6, 10, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -8, right: 8, top: 8, bottom: -8, far: 30}); sun.shadow.normalBias = .03; sun.shadow.radius = 5;
scene.add(hemi, sun, lampLight);
const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
const C = {wallA: '#b4b6b0', wallB: '#a6a8a3', trim: '#9b9d97', white: '#d9d5cb', w1: '#7c6655', w2: '#645246', w3: '#8e7967', steel: '#3c3e40', brass: '#a38a56', fridge: '#85908f', kraft: '#a98d62', navy: '#4d5a6b', olive: '#74785c', rust: '#a0634a'};
let nk = 0;

/* ---------- the room ---------- */
const frame4 = (g, w, h, t, d, c, x, y, z) => { for (const s of [-1, 1]) { put(g, box(t, h, d), c, x + s * (w / 2 - t / 2), y, z); put(g, box(w - t * 2, t, d), c, x, y + s * (h / 2 - t / 2), z); } };
const FLAT = [PI / 2, 0, 0], SIDE = [0, 0, PI / 2];
const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const sheet = (p, tex, w, h, x, y, z, r, lit = true) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? toon({map: tex}) : new THREE.MeshBasicMaterial({map: tex})); m.position.set(x, y, z); if (r) m.rotation.set(...r); m.receiveShadow = lit; p.add(m); return m; };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function handle(g, x, y, z, h = .5) { put(g, box(.025, h, .025), C.steel, x, y, z + .045); for (const s of [-1, 1]) put(g, box(.025, .025, .05), C.steel, x, y + s * (h / 2 - .03), z + .02); }
function pull(g, x, y, z, w = .28) { put(g, box(w, .022, .022), C.steel, x, y, z + .035); for (const s of [-1, 1]) put(g, box(.022, .022, .04), C.steel, x + s * (w / 2 - .03), y, z + .015); }
const spines = ['#a0634a', '#4d5a6b', '#74785c', '#b08d52', '#3f4244', '#ded9cf', '#6d6a75'];
function books(g, x0, x1, y, z, hs = .36) { let x = x0; while (x < x1) { const w = .045 + rnd() * .05, h = hs + rnd() * .14, c = spines[rnd() * 7 | 0]; put(g, box(w, h, .28), c, x + w / 2, y + h / 2, z); put(g, box(w * .6, .015, .29), c === '#ded9cf' ? C.steel : '#ded9cf', x + w / 2, y + h * .78, z, {bare: 1}); put(g, box(w * .6, .03, .29), c === '#ded9cf' ? C.steel : '#ded9cf', x + w / 2, y + h * .2, z, {bare: 1}); x += w + .004; } }

const shell = group(scene);
const slab = group(shell); slab.userData.floor = true; put(slab, box(9.6, .3, 9.6), '#6f5a48', .1, -.152, .1);
sheet(slab, picture(1536, 1536, (x, w) => { // floorboards
  const cs = ['#93806d', '#8b7865', '#9a8875', '#8f7c69', '#968371']; for (let r = 0; r < 24; r++) { const top = r * w / 24; let l = -rnd() * 300; while (l < w) { const len = 260 + rnd() * 320; x.fillStyle = cs[rnd() * 5 | 0]; x.fillRect(l, top, len, w / 24); x.strokeStyle = '#6d543f55'; x.lineWidth = 1.2; for (let i = 0; i < 4; i++) { const y = top + 8 + rnd() * 48; x.beginPath(); x.moveTo(l + 8, y); x.bezierCurveTo(l + len * .3, y + rnd() * 10 - 5, l + len * .6, y + rnd() * 10 - 5, l + len - 8, y); x.stroke(); } if (rnd() < .25) { x.beginPath(); x.ellipse(l + len * rnd(), top + 32, 9, 4, 0, 0, 7); x.stroke(); } x.strokeStyle = '#5a4433'; x.lineWidth = 2; x.strokeRect(l, top, len, w / 24); x.fillStyle = '#5a4433'; for (const n of [8, len - 8]) for (const v of [14, 50]) x.fillRect(l + n, top + v, 3, 3); l += len; } } }), 9.6, 9.6, .1, .001, .1, [-PI / 2, 0, 0]);
put(shell, box(9.6, 5, .25), C.wallA, .1, 2.2, -4.62, {cast: false}); put(shell, box(.25, 5, 9.6), C.wallB, -4.62, 2.2, .1, {cast: false});
for (const [w, h, d, y, c] of [[9.3, .26, .05, .13, C.white], [9.3, .04, .07, .28, C.white], [9.3, .05, .04, 4.25, C.trim], [9.3, .12, .08, 4.62, C.trim]]) { put(shell, box(w, h, d), c, .15, y, -4.47, {cast: false}); put(shell, box(d, h, w), c, -4.47, y, .15, {cast: false}); }
for (const [x, y, z, r] of [[2.45, .5, -4.48, 0], [-4.48, .5, 1.25, PI / 2]]) { const o = group(shell, x, y, z, r); put(o, box(.2, .26, .02), C.white); for (const s of [-1, 1]) { put(o, box(.11, .08, .025), '#c9c4ba', 0, s * .06); for (const e of [-1, 1]) put(o, box(.012, .03, .03), C.steel, e * .025, s * .06, 0, {bare: 1}); } }
{ const o = group(shell, 2.58, 1.6, -4.48); put(o, box(.16, .24, .02), C.white); put(o, box(.05, .1, .04), '#c9c4ba'); }
const rug = group(scene, .3, .012, .7, .06); put(rug, box(4, .02, 2.9), '#5b5f5c', 0, 0, 0, {cast: false});
sheet(rug, picture(800, 580, (x, w, h) => { x.fillStyle = '#6a6e69'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b9b2a2'; x.lineWidth = 5; x.strokeRect(30, 30, w - 60, h - 60); x.strokeStyle = '#8c4f3b'; x.strokeRect(44, 44, w - 88, h - 88); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const a = 115 + i * 114, b = 110 + j * 120; x.strokeStyle = '#b9b2a2'; x.lineWidth = 4; for (const s of [46, 30, 14]) { x.beginPath(); x.moveTo(a, b - s); x.lineTo(a + s, b); x.lineTo(a, b + s); x.lineTo(a - s, b); x.closePath(); if (s === 14) { x.fillStyle = (i + j) % 2 ? '#8c4f3b' : '#3f4a57'; x.fill(); } x.stroke(); } } x.strokeStyle = '#0000001a'; x.lineWidth = 1; for (let y = 0; y < h; y += 4) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } }), 4, 2.9, 0, .0125, 0, [-PI / 2, 0, 0]);
for (let i = 0; i < 48; i++) for (const s of [-1, 1]) put(rug, box(.12, .008, .014), '#b9b2a2', s * 2.06, -.004, -1.42 + i * .0604, {bare: 1, cast: false, r: [0, (rnd() - .5) * .4, 0]});

const F = {};
// spot: position; face: which way it looks; view: what the camera frames when you walk up to it
function furn(id, x, z, face, tagY, view, per) { const g = group(scene, x, 0, z, face); g.userData.go = id; return F[id] = {id, g, face, tagY, view, per, open: 0, anim() {}}; }

{ // clothes: wardrobe
  const f = furn('clothes', -3.05, -3.85, 0, 4.1, {y: 1.95, w: 2.7, h: 3.5}, 7), g = f.g; f.turn = .22;
  put(g, box(2.4, 3.3, .05), C.w2, 0, 1.88, -.52); for (let i = -5; i <= 5; i++) put(g, box(.008, 3.2, .006), '#4f3c2d', i * .2, 1.88, -.492, {bare: 1});
  for (const s of [-1, 1]) { put(g, box(.06, 3.4, 1.06), C.w1, s * 1.17, 1.85); put(g, box(.03, 2.9, .03), C.w2, s * 1.13, 1.9, .46); }
  put(g, box(2.4, .06, 1.06), C.w1, 0, 3.55); put(g, box(2.52, .06, 1.16), C.w2, 0, 3.61, .02); put(g, box(2.46, .04, 1.1), C.w1, 0, 3.66, .01); put(g, box(2.4, .05, 1.06), C.w1, 0, .58); put(g, box(2.3, .12, .96), C.w2, 0, .08);
  for (const s of [-1, 1]) { put(g, box(1.12, .38, .05), C.w3, s * .575, .36, .51); frame4(g, 1.04, .3, .02, .012, C.w2, s * .575, .36, .54); pull(g, s * .575, .36, .54, .34); }
  put(g, box(2.28, .04, .98), C.w3, 0, 1.2, -.02); put(g, box(2.28, .07, .03), C.w2, 0, 1.2, .47); put(g, cyl(.025, .025, 2.26), C.steel, 0, 3.05, .08, {r: SIDE}); for (const s of [-1, 1]) put(g, cyl(.06, .06, .03), C.steel, s * 1.12, 3.05, .08, {r: SIDE});
  { const h = group(g, 1, 3.05, .08); put(h, ring(.03, .007, 4.4), C.steel, 0, .02, 0, {r: [0, 0, -.8]}); for (const s of [-1, 1]) put(h, box(.22, .014, .02), C.w3, s * .09, -.06, 0, {r: [0, 0, -s * .32]}); }
  for (let i = 0; i < 3; i++) put(g, box(.5, .07, .55), ['#4d5a6b', '#ded9cf', '#74785c'][i], -.75, .64 + i * .075, -.05); put(g, box(.5, .24, .6), C.kraft, .1, .73, -.05); put(g, box(.54, .06, .64), '#8f7850', .1, .86, -.05); put(g, box(.14, .07, .01), C.white, .1, .74, .255);
  { const b = group(g, -.55, 3.68, -.05); put(b, box(.9, .42, .6), '#5a4a3c', 0, .21); for (const x of [-.28, .28]) put(b, box(.06, .43, .61), '#3e332a', x, .212); put(b, ring(.09, .015, PI), '#3e332a', 0, .4, .0); for (const s of [-1, 1]) for (const z of [-1, 1]) put(b, box(.08, .08, .08), C.brass, s * .42, .04, z * .27); put(b, box(.12, .08, .02), C.brass, 0, .3, .305); }
  { const b = group(g, .6, 3.68, -.05); put(b, box(.6, .26, .5), C.white, 0, .13); put(b, box(.64, .06, .54), '#c9c4ba', 0, .27); put(b, box(.2, .1, .01), C.kraft, 0, .13, .255); }
  const doors = [-1, 1].map(s => { const h = group(g, s * 1.17, 2.08, .55); put(h, box(1.16, 2.92, .045), C.w1, -s * .585, 0); for (const [y, t] of [[.72, 1.3], [-.72, 1.3]]) { frame4(h, .94, t, .06, .03, C.w2, -s * .585, y, .03); put(h, box(.78, t - .16, .012), C.w3, -s * .585, y, .027); for (let i = -3; i <= 3; i++) put(h, box(.005, t - .2, .004), C.w2, -s * .585 + i * .11, y, .035, {bare: 1}); } handle(h, -s * 1.08, 0, .04, .55); for (const y of [-1.15, 0, 1.15]) put(h, cyl(.02, .02, .14), C.brass, 0, y, .02); if (s > 0) put(h, cyl(.014, .014, .01), C.steel, -1.08, -.4, .025, {r: FLAT}); for (const x of [.4, .8]) { put(h, box(.03, .06, .03), C.steel, -s * x, 1.1, -.035); put(h, box(.035, .9, .012), x > .5 ? '#3e332a' : '#4d5a6b', -s * x, .65, -.04); } return h; });
  f.anim = o => doors.forEach((d, i) => d.rotation.y = (i ? 1 : -1) * o * 2.3);
  f.slots = list => { let h = 0, b = 0; return list.map(i => { const want = HANG.has(kindOf(i.name, i.cat)), rod = want ? h < 4 : b >= 3; return rod ? {x: -.78 + h++ * .52, y: 3.0, z: .08, s: 1.15, hang: 1} : {x: -.66 + b++ * .66, y: 1.225, z: .15, s: 1.15}; }); };
}
{ // makeup: dressing table, walnut and black steel
  const f = furn('makeup', -.25, -3.95, 0, 3.35, {y: 1.95, w: 2.5, h: 2.3}, 8), g = f.g;
  put(g, box(2.3, .05, .95), C.w1, 0, 1.235); put(g, box(2.2, .24, .86), C.w2, 0, 1.09); for (const x of [-.98, .98]) { for (const z of [-.36, .36]) { put(g, box(.04, .98, .04), C.steel, x, .49, z); put(g, box(.06, .02, .06), C.steel, x, .01, z); } put(g, box(.03, .03, .7), C.steel, x, .2, 0); } put(g, box(1.94, .03, .03), C.steel, 0, .2, -.36);
  const dr = [-.54, .54].map(x => { const d = group(g, x, 1.09, .43); put(d, box(1.04, .2, .03), C.w3); frame4(d, 1, .16, .012, .008, C.w2, 0, 0, .018); pull(d, 0, 0, .015, .3); put(d, box(.98, .02, .5), C.w2, 0, -.08, -.26); return d; });
  put(g, box(1.8, .04, .3), C.w3, 0, 1.46, -.28); for (const x of [-.85, 0, .85]) put(g, box(.04, .19, .28), C.w2, x, 1.355, -.28); for (const x of [-.6, .3]) { put(g, box(.32, .13, .24), '#5a4a3c', x, 1.33, -.27); put(g, cyl(.018, .018, .02), C.brass, x, 1.33, -.14, {r: FLAT}); }
  for (const s of [-1, 1]) { put(g, box(.04, 1.5, .04), C.steel, s * .78, 2, -.42); put(g, cyl(.035, .035, .05), C.brass, s * .75, 2.3, -.38, {r: SIDE}); } put(g, box(1.7, .03, .16), C.steel, 0, 1.27, -.42);
  const mir = group(g, 0, 2.3, -.38); frame4(mir, 1.44, 1.3, .05, .06, C.steel, 0, 0, 0); put(mir, box(1.36, 1.22, .03), '#8d999c', 0, 0, 0, {bare: 1}); for (const [x, w] of [[-.28, .16], [-.06, .05]]) put(mir, cut([x, -.5, x + w, -.5, x + w + .42, .5, x + .42, .5], .004), '#a5b0b2', 0, 0, .018, {bare: 1, cast: false});
  put(mir, box(.16, .16, .004), '#d1b978', .52, .42, .035, {r: [0, 0, -.1]}); for (const y of [.03, 0, -.03]) put(mir, box(.1, .007, .006), C.steel, .52, .42 + y, .036, {bare: 1});
  const glow = new THREE.MeshBasicMaterial({color: '#b5afa3'}); { const l = group(g, 0, 3.12, -.5); put(l, box(.2, .1, .03), C.steel); put(l, box(.03, .03, .2), C.steel, 0, 0, .1); put(l, box(1, .07, .07), C.steel, 0, 0, .22); put(l, box(.94, .02, .05), glow, 0, -.04, .22, {bare: 1, cast: false}); }
  { const t = group(g, -1.2, .95, .1); put(t, box(.03, .03, .5), C.steel, .02); put(t, box(.025, .5, .38), '#a9a69d', -.01, -.22); for (const y of [-.36, -.4]) put(t, box(.03, .015, .385), '#4d5a6b', -.01, y, 0, {bare: 1}); }
  { const j = group(g, 1, 1.26, -.28); put(j, cyl(.08, .075, .2), '#8f8c86', 0, .1); for (let i = 0; i < 4; i++) { put(j, cyl(.01, .01, .3), C.steel, (i - 1.5) * .03, .24, 0, {r: [0, 0, (1.5 - i) * .12]}); put(j, cyl(.018, .01, .07), C.w2, (i - 1.5) * .052, .41, 0, {r: [0, 0, (1.5 - i) * .12]}); } }
  const st = group(g, .1, 0, 1.15); put(st, cyl(.36, .36, .05, 32), C.w1, 0, .75); put(st, cyl(.33, .33, .03, 32), C.steel, 0, .71); for (let i = 0; i < 4; i++) put(st, cyl(.018, .018, .74), C.steel, sin(i * PI / 2 + .78) * .3, .36, cos(i * PI / 2 + .78) * .3, {r: [-cos(i * PI / 2 + .78) * .1, 0, sin(i * PI / 2 + .78) * .1]}); put(st, ring(.31, .012), C.steel, 0, .26, 0, {r: FLAT});
  const a = new THREE.Color('#b5afa3'), b = new THREE.Color('#fff0cf');
  f.anim = o => { glow.color.lerpColors(a, b, max(o, nk)); st.position.x = .1 + o * 1.35; dr[0].position.z = .43 + o * .16; mir.rotation.x = -.05 * o; };
  f.slots = list => list.map((_, i) => ({x: -.75 + i % 4 * .5, y: i < 4 ? 1.262 : 1.482, z: i < 4 ? .18 : -.27, s: .85}));
}
{ // food: fridge
  const f = furn('food', 3.5, -3.85, 0, 3.75, {y: 1.6, w: 2.1, h: 2.9}, 9), g = f.g, INN = '#c6cac7';
  put(g, box(1.7, 2.8, .06), INN, 0, 1.58, -.5); for (const s of [-1, 1]) { put(g, box(.08, 2.85, 1.06), C.fridge, s * .83, 1.58); put(g, box(.02, 2.7, .95), INN, s * .785, 1.58); for (const x of [-.3, .3]) put(g, cyl(.05, .04, .14), C.steel, s * .7, .07, x); for (const y of [1.06, 1.9]) put(g, box(.03, .03, .85), '#a9aeac', s * .765, y - .04); }
  put(g, box(1.74, .1, 1.06), C.fridge, 0, 3.0); put(g, box(1.74, .1, 1.06), C.fridge, 0, .19); put(g, box(1.6, .1, .03), C.steel, 0, .1, .5); for (let i = 0; i < 16; i++) put(g, box(.012, .08, .04), '#6d7375', -.75 + i * .1, .1, .5, {bare: 1});
  for (const y of [1.06, 1.9]) { put(g, box(1.52, .02, .88), '#b7c0c0', 0, y, -.02); put(g, box(1.52, .045, .02), C.white, 0, y, .43); } for (let i = 0; i < 6; i++) put(g, box(.7, .012, .01), '#a9aeac', 0, 2.55 + i * .04, -.465, {bare: 1});
  put(g, box(.3, .06, .16), C.white, 0, 2.9, 0);
  const d = group(g, .86, 1.58, .56); put(d, box(1.72, 2.1, .1), C.fridge, -.86, -.4); put(d, box(1.72, .76, .1), C.fridge, -.86, 1.06); put(d, box(1.6, 2.76, .03), INN, -.86, 0, -.065); frame4(d, 1.66, 2.82, .03, .03, '#6d7375', -.86, 0, -.06);
  for (const [y, h] of [[.2, .6], [1.0, .4]]) handle(d, -1.6, y, .05, h); put(d, box(.26, .05, .01), C.steel, -.3, 1.28, .052); for (const y of [1.4, -1.4]) put(d, box(.14, .05, .12), C.steel, -.06, y, .01);
  for (const y of [-.9, -.2, .5]) { put(d, box(1.3, .16, .02), '#b7c0c0', -.86, y, -.26); put(d, box(1.3, .02, .18), '#b7c0c0', -.86, y - .08, -.17); for (const s of [-1, 1]) put(d, box(.02, .16, .18), '#b7c0c0', -.86 + s * .65, y, -.17); } [[-1.3, '#74785c', .42], [-1.1, '#a0634a', .36], [-.8, '#5a4a3c', .46], [-.5, '#b08d52', .34]].forEach(([x, c, h], i) => { const y = i < 2 ? -.98 : -.28; put(d, cyl(.07, .07, h * .65), c, x, y + h * .33, -.17); put(d, cyl(.03, .07, h * .2), c, x, y + h * .75, -.17); put(d, cyl(.035, .035, .05), C.steel, x, y + h * .9, -.17); });
  { const n = group(d, -.75, .25, .055); put(n, box(.34, .42, .006), '#ded9cf', 0, 0, 0, {r: [0, 0, .04]}); for (let i = 0; i < 6; i++) put(n, box(i % 3 === 2 ? .14 : .22, .009, .004), C.steel, i % 3 === 2 ? -.05 : 0, .12 - i * .05, .006, {bare: 1}); put(n, cyl(.03, .03, .02), C.rust, 0, .19, .01, {r: FLAT}); put(n, box(.22, .28, .006), '#8f9a94', -.36, .06, 0, {r: [0, 0, -.06]}); put(n, box(.16, .16, .004), C.navy, -.36, .09, .005, {r: [0, 0, -.06], bare: 1}); put(n, cyl(.025, .025, .02), C.steel, -.36, .19, .01, {r: FLAT}); put(n, box(.07, .07, .02), C.brass, -.1, -.4, .01); put(n, box(.06, .09, .02), C.olive, -.3, -.32, .01, {r: [0, 0, .3]}); }
  const l = new THREE.PointLight('#fff4e2', 0, 3); l.position.set(0, 2.6, .4); g.add(l);
  { const m = group(g, .1, 3.05, 0); put(m, box(1.1, .56, .7), '#4a4d4f', 0, .3); put(m, box(.72, .4, .02), '#2f3132', -.14, .3, .36); put(m, box(.58, .28, .01), '#43494c', -.14, .3, .372, {bare: 1}); handle(m, .2, .3, .37, .36); for (let i = 0; i < 9; i++) put(m, box(.05, .03, .01), '#8e999c', .33 + i % 3 * .075, .26 - (i / 3 | 0) * .06, .355, {bare: 1}); put(m, box(.2, .07, .01), '#7f8a68', .405, .42, .355); for (const s of [-1, 1]) put(m, box(.06, .03, .5), C.steel, s * .45, .01); for (let i = 0; i < 6; i++) put(m, box(.01, .2, .3), C.steel, .551, .3, 0, {bare: 1, s: [1, 1, .05]}); }
  f.anim = o => { d.rotation.y = o * 2; l.intensity = o * .6; };
  f.slots = list => list.map((_, i) => ({x: -.48 + i % 3 * .48, y: [1.912, 1.072, .242][i / 3 | 0], z: .1, s: 1}));
}
{ // stationery: desk
  const f = furn('stationery', -3.9, -.45, PI / 2, 3.6, {y: 1.85, w: 2.8, h: 2.1}, 8), g = f.g;
  put(g, box(2.7, .05, 1.05), C.w3, 0, 1.235); put(g, box(2.6, .08, .04), C.w2, 0, 1.17, .44); for (const x of [-1.28, -1.2]) put(g, box(.04, 1.2, .05), C.steel, x, .6, x < -1.25 ? -.45 : .45); put(g, box(.04, .04, .95), C.steel, -1.24, .03, 0); put(g, box(.04, .04, .95), C.steel, -1.24, 1.18, 0);
  put(g, box(.72, 1.14, .9), C.w2, .95, .62); put(g, box(.66, .06, .84), C.steel, .95, .03); const dr = [[.98, .28], [.66, .28], [.29, .38]].map(([y, h]) => { const d = group(g, .95, y, .455); put(d, box(.66, h, .025), C.w3); pull(d, 0, h * .2, .012, .22); put(d, box(.12, .05, .006), C.white, 0, -h * .18, .016); put(d, box(.6, .02, .4), C.w2, 0, -h / 2 + .02, -.2); return d; });
  put(g, box(2.5, .04, .4), C.w1, 0, 2, -.3); put(g, box(2.5, .04, .06), C.w2, 0, 2.02, -.12); for (const x of [-1.23, .2, 1.23]) put(g, box(.04, .74, .38), C.w1, x, 1.62, -.3); books(g, .26, .98, 1.262, -.32); put(g, box(.3, .05, .28), C.navy, -1, 1.29, -.3); put(g, box(.28, .04, .26), '#ded9cf', -1, 1.335, -.3, {r: [0, .15, 0]}); put(g, box(.27, .05, .25), C.rust, -1, 1.38, -.3, {r: [0, -.1, 0]});
  { const c = group(g, 1.14, 1.262, .25); put(c, cyl(.075, .07, .2, 6), C.steel, 0, .1); [['#b08d52', -.1], ['#a0634a', .05], ['#4d5a6b', .16], ['#ded9cf', -.2]].forEach(([k, a], i) => { put(c, cyl(.012, .012, .3, 6), k, a * .25, .22, (i - 1.5) * .02, {r: [0, 0, -a]}); }); }
  put(g, box(.9, .008, .42), '#4b5048', 0, 1.264, .22); for (let i = -4; i <= 4; i++) put(g, box(.003, .002, .4), '#6d7268', i * .1, 1.27, .22, {bare: 1, cast: false}); for (let i = -1; i <= 1; i++) put(g, box(.88, .002, .003), '#6d7268', 0, 1.27, .22 + i * .1, {bare: 1, cast: false});
  const arm = group(g, 1.1, 2.02, -.3); put(arm, cyl(.13, .14, .03), C.steel, 0, .015); const a1 = group(arm, 0, .03, 0), a2 = group(a1, 0, .5, 0), hd = group(a2, 0, .42, 0); for (const z of [-.02, .02]) { put(a1, box(.018, .5, .012), C.steel, 0, .25, z); put(a2, box(.018, .42, .012), C.steel, 0, .21, z); } put(a1, cyl(.035, .035, .07), C.brass, 0, .5, 0, {r: FLAT}); put(a2, cyl(.03, .03, .06), C.brass, 0, .42, 0, {r: FLAT}); put(a1, cyl(.012, .012, .2, 8), C.brass, .04, .16, 0);
  const bulb = new THREE.MeshBasicMaterial({color: '#b5afa3'}); put(hd, cyl(.04, .05, .08), C.steel, 0, .05); put(hd, cyl(.05, .17, .2), C.olive, 0, -.08); put(hd, ball(.06), bulb, 0, -.14, 0, {bare: 1, cast: false});
  const st = group(g, -.2, 0, 1.15); put(st, box(.7, .05, .66), C.w1, 0, .72); put(st, box(.64, .03, .6), '#4b4e50', 0, .755); for (const x of [-.3, .3]) { put(st, box(.04, .7, .04), C.steel, x, .35, -.27); put(st, box(.04, 1.35, .04), C.steel, x, .68, .28); put(st, box(.03, .03, .54), C.steel, x, .25, 0); } put(st, box(.6, .03, .03), C.steel, 0, .25, 0); for (const y of [1.08, 1.25]) put(st, box(.62, .11, .03), C.w1, 0, y, .28);
  { const b = group(g, -.75, 0, -.1); put(b, cyl(.2, .16, .42, 20), '#5d6163', 0, .21); for (const y of [.1, .2, .3]) put(b, cyl(.168 + y * .1, .165 + y * .1, .006), C.steel, 0, y, 0, {bare: 1}); for (const [x, z] of [[-.06, .04], [.07, -.02], [0, .08]]) put(b, new THREE.IcosahedronGeometry(.07, 0), '#ded9cf', x, .42, z); put(b, new THREE.IcosahedronGeometry(.06, 0), '#ded9cf', .38, .06, .3); }
  { const k = group(g, -.2, 2.95, -.53); put(k, box(1.5, .95, .03), '#a58660'); frame4(k, 1.56, 1.01, .05, .05, C.w2, 0, 0, .01); [[-.5, .2, .3, .36, '#ded9cf', .05], [-.12, .24, .26, .26, '#d1b978', -.06], [.25, .12, .34, .46, '#b9c0bd', .03], [-.5, -.25, .34, .24, '#a9b4ad', -.04], [-.1, -.18, .3, .4, '#ded9cf', .04], [.52, -.28, .2, .2, '#c0866f', .1], [.56, .28, .2, .26, '#ded9cf', -.08]].forEach(([x, y, w, h, c, r]) => { put(k, box(w, h, .008), c, x, y, .022, {r: [0, 0, r]}); for (let i = 0; i < 3; i++) put(k, box(w * .6, .008, .004), C.steel, x, y + h * .15 - i * h * .17, .03, {r: [0, 0, r], bare: 1}); put(k, cyl(.016, .016, .03), C.rust, x, y + h * .42, .035, {r: FLAT}); }); put(k, cyl(.004, .004, .85, 6), C.rust, .02, .36, .045, {r: [0, 0, 1.45]}); }
  const a = new THREE.Color('#b5afa3'), b = new THREE.Color('#fff0cf');
  f.anim = o => { bulb.color.lerpColors(a, b, max(o, nk)); a1.rotation.z = -.25 + o * .15; a2.rotation.z = 1.05 + o * .3; hd.rotation.z = -.5 - o * .5; st.position.x = -.2 - o * 1.5; st.rotation.y = o * .5; dr[0].position.z = .455 + o * .22; };
  f.slots = list => list.map((_, i) => ({x: -.9 + i % 4 * (i < 4 ? .56 : .52), y: i < 4 ? 1.268 : 2.02, z: i < 4 ? .2 : -.32, s: .95}));
}
{ // etc: trunk with a lift-out tray
  const f = furn('etc', -3.8, 3.1, PI / 2, 1.75, {y: 1.35, w: 2.5, h: 2.5}, 6), g = f.g;
  const planks = (p, w, h, d, y, z, n) => { for (let i = 0; i < n; i++) put(p, box(w, h / n - .006, d), i % 2 ? '#6b5540' : '#735c46', 0, y - h / 2 + (i + .5) * h / n, z); };
  put(g, box(1.8, .06, 1.05), C.w2, 0, .07); for (const s of [-1, 1]) { planks(g, 1.72, .84, .05, .5, s * .48, 4); for (let i = 0; i < 4; i++) put(g, box(.05, .2, .92), i % 2 ? '#6b5540' : '#735c46', s * .86, .185 + i * .21); for (const x of [-.55, .55]) { put(g, box(.1, .86, .07), '#3e332a', x, .5, s * .48); for (const y of [.15, .38, .62, .85]) put(g, ball(.018), C.brass, x, y, s * .52); } for (const z of [-1, 1]) { put(g, box(.1, .86, .1), C.steel, s * .86, .5, z * .48); for (const y of [.15, .5, .85]) put(g, ball(.014), C.brass, s * .86, y, z * .535); } put(g, ring(.12, .018, PI), '#3e332a', s * .9, .58, 0, {r: [PI, PI / 2, 0]}); put(g, box(.03, .06, .36), C.steel, s * .895, .58); }
  for (const x of [-.75, .75]) for (const z of [-.4, .4]) put(g, cyl(.04, .04, .04), C.steel, x, .03, z, {r: FLAT}); put(g, box(1.6, .03, .88), '#4b4038', 0, .3); put(g, box(.2, .16, .02), C.brass, 0, .82, .515); put(g, cyl(.02, .02, .02), C.steel, 0, .81, .53, {r: FLAT});
  const tray = group(g, 0, .5, 0); put(tray, box(1.56, .03, .44), C.w3, 0, 0, .2); put(tray, box(1.56, .1, .02), C.w2, 0, .03, .42); put(tray, box(1.56, .03, .4), C.w3, 0, .52, -.22); put(tray, box(1.56, .1, .02), C.w2, 0, .55, -.02); for (const s of [-1, 1]) { put(tray, box(.02, .12, .44), C.w2, s * .78, .04, .2); put(tray, box(.02, .6, .03), C.steel, s * .76, .26, -.2); }
  const lid = group(g, 0, .93, -.5); put(lid, box(1.86, .2, 1.08), '#735c46', 0, .1, .52); for (let i = 1; i < 4; i++) put(lid, box(1.865, .012, .008), '#3e332a', 0, .203, i * .26, {bare: 1}); for (const s of [-1, 1]) { put(lid, box(.1, .22, 1.1), '#3e332a', s * .55, .1, .52); for (const z of [0, 1.06]) put(lid, box(.12, .22, .1), C.steel, s * .88, .1, z); for (const z of [.15, .4, .65, .9]) put(lid, ball(.016), C.brass, s * .55, .212, z); } put(lid, box(.2, .1, .02), C.brass, 0, .04, 1.07); put(lid, box(1.7, .01, .92), '#4b4038', 0, -.002, .52, {bare: 1});
  { const p = group(g, -.3, 1.13, 0); lid.attach(p); for (let i = 0; i < 3; i++) put(p, box(.5 - i * .04, .05, .36), [C.navy, '#ded9cf', C.rust][i], 0, .03 + i * .052, 0, {r: [0, i * .12 - .1, 0]}); }
  f.anim = o => { lid.rotation.x = -o * 1.75; tray.position.y = .32 + o * .62; tray.visible = o > .03; };
  f.slots = list => list.map((_, i) => ({x: -.5 + i % 3 * .5, y: i < 3 ? .96 : 1.48, z: i < 3 ? .2 : -.22, s: 1, rise: 1}));
}
{ // paper shopping bag for what has been bought
  const f = furn('bag', 3, 1.5, PI / 4, 1.45, {y: .75, w: 2.2, h: 2}, 6), g = f.g, K1 = C.kraft, K2 = '#94794f';
  for (const z of [-.22, .22]) { put(g, box(.86, .84, .012), K1, 0, .43, z); for (const s of [-1, 1]) put(g, box(.012, .2, .012), K2, s * .22, .78, z * 1.04, {bare: 1}); put(g, ring(.16, .014, PI), C.steel, 0, .84, z); for (const s of [-1, 1]) put(g, box(.06, .06, .02), K2, s * .16, .8, z); } for (const s of [-1, 1]) { put(g, box(.012, .84, .44), K2, s * .43, .43); put(g, box(.004, .84, .006), C.steel, s * .437, .43, 0, {bare: 1}); } put(g, box(.86, .02, .44), K2, 0, .02); put(g, box(.86, .003, .004), C.steel, 0, .18, .227, {bare: 1}); put(g, box(.86, .05, .004), K2, 0, .83, .227, {bare: 1});
  put(g, box(.36, .28, .004), '#ded9cf', 0, .46, .228); put(g, box(.24, .03, .004), C.steel, 0, .52, .231, {bare: 1}); for (let i = 0; i < 3; i++) put(g, box(.2 - i * .04, .01, .004), C.steel, 0, .46 - i * .035, .231, {bare: 1}); put(g, box(.14, .34, .006), '#e6e2d9', .3, .9, .19, {r: [0, 0, -.12]}); for (let i = 0; i < 5; i++) put(g, box(.09, .006, .004), C.steel, .31, 1.02 - i * .03, .195, {bare: 1, r: [0, 0, -.12]});
  f.slots = list => list.map((_, i) => ({x: -.26 + i % 3 * .26, y: .5 + (i > 2 ? .06 : 0), z: i < 3 ? .06 : -.1, s: .85, r: (i % 3 - 1) * -.2}));
}

/* window, blind, radiator */
const win = group(scene, 1.75, 2.75, -4.46);
const sky = picture(512, 640, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fb0b8'); g.addColorStop(1, '#cdd0c9'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#d5d8d4'; for (const [a, b, s] of [[70, 110, 1], [320, 200, .8]]) { x.beginPath(); x.ellipse(a, b, 90 * s, 14 * s, 0, 0, 7); x.ellipse(a + 50 * s, b - 14 * s, 60 * s, 16 * s, 0, 0, 7); x.fill(); } for (const [c, base, n] of [['#98a2a5', 330, 9], ['#7d878a', 420, 7]]) for (let i = 0; i < n; i++) { const bw = w / n, bh = h - base + rnd() * 120; x.fillStyle = c; x.fillRect(i * bw, h - bh, bw - 4, bh); x.fillStyle = '#c3c4b8'; for (let q = 0; q < 24; q++) if (rnd() < .45) x.fillRect(i * bw + 8 + q % 3 * (bw / 3.4), h - bh + 14 + (q / 3 | 0) * 24, 7, 11); } });
const skyMat = sheet(win, sky, 1.4, 1.8, 0, 0, .02, null, false).material;
frame4(win, 1.6, 2, .1, .1, C.trim, 0, 0, .03); frame4(win, 1.42, 1.82, .05, .08, C.steel, 0, 0, .05); put(win, box(.035, 1.8, .06), C.steel, 0, 0, .05); for (const y of [-.3, .3]) put(win, box(1.4, .03, .06), C.steel, 0, y, .05); put(win, box(.03, .14, .05), C.brass, .06, -.1, .1); put(win, box(1.85, .05, .34), C.trim, 0, -1.02, .14); put(win, box(1.7, .1, .05), C.trim, 0, -1.1, .03);
put(win, box(1.66, .12, .14), C.white, 0, 1.02, .14); const slats = []; for (let i = 0; i < 9; i++) { const s = group(win, 0, .93 - i * .075, .15); put(s, box(1.56, .008, .075), '#c9c4ba'); slats.push(s); } put(win, box(1.56, .03, .06), C.white, 0, .26, .15); for (const x of [-.55, .55]) put(win, box(.006, .72, .006), '#8f8c86', x, .62, .19, {bare: 1}); const cord = group(win, .72, .95, .2); put(cord, box(.008, .95, .008), '#8f8c86', 0, -.47, 0, {bare: 1}); put(cord, cyl(.01, .025, .06), C.white, 0, -.97);
{ const m = group(win, -.55, -.995, .16); m.add(build('mug', 'etc')); m.scale.setScalar(.6); books(win, .25, .6, -.995, .14, .22); }
{ const r = group(scene, 1.75, 0, -4.36); for (let i = 0; i < 10; i++) put(r, box(.1, .95, .12), C.white, -.6 + i * .133, .72); for (const y of [.32, 1.1]) put(r, box(1.3, .05, .06), C.white, 0, y); for (const x of [-.6, .6]) put(r, box(.05, .28, .1), C.white, x, .14); put(r, cyl(.02, .02, .5), C.brass, .75, .25); put(r, cyl(.05, .05, .06), C.steel, .75, .5); }
/* snake plant */
const leafy = group(scene, 1.5, 0, -3.7), leaves = []; put(leafy, cyl(.3, .24, .5, 8), '#85837e', 0, .33); put(leafy, cyl(.32, .3, .05, 8), '#75736e', 0, .57); put(leafy, cyl(.27, .27, .02), '#4b3d32', 0, .585); for (let i = 0; i < 3; i++) put(leafy, box(.03, .12, .03), C.w2, sin(i * 2.1) * .2, .06, cos(i * 2.1) * .2); put(leafy, cyl(.28, .28, .02), C.w2, 0, .08);
for (let i = 0; i < 13; i++) { const p = group(leafy, sin(i * 2.4) * .13, .57, cos(i * 2.4) * .13, i * 2.4), q = group(p), h = .65 + rnd() * .75, w = .07; q.rotation.x = .06 + (i % 4) * .07; const pts = k => [-.035 * k, 0, .035 * k, 0, w * k, h * .4, w * .8 * k, h * .75, 0, h, -w * .8 * k, h * .75, -w * k, h * .4]; put(q, cut(pts(1), .016), '#9a9460'); put(q, cut(pts(.78), .02), i % 2 ? '#56664c' : '#62735a', 0, .01, 0, {bare: 1}); for (let j = 1; j < 5; j++) put(q, box(w * 1.1, .012, .024), '#7c8a68', 0, h * j * .17, 0, {bare: 1, r: [0, 0, (j % 2 - .5) * .3]}); leaves.push([q, q.rotation.x, i]); }
/* standing lamp */
const lamp = group(scene, -3.95, 0, 1.55); lamp.userData.lamp = true; for (let i = 0; i < 3; i++) { const l = group(lamp, 0, 1.35, 0, i * 2.094 + .5); put(l, cyl(.016, .02, 1.45, 8), C.w2, 0, -.68, .16, {r: [-.24, 0, 0]}); } put(lamp, cyl(.06, .06, .08), C.steel, 0, 1.38); put(lamp, cyl(.016, .016, 1.1), C.steel, 0, 1.95); for (const y of [1.5, 2.1]) put(lamp, cyl(.024, .024, .04), C.brass, 0, y);
const shadeMat = toon({color: '#b9b2a4', emissive: '#d9a05c', emissiveIntensity: 0}); put(lamp, cyl(.2, .38, .46, 32), shadeMat, 0, 2.7); for (const [r, y] of [[.203, 2.92], [.383, 2.48]]) put(lamp, cyl(r, r, .015, 32), C.steel, 0, y); put(lamp, cyl(.003, .003, .4, 6), C.steel, .2, 2.3); put(lamp, ball(.016), C.brass, .2, 2.1); put(lamp, cyl(.012, .012, .7, 6), C.steel, -.25, .02, .0, {r: [0, 0, PI / 2 - .04]}); lampLight.position.set(-3.4, 2.7, 1.6);
/* clock */
const clock = group(scene, -4.46, 3.85, -.4, PI / 2); put(clock, cyl(.36, .36, .07, 48), C.steel, 0, 0, 0, {r: FLAT}); put(clock, cyl(.325, .325, .08, 48), C.white, 0, 0, 0, {r: FLAT}); for (let i = 0; i < 60; i++) put(clock, box(i % 5 ? .005 : .014, i % 5 ? .018 : .05, .006), C.steel, sin(i * PI / 30) * .285, cos(i * PI / 30) * .285, .043, {bare: 1, cast: false, r: [0, 0, -i * PI / 30]});
const hands = [[.16, .022, C.steel], [.24, .015, C.steel], [.27, .006, C.rust]].map(([l, w, c], i) => { const h = group(clock, 0, 0, .05 + i * .006); put(h, box(w, l, .005), c, 0, l / 2 - .02, 0, {bare: 1, cast: false}); return h; }); put(clock, cyl(.018, .018, .03), C.steel, 0, 0, .055, {r: FLAT});
/* posters */
const poster = (z, y, w, h, draw, c) => { const p = group(scene, -4.46, y, z, PI / 2); frame4(p, w + .1, h + .1, .05, .05, c, 0, 0, 0); sheet(p, picture(w * 400 | 0, h * 400 | 0, draw), w, h, 0, 0, .012); put(p, box(w + .04, h + .04, .01), C.white, 0, 0, 0); };
poster(2.6, 2.75, .95, 1.2, (x, w, h) => { // vowel chart
  x.fillStyle = '#ddd8cd'; x.fillRect(0, 0, w, h); x.fillStyle = '#3f4244'; x.font = '500 30px Helvetica,Arial,sans-serif'; x.fillText('Vowels', 34, 62); x.strokeStyle = '#3f4244'; x.lineWidth = 2.5; const A = [60, 120], B2 = [w - 50, 120], D = [w - 50, 370], E2 = [180, 370]; x.beginPath(); x.moveTo(...A); x.lineTo(...B2); x.lineTo(...D); x.lineTo(...E2); x.closePath(); x.stroke(); x.lineWidth = 1.2; for (const k of [1 / 3, 2 / 3]) { x.beginPath(); x.moveTo(A[0] + (E2[0] - A[0]) * k, 120 + 250 * k); x.lineTo(w - 50, 120 + 250 * k); x.stroke(); } x.beginPath(); x.moveTo(195, 120); x.lineTo(250, 370); x.stroke(); x.font = '26px "Times New Roman",serif'; [['i', 60, 120], ['y', 92, 120], ['ɨ', 195, 120], ['u', w - 62, 120], ['ɯ', w - 100, 120], ['e', 98, 203], ['ø', 132, 203], ['ə', 224, 245], ['o', w - 62, 203], ['ɛ', 138, 287], ['ʌ', w - 100, 287], ['ɔ', w - 62, 287], ['a', 180, 370], ['ɑ', w - 62, 370]].forEach(([s, a, b], i) => { x.fillStyle = '#ddd8cd'; x.fillRect(a - 11, b - 15, 24, 28); x.fillStyle = i % 5 === 4 ? '#8c4f3b' : '#3f4244'; x.fillText(s, a - 6, b + 8); }); x.fillStyle = '#8c4f3b'; x.fillRect(34, h - 46, 60, 8); }, C.steel);
poster(3.65, 2.6, .62, .8, (x, w, h) => { x.fillStyle = '#4d5a6b'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c9c4ba'; x.lineWidth = 1.5; for (let r = 18; r < 96; r += 5) { x.beginPath(); x.arc(w / 2, h * .42, r, 0, 7); x.stroke(); } x.fillStyle = '#a0634a'; x.beginPath(); x.arc(w / 2, h * .42, 30, 0, 7); x.fill(); x.fillStyle = '#4d5a6b'; x.beginPath(); x.arc(w / 2, h * .42, 4, 0, 7); x.fill(); x.fillStyle = '#c9c4ba'; x.font = '500 22px Helvetica,Arial,sans-serif'; x.fillText('Side A', 22, h - 46); x.font = '13px Helvetica,Arial,sans-serif'; x.fillText('33 1/3', 22, h - 24); }, C.w2);
/* record player on a crate */
const deck = group(scene, 3.95, 0, -.75, -PI / 2); deck.userData.deck = true; for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { put(deck, box(1.15, .15, .03), C.w3, 0, .1 + i * .19, s * .42); put(deck, box(.03, .15, .84), C.w3, s * .56, .1 + i * .19); } for (const z of [-1, 1]) put(deck, box(.05, .56, .05), C.w2, s * .53, .28, z * .39); } put(deck, box(1.1, .02, .8), C.w2, 0, .04); for (let i = 0; i < 15; i++) put(deck, box(.02, .42, .44), spines[i % 7], -.42 + i * .058, .28, 0, {r: [0, 0, -.05]});
put(deck, box(1.2, .04, .9), C.w1, 0, .61); put(deck, box(1, .1, .74), C.steel, 0, .7); put(deck, box(1.02, .02, .76), '#8e999c', 0, .755); for (const x of [-.42, .42]) for (const z of [-.3, .3]) put(deck, cyl(.04, .05, .03), '#232425', x, .645, z); const plat = group(deck, -.12, .765, 0); put(plat, cyl(.33, .33, .03, 48), '#8e999c', 0, .015); put(plat, cyl(.315, .315, .012, 48), '#2a2a2b', 0, .037); for (const r of [.15, .19, .23, .27, .3]) put(plat, ring(r, .0015), '#5d5e60', 0, .044, 0, {bare: 1, cast: false, r: FLAT}); put(plat, cyl(.1, .1, .014, 32), C.rust, 0, .038); put(plat, box(.1, .003, .012), C.white, .03, .047, .04, {bare: 1}); put(plat, cyl(.006, .006, .03), C.white, 0, .055);
const needle = group(deck, .38, .78, -.24); put(needle, cyl(.05, .06, .05), C.steel, 0, .02); put(needle, box(.014, .014, .46), '#c9c4ba', 0, .06, .2); put(needle, box(.035, .03, .07), C.steel, 0, .045, .44); put(needle, cyl(.03, .03, .06), C.steel, 0, .06, -.07, {r: FLAT}); put(deck, box(.03, .02, .2), '#c9c4ba', .43, .77, .22); put(deck, cyl(.035, .035, .03), '#c9c4ba', -.43, .77, .3);

bake(scene);
const pet = makeCat(scene, calm), walk = pet.walk; let spin = 0, play = !calm;

/* ---------- things on the list ---------- */
const objs = new Map(), hitGeo = new THREE.BoxGeometry(.5, .6, .4), hitMat = new THREE.MeshBasicMaterial({visible: false});
let here = null, page = 0, picked = null, intro = 0;
const listFor = id => id === 'bag' ? S.items.filter(i => i.got).slice(-6) : S.items.filter(i => i.cat === id && !i.got);
function layout() {
  const live = new Set();
  for (const id in F) {
    const f = F[id], all = listFor(id), pages = max(1, Math.ceil(all.length / f.per)), pg = id === here ? (page %= pages) : 0, shown = all.slice(pg * f.per, (pg + 1) * f.per), slots = f.slots(shown);
    if (id === here) $('next').hidden = pages < 2;
    shown.forEach((it, n) => {
      live.add(it.id); let o = objs.get(it.id); const sig = it.cat + it.name;
      if (o && (o.f !== f || o.sig !== sig)) { const fresh = o.f === f; drop(o); o = null; if (fresh) live.add(it.id); }
      if (!o) {
        const g = group(f.g, slots[n].x, slots[n].y + (id === 'bag' ? .6 : .9), slots[n].z), m = build(it.name, it.cat); g.add(m);
        const hit = new THREE.Mesh(hitGeo, hitMat); hit.position.y = .25; g.add(hit); g.userData.item = id === 'bag' ? null : it.id;
        const b = document.createElement('button'); b.onclick = () => pick(it.id); $('names').append(b);
        o = {it, f, g, m, b, hit, sig, age: 0, seed: Math.random() * 9, sel: 0}; objs.set(it.id, o);
      }
      o.it = it; o.b.textContent = it.name; o.slot = slots[n];
    });
  }
  for (const [id, o] of objs) if (!live.has(id)) drop(o);
  const n = S.items.filter(i => i.got).length; $('bagN').textContent = n;
  for (const id in tags) tags[id].lastChild.textContent = id === 'bag' ? n : listFor(id).length;
  $('clear').hidden = !S.demo || !!here;
}
function drop(o) { o.g.removeFromParent(); o.b.remove(); if (objs.get(o.it.id) === o) objs.delete(o.it.id); }

/* ---------- getting around ---------- */
const tags = {};
for (const id in F) { const b = document.createElement('button'), s = document.createElement('span'); b.append(CATS[id] || 'Bag', ' ', s); b.onclick = () => go(id); $('tags').append(b); tags[id] = b; }
const V = {t: new THREE.Vector3(0, 1.2, 0), az: PI / 4 + .5, el: .5, d: 40, off: 0, up: 0, zoom: 1}, tmp = new THREE.Vector3();
function go(id) {
  here = id; page = 0; unpick(); V.off = V.up = 0; V.zoom = 1;
  const bag = id === 'bag';
  $('back').hidden = !id; $('bagBtn').hidden = bag || !id; $('where').textContent = id ? CATS[id] || 'Bag' : '';
  $('bagPanel').hidden = !bag; if (bag) bagPanel(); $('addName').blur(); $('addName').value = ''; if (id && !bag) $('addName').placeholder = `Add ${CATS[id].toLowerCase()}`; $('add').hidden = !id || bag;
  if (id === 'etc') $('addName').placeholder = 'Add anything';
  if (id) { const f = F[id]; tmp.set(f.view.w * (id === 'food' ? -.95 : .8), 0, bag ? .9 : 1.5); f.g.localToWorld(tmp); walk(tmp.x, tmp.z); }
  layout();
}
function dock() { const on = here && here !== 'bag'; $('card').hidden = !picked; $('add').hidden = !on || !!picked; }
function pick(id) { if (picked) edited(); picked = S.items.find(i => i.id === id); if (!picked) return; $('cName').value = picked.name; $('cPrice').value = picked.price ?? ''; dock(); }
function edited() { if (!picked) return; const n = $('cName').value.trim(), p = $('cPrice').value.replace(/[^\d.]/g, ''); if (n !== picked.name && n || p !== String(picked.price ?? '')) { if (n) picked.name = n; picked.price = p ? Number(p) : null; S.demo = false; save(); layout(); } }
function unpick() { edited(); picked = null; dock(); }
$('cName').onchange = $('cPrice').onchange = edited;
$('back').onclick = () => go(null); $('bagBtn').onclick = () => go('bag');
$('next').onclick = () => { page++; unpick(); layout(); };
$('add').onsubmit = e => { e.preventDefault(); const n = $('addName').value.trim(); if (!n || !here) return; S.items.push(thing(here, n)); page = Math.floor((listFor(here).length - 1) / F[here].per); $('addName').value = ''; save(); layout(); pet.look(); };
$('card').onsubmit = e => { e.preventDefault(); if (document.activeElement?.tagName === 'INPUT') { document.activeElement.blur(); edited(); return; } buy(); };
$('got').onclick = e => { e.preventDefault(); buy(); };
$('del').onclick = () => { const o = objs.get(picked.id), id = picked.id; if (o) poof(o, false); S.items = S.items.filter(i => i.id !== id); picked = null; S.demo = false; save(); dock(); layout(); };
$('clear').onclick = () => { S.items = []; S.demo = false; save(); layout(); };
function bagPanel() {
  const list = S.items.filter(i => i.got), sum = list.reduce((a, i) => a + (i.price || 0), 0);
  $('bagList').replaceChildren(...list.map(i => { const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('span'); s.textContent = i.name; b.textContent = 'Put back'; b.onclick = () => { i.got = false; save(); layout(); bagPanel(); }; li.append(s, b); return li; }));
  $('total').textContent = !list.length ? 'Nothing bought yet' : sum ? '₩' + sum.toLocaleString('ko-KR') : `${list.length} bought`; $('empty').hidden = !list.length;
}
$('empty').onclick = () => { for (const o of [...objs.values()]) if (o.f.id === 'bag') poof(o, false); S.items = S.items.filter(i => !i.got); S.demo = false; save(); layout(); bagPanel(); pet.look(); };

// A thing leaves: bought things spin up to the bag button, removed things shrink away.
const flying = [];
function poof(o, toBag) { const m = o.m; scene.attach(m); flying.push({m, from: m.position.clone(), q: m.rotation.y, s: m.scale.x, t: 0, toBag}); drop(o); }
function buy() { edited(); const it = picked; if (!it) return; const o = objs.get(it.id); if (o) poof(o, true); it.got = true; picked = null; save(); dock(); layout(); pet.look(); setTimeout(() => { $('bagBtn').classList.remove('pulse'); void $('bagBtn').offsetWidth; $('bagBtn').classList.add('pulse'); }, calm ? 0 : 750); }

/* touch and mouse */
const ray = new THREE.Raycaster(), ptr = new Map(), cvs = $('room'); let moved = 0, pinch = 0, hover = null;
function hitAt(x, y) { ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); let first = null;
  for (const h of ray.intersectObjects(scene.children, true)) { let o = h.object, u = {}; while (o) { u = {...o.userData, ...u}; o = o.parent; } u.p = h.point; first ||= u; if (u.item || h.object.material !== hitMat) return u; } return first || {}; }
cvs.onpointerdown = e => { cvs.setPointerCapture(e.pointerId); if (!ptr.size) moved = 0; ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; document.activeElement?.blur(); };
cvs.onpointermove = e => {
  const p = ptr.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse') { const u = hitAt(e.clientX, e.clientY); hover = here ? null : u.go || null; cvs.style.cursor = u.item && here || hover || u.cat || u.lamp || u.deck ? 'pointer' : 'grab'; } return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += abs(dx) + abs(dy);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) V.zoom = clamp(V.zoom * pinch / d, .5, 1.5); pinch = d; return; }
  const lim = here ? .4 : .7; V.off = clamp(V.off - dx * .005, -lim, lim); V.up = clamp(V.up + dy * .003, -.2, .35);
};
cvs.onpointerup = e => { const tap = ptr.delete(e.pointerId) && moved < 9 && !ptr.size; if (tap) tapAt(hitAt(e.clientX, e.clientY)); }; cvs.onpointercancel = e => ptr.delete(e.pointerId);
cvs.onwheel = e => { e.preventDefault(); V.zoom = clamp(V.zoom * exp(e.deltaY * .001), .5, 1.5); };
function tapAt(u) {
  if (u.cat) { pet.look(); return; }
  if (u.deck) { play = !play; return; }
  if (u.lamp) { setNight(!night); return; }
  if (here) { if (u.item && objs.get(u.item)?.f.id === here) pick(u.item); else if (picked) unpick(); else if (u.go && u.go !== here) go(u.go); return; }
  if (u.go) go(u.go); else if (u.floor && u.p) walk(u.p.x, u.p.z);
}
addEventListener('keydown', e => { if (e.key === 'Escape') picked ? unpick() : go(null); });
addEventListener('gesturestart', e => e.preventDefault());
if (window.visualViewport) visualViewport.onresize = visualViewport.onscroll = () => { $('dock').style.bottom = max(0, innerHeight - visualViewport.height - visualViewport.offsetTop) + 'px'; scrollTo(0, 0); };

/* day and night follow the clock; the lamp switches them */
let night = false; const hr = new Date().getHours(); function setNight(n) { night = n; document.body.classList.toggle('night', n); } setNight(hr >= 19 || hr < 6);
const col = (a, b) => [new THREE.Color(a), new THREE.Color(b)], hs = col('#ffffff', '#9aa0bd'), sc = col('#fff4e6', '#8f9ac8'), kc = col('#ffffff', '#59617f');

/* ---------- every frame ---------- */
let W = 0, H = 0;
function fit() { W = innerWidth; H = innerHeight; const pr = min(devicePixelRatio, 2); R.setPixelRatio(pr); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); ink.uniforms.res.value.set(W * pr, H * pr); ink.uniforms.w.value = .95 * pr; }
addEventListener('resize', fit); fit();
const proj = new THREE.Vector3(), goal = new THREE.Vector3(), tanF = Math.tan(PI / 12);
function place(el, v, show) { proj.copy(v).project(cam); const on = show && proj.z < 1; el.style.visibility = on ? '' : 'hidden'; if (on) { const w = el.offsetWidth / 2; el.style.transform = `translate(${clamp((proj.x + 1) / 2 * W, w + 6, W - w - 6)}px,${(1 - proj.y) / 2 * H}px) translate(-50%,-50%)`; } }
let prev = performance.now(), T = 0;
function frame(now) {
  const dt = min(.1, (now - prev) / 1000); prev = now; T += dt; const t = calm ? 0 : T, k = 1 - exp(-dt * (calm ? 30 : 4.2)); intro += dt;
  // furniture opens when you are there
  for (const id in F) { const f = F[id]; f.open += ((here === id ? 1 : 0) - f.open) * k; f.anim(f.open); tags[id].classList.toggle('on', hover === id); }
  // things
  for (const o of objs.values()) {
    o.age += dt; const s = o.slot, sel = picked && picked.id === o.it.id; o.sel += ((sel ? 1 : 0) - o.sel) * (1 - exp(-dt * 9));
    const q = 1 - exp(-dt * 7), low = s.rise ? (1 - o.f.open) * .62 : 0;
    goal.set(s.x * (1 - o.sel * .5), s.y + o.sel * .1 - low, s.z + o.sel * .7); o.g.position.lerp(goal, q); o.g.visible = !s.rise || o.f.open > .03;
    o.g.scale.setScalar(max(.001, s.s * (calm ? 1 : ease(min(1, o.age / .45))) * (1 + o.sel * .3)));
    o.turn = sel && !calm ? (o.turn || 0) + dt * .7 : (o.turn || 0) * (1 - q); if (o.turn > PI) o.turn -= PI * 2; o.m.rotation.y = o.turn;
    o.m.position.y = s.hang ? -.585 : 0; o.hit.position.y = s.hang ? -.3 : .25; o.g.rotation.z = s.r || 0;
    o.g.getWorldPosition(tmp); tmp.y -= (s.hang ? .88 : .05) * s.s; place(o.b, tmp, here === o.f.id && here !== 'bag' && o.f.open > .7 && (!picked || sel) && o.sel < .3);
  }
  for (let i = flying.length; i--;) { const f = flying[i]; f.t += dt / (calm ? .01 : .8); const u = min(1, f.t); if (f.toBag) { proj.set(.82, .86, .9).unproject(cam).sub(cam.position).normalize().multiplyScalar(3).add(cam.position); f.m.position.lerpVectors(f.from, proj, u * u); f.m.position.y += sin(u * PI) * .2; } else f.m.position.y = f.from.y - u * .05; f.m.rotation.y = f.q + u * 2.5; f.m.scale.setScalar(max(.001, f.s * (1 - u * u * (f.toBag ? .85 : 1)))); if (u >= 1) { f.m.removeFromParent(); flying.splice(i, 1); } }
  // room life
  const tilt = .5 + sin(t * .18) * .22; slats.forEach(x => x.rotation.x = tilt); cord.rotation.z = sin(t * .9) * .012; leaves.forEach(([q, b, i]) => q.rotation.x = b + sin(t * .6 + i) * .008);
  spin += ((play ? 1 : 0) - spin) * (1 - exp(-dt * 1.5)); plat.rotation.y -= spin * dt * 3.49; needle.rotation.y = -.62 * spin;
  const d = new Date(); hands[0].rotation.z = -(d.getHours() % 12 + d.getMinutes() / 60) / 12 * PI * 2; hands[1].rotation.z = -(d.getMinutes() + d.getSeconds() / 60) / 60 * PI * 2; hands[2].rotation.z = -d.getSeconds() / 60 * PI * 2;
  nk += ((night ? 1 : 0) - nk) * (1 - exp(-dt * 3)); hemi.color.lerpColors(...hs, nk); hemi.intensity = 2.1 - nk * .9; sun.color.lerpColors(...sc, nk); sun.intensity = 1.2 - nk * .7; lampLight.intensity = nk * 14; shadeMat.emissiveIntensity = nk * .8; skyMat.color.lerpColors(...kc, nk);
  pet.update(dt, t, cam.position);
  // camera
  const asp = W / H, tall = asp < .9, v = here && F[here].view; let gaz, gel, gd;
  if (v) { const f = F[here]; goal.set(0, v.y - v.h * .1, 0).applyMatrix4(tmpM.makeRotationY(f.face)).add(tmp.set(f.g.position.x, 0, f.g.position.z)); gaz = f.face + (f.turn || 0); gel = here === 'bag' ? .5 : .2; gd = max(v.h * 1.25 / 2 / tanF, v.w / 2 / (tanF * asp)) + .5; }
  else { const pan = tall ? V.off * 4 : V.off; goal.set(-.5 + cos(V.az) * pan, 1.35, -.5 - sin(V.az) * pan); gaz = PI / 4; gel = tall ? .52 : .44; gd = max(8.6 / 2 / tanF, (tall ? 7.6 : 12.5) / 2 / (tanF * asp)); }
  V.t.lerp(goal, k); V.az += (gaz + V.off - V.az) * k; V.el += (gel + V.up - V.el) * k; V.d += (gd * V.zoom - V.d) * (calm ? k : min(k, dt * 3));
  cam.position.set(V.t.x + sin(V.az) * cos(V.el) * V.d, V.t.y + sin(V.el) * V.d, V.t.z + cos(V.az) * cos(V.el) * V.d); cam.lookAt(V.t); cam.updateMatrixWorld();
  for (const id in tags) { tmp.set(0, F[id].tagY, 0).add(F[id].g.position); tags[id].style.opacity = !here && intro > 1.8 ? 1 : 0; tags[id].style.pointerEvents = here ? 'none' : ''; tags[id].tabIndex = here ? -1 : 0; place(tags[id], tmp, true); }
  R.render(scene, cam); requestAnimationFrame(frame);
}
const tmpM = new THREE.Matrix4();
layout(); save(); requestAnimationFrame(frame);
if (location.hostname === 'localhost') window.__room = {cam, scene, pet, R, go, pick, setNight, objs, get S() { return S; }, V};
