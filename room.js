import * as THREE from 'three';
import {WX, TEX, KIND, put, soft, box, rbox, cyl, ball, dot, pill, ring, cut, rod, lathe, plate, ink, toon, bake, build, kindOf, HANG} from './models.js';
import {makeCat, chain} from './cat.js';
import {makeSky, makeFall} from './sky.js';
import {makeCity, facadeMats, roofY, stackAt} from './city.js';
import {makeLife} from './life.js';
import {makeStrays} from './strays.js';
import {makeSync, syncReady} from './sync.js';
const $ = id => document.getElementById(id), {sin, cos, PI, min, max, abs, exp} = Math;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => min(b, max(a, v)), ease = t => 1 - (1 - t) ** 3;

/* ---------- saved list ---------- */
const KEY = 'shopping.room.v1', CATS = {makeup: 'Makeup', stationery: 'Stationery', food: 'Food', clothes: 'Clothes', etc: 'Etc.'};
const thing = (cat, name) => ({id: Math.random().toString(36).slice(2) + Date.now().toString(36), cat, name, price: null, got: false, at: Date.now()});
let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (!S || !Array.isArray(S.items)) S = {demo: true, items: [['makeup', 'Lipstick'], ['makeup', 'Cushion'], ['makeup', 'Perfume'], ['stationery', 'Notebook'], ['stationery', 'Blue pen'], ['stationery', 'Stickers'], ['food', 'Milk'], ['food', 'Strawberries'], ['food', 'Bread'], ['food', 'Ramen'], ['clothes', 'White blouse'], ['clothes', 'Jeans'], ['clothes', 'Burgundy dress'], ['clothes', 'Black boots'], ['etc', 'Candle'], ['etc', 'Headphones'], ['etc', 'Vinyl']].map(a => thing(...a))};
// each change is stamped so two devices can be merged item by item
const stamp = it => { const {t, ...rest} = it; return JSON.stringify(rest); };
let seen = new Map(S.items.map(i => [i.id, stamp(i)])), sync = null;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const save = () => { const now = Date.now(), cur = new Set(); S.gone ||= {};
  for (const it of S.items) { cur.add(it.id); const j = stamp(it); if (seen.get(it.id) !== j) { it.t = now; seen.set(it.id, j); } }
  for (const id of [...seen.keys()]) if (!cur.has(id)) { S.gone[id] = now; seen.delete(id); }
  for (const [id, t] of Object.entries(S.gone)) if (now - t > 90 * 864e5) delete S.gone[id];
  store(); sync?.push(); };

/* ---------- stage ---------- */
let R; try { R = new THREE.WebGLRenderer({canvas: $('room'), antialias: true, alpha: true}); } catch { $('where').textContent = 'This browser cannot show 3D.'; throw new Error('no WebGL'); }
R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 520);
const hemi = new THREE.HemisphereLight('#ffffff', '#cfc4ba', 2.1), sun = new THREE.DirectionalLight('#fff4e6', 1.2), lampLight = new THREE.PointLight('#ffcf96', 0, 14, 1.4);
sun.position.set(6, 10, 7); sun.target.position.set(.12, 0, .12); const sunDir = new THREE.Vector3(.5, .7, .5), sunGoal = new THREE.Vector3(); sun.castShadow = true; sun.shadow.mapSize.setScalar(matchMedia('(pointer: coarse)').matches ? 1024 : 2048); Object.assign(sun.shadow.camera, {left: -8, right: 8, top: 8, bottom: -8, far: 30}); sun.shadow.normalBias = .03; sun.shadow.radius = 5;
scene.add(hemi, sun, sun.target, lampLight);
const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
const C = {w1: '#66504c', w2: '#554340', w3: '#79625c', ivory: '#d0c7bc', rose: '#a08486', wine: '#7c2c37', moss: '#747a66', plum: '#645a69', iron: '#38312f', brass: '#97866a', brass2: '#82745b'};
let nk = 0, lk = 0;

/* ---------- the room: romantic grunge, kept simple ---------- */
// a small walnut bookshelf speaker on brass feet: tweeter above a paper cone that moves with the music
const cones = [], WAL = '#5b3e33', WAL2 = '#4a3229';
function spk(p, x, toe) { const g = new THREE.Group(); g.position.set(x, 1.262, -.24); g.rotation.y = toe; g.userData.deck = true; p.add(g);
  for (const [a, b] of [[-.08, -.08], [.08, -.08], [-.08, .08], [.08, .08]]) put(g, cyl(.016, .012, .02, 8), '#97866a', a, .01, b, {bare: 1});
  put(g, rbox(.22, .36, .24, .03), WAL, 0, .2, 0); put(g, rbox(.2, .34, .012, .01), '#2f2829', 0, .2, .118);
  const c = new THREE.Group(); c.position.set(0, .14, .126); g.add(c); put(c, ring(.07, .008), '#82745b', 0, 0, 0, {bare: 1});
  const cone = new THREE.Group(); c.add(cone); put(cone, lathe([.062, .003, .045, -.01, .018, -.018, 0, -.018], 20), '#cfc3b0', 0, 0, 0, {r: [-PI / 2, 0, 0], bare: 1}); put(cone, dot(.017), '#3a3233', 0, 0, -.01, {s: [1, 1, .45], bare: 1}); cones.push(cone);
  put(g, ring(.03, .006), '#82745b', 0, .285, .126, {bare: 1}); put(g, dot(.022), '#d7cfc4', 0, .285, .126, {s: [1, 1, .5], bare: 1}); put(g, rbox(.05, .012, .004, .002), '#97866a', 0, .05, .126, {bare: 1}); }
// what the room's surfaces are made of, where the colour alone would guess wrong
for (const [c, k] of [['#d7d0c8', 'marble'], ['#c6bdb4', 'marble'], ['#8f8f91', 'mirror'], ['#8d8f92', 'mirror'], ['#7c2c37', 'leather'], ['#f4f1ec', 'paper'], ['#d0c7bc', 'ceramic'], ['#6f343d', 'fabric'], ['#9fae95', 'wood']]) TEX.set(c, KIND[k]);
const FLAT = [PI / 2, 0, 0], SIDE = [0, 0, PI / 2], MB0 = '#d7d0c8', glassMat = new THREE.MeshBasicMaterial({color: '#d4dad9', transparent: true, opacity: .14, depthWrite: false});
const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const sheet = (p, tex, w, h, x, y, z, r, o = {}) => { const m = new THREE.Mesh(o.geo || new THREE.PlaneGeometry(w, h), o.flat ? new THREE.MeshBasicMaterial({map: tex}) : toon({map: tex, ...(o.lace && {alphaTest: .5, side: THREE.DoubleSide})})); m.position.set(x, y, z); if (r) m.rotation.set(...r); m.receiveShadow = !o.flat; p.add(m); return m; };
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// small motifs used all over
// a full rose, petal by petal: a tight dark centre, a cup of five, an open outer ring of seven,
// each petal a shallow curved shell leaning further out the further from the heart it sits
const petalGeo = (() => { const g = new THREE.SphereGeometry(1, 10, 8).scale(.042, .058, .011), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) - 9 * (x * x + y * y)); } g.translate(0, .052, 0); g.computeVertexNormals(); return g; })(); // a closed, cupped lens: solid from every side
function rose(p, x, y, z, k, c = C.wine, r = [0, 0, 0]) { const g = group(p, x, y, z); g.rotation.set(...r); g.scale.setScalar(k * 1.12);
  const base = new THREE.Color(c), deep = '#' + base.clone().multiplyScalar(.72).getHexString(), soft = '#' + base.clone().lerp(new THREE.Color(C.rose), .28).getHexString();
  put(g, dot(.026), deep, 0, 0, .04, {s: [1, 1, 1.3]});
  [[3, .18, .62, deep, .0], [5, .62, .9, c, .4], [7, 1.12, 1.12, soft, .9]].forEach(([n, tilt, sz, col, off]) => { for (let i = 0; i < n; i++) { const h = new THREE.Group(); h.rotation.z = (i + off) * PI * 2 / n + (Math.random() - .5) * .3; g.add(h);
      put(h, petalGeo, col, 0, 0, .012, {r: [PI / 2 - tilt - (Math.random() - .5) * .15, 0, 0], s: [sz, sz * (.9 + Math.random() * .2), sz], cast: false}); } }); // each petal gets its own ink outline
  for (const a of [.5, 2.5]) put(g, leafGeo, leafMat, cos(a) * .07, sin(a) * .07, -.012, {r: [0, 0, a], bare: 1, cast: false}); return g; }
// one light leaf shape shared by every plant
const leafMat = toon({color: '#747a66', side: THREE.DoubleSide}), oliveMats = ['#8a9078', '#7c836b', '#959b84', '#6f765f'].map(c => toon({color: c, side: THREE.DoubleSide}));
const leafGeo = (() => { const q = new THREE.Shape(); q.moveTo(0, 0); q.bezierCurveTo(.03, .028, .075, .03, .11, 0); q.bezierCurveTo(.075, -.03, .03, -.028, 0, 0); const g = new THREE.ShapeGeometry(q, 4); g.translate(0, 0, .001); return g; })();
function LEAF(q) { q.moveTo(0, 0); q.bezierCurveTo(.03, .028, .075, .03, .11, 0); q.bezierCurveTo(.075, -.03, .03, -.028, 0, 0); }
// a branch that curves a little and splits; leaves sprout along the last twigs
function branch(g, p, dir, len, r, depth, leaf, col) { const bend = new THREE.Vector3(rnd() - .5, rnd() * .3, rnd() - .5).multiplyScalar(len * .35), m = p.clone().addScaledVector(dir, len * .5).add(bend), e = p.clone().addScaledVector(dir, len).add(bend.clone().multiplyScalar(.6)); put(g, rod([p.toArray(), m.toArray(), e.toArray()], r, r * .62, 6), col); if (depth <= 0) { for (let i = 0; i < 7; i++) { const q = p.clone().lerp(e, .35 + i * .1); leaf(q, i); } return; } const n = depth > 1 ? 2 + (rnd() < .4) : 3; for (let i = 0; i < n; i++) { const d = dir.clone().add(new THREE.Vector3(rnd() - .5, rnd() * .5 - .05, rnd() - .5).multiplyScalar(1.3)).normalize(); branch(g, e, d, len * (.62 + rnd() * .15), r * .62, depth - 1, leaf, col); } }
const bow = (g, x, y, z, k, c) => { for (const s of [-1, 1]) { put(g, rod([[0, 0, 0], [s * .1, .07, .02], [s * .17, .01, .02], [s * .1, -.05, .02], [0, 0, .01]], .022, .022, 18), c, x, y, z, {s: [k, k, k]}); put(g, rod([[0, 0, 0], [s * .05, -.1, .015], [s * .03, -.19, .01], [s * .08, -.28, .02]], .018, .01, 14), c, x, y, z, {s: [k, k, k]}); } put(g, dot(.035), c, x, y, z + .015 * k, {s: [k, k, k]}); };
// chips in old paint
const chips = (g, w, h, z, n, c, x = 0, y = 0) => { for (let i = 0; i < n; i++) { const s = rnd() < .5 ? -1 : 1, k = .03 + rnd() * .05, pts = []; for (let j = 0; j < 7; j++) { const a = j / 7 * PI * 2, q = k * (.5 + rnd() * .6); pts.push(cos(a) * q * .7, sin(a) * q * 1.3); } const side = rnd() < .6; put(g, cut(pts, .004), c, x + (side ? s * w / 2 : (rnd() - .5) * w), y + (side ? (rnd() - .5) * h : s * h / 2), z, {bare: 1, cast: false}); } };
const flames = [], flameMat = new THREE.MeshBasicMaterial({color: '#c9b48c'});
function taper(p, x, y, z, h, r = .035, c = C.ivory) { const g = group(p, x, y, z); put(g, cyl(r, r * 1.1, h), c, 0, h / 2, 0, {tex: KIND.wax}); for (let i = 0; i < 4; i++) put(g, rod([[0, 0, 0], [0, -.05 - rnd() * .1, .006]], r * .3, r * .42, 4), c, sin(i * 1.9) * r, h, cos(i * 1.9) * r); put(g, cyl(.004, .004, .03, 6), C.iron, 0, h + .012); const f = group(g, 0, h + .02, 0); put(f, lathe([.001, 0, .02, .03, .013, .06, .001, .1], 10), flameMat, 0, 0, 0, {bare: 1, cast: false}); flames.push(f); }
const inkSpines = ['#7d2f3a', '#5b5160', '#6d7159', '#97825a', '#413839', '#cfc5b8', '#94696b'];
function books(g, x0, x1, y, z, hs = .36) { let x = x0; while (x < x1) { const w = .05 + rnd() * .05, h = hs + rnd() * .12, c = inkSpines[rnd() * 7 | 0], d = c === '#cfc5b8' ? C.wine : C.brass; put(g, box(w, h, .28), c, x + w / 2, y + h / 2, z); for (const k of [.15, .8, .85]) put(g, box(w * .9, .01, .285), d, x + w / 2, y + h * k, z, {bare: 1}); x += w + .004; } }
// lace, drawn once and reused
const lace = picture(512, 512, (x, w) => { x.fillStyle = '#d6ccbf'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, w - 46); for (let i = 8; i-- > 0;) x.quadraticCurveTo(i * 64 + 32, w + 34, i * 64, w - 46); x.fill(); x.globalCompositeOperation = 'destination-out'; for (let j = 0; j < 22; j++) for (let i = 0; i < 24; i++) { x.beginPath(); x.ellipse(i * 22 + (j % 2) * 11, j * 20 + 14, 6.5, 6.5, 0, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const a = i * 128 + (j % 2) * 64 + 32, b = j * 112 + 70; x.fillStyle = '#cdc2b5'; for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(a + cos(k * 1.05) * 22, b + sin(k * 1.05) * 22, 16, 9, k * 1.05, 0, 7); x.fill(); } x.beginPath(); x.arc(a, b, 9, 0, 7); x.fill(); } x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 8; i++) for (const [a, b, r] of [[32, -22, 11], [14, -50, 5], [50, -50, 5]]) { x.beginPath(); x.arc(i * 64 + a, w + b - 6, r, 0, 7); x.fill(); } for (const [a, b, r] of [[90, 380, 26], [400, 440, 34], [300, 250, 12]]) { x.beginPath(); x.ellipse(a, b, r, r * .5, .6, 0, 7); x.fill(); } });
lace.wrapS = THREE.RepeatWrapping;

const shell = group(scene), slab = group(shell); slab.userData.floor = true; put(slab, rbox(9.5, .3, 9.5, .12), '#5d514d', .12, -.16, .12);
// the floor: old Carrara marble octagons with little black cabochons at the corners, worn soft and a little uneven
sheet(slab, picture(2048, 2048, (x, w) => { const M = 118, P = 118, c = P * .29, ws = ['#e6e4e0', '#dedcd7', '#e9e7e3', '#d8d6d1', '#e2e0dc', '#d3d1cc'];
  x.fillStyle = '#d4d1cb'; x.fillRect(0, 0, w, w); x.save(); x.beginPath(); x.rect(M, M, w - M * 2, w - M * 2); x.clip(); x.fillStyle = '#b8b4ad'; x.fillRect(M, M, w - M * 2, w - M * 2);
  const oct = (X, Y, s, k) => { x.beginPath(); x.moveTo(X + k, Y); x.lineTo(X + s - k, Y); x.lineTo(X + s, Y + k); x.lineTo(X + s, Y + s - k); x.lineTo(X + s - k, Y + s); x.lineTo(X + k, Y + s); x.lineTo(X, Y + s - k); x.lineTo(X, Y + k); x.closePath(); };
  for (let X = M - P / 2; X < w; X += P) for (let Y = M - P / 2; Y < w; Y += P) {
    oct(X + 1.5, Y + 1.5, P - 3, c - 1); x.fillStyle = ws[rnd() * ws.length | 0]; x.fill();
    x.save(); oct(X + 1.5, Y + 1.5, P - 3, c - 1); x.clip();
    for (let k = 0; k < 5; k++) { const u = X + rnd() * P, v = Y + rnd() * P, r = 20 + rnd() * 50, g = x.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, rnd() < .6 ? '#9c9a9a1c' : '#ffffff26'); g.addColorStop(1, '#9c9a9a00'); x.fillStyle = g; x.fillRect(X, Y, P, P); }
    // grey veins: long, wandering, mostly one way, some fine branches
    const n = 1 + (rnd() * 3 | 0), ang = .5 + rnd() * .5; for (let k = 0; k < n; k++) { let u = X + rnd() * P, v = Y - 4, a = ang + (rnd() - .5) * .6; x.strokeStyle = rnd() < .4 ? '#7f7d7f55' : '#9a989a3a'; x.lineWidth = .6 + rnd() * 1.6; x.beginPath(); x.moveTo(u, v); for (let s = 0; s < 14; s++) { a += (rnd() - .5) * .7; u += Math.cos(a) * 11; v += Math.sin(a) * 11 + 4; x.lineTo(u, v); } x.stroke(); }
    if (rnd() < .25) { x.strokeStyle = '#8a888a30'; x.lineWidth = .7; x.beginPath(); let u = X + rnd() * P, v = Y + rnd() * P; x.moveTo(u, v); for (let s = 0; s < 6; s++) { u += rnd() * 16 - 8; v += rnd() * 16 - 8; x.lineTo(u, v); } x.stroke(); }
    x.restore();
    x.strokeStyle = '#aeaaa3'; x.lineWidth = 1.6; oct(X + 1.5, Y + 1.5, P - 3, c - 1); x.stroke();
    // the black cabochon where four octagons meet
    const cx = X + P, cy = Y + P; x.fillStyle = rnd() < .5 ? '#1f1d1e' : '#272425'; x.beginPath(); x.moveTo(cx, cy - c * .78); x.lineTo(cx + c * .78, cy); x.lineTo(cx, cy + c * .78); x.lineTo(cx - c * .78, cy); x.closePath(); x.fill();
    x.fillStyle = '#ffffff0d'; x.beginPath(); x.moveTo(cx, cy - c * .6); x.lineTo(cx + c * .3, cy - c * .3); x.lineTo(cx, cy); x.lineTo(cx - c * .3, cy - c * .3); x.closePath(); x.fill(); }
  // years of feet: a soft grey wear in the middle and along the paths
  for (let k = 0; k < 40; k++) { const u = M + rnd() * (w - M * 2), v = M + rnd() * (w - M * 2), r = 80 + rnd() * 220, g = x.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, '#8e8a8412'); g.addColorStop(1, '#8e8a8400'); x.fillStyle = g; x.fillRect(u - r, v - r, r * 2, r * 2); }
  x.restore(); for (const [o, t, c] of [[M, 5, '#262324'], [M - 22, 12, '#c4c0b9'], [M - 62, 5, '#262324'], [M - 84, 10, '#c4c0b9']]) { x.strokeStyle = c; x.lineWidth = t; x.strokeRect(o, o, w - o * 2, w - o * 2); } for (let i = 0; i < 64; i++) for (const [u, v] of [[i * 32 + 16, M - 42], [i * 32 + 16, w - M + 42], [M - 42, i * 32 + 16], [w - M + 42, i * 32 + 16]]) { x.fillStyle = '#262324'; x.beginPath(); x.moveTo(u, v - 9); x.lineTo(u + 9, v); x.lineTo(u, v + 9); x.lineTo(u - 9, v); x.fill(); } }), 9.24, 9.24, .12, .004, .12, [-PI / 2, 0, 0]);
const winHole = (q, W = .66, inset = 0) => { const x = 1.75, b = .37 + inset, side = 3.25, r = W; q.moveTo(x - W, b); q.lineTo(x + W, b); q.lineTo(x + W, side); q.absellipse(x, side, W, .64 * W / .66, 0, PI, false); q.lineTo(x - W, b); };
{ const sh = new THREE.Shape(); sh.moveTo(-4.63, -.15); sh.lineTo(4.87, -.15); sh.lineTo(4.87, 4.75); sh.lineTo(-4.63, 4.75); sh.lineTo(-4.63, -.15); const h = new THREE.Path(); winHole(h); sh.holes.push(h); const g = new THREE.ExtrudeGeometry(sh, {depth: .2, bevelEnabled: false, curveSegments: 24}); put(shell, g, '#a39995', 0, 0, -4.7, {cast: false}); }
// seen from the courtyard the back wall is our building's stone, not bare plaster, and the room's shadows stay inside
{ const sh = new THREE.Shape(); sh.moveTo(-4.63, -.31); sh.lineTo(4.87, -.31); sh.lineTo(4.87, 4.75); sh.lineTo(-4.63, 4.75); sh.lineTo(-4.63, -.31); const h = new THREE.Path(); winHole(h); sh.holes.push(h);
  const sg = new THREE.ShapeGeometry(sh, 24), su = sg.attributes.uv, sp = sg.attributes.position;
  // the building's own stone and windows, one tall storey, set so a window falls exactly where the real one is cut through
  // and the bays come out whole at the corner (3½ bays of 1.823 from the corner to the real window's middle)
  for (let i = 0; i < su.count; i++) su.setXY(i, (sp.getX(i) - 1.75 + 1.823 / 2) / (1.823 * 8) + 3 / 8, (sp.getY(i) + .31) / (5.06 * 8) + 2 / 8);
  const sm = facadeMats[1].clone(); sm.side = THREE.BackSide; const skin = new THREE.Mesh(sg, sm); skin.position.z = -4.715; skin.receiveShadow = false; skin.raycast = () => {}; scene.add(skin);
  const top = new THREE.Mesh(new THREE.BoxGeometry(9.66, .08, .3), toon({color: "#bfb4aa"})); top.position.set(.12, 4.76, -4.62); top.raycast = () => {}; scene.add(top); } put(shell, box(.2, 4.9, 9.5), '#978d8a', -4.6, 2.3, .12, {cast: false});
// limewashed plaster: soft clouds, one hairline crack
// aged limewash: warm taupe, clouded and stained, lighter where it has worn back, a darker damp band near the floor
const plaster = (a, b, crack) => picture(1600, 820, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h);
  const blot = (u, v, r, col) => { const g = x.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); x.fillStyle = g; x.beginPath(); x.ellipse(u, v, r, r * (.5 + rnd() * .5), rnd() * 3, 0, 7); x.fill(); };
  for (let i = 0; i < 220; i++) blot(rnd() * w, rnd() * h, 60 + rnd() * 220, rnd() < .55 ? b + '3a' : '#c4b8a6' + '3a');
  // worn patches with ragged edges, built up in a few passes so the edge is soft but still shaped
  for (let i = 0; i < 46; i++) { const u = rnd() * w, v = rnd() * h, R = 18 + rnd() * 80, n = 14, pts = []; for (let k = 0; k < n; k++) pts.push(R * (.6 + rnd() * .55)); const col = rnd() < .5 ? '#cdbfa8' : b;
    for (const [s, al] of [[1, '10'], [.88, '12'], [.74, '14']]) { x.fillStyle = col + al; x.beginPath(); for (let k = 0; k < n; k++) { const t = k / n * 6.283; x[k ? 'lineTo' : 'moveTo'](u + Math.cos(t) * pts[k] * s, v + Math.sin(t) * pts[k] * s * .8); } x.closePath(); x.fill(); } }
  // faint runs from old damp
  for (let i = 0; i < 70; i++) { const u = rnd() * w, v = rnd() * h * .7, l = 60 + rnd() * 260, g = x.createLinearGradient(0, v, 0, v + l); g.addColorStop(0, b + '00'); g.addColorStop(.3, b + '1a'); g.addColorStop(1, b + '00'); x.fillStyle = g; x.fillRect(u, v, 1.5 + rnd() * 5, l); }
  for (let i = 0; i < 5200; i++) { x.fillStyle = rnd() < .5 ? '#5e534830' : '#e3d7c330'; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 1 + rnd() * 1.6); }
  { const g = x.createLinearGradient(0, h, 0, h * .8); g.addColorStop(0, '#6a5f5446'); g.addColorStop(.6, '#6a5f5418'); g.addColorStop(1, '#6a5f5400'); x.fillStyle = g; x.fillRect(0, h * .8, w, h * .2); }
  { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4d424330'); g.addColorStop(.3, '#4d424300'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  if (crack) { x.strokeStyle = '#6a5d50'; x.lineWidth = 1.6; x.beginPath(); let u = w * crack, v = 0; x.moveTo(u, v); for (let i = 0; i < 9; i++) { u += rnd() * 34 - 14; v += 16 + rnd() * 18; x.lineTo(u, v); } x.stroke(); } });
{ const sh = new THREE.Shape(); sh.moveTo(-4.5, -.1); sh.lineTo(4.8, -.1); sh.lineTo(4.8, 4.7); sh.lineTo(-4.5, 4.7); sh.lineTo(-4.5, -.1); const h = new THREE.Path(); winHole(h); sh.holes.push(h); const g = new THREE.ShapeGeometry(sh, 24), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) + 4.5) / 9.3, (p.getY(i) + .1) / 4.8); sheet(shell, plaster('#a39787', '#7a6e61', .53), 0, 0, 0, 0, -4.49, null, {geo: g}); } sheet(shell, plaster('#9c9081', '#75695c', 0), 9.3, 4.8, -4.49, 2.3, .15, [0, PI / 2, 0]);

// rug: one colour, one line, worn in the middle
const rug = group(scene, -2.35, .012, 1.55, PI / 2); rug.userData.floor = true; put(rug, cyl(1, 1, .02, 64), '#6f343d', 0, 0, 0, {cast: false, s: [1.75, 1, 1.15]});
{ const geo = new THREE.CircleGeometry(1, 64); geo.scale(1.98, 1.38, 1); sheet(rug, picture(1000, 700, (x, w, h) => { x.fillStyle = '#7e414a'; x.fillRect(0, 0, w, h); const el = k => { x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 * k, h / 2 * k, 0, 0, 7); }; x.strokeStyle = '#a08a84'; x.lineWidth = 5; el(.86); x.stroke(); x.lineWidth = 2; el(.82); x.stroke(); for (let i = 0; i < 40; i++) { const u = w * (.3 + rnd() * .4), v = h * (.3 + rnd() * .4), g = x.createRadialGradient(u, v, 0, u, v, 90); g.addColorStop(0, '#8a71701f'); g.addColorStop(1, '#8a717000'); x.fillStyle = g; x.fillRect(0, 0, w, h); } x.strokeStyle = '#0000000f'; x.lineWidth = 1; for (let y = 0; y < h; y += 5) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } }), 0, 0, 0, .0135, 0, [-PI / 2, 0, 0], {geo}); }

const F = {};
// spot: position; face: which way it looks; view: what the camera frames when you walk up to it
function furn(id, x, z, face, tagY, view, per) { const g = group(scene, x, 0, z, face); g.userData.go = id; return F[id] = {id, g, face, tagY, view, per, open: 0, anim() {}}; }
const slim = (g, x, z, h, c, r = .04) => { const sx = Math.sign(x), sz = Math.sign(z); put(g, rod([[0, h, 0], [sx * .03, h * .6, sz * .03], [0, h * .25, 0], [sx * .07, 0, sz * .07]], r, r * .5, 14), c, x, 0, z); };
const tall = (W, b, side, rise) => s => { s.moveTo(-W, b); s.lineTo(W, b); s.lineTo(W, side); s.absellipse(0, side, W, rise, 0, PI, false); s.lineTo(-W, b); };
const loop = (key, d, out, inn) => plate(key, d, s => { out(s); const p = new THREE.Path(); inn(p); s.holes.push(p); });

{ // clothes: arched wardrobe
  const f = furn('clothes', -3.0, -3.88, 0, 3.95, {y: 1.95, w: 2.8, h: 3.5}, 7), g = f.g, P = '#b3a9a1', P2 = '#9f958e'; f.turn = .2;
  put(g, loop('wd', 1.02, tall(1.2, .16, 2.98, .62), tall(1.13, .24, 2.96, .57)), P, 0, 0, 0); put(g, plate('wb', .04, tall(1.16, .2, 2.97, .6)), '#6b5a59', 0, 0, -.47); for (const x of [-1, 1]) for (const z of [-.38, .38]) put(g, cyl(.045, .03, .16), C.iron, x, .08, z);
  put(g, box(2.24, .05, .92), P2, 0, 1.2, -.01); put(g, cyl(.022, .022, 2.2), C.iron, 0, 3.05, .08, {r: SIDE}); for (let i = 0; i < 3; i++) put(g, rbox(.52, .09, .5, .04), [C.plum, C.ivory, C.wine][i], -.6, .3 + i * .092, -.05); put(g, rbox(.62, .32, .56, .06), C.rose, .45, .41, -.05); put(g, rod([[-.31, 0, 0], [0, .02, 0], [.31, 0, 0]], .02, .02, 8), C.wine, .45, .45, .24);
  const doors = [-1, 1].map(s => { const h = group(g, s * 1.17, 0, .545), leaf = (q, i) => { const a = -s * (.02 + i), b = -s * (1.155 - i); q.moveTo(a, .22 + i); q.lineTo(b, .22 + i); q.lineTo(b, 3.56 - i * 1.15); const n = 12; for (let k = 1; k <= n; k++) { const u = k / n, X = Math.abs(b) + (Math.abs(a) - Math.abs(b)) * u, dx = 1.17 - X; q.lineTo(-s * X, 2.96 + .6 * Math.sqrt(Math.max(0, 1 - (dx / 1.17) ** 2)) - i * 1.1); } q.lineTo(a, .22 + i); };
    put(h, plate('wl' + s, .05, q => leaf(q, 0)), P); put(h, loop('wf' + s, .012, q => leaf(q, .13), q => leaf(q, .155)), P2, 0, 0, .031, {cast: false}); put(h, rod([[-s * 1.07, 1.65, .02], [-s * 1.07, 1.72, .08], [-s * 1.07, 2.0, .09], [-s * 1.07, 2.28, .08], [-s * 1.07, 2.35, .02]], .018, .018, 16), C.iron); return h; });
  f.anim = o => { doors[0].rotation.y = -o * 1.0; doors[1].rotation.y = o * 1.8; };
  f.slots = list => { let h = 0, b = 0; return list.map(i => { const want = HANG.has(kindOf(i.name, i.cat)), rd = want ? h < 4 : b >= 3; return rd ? {x: -.72 + h * .48, y: 3.02, z: .2 - h++ * .13, s: .86, hang: 1} : {x: -.66 + b++ * .66, y: 1.232, z: .12, s: 1.1}; }); };
}
{ // makeup: pebble-topped vanity, oval mirror
  const f = furn('makeup', -.55, -3.92, 0, 3.45, {y: 1.95, w: 2.5, h: 2.3}, 8), g = f.g;
  put(g, plate('van', .06, s => { s.moveTo(-.95, -.44); s.lineTo(.95, -.44); s.bezierCurveTo(1.22, -.44, 1.26, .1, 1, .36); s.bezierCurveTo(.75, .54, .4, .4, 0, .42); s.bezierCurveTo(-.4, .4, -.75, .54, -1, .36); s.bezierCurveTo(-1.26, .1, -1.22, -.44, -.95, -.44); }), C.w1, 0, 1.23, 0, {r: FLAT}); put(g, rbox(1.7, .2, .62, .06), C.w2, 0, 1.1, -.06); for (const x of [-.85, .85]) for (const z of [-.28, .24]) slim(g, x, z, 1.2, C.w2);
  const dr = [-.42, .42].map(x => { const d = group(g, x, 1.1, .25); put(d, rbox(.78, .16, .04, .018), C.w3); put(d, rod([[-.09, 0, .02], [-.07, -.02, .05], [.07, -.02, .05], [.09, 0, .02]], .011, .011, 12), C.iron); return d; });
  put(g, plate('riser', .035, s => { s.moveTo(-.82, -.14); s.lineTo(.82, -.14); s.bezierCurveTo(.96, -.1, .92, .1, .7, .1); s.lineTo(-.7, .1); s.bezierCurveTo(-.92, .1, -.96, -.1, -.82, -.14); }), C.w3, 0, 1.463, -.26, {r: FLAT}); for (const x of [-.6, .6]) put(g, cyl(.03, .03, .2), C.iron, x, 1.355, -.27);
  const mir = group(g, 0, 2.42, -.42), mw = .62, mh = .84; put(mir, cyl(1, 1, .03, 56), '#8f8f91', 0, 0, 0, {r: FLAT, s: [mw, 1, mh], bare: 1}); put(mir, ring(1, .04), C.iron, 0, 0, .01, {s: [mw, mh, .9]}); for (const [x, w] of [[-.24, .12], [-.06, .035]]) put(mir, cut([x - .1, -.36, x + w - .1, -.36, x + w + .2, .36, x + .2, .36], .004), '#a3a1a2', 0, 0, .02, {bare: 1, cast: false}); put(mir, box(.17, .2, .008), C.ivory, -.5, -.5, .06, {r: [0, 0, .12]}); put(mir, box(.13, .12, .004), C.plum, -.503, -.475, .067, {r: [0, 0, .12], bare: 1}); put(g, rod([[0, 1.26, -.42], [0, 1.4, -.44], [0, 1.58, -.42]], .03, .024, 8), C.iron);
  { const c = group(g, .92, 1.262, -.16); put(c, lathe([.11, 0, .1, .015, .02, .03, .016, .2, .04, .22], 18), C.iron); taper(c, 0, .22, 0, .3, .028); } { const c = group(g, .76, 1.262, -.3); put(c, lathe([.08, 0, .07, .012, .018, .03, .015, .1, .036, .12], 18), C.iron); taper(c, 0, .12, 0, .24, .026); }
  { const v = group(g, -.96, 1.262, -.16); put(v, lathe([.04, 0, .09, .06, .08, .14, .025, .22, .035, .27], 18), C.rose); put(v, rod([[0, .2, 0], [-.02, .4, 0], [.03, .56, .02]], .009, .007, 8), C.moss); rose(v, .03, .57, .03, 1.2, C.wine, [-.3, 0, -.2]); }
  const st = group(g, .1, 0, 1.22); put(st, lathe([.02, .78, .28, .78, .37, .72, .38, .62, .35, .3, .33, .12], 32), C.rose); put(st, dot(.03), C.wine, 0, .78); put(st, cyl(.31, .31, .12), C.iron, 0, .06); for (let i = 0; i < 12; i++) { const a = i * .524; put(st, rod([[cos(a) * .375, .68, sin(a) * .375], [cos(a) * .37, .4, sin(a) * .37], [cos(a) * .335, .13, sin(a) * .335]], .006, .006, 6), '#836a6d', 0, 0, 0, {bare: 1}); }
  f.anim = o => { st.position.x = .1 + o * .9; dr[0].position.z = .25 + o * .14; };
  f.slots = list => list.map((_, i) => ({x: -.63 + i % 4 * .42, y: i < 4 ? 1.262 : 1.484, z: i < 4 ? .12 : -.18, s: .8}));
}
{ // food: a two-part buffet, glazed doors above, cupboards below
  const f = furn('food', 3.7, -4.06, 0, 3.75, {y: 1.75, w: 2.2, h: 2.9}, 9), g = f.g, PT = '#9a9c8c', PT2 = '#878a7a', IN = '#b9b3a6', SH = C.w3;
  put(g, rbox(1.84, .92, .62, .04), PT, 0, .5, .06); put(g, rbox(1.96, .06, .7, .025), MB0, 0, .99, .08); put(g, rbox(1.8, .1, .58, .03), PT2, 0, .07, .06);
  for (const x of [-.82, .82]) for (const z of [-.2, .32]) put(g, cyl(.04, .03, .07, 12), C.w2, x, .02, z);
  for (const s2 of [-1, 1]) { const d = group(g, s2 * .45, .52, .38); put(d, panel(.8, .7, .06, .06), PT2); put(d, field(.62, .52, .05), PT); put(d, dot(.03), C.brass, -s2 * .32, .05, .04); }
  put(g, rbox(1.66, 1.6, .05, .02), IN, 0, 1.82, -.24); for (const s2 of [-1, 1]) put(g, rbox(.08, 1.66, .4, .02), PT, s2 * .83, 1.84, -.06); put(g, soft('bcrest', .44, .02, q => { q.moveTo(-.95, 0); q.lineTo(.95, 0); q.lineTo(.95, .12); q.quadraticCurveTo(.5, .14, .2, .26); q.quadraticCurveTo(0, .34, -.2, .26); q.quadraticCurveTo(-.5, .14, -.95, .12); q.lineTo(-.95, 0); }), PT, 0, 2.66, -.06); put(g, rbox(1.96, .05, .48, .02), PT2, 0, 2.66, -.04);
  for (const y of [1.48, 2.06]) put(g, rbox(1.6, .035, .36, .012), SH, 0, y, -.06);
  const doors = [-1, 1].map(s2 => { const h = group(g, s2 * .8, 1.84, .14), W = .78, H = 1.6, frame = soft('bdoor', .03, .015, q => { const o = (Q, w, hh, k) => { Q.moveTo(-w / 2, -hh / 2); Q.lineTo(w / 2, -hh / 2); Q.lineTo(w / 2, hh / 2 - k); Q.quadraticCurveTo(w / 2, hh / 2, w / 2 - k, hh / 2); Q.lineTo(-w / 2 + k, hh / 2); Q.quadraticCurveTo(-w / 2, hh / 2, -w / 2, hh / 2 - k); Q.lineTo(-w / 2, -hh / 2); }; o(q, W, H, .18); const p = new THREE.Path(); o(p, W - .14, H - .14, .12); q.holes.push(p); });
    put(h, frame, PT, -s2 * W / 2); put(h, rbox(.025, H - .1, .03, .01), PT, -s2 * W / 2, 0, 0, {bare: 1}); for (const y of [-.25, .25]) put(h, rbox(W - .1, .025, .03, .01), PT, -s2 * W / 2, y, 0, {bare: 1}); const gl = new THREE.Mesh(new THREE.PlaneGeometry(W - .12, H - .12), glassMat); gl.position.set(-s2 * W / 2, 0, -.005); gl.raycast = () => {}; h.add(gl); put(h, dot(.025), C.brass, -s2 * (W - .07), 0, .03); return h; });
    f.anim = o => { doors[0].rotation.y = -o * 1.5; doors[1].rotation.y = o * 1.5; };
  f.slots = list => list.map((_, i) => ({x: -.52 + i % 3 * .52, y: [2.08, 1.5, 1.025][i / 3 | 0], z: i < 6 ? -.06 : -.03, s: i < 6 ? .82 : .7}));
}
{ // stationery: desk
  const f = furn('stationery', -3.83, -.82, PI / 2, 3.1, {y: 1.8, w: 2.8, h: 2.1}, 8), g = f.g;
  put(g, plate('desk', .06, s => { s.moveTo(-1.1, -.48); s.lineTo(1.1, -.48); s.bezierCurveTo(1.36, -.48, 1.4, 0, 1.26, .3); s.bezierCurveTo(1.1, .58, .6, .44, 0, .46); s.bezierCurveTo(-.6, .44, -1.1, .58, -1.26, .3); s.bezierCurveTo(-1.4, 0, -1.36, -.48, -1.1, -.48); }), C.w3, 0, 1.23, 0, {r: FLAT}); put(g, rbox(2, .18, .64, .06), C.w2, 0, 1.11, -.08); for (const x of [-1, 1]) for (const z of [-.32, .26]) slim(g, x, z, 1.2, C.w2, .045);
  const dr = [-.5, .5].map(x => { const d = group(g, x, 1.11, .245); put(d, rbox(.92, .14, .04, .018), C.w3); put(d, rod([[-.1, 0, .02], [-.08, -.02, .05], [.08, -.02, .05], [.1, 0, .02]], .011, .011, 12), C.iron); return d; });
  put(g, plate('hutch', .045, s => { s.moveTo(-1.1, -.16); s.lineTo(1.1, -.16); s.quadraticCurveTo(1.26, 0, 1.1, .16); s.lineTo(-1.1, .16); s.quadraticCurveTo(-1.26, 0, -1.1, -.16); }), C.w1, 0, 1.998, -.34, {r: FLAT}); for (const x of [-.95, .95]) put(g, rod([[0, 1.97, .12], [0, 1.86, 0], [0, 1.72, -.17]], .018, .018, 10), C.iron, x, 0, -.36);
  books(g, -.6, -.15, 1.262, -.3); spk(g, -1.0, .12); spk(g, .55, -.12); // the wall shelf is left clear for the things on the list put(g, rbox(.32, .07, .26, .02), C.plum, -.95, 1.298, -.28); put(g, rbox(.29, .06, .24, .02), C.ivory, -.95, 1.364, -.28, {r: [0, .15, 0]});
  const arm = group(g, 1.02, 1.262, -.02); put(arm, cyl(.12, .13, .03, 28), C.iron, 0, .015); put(arm, rod([[0, .03, 0], [.06, .3, 0], [.02, .56, 0], [-.14, .62, .06], [-.24, .54, .1]], .016, .013, 22), C.iron); const hd = group(arm, -.24, .54, .1), bulb = new THREE.MeshBasicMaterial({color: '#b5a68f'}); put(hd, lathe([.02, .03, .07, .01, .13, -.06, .15, -.12], 24), C.rose); put(hd, dot(.05), bulb, 0, -.1, 0, {bare: 1, cast: false});
  const st = group(g, -.2, 0, 1.1); put(st, cyl(.36, .34, .06, 32), C.w1, 0, .72); put(st, cyl(.3, .3, .07, 32), C.rose, 0, .725); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .78; put(st, rod([[cos(a) * .28, .7, sin(a) * .28], [cos(a) * .3, .35, sin(a) * .3], [cos(a) * .38, 0, sin(a) * .38]], .028, .02, 10), C.w2); } put(st, rod([[-.28, .72, .2], [-.34, 1.1, .31], [-.2, 1.42, .36], [0, 1.49, .37], [.2, 1.42, .36], [.34, 1.1, .31], [.28, .72, .2]], .027, .027, 32), C.w2);
  const a = new THREE.Color('#b5a68f'), b = new THREE.Color('#ffe6bd');
  f.anim = o => { bulb.color.lerpColors(a, b, max(o, lk)); st.position.x = -.2 - o * .15; st.position.z = 1.1 + o * .25; st.rotation.y = o * .25; dr[1].position.z = .245 + o * .16; };
  f.slots = list => list.map((_, i) => ({x: i < 4 ? -.64 + i * .4 : -.66 + i % 4 * .44, y: i < 4 ? 1.263 : 2.024, z: i < 4 ? .16 : -.28, s: i < 4 ? .78 : .82}));
}
{ // etc: domed trunk
  const f = furn('etc', 1.75, -3.45, 0, 1.75, {y: 1.25, w: 2.6, h: 2.5}, 6), g = f.g; g.scale.x = .82; // fits inside the window's casing
  const L1 = '#7c3740', L2 = '#682d35', ST = '#463a39';
  put(g, box(1.72, .06, .96), L2, 0, .11); for (const s of [-1, 1]) { put(g, box(1.78, .74, .06), L1, 0, .5, s * .47); put(g, box(.06, .74, .88), L1, s * .86, .5); for (const x of [-.55, .55]) put(g, box(.1, .75, .08), ST, x, .5, s * .475); for (const z of [-.34, .34]) put(g, cyl(.05, .04, .1), C.iron, s * .74, .05, z); put(g, rod([[s * .89, .6, -.16], [s * .95, .54, -.1], [s * .95, .54, .1], [s * .89, .6, .16]], .02, .02, 14), ST); } put(g, rbox(.16, .2, .04, .018), C.brass, 0, .79, .51); put(g, box(1.64, .03, .86), '#4b3f3f', 0, .34);
  const tray = group(g, 0, .5, 0); put(tray, rbox(1.58, .1, .42, .03), '#857071', 0, -.04, .2); put(tray, rbox(1.58, .1, .38, .03), '#857071', 0, .48, -.22); for (const s of [-1, 1]) put(tray, rod([[s * .72, 0, -.22], [s * .72, .25, -.26], [s * .72, .46, -.22]], .016, .016, 8), C.iron);
  const dome = (w, r, d) => plate('dome' + [w, r], d, s => { s.moveTo(-w, 0); s.bezierCurveTo(-w, r, -w * .62, r * 1.32, 0, r * 1.32); s.bezierCurveTo(w * .62, r * 1.32, w, r, w, 0); }), lid = group(g, 0, .88, -.5); put(lid, dome(.5, .3, 1.78), L1, 0, 0, .5, {r: [0, PI / 2, 0]}); for (const s of [-1, 1]) put(lid, dome(.515, .315, .1), ST, s * .55, 0, .5, {r: [0, PI / 2, 0]}); put(lid, box(1.62, .02, .84), '#9c8785', 0, -.008, .5, {bare: 1});
  f.anim = o => { lid.rotation.x = -o * 1.25; tray.position.y = .42 + o * .52; tray.visible = o > .05; };
  f.slots = list => list.map((_, i) => ({x: -.52 + i % 3 * .52, y: i < 3 ? .955 : 1.475, z: i < 3 ? .2 : -.1, s: .76, rise: 1}));
}
{ // paper bag
  const f = furn('bag', -3.35, 3.85, PI / 2 + .35, 1.5, {y: .7, w: 2.2, h: 2}, 6), g = f.g, K1 = '#b09b98', K2 = '#9b8684', side = plate('bagw', .02, s => { s.moveTo(-.4, 0); s.lineTo(.4, 0); s.bezierCurveTo(.43, .3, .42, .6, .44, .82); s.lineTo(-.44, .82); s.bezierCurveTo(-.42, .6, -.43, .3, -.4, 0); });
  for (const z of [-.2, .2]) { put(g, side, K1, 0, .01, z); put(g, rod([[-.17, .76, z * 1.1], [-.16, 1.0, z * 1.15], [0, 1.09, z * 1.2], [.16, 1.0, z * 1.15], [.17, .76, z * 1.1]], .018, .018, 22), C.wine); } for (const s of [-1, 1]) put(g, box(.02, .79, .38), K2, s * .405, .41); put(g, box(.78, .03, .38), K2, 0, .03); bow(g, 0, .5, .225, 1, C.wine);
  f.slots = list => list.map((_, i) => ({x: -.22 + i % 3 * .22, y: .5 + (i > 2 ? .06 : 0), z: i < 3 ? .07 : -.09, s: .7, r: (i % 3 - 1) * -.16}));
}

/* European panelled walls: dado, boiserie frames, cornice */
function notch(q, w, h, k = .14) { const r = Math.min(k, h * .16), X = w / 2, Y = h / 2; q.moveTo(-X + r, -Y); q.lineTo(X - r, -Y); q.quadraticCurveTo(X - r, -Y + r, X, -Y + r); q.lineTo(X, Y - r); q.quadraticCurveTo(X - r, Y - r, X - r, Y); q.lineTo(-X + r, Y); q.quadraticCurveTo(-X + r, Y - r, -X, Y - r); q.lineTo(-X, -Y + r); q.quadraticCurveTo(-X + r, -Y + r, -X + r, -Y); }
// a raised moulded frame with a rounded profile
function panel(w, h, t, k = .14) { return soft('bo' + [w, h, t, k], .01, .016, s => { notch(s, w, h, k); const p = new THREE.Path(); notch(p, w - t * 2, h - t * 2, Math.max(.02, k - t)); s.holes.push(p); }); }
function field(w, h, k = .1) { return soft('bf' + [w, h, k], .006, .028, s => notch(s, w, h, k)); }
const PROF = {
  base(s) { s.moveTo(0, 0); s.lineTo(.05, 0); s.lineTo(.05, .2); s.quadraticCurveTo(.05, .25, .03, .26); s.quadraticCurveTo(.045, .3, .012, .32); s.lineTo(0, .33); },
  rail(s) { s.moveTo(0, 0); s.lineTo(.012, 0); s.quadraticCurveTo(.05, 0, .05, .035); s.quadraticCurveTo(.05, .065, .028, .075); s.quadraticCurveTo(.065, .085, .065, .115); s.quadraticCurveTo(.065, .15, .02, .155); s.lineTo(0, .155); },
  cornice(s) { s.moveTo(0, 0); s.lineTo(.025, 0); s.lineTo(.025, .035); s.quadraticCurveTo(.025, .065, .055, .07); s.lineTo(.065, .1); s.quadraticCurveTo(.14, .11, .16, .22); s.quadraticCurveTo(.17, .28, .225, .3); s.lineTo(.245, .3); s.lineTo(.245, .36); s.quadraticCurveTo(.275, .36, .285, .4); s.lineTo(.285, .48); s.lineTo(0, .48); }
};
const mould = (k, x0, x1) => { const sh = new THREE.Shape(); PROF[k](sh); sh.lineTo(0, 0); const g = new THREE.ExtrudeGeometry(sh, {depth: x1 - x0, bevelEnabled: false, curveSegments: 6}); g.rotateY(-PI / 2); g.translate(x1, 0, 0); return g; };
for (const [face, cols, tone, lite, gap0, gap1, gap2] of [[0, [[-3.0, 2.3], [-.55, 2.3], [3.7, 1.8]], '#9f9384', '#b7ad9f', [1.02, 2.48]], [1, [[.95, 2.6]], '#988c7e', '#afa497', [-4.75, -2.85], [-2.62, -.48]]]) {
  const gap = gap0 || gap1, g = group(shell, face ? -4.49 : 0, 0, face ? 0 : -4.49, face ? PI / 2 : 0), flat = {cast: false}, x0 = face ? -4.7 : -4.5, x1 = face ? 4.5 : 4.8;
  for (const [a, b] of gap1 ? [[x0, gap1[0]], [gap1[1], x1]] : [[x0, x1]]) if (b - a > .02) put(g, mould('base', a, b), tone, 0, 0, 0, flat); put(g, mould('cornice', x0, x1), lite, 0, 4.17, 0, flat); for (let i = 0; i < 60; i++) put(g, box(.05, .055, .045), lite, x0 + .1 + i * .155, 4.235, .045, {bare: 1, cast: false});
  for (const [a, b] of gap2 ? [[x0, gap[0]], [gap[1], gap2[0]], [gap2[1], x1]] : gap ? [[x0, gap[0]], [gap[1], x1]] : [[x0, x1]]) if (b - a > .02) put(g, mould('rail', a, b), lite, 0, 1.2, 0, flat);
  for (const [x, w] of cols) { put(g, panel(w, 2.6, .07), lite, x, 2.8, .012, flat); put(g, field(w - .3, 2.3), tone, x, 2.8, .014, {cast: false, tex: KIND.plaster}); put(g, panel(w - .42, 2.18, .025, .06), lite, x, 2.8, .05, flat); put(g, panel(w, .72, .06, .08), lite, x, .72, .012, flat); put(g, field(w - .24, .5, .05), tone, x, .72, .014, {cast: false, tex: KIND.plaster});
    for (const s of [-1, 1]) put(g, rod([[0, 0, 0], [s * .12, .05, .01], [s * .22, .02, .01], [s * .2, -.04, .01], [s * .15, -.02, .01]], .016, .009, 14), lite, x, 4.02, .03, flat); put(g, dot(.045), lite, x, 4.04, .03, flat); for (const s of [-1, 1]) put(g, soft('ros', .01, .02, q => { for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = a + PI / 8; q[i ? 'lineTo' : 'moveTo'](cos(a) * .07, sin(a) * .07); q.lineTo(cos(b) * .035, sin(b) * .035); } }), lite, x + s * (w / 2 - .2), 3.92, .03, flat); }
}
/* French window over the city */
const win = group(scene, 1.75, 2.75, -4.48), FR = '#c2b8ae', IR = '#38312f';
const skyMat = new THREE.MeshBasicMaterial({color: '#d7dcdc', transparent: true, opacity: .1, depthWrite: false}), nightMat = {opacity: 0};
const dropTex = picture(256, 512, (x, w, h) => { x.clearRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const a = rnd() * w, b = rnd() * h, r = 1.5 + rnd() ** 3 * 6; const g = x.createRadialGradient(a - r * .3, b - r * .3, 0, a, b, r); g.addColorStop(0, '#ffffffee'); g.addColorStop(.6, '#c9cfd6aa'); g.addColorStop(1, '#9aa3ad00'); x.fillStyle = g; x.beginPath(); x.ellipse(a, b, r, r * 1.15, 0, 0, 7); x.fill(); if (r > 4 && rnd() < .6) { x.strokeStyle = '#d8dde3aa'; x.lineWidth = r * .5; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + rnd() * 6 - 3, b - 30, a + rnd() * 8 - 4, b - 40 - rnd() * 60); x.stroke(); } } }), dropMat = new THREE.MeshBasicMaterial({map: dropTex, transparent: true, opacity: 0, depthWrite: false}); dropTex.wrapT = THREE.RepeatWrapping;
{ const sh = new THREE.Shape(); winHole(sh, .62); const g = new THREE.ShapeGeometry(sh, 24); g.translate(-1.75, -2.75, 0); const m = new THREE.Mesh(g, skyMat); m.position.z = .02; m.raycast = () => {}; win.add(m); const u = g.attributes.uv; g.computeBoundingBox(); const bb = g.boundingBox; for (let i = 0; i < u.count; i++) u.setXY(i, (g.attributes.position.getX(i) - bb.min.x) / 1.3, (g.attributes.position.getY(i) - bb.min.y) / 2.6); const d = new THREE.Mesh(g, dropMat); d.position.z = .025; d.raycast = () => {}; win.add(d); }
put(win, soft('fw1', .06, .03, s => { tall(.78, -2.46, .5, .76)(s); const p = new THREE.Path(); tall(.66, -2.38, .5, .64)(p); s.holes.push(p); }), FR, 0, 0, .06); put(win, soft('fw2', .03, .016, s => { tall(.655, -2.375, .5, .635)(s); const p = new THREE.Path(); tall(.6, -2.3, .5, .58)(p); s.holes.push(p); }), '#b0a59c', 0, 0, .06);
put(win, rbox(.075, 2.94, .05, .02), '#b0a59c', 0, -.94, .055); put(win, rbox(1.26, .06, .055, .02), '#b0a59c', 0, .5, .055); for (const a of [PI / 3, PI * 2 / 3]) put(win, rbox(.58, .03, .04, .012), '#b0a59c', cos(a) * .29, .5 + sin(a) * .29, .055, {r: [0, 0, a]}); for (const s of [-1, 1]) { for (const y of [-.26, -1.02]) put(win, rbox(.58, .03, .04, .012), '#b0a59c', s * .32, y, .055); put(win, rbox(.57, .46, .035, .012), '#b0a59c', s * .32, -2.07, .055); put(win, panel(.42, .32, .03, .06), FR, s * .32, -2.07, .075, {cast: false}); put(win, field(.32, .22, .04), '#b0a59c', s * .32, -2.07, .075, {cast: false}); put(win, rod([[s * .06, -.98, .1], [s * .06, -.94, .15], [s * .12, -.93, .16]], .012, .012, 8), C.brass); }
// iron balcony beyond the glass
put(win, rbox(1.7, .08, .5, .03), '#b9afa6', 0, -2.47, -.42, {cast: false}); const snowCap = new THREE.Mesh(rbox(1.68, .1, .48, .04), toon({color: '#eeeef0'})); snowCap.position.set(0, -2.42, -.42); snowCap.visible = false; win.add(snowCap); for (let i = 0; i < 13; i++) { const x = -.72 + i * .12; put(win, cyl(.008, .008, .78, 6), IR, x, -2.04, -.62, {cast: false}); if (i % 3 === 1) put(win, ring(.05, .007), IR, x + .06, -1.85, -.62, {bare: 1, cast: false}); } put(win, rod([[-.8, -1.64, -.62], [.8, -1.64, -.62]], .018, .018, 2), IR, 0, 0, 0, {cast: false});
put(win, rod([[-.98, 1.42, .24], [0, 1.43, .24], [.82, 1.42, .24]], .02, .02, 8), C.brass); for (const x of [-.98, .82]) { put(win, dot(.045), C.brass, x, 1.42, .24); put(win, box(.02, .02, .22), C.brass, x * .92, 1.42, .13); }
// cloth made of rows; each row chases the one above it, so a breeze runs down to the hem
const cloths = [];
function cloth(p, x, y, z, w, h, nx, ny, mat, form, sway, ph) { const g = new THREE.PlaneGeometry(1, 1, nx, ny); for (let i = 0; i < g.attributes.uv.count; i++) g.attributes.uv.setXY(i, g.attributes.uv.getX(i) * w / .3, g.attributes.uv.getY(i) * h / .3); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.frustumCulled = false; m.raycast = () => {}; m.receiveShadow = true; p.add(m); cloths.push({g, w, h, nx, ny, form, sway, ph, c: chain(ny + 1, 55, 9)}); }
const net = picture(128, 128, x => { x.fillStyle = '#d6ccbf'; x.fillRect(0, 0, 128, 128); x.globalCompositeOperation = 'destination-out'; for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) { const u = i * 21.33 + (j % 2) * 10.66, v = j * 21.33 + 10; if (Math.hypot(u - 64, v - 64) < 30) continue; x.beginPath(); x.arc(u, v, 7, 0, 7); x.fill(); } for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(64 + cos(k * 1.05) * 18, 64 + sin(k * 1.05) * 18, 8, 4, k * 1.05, 0, 7); x.fill(); } }); net.wrapS = net.wrapT = THREE.RepeatWrapping; const laceMat = toon({map: net, alphaTest: .5, side: THREE.DoubleSide}); for (const s of [-1, 1]) cloth(win, 0, 1.41, .1, .4, 2.2, 14, 12, laceMat, (u, v) => [s < 0 ? -.9 + u * .36 : .44 + u * .36, sin(u * 18) * .03 + .02], .4, s);
/* vase of dried stems: each bends joint by joint */
const stems = [], urn = group(scene, 4.48, 0, -2.3); put(urn, lathe([.16, 0, .26, .14, .3, .36, .2, .6, .1, .74, .13, .82], 28), '#8f8380');
for (let i = 0; i < 6; i++) { const a = i * 2.4 + .6, s = {j: [], c: chain(4, 60, 7), ph: i, lean: .04 + (i % 3) * .045}; let p = group(urn, sin(a) * .04, .74, cos(a) * .04, a); const len = .15 + rnd() * .07; for (let k = 0; k < 4; k++) { p = group(p, 0, k ? len : 0, 0); put(p, rod([[0, 0, 0], [0, len / 2, .003], [0, len, 0]], .013 - k * .0015, .012 - k * .0015, 4), '#7d735f'); if (k === 2) put(p, dot(.05), C.moss, .05, len * .4, 0, {s: [1.2, .5, .25], r: [0, 0, .5]}); s.j.push(p); } rose(p, 0, len + .02, 0, 1.05, [C.wine, '#8a7470', C.rose][i % 3], [-.9, 0, 0]); stems.push(s); }
/* standing lamp */
const lamp = group(scene, -4.0, 0, 2.9, 0); lamp.userData.lamp = true; put(lamp, cyl(.28, .3, .04, 32), C.iron, 0, .02); put(lamp, rod([[0, .04, 0], [-.04, .9, 0], [.02, 1.8, 0], [.1, 2.4, 0], [.3, 2.62, 0], [.46, 2.52, 0]], .022, .016, 30), C.iron); const shadeMat = toon({color: '#a08a8a', emissive: '#c98f5a', emissiveIntensity: 0, side: THREE.DoubleSide}), fringe = group(lamp, .46, 2.5, 0); put(fringe, lathe([.04, .02, .12, -.02, .24, -.14, .34, -.3, .36, -.36], 32), shadeMat, 0, 0, 0); lampLight.position.set(-3.5, 2.3, 2.8);
const rr2 = (q, w, h) => { q.moveTo(-w / 2, -h / 2); q.lineTo(w / 2, -h / 2); q.lineTo(w / 2, h / 2); q.lineTo(-w / 2, h / 2); q.lineTo(-w / 2, -h / 2); };
/* marble fireplace with a gilt mirror above: the heart of a Paris salon */
const MB = MB0, MB2 = '#c6bdb4', GILT = '#97866a', WL = '#b2a8a1', WT = '#9b908b', fire = group(scene, -4.40, 0, 1.55, PI / 2), embers = [];
{ const g = fire;
  put(g, rbox(2.05, .06, .62, .02), MB2, 0, .03, .3); put(g, box(1.62, 1.12, .36), MB, 0, .62, .18);
  for (const s of [-1, 1]) { put(g, soft('jamb', .34, .02, q => { q.moveTo(-.12, 0); q.lineTo(.12, 0); q.lineTo(.12, .2); q.bezierCurveTo(.06, .32, .06, .7, .1, .86); q.quadraticCurveTo(.15, .98, .13, 1.06); q.lineTo(-.13, 1.06); q.quadraticCurveTo(-.15, .98, -.1, .86); q.bezierCurveTo(-.06, .7, -.06, .32, -.12, .2); q.lineTo(-.12, 0); }), MB, s * .7, .06, .22); put(g, rod([[0, .75, .4], [0, .88, .44], [s * .02, .98, .42]], .03, .02, 8), MB2, s * .7, 0, 0, {bare: 1}); }
  put(g, soft('lintel', .38, .02, q => { q.moveTo(-.82, 0); q.lineTo(.82, 0); q.lineTo(.82, .2); q.lineTo(-.82, .2); q.lineTo(-.82, 0); }), MB, 0, 1.0, .2); put(g, soft('shell', .03, .02, q => { q.moveTo(-.16, 0); q.lineTo(.16, 0); for (let i = 0; i <= 6; i++) { const a = i / 6 * PI; q.quadraticCurveTo(cos(a - .26) * .2, .03 + sin(a - .26) * .2, cos(a) * .16, .02 + sin(a) * .16); } }), MB2, 0, 1.02, .4);
  put(g, soft('shelf', .05, .02, q => { q.moveTo(-1, -.02); q.lineTo(1, -.02); q.lineTo(1, .3); q.bezierCurveTo(.6, .42, .35, .36, 0, .44); q.bezierCurveTo(-.35, .36, -.6, .42, -1, .3); q.lineTo(-1, -.02); }), MB, 0, 1.24, 0, {r: [PI / 2, 0, 0]});
  put(g, soft('hole', .02, .02, q => { q.moveTo(-.48, 0); q.lineTo(.48, 0); q.lineTo(.48, .5); q.quadraticCurveTo(.48, .76, 0, .8); q.quadraticCurveTo(-.48, .76, -.48, .5); q.lineTo(-.48, 0); }), '#2f2728', 0, .06, .37, {cast: false});
  put(g, rbox(.8, .03, .3, .01), C.iron, 0, .14, .28); for (let i = 0; i < 6; i++) put(g, cyl(.008, .008, .3, 5), C.iron, -.35 + i * .14, .26, .4, {r: [PI / 2, 0, 0], bare: 1}); for (const [x, r] of [[-.12, .3], [.1, -.25], [0, 0]]) put(g, cyl(.05, .055, .62, 10), '#5c4a40', x, .19 + (x === 0) * .07, .26, {r: [0, r, PI / 2]});
  const ember = new THREE.MeshBasicMaterial({color: '#3a2c28'}); for (let i = 0; i < 5; i++) put(g, dot(.05 + (i % 2) * .02), ember, -.2 + i * .1, .18, .32, {bare: 1, cast: false, s: [1.3, .6, 1]}); embers.push(ember);
  const fl = new THREE.PointLight('#ff9a52', 0, 4.5, 1.6); fl.position.set(0, .45, .7); g.add(fl); embers.push(fl);
  // tall overmantel mirror in a black lacquered frame
  const BLK = '#221e1f', BLK2 = '#2e292a';
  const mirror = group(g, 0, 1.33, .04), mw = .74, mh = 2.4, M = (q, w, h) => { q.moveTo(-w, 0); q.lineTo(w, 0); q.lineTo(w, h - w * .6); q.quadraticCurveTo(w, h, 0, h); q.quadraticCurveTo(-w, h, -w, h - w * .6); q.lineTo(-w, 0); };
  put(mirror, soft('ovo', .03, .02, q => { M(q, mw + .07, mh + .07); const p = new THREE.Path(); M(p, mw - .02, mh - .02); q.holes.push(p); }), BLK2, 0, -.035, .02); put(mirror, soft('ovm', .04, .025, q => { M(q, mw, mh); const p = new THREE.Path(); M(p, mw - .12, mh - .12); q.holes.push(p); }), BLK, 0, 0, .03); put(mirror, soft('ovb', .012, .008, q => { M(q, mw - .1, mh - .1); const p = new THREE.Path(); M(p, mw - .125, mh - .125); q.holes.push(p); }), BLK2, 0, .0, .055); put(mirror, soft('ovg', .01, .005, q => M(q, mw - .1, mh - .1)), '#8d8f92', 0, .02, .005, {cast: false, bare: 1});
  for (const [x, w] of [[-.22, .1], [-.02, .04]]) put(mirror, cut([x - .14, .3, x + w - .14, .3, x + w + .2, 1.6, x + .2, 1.6], .004), '#a3a3a6', 0, 0, .02, {bare: 1, cast: false});
  for (const s of [-1, 1]) { put(mirror, rod([[s * .04, mh + .02, .06], [s * .16, mh + .08, .07], [s * .28, mh + .03, .07], [s * .27, mh - .04, .07], [s * .21, mh - .03, .07]], .02, .011, 14), BLK); put(mirror, soft('ros', .01, .02, q => { for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = a + PI / 8; q[i ? 'lineTo' : 'moveTo'](cos(a) * .07, sin(a) * .07); q.lineTo(cos(b) * .035, sin(b) * .035); } }), BLK, s * (mw - .02), .06, .06); } put(mirror, dot(.055), BLK, 0, mh + .08, .07, {s: [1, 1, .6]});
  // on the mantel: clock, candlesticks, a little picture, flowers
  for (const s of [-1, 1]) { const c = group(g, s * .78, 1.29, .2); put(c, lathe([.07, 0, .05, .02, .02, .05, .03, .12, .015, .2, .03, .26], 16), GILT); taper(c, 0, .26, 0, .22, .022); }
  put(g, soft('leanframe', .025, .015, q => rr2(q, .32, .4)), GILT, .45, 1.48, .1, {r: [-.12, 0, 0]}); put(g, rbox(.24, .32, .01, .004), '#8a7470', .45, 1.48, .125, {r: [-.12, 0, 0], bare: 1});
  { const v = group(g, -.48, 1.29, .18); put(v, lathe([.04, 0, .07, .04, .075, .12, .035, .2, .045, .23], 16), C.ivory); for (let i = 0; i < 3; i++) { const a = i * 2.1; put(v, rod([[0, .2, 0], [sin(a) * .03, .34, cos(a) * .03], [sin(a) * .09, .44, cos(a) * .09]], .007, .005, 6), C.moss); rose(v, sin(a) * .09, .45, cos(a) * .09, .8, [C.wine, C.rose, '#8a7470'][i], [-.4, sin(a), 0]); } }
  put(g, soft('clk', .14, .02, q => { q.moveTo(-.2, 0); q.lineTo(.2, 0); q.lineTo(.2, .3); q.quadraticCurveTo(.2, .48, 0, .5); q.quadraticCurveTo(-.2, .48, -.2, .3); q.lineTo(-.2, 0); }), MB2, 0, 1.29, .15); put(g, rbox(.48, .04, .2, .015), GILT, 0, 1.29, .15);
}
const clock = group(fire, 0, 1.6, .23); clock.scale.setScalar(.48); put(clock, cyl(.3, .3, .05, 48), C.ivory, 0, 0, .0, {r: FLAT}); put(clock, ring(.31, .03), GILT, 0, 0, .02); for (let i = 0; i < 12; i++) put(clock, box(.012, i % 3 ? .025 : .05, .006), C.iron, sin(i * PI / 6) * .25, cos(i * PI / 6) * .25, .032, {bare: 1, cast: false, r: [0, 0, -i * PI / 6]});
/* two bergères and a low table on the rug */
function bergere(x, z, r, fab) { const g = group(scene, x, 0, z, r), W = C.w3; g.scale.setScalar(1.15);
  put(g, rbox(.72, .14, .62, .06), fab, 0, .46, .02); put(g, soft('bseat', .02, .04, q => { q.moveTo(-.38, -.3); q.lineTo(.38, -.3); q.bezierCurveTo(.42, .1, .3, .36, 0, .36); q.bezierCurveTo(-.3, .36, -.42, .1, -.38, -.3); }), W, 0, .38, 0, {r: [PI / 2, 0, 0]});
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) slim(g, sx * .32, sz * .26, .4, W, .035);
  put(g, soft('bback', .07, .04, q => { q.moveTo(-.33, 0); q.lineTo(.33, 0); q.bezierCurveTo(.4, .3, .3, .56, 0, .58); q.bezierCurveTo(-.3, .56, -.4, .3, -.33, 0); }), fab, 0, .52, -.27, {r: [-.12, 0, 0]}); put(g, soft('bframe', .02, .02, q => { const o = (Q, k) => { Q.moveTo(-.33 * k, 0); Q.lineTo(.33 * k, 0); Q.bezierCurveTo(.4 * k, .3 * k, .3 * k, .56 * k, 0, .58 * k); Q.bezierCurveTo(-.3 * k, .56 * k, -.4 * k, .3 * k, -.33 * k, 0); }; o(q, 1.08); const p = new THREE.Path(); o(p, .94); q.holes.push(p); }), W, 0, .5, -.31, {r: [-.12, 0, 0]});
  for (const s of [-1, 1]) { put(g, rod([[s * .36, .5, -.28], [s * .38, .7, -.1], [s * .37, .68, .16], [s * .34, .48, .26]], .025, .022, 14), W); put(g, pill(.04, .26), fab, s * .375, .7, .03, {r: [PI / 2, 0, 0]}); }
  put(g, rbox(.34, .26, .1, .05), C.ivory, .1, .64, -.12, {r: [-.25, .3, .1]}); return g; }
bergere(-2.45, .6, -PI * .12, '#8a4651'); bergere(-2.45, 2.5, PI * 1.12, '#8a4651');
{ const g = group(scene, -2.45, .032, 1.55); put(g, cyl(.42, .42, .04, 40), MB, 0, .44); put(g, cyl(.38, .38, .05, 40), C.w2, 0, .4); for (let i = 0; i < 3; i++) { const a = i * 2.094; slim(g, cos(a) * .3, sin(a) * .3, .38, C.w2, .03); } put(g, rbox(.32, .05, .24, .015), C.plum, -.12, .485, .05, {r: [0, .4, 0]}); put(g, rbox(.28, .04, .22, .012), C.ivory, -.12, .53, .05, {r: [0, .6, 0]}); taper(g, .16, .46, -.12, .12, .04); { const c = group(g, .1, .46, .15); put(c, cyl(.06, .05, .012, 20), C.ivory, 0, .006); put(c, lathe([.03, 0, .05, .04, .055, .07], 16), C.ivory, 0, .012); } }
const hands = [[.14, .02, C.iron], [.21, .014, C.iron], [.23, .006, C.wine]].map(([l, w, c], i) => { const h = group(clock, 0, 0, .042 + i * .008); put(h, cut([-w / 2, -.02, w / 2, -.02, w * .6, l, -w * .6, l], .005), c, 0, 0, 0, {bare: 1, cast: false}); return h; }); put(clock, dot(.018), C.iron, 0, 0, .06);
/* pictures */
// over the desk: three polaroids tucked into a loose group, beside the Monet (below)
/* gallery wall */
const canvasArt = {
  // water lilies, in the manner of Monet: short broken strokes of colour, the willow mirrored in the pond
  monet(x, w, h) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6f8a94'); g.addColorStop(.5, '#7f9c8f'); g.addColorStop(1, '#4f6c74'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const dab = (px, py, len, ang, col, a, wd) => { x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = wd; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + cos(ang) * len, py + sin(ang) * len); x.stroke(); };
    for (let i = 0; i < 1400; i++) { const px = Math.random() * w, py = Math.random() * h, t = py / h; dab(px, py, 6 + Math.random() * 10, PI / 2 + (Math.random() - .5) * .5, ['#8fb0b4', '#5c7f86', '#a9c2b8', '#3f5d66', '#c7cfc4', '#7c9a7a'][Math.floor(Math.random() * 6)], .35 + t * .2, 3 + Math.random() * 3); }
    for (let i = 0; i < 500; i++) { const px = Math.random() * w, py = Math.random() * h * .45; dab(px, py, 10 + Math.random() * 18, PI / 2 + (Math.random() - .5) * .3, ['#5e7a4a', '#7d9a5a', '#4a6340', '#9db07a'][Math.floor(Math.random() * 4)], .3, 2 + Math.random() * 2); }
    for (let k = 0; k < 16; k++) { const cx = Math.random() * w, cy = h * (.4 + Math.random() * .58), rx = w * (.03 + Math.random() * .05); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.3, r = Math.random() * rx; dab(cx + cos(a) * r, cy + sin(a) * r * .35, 4 + Math.random() * 6, (Math.random() - .5) * .6, ['#5f7f4a', '#7e9b5c', '#3f5f45', '#a3b57c'][Math.floor(Math.random() * 4)], .75, 3); }
      if (Math.random() < .7) for (let i = 0; i < 7; i++) dab(cx + (Math.random() - .5) * rx * .6, cy - 2 + (Math.random() - .5) * 4, 3 + Math.random() * 3, Math.random() * 6, ['#e7a7b3', '#f3dce0', '#d1717f', '#f4efe6'][Math.floor(Math.random() * 4)], .9, 3); }
    x.globalAlpha = 1; },
  dusk(x, w, h) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#77788a'); g.addColorStop(.5, '#c0a499'); g.addColorStop(.56, '#a98f86'); g.addColorStop(1, '#5c5a58'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#6a6a63'; x.beginPath(); x.moveTo(0, h * .6); x.bezierCurveTo(w * .3, h * .46, w * .5, h * .62, w, h * .52); x.lineTo(w, h); x.lineTo(0, h); x.fill(); x.fillStyle = '#4f4f49'; x.beginPath(); x.moveTo(0, h * .76); x.bezierCurveTo(w * .4, h * .66, w * .7, h * .86, w, h * .74); x.lineTo(w, h); x.lineTo(0, h); x.fill(); for (const [a, b, r] of [[.2, .52, .07], [.27, .55, .05], [.8, .5, .08]]) { x.beginPath(); x.ellipse(w * a, h * b, w * r, h * r * 1.3, 0, 0, 7); x.fill(); } x.fillStyle = '#e3d2bd'; x.beginPath(); x.arc(w * .6, h * .36, w * .05, 0, 7); x.fill(); },
  still(x, w, h) { x.fillStyle = '#4d4242'; x.fillRect(0, 0, w, h); x.fillStyle = '#6b5750'; x.fillRect(0, h * .72, w, h); x.fillStyle = '#8d8380'; x.beginPath(); x.ellipse(w * .5, h * .68, w * .13, h * .15, 0, 0, 7); x.fill(); x.fillRect(w * .45, h * .46, w * .1, h * .12); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(i) * w * .09; x.fillStyle = ['#94696b', '#7c2c37', '#b59c96', '#c9bfb1'][i % 4]; x.beginPath(); x.arc(w * .5 + cos(a) * r, h * .33 + sin(a) * r * .8, w * .085, 0, 7); x.fill(); x.fillStyle = '#4d424266'; x.beginPath(); x.arc(w * .5 + cos(a) * r, h * .33 + sin(a) * r * .8, w * .03, 0, 7); x.fill(); } x.fillStyle = '#7b5c4f'; x.beginPath(); x.arc(w * .78, h * .78, w * .07, 0, 7); x.fill(); },
  leaf(x, w, h) { x.fillStyle = '#cfc5b6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5f6452'; x.lineWidth = w * .014; x.beginPath(); x.moveTo(w * .5, h * .88); x.quadraticCurveTo(w * .46, h * .5, w * .54, h * .14); x.stroke(); x.fillStyle = '#747a66'; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { x.save(); x.translate(w * .5, h * (.78 - i * .11)); x.rotate(s * .9); x.beginPath(); x.ellipse(0, -w * .15, w * .05, w * .15, 0, 0, 7); x.fill(); x.restore(); } }
};
function painting(y, z, w, h, art, c = C.brass, back) { const p = group(scene, back ?? -4.40, y, z, back === undefined ? PI / 2 : 0); if (back !== undefined) p.position.set(z, y, -4.40); put(p, loop('pf' + [w, h], .07, q => notch(q, w + .16, h + .16, .06), q => { q.moveTo(-w / 2, -h / 2); q.lineTo(w / 2, -h / 2); q.lineTo(w / 2, h / 2); q.lineTo(-w / 2, h / 2); }), c); put(p, loop('pg' + [w, h], .03, q => notch(q, w + .08, h + .08, .025), q => { q.moveTo(-w / 2, -h / 2); q.lineTo(w / 2, -h / 2); q.lineTo(w / 2, h / 2); q.lineTo(-w / 2, h / 2); }), '#b09d7c', 0, 0, .03); sheet(p, picture(w * 380 | 0, h * 380 | 0, art), w + .04, h + .04, 0, 0, .006); }
painting(3.05, -1.3, 1.02, .72, canvasArt.monet, '#a8925f');
{ const shots = [
    // the cat asleep on the rug
    (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#cdb9a6'); g.addColorStop(1, '#8e6f66'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#7d2f3a'; x.beginPath(); x.ellipse(w * .5, h * .82, w * .6, h * .2, 0, 0, 7); x.fill(); x.fillStyle = '#f1ebe3'; x.beginPath(); x.ellipse(w * .52, h * .66, w * .26, h * .14, -.1, 0, 7); x.fill(); x.beginPath(); x.arc(w * .3, h * .6, w * .11, 0, 7); x.fill(); x.beginPath(); x.moveTo(w * .22, h * .52); x.lineTo(w * .24, h * .42); x.lineTo(w * .29, h * .5); x.moveTo(w * .32, h * .5); x.lineTo(w * .37, h * .42); x.lineTo(w * .39, h * .53); x.fill(); x.strokeStyle = '#f1ebe3'; x.lineWidth = w * .05; x.lineCap = 'round'; x.beginPath(); x.moveTo(w * .76, h * .7); x.quadraticCurveTo(w * .86, h * .8, w * .62, h * .8); x.stroke(); x.strokeStyle = '#3a3031'; x.lineWidth = 2; x.beginPath(); x.arc(w * .27, h * .6, 4, .2, 2.9); x.moveTo(w * .35, h * .6); x.arc(w * .33, h * .6, 4, .2, 2.9); x.stroke(); },
    // rooftops at dusk
    (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4f587a'); g.addColorStop(.55, '#d79a83'); g.addColorStop(1, '#f0c9a0'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#3c3a46'; x.beginPath(); x.moveTo(0, h); for (let k = 0; k <= 8; k++) { const px = k * w / 8; x.lineTo(px, h * (.62 + (k % 3) * .06)); x.lineTo(px + w / 16, h * (.58 + (k % 2) * .05)); } x.lineTo(w, h); x.fill(); x.fillStyle = '#ffd59a'; for (let k = 0; k < 7; k++) x.fillRect(w * (.08 + k * .13), h * (.8 + (k % 2) * .06), 5, 7); x.fillStyle = '#f7e7d2'; x.beginPath(); x.arc(w * .72, h * .4, w * .07, 0, 7); x.fill(); },
    // peonies in a jar
    (x, w, h) => { x.fillStyle = '#e8e1d6'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9c0b2'; x.fillRect(0, h * .78, w, h); x.fillStyle = '#b9c7c6'; x.beginPath(); x.roundRect(w * .36, h * .52, w * .28, h * .34, 10); x.fill(); for (let k = 0; k < 14; k++) { const a = k * 2.39, r = Math.sqrt(k) * w * .07; x.fillStyle = ['#c76b75', '#e3a1a6', '#ab2f3f', '#f0d3d0'][k % 4]; x.beginPath(); x.arc(w * .5 + cos(a) * r, h * .4 + sin(a) * r * .8, w * .09, 0, 7); x.fill(); } x.fillStyle = '#6d7a5c'; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(w * (.3 + k * .1), h * .5, w * .05, h * .02, k - 2, 0, 7); x.fill(); } }];
  [[-.52, 3.3, .07], [-.2, 3.0, -.09], [-.5, 2.7, .04]].forEach(([z, y, r], i) => { const p = group(scene, -4.39 + i * .004, y, z, PI / 2); p.rotation.z = r; put(p, rbox(.27, .33, .006, .002), '#f4f1ec', 0, 0, 0, {cast: false});
    sheet(p, picture(230, 230, shots[i]), .23, .23, 0, .03, .005); put(p, rbox(.09, .035, .004, .001), ['#c9b48d', '#a9b6b0', '#d1a5a0'][i], 0, .16, .006, {r: [0, 0, r * 2], bare: 1, cast: false}); }); }
/* candle sconces */
const bulbs = new THREE.MeshBasicMaterial({color: '#c9b79b'}), sconces = []; for (const [x, z, r] of [[-1.48, -4.37, 0], [.38, -4.37, 0], [-4.37, .45, PI / 2], [-4.37, 2.65, PI / 2]]) { const g = group(scene, x, 2.75, z, r); put(g, plate('sc', .03, s => { s.moveTo(0, .2); s.bezierCurveTo(.1, .12, .05, .04, .08, -.04); s.bezierCurveTo(.08, -.12, .03, -.16, 0, -.22); s.bezierCurveTo(-.03, -.16, -.08, -.12, -.08, -.04); s.bezierCurveTo(-.05, .04, -.1, .12, 0, .2); }), C.brass, 0, 0, .015); for (const s of [-1, 1]) { put(g, rod([[0, -.08, .03], [s * .08, -.16, .12], [s * .17, -.1, .15], [s * .17, .02, .15]], .014, .012, 16), C.brass); put(g, lathe([.01, 0, .05, .02, .045, .035], 14), C.brass, s * .17, .02, .15); put(g, cyl(.02, .022, .16), C.ivory, s * .17, .12, .15); put(g, lathe([.001, 0, .022, .03, .014, .06, .001, .1], 10), bulbs, s * .17, .2, .15, {bare: 1, cast: false}); } }
/* chaise longue */

/* marble side table */
/* books on the floor */
{ const g = group(scene, -.95, 0, 3.3, .3); let y = 0; [['#645a69', .42], ['#d0c7bc', .38], ['#7c2c37', .4], ['#747a66', .34], ['#97866a', .3]].forEach(([c, w], i) => { put(g, rbox(w, .075, w * .74, .015), c, 0, y + .038, 0, {r: [0, sin(i * 2) * .25, 0]}); y += .077; }); taper(g, 0, y, 0, .14, .045); }
/* the way in: a tall panelled double door */
{ const g = group(scene, -4.42, 0, 3.8, PI / 2), DW = 1.5, DH = 3.0, P1 = '#b2a8a1', P2 = '#9b908b';
  put(g, soft('dframe', .05, .025, q => { q.moveTo(-DW / 2 - .16, 0); q.lineTo(DW / 2 + .16, 0); q.lineTo(DW / 2 + .16, DH + .16); q.lineTo(-DW / 2 - .16, DH + .16); q.lineTo(-DW / 2 - .16, 0); const p = new THREE.Path(); p.moveTo(-DW / 2, 0); p.lineTo(DW / 2, 0); p.lineTo(DW / 2, DH); p.lineTo(-DW / 2, DH); p.lineTo(-DW / 2, 0); q.holes.push(p); }), P1, 0, 0, .04);
  for (const s2 of [-1, 1]) { const x = s2 * DW / 4; put(g, rbox(DW / 2 - .01, DH, .06, .015), P1, x, DH / 2, .02); put(g, panel(DW / 2 - .16, 1.7, .05, .06), P2, x, 1.95, .055); put(g, field(DW / 2 - .3, 1.5, .05), P1, x, 1.95, .055); put(g, panel(DW / 2 - .16, .78, .05, .06), P2, x, .6, .055); put(g, field(DW / 2 - .3, .58, .04), P1, x, .6, .055); put(g, rod([[-s2 * .06, 1.36, .07], [-s2 * .06, 1.36, .11], [-s2 * .13, 1.36, .12]], .016, .016, 6), C.brass); put(g, plate('dpl', .01, q => { q.moveTo(-.03, -.09); q.lineTo(.03, -.09); q.lineTo(.03, .09); q.lineTo(-.03, .09); }), C.brass, -s2 * .05, 1.33, .06); }
  put(g, rbox(DW + .44, .06, .14, .02), P2, 0, DH + .19, .07); put(g, rod([[-DW / 2 - .22, 0, 0], [DW / 2 + .22, 0, 0]], .03, .03, 2), P1, 0, DH + .25, .1); put(g, panel(DW + .1, .66, .07, .08), P1, 0, DH + .66, .012); put(g, field(DW - .2, .44, .05), P2, 0, DH + .66, .014); put(g, panel(DW - .32, .34, .025, .05), P1, 0, DH + .66, .05); for (const s2 of [-1, 1]) { put(g, rod([[0, 0, 0], [s2 * .12, .05, .01], [s2 * .22, .02, .01], [s2 * .2, -.04, .01], [s2 * .15, -.02, .01]], .016, .009, 14), P1, 0, DH + .66, .07); put(g, soft('ros', .01, .02, q => { for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = a + PI / 8; q[i ? 'lineTo' : 'moveTo'](cos(a) * .07, sin(a) * .07); q.lineTo(cos(b) * .035, sin(b) * .035); } }), P1, s2 * (DW / 2 - .1), DH + .66, .05); } put(g, dot(.045), P1, 0, DH + .68, .075); }
/* small round table by the window, two bentwood chairs */
function bistro(x, z, r) { const g = group(scene, x, 0, z, r), W = '#4d3d3a'; g.scale.set(1.1, 1.3, 1.1); put(g, cyl(.22, .22, .04, 28), W, 0, .48); put(g, cyl(.2, .2, .03, 28), C.rose, 0, .505); // bentwood: the two back legs rise through the seat rim and bend over into the backrest in one piece;
  // the inner hoop starts and ends on that bow, and the leg ring is pinned to every leg
  for (const a of [PI / 4, PI * 3 / 4]) put(g, rod([[cos(a) * .17, .47, sin(a) * .17], [cos(a) * .19, .2, sin(a) * .19], [cos(a) * .24, 0, sin(a) * .24]], .016, .014, 8), W);
  put(g, rod([[-.17, 0, -.17], [-.134, .2, -.134], [-.125, .46, -.15], [-.16, .8, -.19], [-.11, .99, -.21], [0, 1.02, -.215], [.11, .99, -.21], [.16, .8, -.19], [.125, .46, -.15], [.134, .2, -.134], [.17, 0, -.17]], .016, .016, 40), W);
  put(g, ring(.19, .01), W, 0, .2, 0, {r: FLAT}); put(g, rod([[-.139, .6, -.166], [-.08, .7, -.19], [0, .74, -.2], [.08, .7, -.19], [.139, .6, -.166]], .012, .012, 14), W);
  for (const a of [PI / 4, PI * 3 / 4, PI * 5 / 4, PI * 7 / 4]) put(g, cyl(.024, .024, .03, 10), W, cos(a) * .17, .455, sin(a) * .17); return g; }
{ const g = group(scene, 3.05, 0, 2.3); g.scale.set(1, 1.36, 1); put(g, cyl(.45, .45, .04, 40), MB0, 0, .74); put(g, lathe([.26, 0, .24, .03, .06, .08, .045, .4, .07, .66, .16, .72], 22), C.iron); { const v = group(g, 0, .76, 0); v.scale.y = 1 / 1.36; put(v, lathe([.04, 0, .07, .05, .06, .14, .03, .2, .04, .22], 16), C.ivory); for (let i = 0; i < 3; i++) { const a = i * 2.1; put(v, rod([[0, .2, 0], [sin(a) * .03, .3, cos(a) * .03], [sin(a) * .08, .38, cos(a) * .08]], .006, .005, 6), C.moss); rose(v, sin(a) * .08, .39, cos(a) * .08, .75, [C.wine, C.rose, '#8a7470'][i], [-.4, sin(a), 0]); } } { const u = group(g, 0, .765, 0); u.scale.y = 1 / 1.36; for (const [a, r] of [[-.9, 1], [2.2, 0]]) { put(u, cyl(.11, .1, .012, 24), C.ivory, cos(a) * .26, 0, sin(a) * .26); put(u, lathe([.03, 0, .05, .04, .052, .065], 16), C.ivory, cos(a) * .26, .005, sin(a) * .26); } } }
bistro(3.05, 3.05, PI); bistro(3.8, 2.15, -PI / 2);
/* walnut bookshelf speakers on the desk (built with the desk); tap either to play */


// ?look=brutal: a pared-back draft. The clutter goes; a few big, heavy things stay: a marble table on wrought-iron
// trestles with a plaster putto, an iron candelabra and a stone mortar; a stone plinth with a sphere; a tall stone jar.
const LOOK = new URLSearchParams(location.search).get('look') || 'brutal'; // ?look=classic for the old room
if (LOOK === 'brutal') {
  const near = (o, x, z, e = .12) => Math.abs(o.position.x - x) < e && Math.abs(o.position.z - z) < e;
  const drop = test => scene.children.filter(o => o.isGroup && !o.userData.go && o !== shell && test(o)).forEach(o => scene.remove(o));
  drop(o => o === rug || o === urn || o === lamp || near(o, -2.45, .6) || near(o, -2.45, 2.5) || near(o, -2.45, 1.55) || near(o, -.95, 3.3) || near(o, 3.05, 2.3) || near(o, 3.05, 3.05) || near(o, 3.8, 2.15) || (o.position.x < -4.3 && o.position.y > 2.4 && o.position.z < 0));
  clock.parent?.remove(clock); F.stationery.g.traverse(o => { if (o.userData.deck) o.visible = false; });
  const MARBLE = '#d7d0c8', IRON = '#38312f', PLAST = '#e4ded3', STONE = '#b9b1a5';
  // the table
  const t = group(scene, .9, 0, 1.05); t.userData.keep = true;
  put(t, rbox(2.7, .09, 1.25, .025), MARBLE, 0, .9, 0, {tex: KIND.marble});
  for (const sx of [-1, 1]) { const x = sx * 1.08;
    for (const sz of [-1, 1]) put(t, rod([[x, .86, sz * .42], [x, .66, sz * .3], [x, .42, sz * .3], [x, .22, sz * .44], [x, .06, sz * .58], [x - sx * .04, .015, sz * .64]], .022, .02, 24), IRON);
    put(t, rod([[x, .62, -.3], [x, .52, -.16], [x, .58, 0], [x, .52, .16], [x, .62, .3]], .014, .014, 16), IRON);
    for (const sz of [-1, 1]) put(t, rod([[x, .42, sz * .3], [x, .34, sz * .18], [x, .4, sz * .08], [x, .47, sz * .14], [x, .44, sz * .22]], .011, .01, 14), IRON);
    put(t, cyl(.04, .04, .03, 16), IRON, x, .58, 0, {r: [0, 0, PI / 2]}); }
  put(t, rod([[-1.08, .34, 0], [-.5, .3, 0], [0, .33, 0], [.5, .3, 0], [1.08, .34, 0]], .016, .016, 20), IRON);
  // a plaster putto in the Baroque way: full, generous forms, a big head turned aside, plump cheeks and curls,
  // contrapposto on one straight leg, a cloth slung over the hip, little wings fanning from the shoulder blades
  const pu = group(t, .62, .945, .05, -.5), PL2 = '#d9d2c5';
  put(pu, cyl(.12, .135, .045, 8), PLAST, 0, .022, 0); put(pu, cyl(.112, .12, .02, 8), PL2, 0, .055, 0);
  const limb = (pts, r0, r1) => put(pu, rod(pts, r0, r1, 14), PLAST);
  limb([[.035, .225, 0], [.04, .155, .012], [.035, .095, .008]], .04, .027); limb([[-.04, .225, 0], [-.05, .175, .075], [-.05, .105, .05]], .042, .027);
  put(pu, ball(.026), PLAST, .036, .078, .025, {s: [1, .55, 1.6]}); put(pu, ball(.025), PLAST, -.05, .088, .07, {s: [1, .55, 1.6]});
  put(pu, ball(.08), PLAST, 0, .24, 0, {s: [1.08, .9, .92]}); put(pu, ball(.074), PLAST, 0, .282, .026); put(pu, ball(.07), PLAST, 0, .338, 0, {s: [1.12, .95, .86]});
  put(pu, rod([[.095, .27, -.03], [.06, .225, .075], [-.02, .205, .085], [-.085, .225, .03], [-.1, .17, .0], [-.085, .11, .035], [-.075, .075, .05]], .02, .011, 24), PL2); // the cloth
  limb([[.07, .37, 0], [.105, .31, .055], [.05, .425, .075]], .03, .022); put(pu, dot(.022), PLAST, .045, .44, .078);       // hand to the cheek
  limb([[-.07, .37, 0], [-.105, .3, .025], [-.095, .24, .07]], .03, .022); put(pu, dot(.022), PLAST, -.093, .232, .078);    // hand on the cloth
  put(pu, cyl(.03, .036, .035, 14), PLAST, 0, .405, .005);
  const hd = group(pu, 0, .475, .012, .45); hd.rotation.x = -.12; put(hd, ball(.077), PLAST, 0, 0, 0, {s: [1, 1.04, 1]});
  for (const s of [-1, 1]) put(hd, ball(.033), PLAST, s * .04, -.02, .046); put(hd, dot(.022), PLAST, 0, -.05, .052); put(hd, dot(.013), PL2, 0, -.006, .074);
  for (const s of [-1, 1]) put(hd, dot(.009), '#bdb4a6', s * .027, .012, .066, {bare: 1});
  for (let i = 0; i < 22; i++) { const u = i / 22 * PI * 2, v = .25 + (i % 3) * .28, x = Math.cos(u) * Math.cos(v) * .077, y = Math.sin(v) * .077 + .01, z = Math.sin(u) * Math.cos(v) * .077; if (z > .045 && y < .045) continue; put(hd, dot(.021), PLAST, x, y, z - .004); }
  for (const s of [-1, 1]) { const wg = group(pu, s * .045, .37, -.055, s * .55); for (let k = 0; k < 4; k++) put(wg, ball(.05 - k * .006), PLAST, s * (.02 + k * .018), .02 + k * .035, -.02 - k * .012, {s: [.28, 1, .55], r: [-.4 - k * .12, 0, -s * (.35 + k * .18)]}); put(wg, ball(.04), PL2, s * .02, .01, -.01, {s: [.5, .7, .6]}); }
  // a Baroque candelabra in black iron: three scroll feet, a turned stem with knops, two S-scroll arms, drip pans
  const cd = group(t, -.55, .945, -.12);
  for (let k = 0; k < 3; k++) { const a = k * 2.094; put(cd, rod([[0, .05, 0], [Math.cos(a) * .08, .035, Math.sin(a) * .08], [Math.cos(a) * .13, .01, Math.sin(a) * .13], [Math.cos(a) * .15, .03, Math.sin(a) * .15]], .012, .008, 12), IRON); }
  put(cd, lathe([.06, .03, .065, .05, .03, .08, .02, .1, .036, .12, .02, .14, .014, .4, .03, .42, .016, .45, .015, .52], 22), IRON);
  for (const s of [-1, 1]) put(cd, rod([[0, .5, 0], [s * .06, .46, 0], [s * .14, .5, 0], [s * .16, .57, 0], [s * .12, .6, 0], [s * .17, .62, 0]], .011, .009, 18), IRON);
  for (const [x, y] of [[-.17, .62], [0, .54], [.17, .62]]) { put(cd, cyl(.045, .04, .008, 18), IRON, x, y + .005, 0); put(cd, cyl(.024, .018, .04, 14), IRON, x, y + .028, 0); taper(cd, x, y + .048, 0, x ? .2 : .25, .02, '#c99a5b'); }
  // a marble mortar: thick walls, a flat foot, four lugs, the pestle resting in it
  const mo = group(t, -1.0, .945, .3); put(mo, lathe([.12, 0, .17, .012, .2, .06, .212, .15, .205, .19, .215, .2, .175, .2, .16, .085, .0, .085], 34), '#e9e5dd', 0, 0, 0, {tex: KIND.marble});
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 + .4; put(mo, rbox(.05, .07, .07, .015), '#e9e5dd', Math.cos(a) * .215, .13, Math.sin(a) * .215, {r: [0, -a, 0], tex: KIND.marble}); }
  put(mo, pill(.022, .2), '#d9d4cb', .03, .2, 0, {r: [0, 0, .9], tex: KIND.marble});
  // every piece of furniture in the same hand: limewashed grey oak, raw linen, dark leather, black iron, and marble on top
  const hsl = {}, BC = new THREE.Color(), sw = (h, s, l) => '#' + BC.setHSL(h / 360, s, l).getHexString();
  const recast = hex => { BC.set(hex).getHSL(hsl); const h = hsl.h * 360, s = hsl.s, l = hsl.l;
    if (l > .72 || s < .07) return null;                                                                    // whites, greys, blacks stay
    if (h < 22 || h > 320) return l > .55 ? [sw(38, .14, .76 + (l - .55) * .2), KIND.fabric] : [sw(24, .1, l * .8 + .04), KIND.leather]; // linen, old leather
    if (h < 56 && s > .22 && l > .38) return [sw(30, .04, .36), KIND.metal];                              // brass becomes dark iron
    return [sw(36, .05, Math.min(.66, l * 1.12 + .1)), KIND.wood];                                         // oak and paint, washed grey
  };
  const kit = [...Object.values(F).map(f => f.g), fire, ...scene.children.filter(o => o.isGroup && !o.userData.go && o !== shell && o !== fire && !o.userData.keep)];
  for (const g of new Set(kit)) g.traverse(m => { const p = m.userData.part; if (!p || typeof p.color !== 'string') return; const k = recast(p.color); if (k) m.userData.part = {color: k[0], o: {...p.o, tex: k[1]}}; });
  // tops: the thin wide board that crowns each piece becomes a marble slab
  for (const f of Object.values(F)) { if (f.id === 'bag' || f.id === 'clothes') continue; f.g.updateMatrixWorld(true); let best = null, by = -1;
    f.g.traverse(m => { if (!m.isMesh || !m.userData.part) return; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld), sz = b.getSize(new THREE.Vector3());
      if (sz.y < .12 && Math.max(sz.x, sz.z) > .9 && Math.min(sz.x, sz.z) > .3 && b.max.y > by && b.max.y < 1.5) { by = b.max.y; best = m; } }); // table height, not a wall shelf
    if (best) best.userData.part = {color: '#d9d3cb', o: {...best.userData.part.o, tex: KIND.marble}}; }
  // black iron: strap hinges and a lock plate on the armoire, studs along the trunk's bands
  { const g = F.clothes.g, b = new THREE.Box3().setFromObject(g), inv = g.matrixWorld.clone().invert(), lo = b.min.clone().applyMatrix4(inv), hi = b.max.clone().applyMatrix4(inv), x0 = Math.min(lo.x, hi.x), x1 = Math.max(lo.x, hi.x), zf = Math.max(lo.z, hi.z) + .006, H = Math.max(lo.y, hi.y);
    for (const s of [-1, 1]) for (const y of [H * .2, H * .5, H * .78]) { const x = s < 0 ? x0 + .14 : x1 - .14; put(g, box(.3, .045, .012), IRON, x - s * .1, y, zf, {tex: KIND.metal}); for (const k of [0, 1, 2]) put(g, dot(.014), IRON, x - s * (.02 + k * .1), y, zf + .008, {bare: 1}); put(g, ball(.026), IRON, x - s * .26, y, zf + .004, {bare: 1}); }
    put(g, rbox(.12, .2, .012, .02), IRON, 0, H * .45, zf, {tex: KIND.metal}); put(g, box(.016, .05, .006), '#111', 0, H * .44, zf + .008, {bare: 1}); }
  { const g = F.etc.g, b = new THREE.Box3().setFromObject(g), inv = g.matrixWorld.clone().invert(), lo = b.min.clone().applyMatrix4(inv), hi = b.max.clone().applyMatrix4(inv), x0 = Math.min(lo.x, hi.x), x1 = Math.max(lo.x, hi.x), zf = Math.max(lo.z, hi.z) + .004;
    for (const y of [.08, .5]) for (let x = x0 + .08; x < x1 - .05; x += .12) put(g, dot(.016), IRON, x, y, zf, {bare: 1}); }
  // the pieces made for this look keep their own colours
  // a Gothic stone pedestal: chamfered shaft, moulded base and cap, a quatrefoil in a roundel over a blind pointed arch
  const quatre = (q, cx, cy, rr) => { for (let k = 0; k < 4; k++) { const a = k * PI / 2; q.absarc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, rr, a - PI / 2, a + PI / 2, false); } };
  const garch = (q, w, h, y0 = 0) => { q.moveTo(-w / 2, y0); q.lineTo(-w / 2, y0 + h - w * .62); q.quadraticCurveTo(-w / 2, y0 + h - w * .08, 0, y0 + h); q.quadraticCurveTo(w / 2, y0 + h - w * .08, w / 2, y0 + h - w * .62); q.lineTo(w / 2, y0); q.lineTo(-w / 2, y0); };
  const pl = group(scene, -2.45, 0, 1.55, PI / 2); pl.userData.keep = true; const ST2 = '#a9a196';
  put(pl, box(.72, .1, .72), ST2, 0, .05, 0, {tex: KIND.plaster}); put(pl, box(.64, .06, .64), STONE, 0, .13, 0, {tex: KIND.plaster}); put(pl, cyl(.38, .44, .9, 8), STONE, 0, .61, 0, {r: [0, PI / 8, 0], tex: KIND.plaster});
  put(pl, box(.62, .05, .62), STONE, 0, 1.08, 0, {tex: KIND.plaster}); put(pl, box(.7, .07, .7), ST2, 0, 1.135, 0, {tex: KIND.plaster});
  for (const ry of [0, PI / 2, PI, -PI / 2]) { const f = group(pl, 0, 0, 0, ry); put(f, plate('gniche', .02, q => { q.moveTo(-.17, .3); q.lineTo(.17, .3); q.lineTo(.17, .62); q.quadraticCurveTo(.17, .84, 0, .9); q.quadraticCurveTo(-.17, .84, -.17, .62); q.lineTo(-.17, .3); const h = new THREE.Path(); garch(h, .24, .48, .34); q.holes.push(h); }), ST2, 0, 0, .405, {tex: KIND.plaster});
    put(f, plate('groundel', .02, q => { q.absarc(0, .72, .1, 0, PI * 2, false); const h = new THREE.Path(); quatre(h, 0, .72, .042); q.holes.push(h); }), ST2, 0, 0, .42, {tex: KIND.plaster}); }
  // on it, a marble bust after the antique: socle, truncated chest under a slung drape, long neck, head turned, hair drawn into a knot
  const bu = group(pl, 0, 1.17, 0, -.4), MB3 = '#e8e4dc', MB4 = '#dcd6cc';
  put(bu, lathe([.13, 0, .14, .03, .09, .06, .06, .1, .07, .12, .1, .14], 28), MB4, 0, 0, 0, {tex: KIND.marble});
  put(bu, ball(.2), MB3, 0, .25, 0, {s: [1.2, .58, .52], tex: KIND.marble}); put(bu, ball(.15), MB3, 0, .29, .015, {s: [1, .55, .65], tex: KIND.marble}); for (const s of [-1, 1]) put(bu, ball(.07), MB3, s * .07, .25, .085, {s: [1, .8, .55], tex: KIND.marble});
  put(bu, rod([[.23, .31, -.02], [.17, .27, .075], [.06, .22, .1], [-.06, .19, .1], [-.19, .19, .05]], .026, .02, 24), MB4, 0, 0, 0, {tex: KIND.marble}); put(bu, rod([[.2, .29, .02], [.1, .23, .095], [-.02, .2, .1]], .016, .014, 16), MB4);
  put(bu, cyl(.055, .068, .16, 18), MB3, 0, .43, .0, {tex: KIND.marble});
  const bh = group(bu, 0, .59, .01, .35); bh.scale.setScalar(1.12); put(bh, ball(.11), MB3, 0, 0, 0, {s: [.9, 1.12, 1], tex: KIND.marble}); put(bh, ball(.07), MB3, 0, -.07, .045, {s: [1, .9, .9], tex: KIND.marble});
  put(bh, rbox(.03, .07, .04, .01), MB3, 0, -.02, .1, {r: [-.25, 0, 0], tex: KIND.marble}); for (const s of [-1, 1]) { put(bh, dot(.018), MB4, s * .095, -.01, 0); put(bh, rbox(.035, .012, .01, .004), MB4, s * .035, .02, .098, {bare: 1}); }
  put(bh, ball(.118), MB4, 0, .03, -.015, {s: [.94, 1.04, 1.02], tex: KIND.marble}); put(bh, ball(.065), MB4, 0, .05, -.12, {tex: KIND.marble}); put(bh, rod([[-.1, .02, .04], [-.06, .09, .06], [0, .11, .07], [.06, .09, .06], [.1, .02, .04]], .022, .022, 16), MB4);
  // a pair of Gothic prickets in black iron at the fireplace: tripod feet, knopped stem, a wide drip pan, a fat church candle
  for (const z of [.62, 2.48]) { const pk = group(scene, -3.72, 0, z); pk.userData.keep = true;
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + .5; put(pk, rod([[0, .14, 0], [Math.cos(a) * .12, .08, Math.sin(a) * .12], [Math.cos(a) * .2, .015, Math.sin(a) * .2], [Math.cos(a) * .23, .04, Math.sin(a) * .23]], .018, .012, 12), IRON); }
    put(pk, lathe([.05, .1, .07, .16, .03, .22, .02, .5, .045, .53, .02, .56, .018, .95, .05, .99, .02, 1.03, .02, 1.3, .035, 1.33], 18), IRON);
    put(pk, cyl(.13, .1, .025, 24), IRON, 0, 1.35, 0); for (let k = 0; k < 8; k++) { const a = k * PI / 4; put(pk, rod([[Math.cos(a) * .13, 1.36, Math.sin(a) * .13], [Math.cos(a) * .15, 1.4, Math.sin(a) * .15], [Math.cos(a) * .13, 1.43, Math.sin(a) * .13]], .006, .004, 6), IRON); }
    taper(pk, 0, 1.365, 0, .34, .048, '#e7dcc8'); }
  // a Gothic hall chair: a tall back of oak with two lancets and a quatrefoil, posts rising to crocketed pinnacles
  { const gc = group(scene, 3.55, 0, 2.7, -PI / 2 - .35); gc.userData.keep = true; const OAK = '#7b766f', OAK2 = '#68635d';
    put(gc, box(.6, .07, .52), OAK, 0, .5, 0, {tex: KIND.wood}); put(gc, box(.56, .1, .03), OAK2, 0, .42, .25, {tex: KIND.wood});
    for (const x of [-.27, .27]) { put(gc, box(.06, .47, .06), OAK, x, .235, .23, {tex: KIND.wood}); put(gc, box(.065, 1.4, .065), OAK, x, .7, -.23, {tex: KIND.wood});
      put(gc, lathe([.045, 0, .04, .03, .005, .2], 4), OAK2, x, 1.4, -.23, {r: [0, PI / 4, 0], tex: KIND.wood}); put(gc, ball(.022), OAK2, x, 1.61, -.23);
      for (let k = 0; k < 3; k++) for (const s of [-1, 1]) put(gc, ball(.016), OAK2, x + s * (.035 - k * .01), 1.45 + k * .055, -.23, {s: [1.4, .8, .8], bare: 1});
      put(gc, box(.05, .05, .44), OAK2, x, .14, 0, {tex: KIND.wood}); put(gc, rod([[x, .78, .2], [x, .82, 0], [x, .8, -.2]], .025, .025, 8), OAK); put(gc, box(.05, .25, .05), OAK, x, .66, .22, {tex: KIND.wood}); }
    put(gc, plate('gback', .035, q => { garch(q, .48, .82, 0); const h1 = new THREE.Path(); garch(h1, .12, .4, .06); h1.translate?.(0, 0); const a = new THREE.Path(), b2 = new THREE.Path(), c = new THREE.Path();
      garch(a, .12, .38, .08); a.getPoints().forEach(() => {}); const sh = (p, dx) => { const pts = p.getPoints().map(v => new THREE.Vector2(v.x + dx, v.y)); return new THREE.Path(pts); }; q.holes.push(sh(a, -.1), sh(a, .1)); quatre(c, 0, .6, .045); q.holes.push(c); }), OAK, 0, .56, -.23, {tex: KIND.wood});
    put(gc, box(.54, .05, .07), OAK2, 0, .56, -.23, {tex: KIND.wood}); put(gc, box(.6, .06, .08), OAK2, 0, 1.36, -.23, {tex: KIND.wood}); }

  // a tall stone jar
  const jar = group(scene, 4.15, 0, 1.4); jar.userData.keep = true; put(jar, lathe([.16, 0, .28, .12, .36, .45, .34, .8, .22, 1.02, .16, 1.08, .19, 1.14], 32), '#a59a8c', 0, 0, 0, {tex: KIND.ceramic});
}

bake(scene);
const cityRoot = makeCity(scene), life = makeLife(scene, cityRoot.userData.streets); const fall = makeFall(scene), sky = makeSky($('sky')); scene.fog = new THREE.Fog('#c9c6c2', 40, 120); const nightTint = new THREE.Color('#4f587a'), greyTint = new THREE.Color('#9a9aa0');
// things on the floor the cat walks around: x, z, radius
let loaded = false;
const SOLID = [[-3.35, 3.85, .6], [-.35, -3.0, .85], [1.2, -3.0, .8], [1.75, -3.45, .8], [3.7, -3.9, 1.1], [4.48, -2.3, .35], [-2.8, -.82, 1.05], [-3.3, -.27, .9], [-.95, 3.3, .3], [-3.9, 1.55, .55], [-2.45, .6, .62], [-2.45, 2.5, .62], [-2.45, 1.55, .5], [-3.0, -3.9, 1.3], [-4.0, 2.9, .35], [3.05, 2.3, .55], [3.05, 3.05, .3], [3.8, 2.15, .3]];
if (LOOK === 'brutal') { const gone = [[-2.45, .6], [-2.45, 2.5], [-.95, 3.3], [-4.0, 2.9], [4.48, -2.3], [3.05, 2.3], [3.05, 3.05], [3.8, 2.15]]; for (let k = SOLID.length - 1; k >= 0; k--) if (gone.some(([x, z]) => Math.hypot(SOLID[k][0] - x, SOLID[k][1] - z) < .05)) SOLID.splice(k, 1); SOLID.push([-.15, 1.05, .75], [.9, 1.05, .75], [1.95, 1.05, .75], [4.15, 1.4, .45], [-3.72, .62, .28], [-3.72, 2.48, .28], [3.55, 2.7, .45]); }
// places a cat can jump up and sit: found by dropping a ray onto the real surface, so paws land exactly on it
const PLATS = (() => { const rc = new THREE.Raycaster(), out = []; scene.updateMatrixWorld(true);
  for (const [x, z, r, obj] of LOOK === 'brutal' ? [[1.75, -3.35, .34, F.etc.g], [.95, 1.25, .25], [1.95, .85, .22]] : [[1.75, -3.35, .34, F.etc.g], [-2.45, .66, .2], [-2.45, 2.44, .2], [3.05, 3.05, .15], [3.8, 2.15, .15]]) {
    rc.set(new THREE.Vector3(x, 3.2, z), new THREE.Vector3(0, -1, 0)); const h = rc.intersectObjects(scene.children.filter(o => o !== cityRoot && o.isGroup && !o.userData.floor && o !== shell), true).find(h => h.object.isMesh && h.object.material !== ink && h.point.y > .2 && h.point.y < 1.6);
    if (h) out.push({x, z, y: h.point.y + .01, r}); }
  return out; })();
const pet = makeCat(scene, calm, SOLID, {eye: '#141112', plats: PLATS}), walk = pet.walk; let spin = 0, play = !calm;
// street cats visit over the roofs; they land on the armoire or the dresser on the way down
const topOf = o => new THREE.Box3().setFromObject(o, true).max.y, strays = makeStrays(scene, calm, pet, SOLID, {armoire: {y: topOf(F.clothes.g) + .02, z: -3.95}, buffet: {y: topOf(F.food.g) + .02, z: -4.12}}, roofY, stackAt);
let gust = 0, nextGust = 2; const fc = [new THREE.Color('#c9b48c'), new THREE.Color('#ffd89a')];
function alive(dt, t) { // breeze, cloth, stems, candles
  if ((nextGust -= dt) < 0) { nextGust = 5 + Math.random() * 6; gust = calm ? 0 : 1; } gust *= exp(-dt * .9); const air = calm ? 0 : sin(t * .7) * .35 + gust * .9;
  for (const c of cloths) { const a = c.c.step(air + (calm ? 0 : sin(t * .9 + c.ph) * .2), dt), p = c.g.attributes.position; for (let j = 0; j <= c.ny; j++) for (let i = 0; i <= c.nx; i++) { const u = i / c.nx, v = j / c.ny, [x, z] = c.form(u, v), q = a[j] * c.sway * v * v; p.setXYZ(j * (c.nx + 1) + i, x + q * .06, -v * c.h, max(-.04, z + q * .16)); } p.needsUpdate = true; c.g.computeVertexNormals(); }
  for (const s of stems) { const a = s.c.step(air * .5 + (calm ? 0 : sin(t * .8 + s.ph) * .25), dt); s.j.forEach((g, i) => g.rotation.x = s.lean * (i ? 1 : 1.2) + a[i] * .022 * (i + 1)); }
  flames.forEach((f, i) => { f.rotation.z = calm ? 0 : sin(t * 1.6 + i * 1.7) * .07 + gust * .1; }); flameMat.color.lerpColors(...fc, lk); embers[0].color.setRGB(.23 + lk * .75, .17 + lk * .33, .16 + lk * .05); embers[1].intensity = lk * (3.2 + (calm ? 0 : sin(t * 7.3) * .4 + sin(t * 11.1) * .3)); bulbs.color.lerpColors(...fc, lk);
}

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
      o.it = it; o.b.textContent = it.name; o.b._w = 0; o.slot = slots[n];
    });
  }
  for (const [id, o] of objs) if (!live.has(id)) drop(o);
  const n = S.items.filter(i => i.got).length; $('bagN').textContent = S.items.length - n; if (!$('listPanel').hidden) listPanel();
  for (const id in tags) { tags[id].lastChild.textContent = id === 'bag' ? n : listFor(id).length; tags[id]._w = 0; }
  $('clear').hidden = !S.demo || !!here;
}
function drop(o) { o.g.removeFromParent(); o.b.remove(); if (objs.get(o.it.id) === o) objs.delete(o.it.id); }

/* ---------- Google sign-in: the same list on every device ---------- */
if (syncReady) {
  $('acct').hidden = false; $('acctMsg').textContent = 'Connecting…'; $('acctBtn').hidden = true;
  makeSync({
    get: () => S,
    put: m => { S.items = m.items; S.gone = m.gone; S.demo = false; seen = new Map(S.items.map(i => [i.id, stamp(i)])); store(); if (picked && !S.items.some(i => i.id === picked.id)) { picked = null; dock(); } layout(); },
    status: (u, err) => { const b = $('acctBtn'); b.hidden = false;
      $('acctMsg').textContent = err || (u ? `Synced with Google as ${u.email}` : 'Sign in with Google to keep this list on all your devices.');
      b.textContent = u ? 'Sign out' : 'Sign in with Google'; b.onclick = () => u ? sync.signOut() : sync.signIn(); },
  }).then(s => sync = s).catch(e => { $('acctMsg').textContent = 'Google sync could not load.'; console.error(e); });
}

/* ---------- getting around ---------- */
const tags = {};
for (const id in F) { const b = document.createElement('button'), s = document.createElement('span'); b.append(CATS[id] || 'Bag', ' ', s); b.onclick = () => go(id); $('tags').append(b); tags[id] = b; }
const V = {vel: {}, slide: 0, vx: 0, vy: 0, at: 0, hold: 0, calmT: 0, t: new THREE.Vector3(0, 1.2, 0), az: PI / 4 + .5, el: .5, d: 40, off: 0, up: 0, zoom: 1}, tmp = new THREE.Vector3();
function go(id) {
  here = id; page = 0; unpick(); V.up = 0; V.slide = 0; V.zoom = 1; pan.set(0, 0, 0); V.hold = .7; V.calmT = 1.5; if (id) V.off = 0;
  const bag = id === 'bag';
  $('back').hidden = $('pager').hidden = !id; $('prev').disabled = !ORDER[ORDER.indexOf(id) - 1]; $('fwd').disabled = !ORDER[ORDER.indexOf(id) + 1]; $('listPanel').hidden = true; $('where').textContent = id ? CATS[id] || 'Bag' : '';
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
$('back').onclick = () => go(null); $('bagBtn').onclick = () => { const p = $('listPanel'); p.hidden = !p.hidden; if (!p.hidden) { unpick(); listPanel(); } };
$('listClose').onclick = () => $('listPanel').hidden = true;
// a tap anywhere outside the list closes it, and that tap does nothing else
addEventListener('pointerdown', e => { const p = $('listPanel'); if (p.hidden || e.target.closest('#listPanel, #bagBtn')) return; p.hidden = true; e.stopPropagation(); e.preventDefault(); }, true);
// labels on or off, remembered on this device
{ const set = off => { document.body.classList.toggle('nolabels', off); $('labelsBtn').setAttribute('aria-pressed', off); $('labelsBtn').setAttribute('aria-label', off ? 'Show labels' : 'Hide labels'); try { localStorage.setItem('room.labels', off ? 'off' : 'on'); } catch {} };
  let off = false; try { off = localStorage.getItem('room.labels') === 'off'; } catch {} set(off); $('labelsBtn').onclick = () => set(!document.body.classList.contains('nolabels')); }
// the whole list at a glance, kind by kind; ticking a thing off puts it in the bag
function listPanel() {
  const body = $('listBody'), row = (it, done) => { const li = document.createElement('li'), l = document.createElement('label'), c = document.createElement('input'), t = document.createElement('span'); c.type = 'checkbox'; c.checked = done; c.onchange = () => { it.got = c.checked; S.demo = false; save(); layout(); if (c.checked) pet.look(); }; t.textContent = it.name; l.append(c, t); li.append(l); if (it.price) { const p = document.createElement('span'); p.className = 'pr'; p.textContent = '₩' + it.price.toLocaleString('ko-KR'); li.append(p); } if (done) li.className = 'done'; return li; };
  body.replaceChildren();
  for (const id of Object.keys(CATS)) { const list = S.items.filter(i => i.cat === id && !i.got); if (!list.length) continue; const h = document.createElement('h2'), b = document.createElement('button'); b.textContent = CATS[id]; b.onclick = () => { $('listPanel').hidden = true; go(id); }; h.append(b); const ul = document.createElement('ul'); ul.append(...list.map(i => row(i, false))); body.append(h, ul); }
  const got = S.items.filter(i => i.got), left = S.items.filter(i => !i.got), sum = left.reduce((a, i) => a + (i.price || 0), 0);
  if (!left.length) { const p = document.createElement('p'); p.textContent = S.items.length ? 'Everything is bought.' : 'The list is empty. Go to a piece of furniture to add things.'; body.append(p); }
  if (got.length) { const h = document.createElement('h2'); h.textContent = 'Bought'; const ul = document.createElement('ul'); ul.append(...got.map(i => row(i, true))); const b = document.createElement('button'); b.className = 'clr'; b.textContent = 'Clear bought'; b.onclick = () => { for (const o of [...objs.values()]) if (o.f.id === 'bag') poof(o, false); S.items = S.items.filter(i => !i.got); save(); layout(); }; body.append(h, ul, b); }
  $('listSum').textContent = sum ? 'Left to buy: ₩' + sum.toLocaleString('ko-KR') : left.length ? left.length + ' to buy' : '';
}
$('next').onclick = () => { page++; unpick(); layout(); };
$('add').onsubmit = e => { e.preventDefault(); const n = $('addName').value.trim(); if (!n || !here) return; { const q = F[here].g.position; pet.walk(q.x * .7, q.z * .7); } S.items.push(thing(here, n)); page = Math.floor((listFor(here).length - 1) / F[here].per); $('addName').value = ''; save(); layout(); pet.look(); };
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
// pencil lines and points would catch the ray a whole unit away, so only solid surfaces count
const ray = new THREE.Raycaster(), ptr = new Map(), cvs = $('room'); let moved = 0, pinch = 0, hover = null, mouse = null, hoverTick = 0; ray.params.Line.threshold = 0; ray.params.Points.threshold = 0;
function hitAt(x, y) { ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); let first = null;
  for (const h of ray.intersectObjects(scene.children.filter(o => o !== cityRoot), true)) { if (!h.object.isMesh) continue; let o = h.object, u = {}, seen = true; while (o) { seen &&= o.visible; u = {...o.userData, ...u}; o = o.parent; } if (!seen) continue; u.p = h.point; first ||= u; if (u.item || h.object.material !== hitMat) return u; } return first || {}; }
const ORDER = ['bag', 'stationery', 'clothes', 'makeup', 'etc', 'food'];
const step = n => { const i = ORDER.indexOf(here) + n; if (here && ORDER[i]) go(ORDER[i]); };
function nearest(x, y) { let best = null, bd = 1e9; for (const id in F) { tmp.set(0, F[id].view.y, 0).add(F[id].g.position).project(cam); const d = Math.hypot((tmp.x + 1) / 2 * innerWidth - x, (1 - tmp.y) / 2 * innerHeight - y); if (d < bd) { bd = d; best = id; } } return best; }
// zooming in walks up to whatever is under your fingers; zooming out steps back
const pan = new THREE.Vector3(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.2), at = new THREE.Vector3();
function zoom(k, x, y) { const old = V.zoom; V.zoom = clamp(old * k, .28, 1.5); const q = V.zoom / old; if (q < 1) { ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); if (ray.ray.intersectPlane(plane, at)) { at.sub(V.t); at.y = 0; pan.addScaledVector(at, 1 - q); pan.clampLength(0, here ? 1.2 : 4.5); } } else if (old < 1) pan.multiplyScalar(clamp((1 - V.zoom) / (1 - old), 0, 1)); }
let onCat = false, held = false, holdT = 0;
cvs.onpointerdown = e => { cvs.setPointerCapture(e.pointerId); if (!ptr.size) { moved = 0; V.vx = V.vy = 0; onCat = !!hitAt(e.clientX, e.clientY).cat; held = false; clearTimeout(holdT); if (onCat) holdT = setTimeout(() => { if (moved < 9 && ptr.size === 1) { held = true; pet.pet(); } }, 520); } ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; V.at = e.timeStamp; document.activeElement?.blur(); };
cvs.onpointermove = e => {
  const p = ptr.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse') { mouse = [e.clientX, e.clientY]; const u = hitAt(e.clientX, e.clientY); hover = here ? null : u.go || null; cvs.style.cursor = u.item && here || hover || u.cat || u.lamp || u.deck ? 'pointer' : 'grab'; } return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += abs(dx) + abs(dy);
  if (onCat && ptr.size === 1) { if (moved > 9 && !held) { held = true; pet.pet(); } return; } // stroking the cat
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; V.slide = 0; return; }
  const ms = max(4, e.timeStamp - V.at); V.at = e.timeStamp; V.vx = V.vx * .6 + dx / ms * .4; V.vy = V.vy * .6 + dy / ms * .4; cvs.style.cursor = 'grabbing';
  if (here) V.slide += dx; else turn(dx, dy);
};
function turn(dx, dy) { const k = 2.6 / max(innerWidth, 700), lim = .72, over = abs(V.off) > lim ? .3 : 1; V.off = clamp(V.off - dx * k * over, -lim - .12, lim + .12); V.up = clamp(V.up + dy * k * .7, -.28, .5); }
cvs.onpointerup = e => {
  const had = ptr.delete(e.pointerId); if (!had || ptr.size) return; cvs.style.cursor = 'grab';
  if (e.timeStamp - V.at > 80) V.vx = V.vy = 0;
  clearTimeout(holdT); if (onCat && held) { onCat = false; V.slide = V.vx = V.vy = 0; return; } onCat = false;
  if (moved < 9) { V.slide = V.vx = V.vy = 0; tapAt(hitAt(e.clientX, e.clientY)); return; }
  if (here) { const s = V.slide, far = abs(s) > innerWidth * .18 || abs(s) > 24 && abs(V.vx) > .35 && s * V.vx > 0; V.slide = 0; if (far && !picked) step(s < 0 ? 1 : -1); V.vx = V.vy = 0; }
};
cvs.onpointerleave = e => { if (e.pointerType === 'mouse') { mouse = null; hover = null; } };
cvs.onpointercancel = e => { ptr.delete(e.pointerId); V.slide = 0; };
let wheelAt = 0; addEventListener('wheel', e => { if (e.target.closest?.('#listPanel, #dock')) return; e.preventDefault(); if (abs(e.deltaX) > abs(e.deltaY)) { if (!here) turn(-e.deltaX, 0); else if (abs(e.deltaX) > 12 && e.timeStamp - wheelAt > 900 && !picked) { wheelAt = e.timeStamp; step(e.deltaX > 0 ? 1 : -1); } } else zoom(exp(clamp(e.deltaY, -60, 60) * .003), e.clientX, e.clientY); }, {passive: false});
$('prev').onclick = () => step(-1); $('fwd').onclick = () => step(1);
function tapAt(u) {
  if (u.cat) { pet.tap(performance.now() / 1000); return; }
  if (u.deck) { play = !play; pet.music(play); return; }
  if (u.lamp) { lampOn = !(lampOn ?? sky.state.dark > .55); return; }
  if (here) { if (u.item && objs.get(u.item)?.f.id === here) pick(u.item); else if (picked) unpick(); else if (u.go && u.go !== here) go(u.go); else if (!u.go) go(null); return; }
  if (u.go) go(u.go); else if (u.floor && u.p) walk(u.p.x, u.p.z);
}
addEventListener('keydown', e => { if (e.key === 'Escape') picked ? unpick() : go(null); else if (e.target.tagName !== 'INPUT' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const n = e.key === 'ArrowRight' ? 1 : -1; here ? step(n) : turn(-n * 60, 0); } });
addEventListener('gesturestart', e => e.preventDefault());
// keep the input just above the phone keyboard
if (window.visualViewport) { const v = visualViewport, fit = () => { const lift = max(0, document.documentElement.clientHeight - v.height - v.offsetTop); $('dock').style.bottom = (lift > 40 ? lift : 0) + 'px'; $('dock').classList.toggle('kb', lift > 40); };
  v.addEventListener('resize', fit); v.addEventListener('scroll', fit);
  $('dock').addEventListener('focusin', () => { for (const t of [80, 300, 650]) setTimeout(fit, t); });
  $('dock').addEventListener('focusout', () => setTimeout(() => { scrollTo(0, 0); fit(); }, 120)); }

/* the lamp comes on by itself after dark; tap it to switch */
let lampOn = null; const setNight = n => { lampOn = n; };

/* ---------- every frame ---------- */
let W = 0, H = 0;
let PR = min(devicePixelRatio, 2); const PRMAX = PR;
function fit() { W = innerWidth; H = innerHeight; const pr = PR; R.setPixelRatio(pr); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); ink.uniforms.res.value.set(W * pr, H * pr); ink.uniforms.w.value = .95 * pr; }
addEventListener('resize', fit); fit();
// once the romantic fonts arrive, every label is re-measured
document.fonts?.ready.then(() => document.querySelectorAll('#tags button,#names button').forEach(b => b._w = 0));
// critically damped: starts and stops softly, never overshoots
function glide(o, key, goal, T, dt) { const vel = V.vel, n = (o === V ? 'v' : 't') + key, w = 2 / T, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), c = o[key] - goal, q = ((vel[n] || 0) + w * c) * dt; vel[n] = ((vel[n] || 0) - w * q) * e; o[key] = goal + (c + q) * e; }
const proj = new THREE.Vector3(), goal = new THREE.Vector3(), tanF = Math.tan(PI / 12);
function place(el, v, show) { proj.copy(v).project(cam); const on = show && proj.z < 1 && abs(proj.x) < 1.05; el.style.visibility = on ? '' : 'hidden'; if (on) { const w = (el._w ||= el.offsetWidth) / 2; el.style.transform = `translate(${clamp((proj.x + 1) / 2 * W, w + 6, W - w - 6)}px,${(1 - proj.y) / 2 * H}px) translate(-50%,-50%)`; } }
let prev = performance.now(), T = 0; const PF = {t: 0, n: 0, s: 0, up: 0};
function frame(now) {
  const dt = clamp((now - prev) / 1000, 0, .1); prev = now; T += dt; const t = calm ? 0 : T, k = 1 - exp(-dt * (calm ? 30 : 4.2)); intro += dt;
  // furniture opens when you are there
  // the camera keeps gliding after the mouse stops: keep the highlight under the cursor
  if (mouse && !ptr.size && (hoverTick = (hoverTick + 1) % 4) === 0) { const u = hitAt(...mouse); hover = here ? null : u.go || null; }
  for (const id in F) { const f = F[id]; f.open += ((here === id ? 1 : 0) - f.open) * k; f.anim(f.open); tags[id].classList.toggle('on', hover === id); }
  // things
  for (const o of objs.values()) {
    o.age += dt; const s = o.slot, sel = picked && picked.id === o.it.id; o.sel += ((sel ? 1 : 0) - o.sel) * (1 - exp(-dt * 9));
    const q = 1 - exp(-dt * 7), low = s.rise ? (1 - o.f.open) * .62 : 0;
    goal.set(s.x * (1 - o.sel * .5), s.y + o.sel * .1 - low, s.z + o.sel * .7); o.g.position.lerp(goal, q); o.g.visible = !s.rise || o.f.open > .03;
    { const v = max(.001, s.s * (calm ? 1 : ease(min(1, o.age / .45))) * (1 + o.sel * .3)); o.g.scale.set(v / o.f.g.scale.x, v, v); }
    o.turn = sel && !calm ? (o.turn || 0) + dt * .7 : (o.turn || 0) * (1 - q); if (o.turn > PI) o.turn -= PI * 2; o.m.rotation.y = o.turn;
    o.m.position.y = s.hang ? -.585 : 0; o.hit.position.y = s.hang ? -.3 : .25; if (s.hang) { const g = o.f.open, v = (g - (o.was ?? g)) / max(dt, .004); o.was = g; o.sw ||= chain(1, 34, 2.6); o.g.rotation.z = clamp(o.sw.step(calm ? 0 : clamp(v, -1.5, 1.5) * .12, dt)[0] * (1 + o.seed * .05), -.3, .3); } else o.g.rotation.z = s.r || 0;
    o.g.getWorldPosition(tmp); tmp.y -= (s.hang ? .88 : .05) * s.s; place(o.b, tmp, here === o.f.id && here !== 'bag' && o.f.open > .7 && (!picked || sel) && o.sel < .3);
  }
  for (let i = flying.length; i--;) { const f = flying[i]; f.t += dt / (calm ? .01 : .8); const u = min(1, f.t); if (f.toBag) { proj.set(.82, .86, .9).unproject(cam).sub(cam.position).normalize().multiplyScalar(3).add(cam.position); f.m.position.lerpVectors(f.from, proj, u * u); f.m.position.y += sin(u * PI) * .2; } else f.m.position.y = f.from.y - u * .05; f.m.rotation.y = f.q + u * 2.5; f.m.scale.setScalar(max(.001, f.s * (1 - u * u * (f.toBag ? .85 : 1)))); if (u >= 1) { f.m.removeFromParent(); flying.splice(i, 1); } }
  // room life
  alive(dt, t);
  spin += ((play ? 1 : 0) - spin) * (1 - exp(-dt * 1.5)); { const beat = calm ? 0 : spin * (.5 + .5 * sin(t * 13.6)) * (.6 + .4 * sin(t * 1.7)); cones.forEach((c, i) => c.position.z = beat * (i % 2 ? .006 : .01)); }
  const d = new Date(); hands[0].rotation.z = -(d.getHours() % 12 + d.getMinutes() / 60) / 12 * PI * 2; hands[1].rotation.z = -(d.getMinutes() + d.getSeconds() / 60) / 60 * PI * 2; hands[2].rotation.z = -d.getSeconds() / 60 * PI * 2;
  const sk = sky.update(dt); nk = sk.dark; lk += (((lampOn ?? sk.dark > .55) ? 1 : 0) - lk) * (1 - exp(-dt * 3));
  // the sun (or the moon) crosses the sky with the real clock: morning light from the front left,
  // noon high over the open corner, evening low from the right; shadows and shading follow it
  { const up = sk.hour >= sk.rise && sk.hour <= sk.set, len = up ? sk.set - sk.rise : 24 - (sk.set - sk.rise), p = clamp(((up ? sk.hour - sk.rise : (sk.hour - sk.set + 24) % 24)) / len, 0, 1),
      th = PI * (-.15 + .75 * p), el = .14 + sin(p * PI) * .86;
    sunGoal.set(cos(el) * sin(th), sin(el), cos(el) * cos(th)); sunDir.copy(sunGoal); sun.position.copy(sunDir).multiplyScalar(16).add(sun.target.position); }
  hemi.color.copy(sk.hemi); hemi.intensity = 1.25 - sk.dark * .62 + sk.cover * .45 + sk.flash * 1.4; sun.color.copy(sk.sun); sun.intensity = max(.12, (2.2 - sk.cover * 1.5) * (1 - sk.dark) + sk.dark * .25); sun.shadow.intensity = .9 * (1 - sk.cover * .65); lampLight.intensity = lk * 14; shadeMat.emissiveIntensity = lk * .8;
  skyMat.color.setRGB(1, 1, 1).lerp(nightTint, sk.dark).lerp(greyTint, sk.cover * .35); nightMat.opacity = sk.dark; for (const m of facadeMats) m.emissiveIntensity = sk.dark * .9 * (m.userData.k ?? 1);
  scene.fog.color.copy(sk.hor); scene.fog.near = V.d + 30 - sk.fog * 24 - sk.wet * 10 - sk.snow * 10; scene.fog.far = V.d + 190 - sk.fog * 150 - sk.wet * 80 - sk.snow * 70; fall(dt, t, sk, calm); life(dt, t, sk, calm);
  WX.uSnow.value = sk.snow; WX.uWet.value = sk.wet; dropMat.opacity = sk.wet * .9; if (!calm) dropTex.offset.y += dt * .015 * sk.wet; snowCap.visible = sk.snow > .05; snowCap.scale.y = sk.snow; skyMat.opacity = .1 + sk.snow * .12 + sk.wet * .06;
  pet.update(dt, t, cam.position); strays(dt, t, cam.position);
  if (!loaded) { loaded = true; const l = $('loading'); requestAnimationFrame(() => { l.classList.add('gone'); setTimeout(() => l.remove(), 900); }); }
  // camera
  const asp = W / H, tall = asp < .9, v = here && F[here].view; let gaz, gel, gd;
  if (v) { const f = F[here]; goal.set(0, v.y - v.h * .1, 0).applyMatrix4(tmpM.makeRotationY(f.face)).add(tmp.set(f.g.position.x, 0, f.g.position.z)); gaz = f.face + (f.turn || 0); gel = here === 'bag' ? .5 : .2; gd = max(v.h * 1.25 / 2 / tanF, v.w / 2 / (tanF * asp)) + .5; }
  else { goal.set(-.35, 1.5, -.35); gaz = PI / 4; gel = tall ? .42 : .34; gd = max(9.6 / 2 / tanF, (tall ? 11.6 : 13) / 2 / (tanF * asp)); }
  V.hold -= dt; V.calmT -= dt; if (!here && !ptr.size) { turn(V.vx * dt * 1000, V.vy * dt * 1000); const f = exp(-dt * 4.5); V.vx *= f; V.vy *= f; if (abs(V.off) > .72) V.off += (Math.sign(V.off) * .72 - V.off) * (1 - exp(-dt * 8)); }
  goal.add(pan); if (pan.lengthSq() && V.zoom >= .999) pan.multiplyScalar(exp(-dt * 4));
  if (here && V.slide) { const px = 2 * tanF * asp * V.d / W * .8 * -V.slide; goal.x += cos(gaz) * px; goal.z -= sin(gaz) * px; }
  const ST = calm ? .05 : V.calmT > 0 ? .48 : .13; for (const c of ['x', 'y', 'z']) glide(V.t, c, goal[c], ST, dt); glide(V, 'az', gaz + V.off, ST, dt); glide(V, 'el', clamp(gel + V.up, .2, 1.15), ST, dt); glide(V, 'd', gd * V.zoom, ST, dt);
  cam.position.set(V.t.x + sin(V.az) * cos(V.el) * V.d, V.t.y + sin(V.el) * V.d, V.t.z + cos(V.az) * cos(V.el) * V.d);
  // never let the camera dip into a neighbour's house: rise smoothly above any roof within reach of the lens
  { let need = 0; if (!here) for (const [ox, oz] of [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) { const h = roofY(cam.position.x + ox, cam.position.z + oz); if (h !== null) need = max(need, h + 1.4 - cam.position.y); }
    V.lift = (V.lift || 0) + (need - (V.lift || 0)) * (1 - exp(-dt * (need > (V.lift || 0) ? 14 : 3))); cam.position.y += V.lift; }
  cam.lookAt(V.t); cam.updateMatrixWorld();
  for (const id in tags) { tmp.set(0, F[id].tagY, 0).add(F[id].g.position); const tg = tags[id], st = (here ? 2 : 0) + (intro > 1.8 ? 1 : 0); if (tg._s !== st) { tg._s = st; tg.style.opacity = !here && intro > 1.8 ? 1 : 0; tg.style.pointerEvents = here ? 'none' : ''; tg.tabIndex = here ? -1 : 0; } place(tags[id], tmp, true); }
  R.shadowMap.needsUpdate = true; R.render(scene, cam); requestAnimationFrame(frame);
  // keep the frame rate steady: if frames run long, draw slightly fewer pixels; if there's spare time, sharpen again
  PF.t += dt; PF.n++; PF.s += dt; if (PF.t > 1.5) { const avg = PF.s / PF.n; PF.t = PF.s = PF.n = 0; if (avg > .021 && PR > 1) { PR = max(1, PR - .25); fit(); PF.up = 0; } else if (avg < .0135 && PR < PRMAX && ++PF.up > 2) { PR = min(PRMAX, PR + .25); fit(); PF.up = 0; } }
}
const tmpM = new THREE.Matrix4();
layout(); save(); requestAnimationFrame(frame);
if (location.hostname === 'localhost') window.__room = {THREE, roofY, stackAt, cityRoot, sky, cam, scene, pet, strays, R, go, pick, setNight, objs, get S() { return S; }, V};

/* new versions load by themselves: check now and then, and swap in when nothing is in progress */
{ let mine = null, waiting = false;
  const check = async () => { try { const v = (await (await fetch('version.txt?' + Date.now(), {cache: 'no-store'})).text()).trim(); if (mine === null) mine = v; else if (v && v !== mine) waiting = true; } catch {} };
  const busy = () => picked || !$('listPanel').hidden || document.activeElement?.tagName === 'INPUT' || ptr.size;
  check(); setInterval(check, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  setInterval(() => { if (waiting && !busy()) { save(); document.body.style.transition = 'opacity .4s'; document.body.style.opacity = 0; setTimeout(() => location.reload(), 420); } }, 1500); }
