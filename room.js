import * as THREE from 'three';
import {put, box, cyl, ball, pill, ring, cut, ink, build, kindOf, HANG} from './models.js';
const $ = id => document.getElementById(id), {sin, cos, PI, min, max, abs, exp} = Math;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => min(b, max(a, v)), ease = t => 1 - (1 - t) ** 3;
const spring = t => t >= 1 ? 1 : 1 - exp(-6 * t) * cos(11 * t);

/* ---------- saved list ---------- */
const KEY = 'shopping.room.v1', CATS = {makeup: 'Makeup', stationery: 'Stationery', food: 'Food', clothes: 'Clothes', etc: 'Etc.'};
const thing = (cat, name) => ({id: Math.random().toString(36).slice(2) + Date.now().toString(36), cat, name, price: null, got: false});
let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (!S || !Array.isArray(S.items)) S = {demo: true, items: [['makeup', 'Coral lipstick'], ['makeup', 'Cushion'], ['makeup', 'Perfume'], ['stationery', 'Notebook'], ['stationery', 'Blue pen'], ['stationery', 'Stickers'], ['food', 'Milk'], ['food', 'Strawberries'], ['food', 'Bread'], ['food', 'Ramen'], ['clothes', 'White shirt'], ['clothes', 'Jeans'], ['clothes', 'Pink dress'], ['clothes', 'Sneakers'], ['etc', 'Candle'], ['etc', 'Headphones'], ['etc', 'Vinyl']].map(a => thing(...a))};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

/* ---------- stage ---------- */
let R; try { R = new THREE.WebGLRenderer({canvas: $('room'), antialias: true, alpha: true}); } catch { $('where').textContent = 'This browser cannot show 3D.'; throw new Error('no WebGL'); }
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 80);
const hemi = new THREE.HemisphereLight('#ffffff', '#cfc4ba', 2.1), sun = new THREE.DirectionalLight('#fff4e6', 1.2), lampLight = new THREE.PointLight('#ffcf96', 0, 14, 1.4);
sun.position.set(6, 10, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -8, right: 8, top: 8, bottom: -8, far: 30}); sun.shadow.normalBias = .03; sun.shadow.radius = 5;
scene.add(hemi, sun, lampLight);
const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
const C = {wallA: '#c4c8bf', wallB: '#b7bcb4', floor: '#c5b49f', plank: '#b8a691', wood: '#b0967d', dark: '#8f7763', white: '#ebe5dc', pink: '#cbb0aa', blue: '#a3b0b4', ochre: '#bfa67c', rug: '#b79e9a', rug2: '#cbb8b2', green: '#8d9f84', ink: '#5c5552'};

/* ---------- the room ---------- */
const shell = group(scene);
put(shell, box(9.6, .3, 9.6, .05), C.floor, .1, -.15, .1).userData.floor = true;
for (let i = -4; i <= 4; i++) put(shell, box(.018, .01, 9.2, .004), C.plank, i + .5, .004, .1, {bare: 1, cast: false});
put(shell, box(9.6, 5, .25, .04), C.wallA, .1, 2.2, -4.62, {cast: false}); put(shell, box(.25, 5, 9.6, .04), C.wallB, -4.62, 2.2, .1, {cast: false});
put(shell, box(9.2, .28, .07, .02), C.white, .2, .14, -4.46); put(shell, box(.07, .28, 9.2, .02), C.white, -4.46, .14, .2);
const rug = group(scene, .3, .02, .6); put(rug, cyl(2.1, 2.1, .04, 48), C.rug, 0, 0, 0, {cast: false}); put(rug, cyl(1.65, 1.65, .05, 48), C.rug2, 0, 0, 0, {cast: false, bare: 1});

const F = {};
// spot: position; face: which way it looks; view: what the camera frames when you walk up to it
function furn(id, x, z, face, tagY, view, per) { const g = group(scene, x, 0, z, face); g.userData.go = id; return F[id] = {id, g, face, tagY, view, per, open: 0, anim() {}, tint: 0}; }

{ // clothes: wardrobe
  const f = furn('clothes', -3.05, -3.85, 0, 3.95, {y: 1.95, w: 2.7, h: 3.5}, 7), g = f.g;
  put(g, box(2.4, 3.5, .08), C.dark, 0, 1.85, -.5); for (const s of [-1, 1]) { put(g, box(.1, 3.5, 1.1), C.wood, s * 1.17, 1.85); put(g, cyl(.08, .06, .14), C.dark, s * 1, .07, .35); }
  put(g, box(2.4, .1, 1.1), C.wood, 0, 3.58); put(g, box(2.4, .1, 1.1), C.wood, 0, .17); put(g, box(2.2, .07, 1), C.wood, 0, 1.2); put(g, cyl(.035, .035, 2.2), C.ink, 0, 3.05, 0, {r: [0, 0, PI / 2]});
  put(g, box(.7, .34, .6, .05), C.ochre, -.5, 3.8); put(g, box(.5, .26, .5, .05), C.white, .45, 3.76);
  f.turn = .22; const doors = [-1, 1].map(s => { const h = group(g, s * 1.17, 1.87, .57); put(h, box(1.15, 3.35, .07), C.wood, -s * .58, 0); put(h, box(.8, 1.4, .03, .01), '#bca48c', -s * .58, .75, .035); put(h, box(.8, 1.2, .03, .01), '#bca48c', -s * .58, -.8, .035); put(h, ball(.055), C.white, -s * 1.02, 0, .08); return h; });
  f.anim = o => doors.forEach((d, i) => d.rotation.y = (i ? 1 : -1) * o * 2.3);
  f.slots = list => { let h = 0, b = 0; return list.map(i => { const want = HANG.has(kindOf(i.name, i.cat)); const rod = want ? h < 4 : b >= 3; return rod ? {x: -.78 + h++ * .52, y: 3.02, z: .08, s: 1.15, hang: 1} : {x: -.66 + b++ * .66, y: 1.24, z: .15, s: 1.15}; }); };
}
{ // makeup: vanity
  const f = furn('makeup', -.25, -3.95, 0, 3.4, {y: 1.95, w: 2.5, h: 2.3}, 8), g = f.g;
  put(g, box(2.3, .12, .95), C.white, 0, 1.2); put(g, box(2.1, .32, .85), C.pink, 0, 1); for (const x of [-.95, .95]) for (const z of [-.35, .35]) put(g, cyl(.06, .04, .88), C.pink, x, .44, z);
  for (const x of [-.52, .52]) { put(g, box(.92, .22, .05, .02), '#d6bfba', x, 1, .43); put(g, ball(.045), C.white, x, 1, .48); }
  put(g, box(1.9, .24, .34), C.pink, 0, 1.38, -.26);
  const mir = group(g, 0, 2.55, -.38); put(mir, cyl(.82, .82, .08, 48), C.white, 0, 0, 0, {r: [PI / 2, 0, 0]}); put(mir, cyl(.7, .7, .1, 48), '#c3cccd', 0, 0, 0, {r: [PI / 2, 0, 0], bare: 1}); const shine = put(mir, box(.1, .9, .02, .008), '#d9e0df', -.15, 0, .05, {r: [0, 0, -.6], bare: 1, cast: false});
  const glow = new THREE.MeshBasicMaterial({color: '#d8d0c4'}); for (let i = 0; i < 9; i++) { const a = -.5 + i / 8 * (PI + 1); put(mir, ball(.06), glow, cos(a) * .76, sin(a) * .76, .07); }
  const st = group(g, .1, 0, 1.15); put(st, cyl(.42, .42, .2), C.rug, 0, .68); for (let i = 0; i < 3; i++) put(st, cyl(.04, .03, .6), C.dark, sin(i * 2.1) * .28, .3, cos(i * 2.1) * .28);
  const a = new THREE.Color('#d8d0c4'), b = new THREE.Color('#ffe9bf');
  f.anim = (o, t) => { glow.color.lerpColors(a, b, o); st.position.x = .1 + o * 1.35; st.rotation.y = o * 4; mir.rotation.x = -.06 * o; shine.position.x = -.15 + sin(t * .6) * .22; };
  f.slots = list => list.map((_, i) => ({x: -.75 + i % 4 * .5, y: i < 4 ? 1.26 : 1.5, z: i < 4 ? .18 : -.26, s: .85}));
}
{ // food: fridge
  const f = furn('food', 3.5, -3.85, 0, 3.6, {y: 1.6, w: 2.1, h: 2.9}, 9), g = f.g;
  put(g, box(1.7, 2.85, .1, .04), '#e0e2de', 0, 1.55, -.5); for (const s of [-1, 1]) { put(g, box(.12, 2.85, 1.1, .05), C.blue, s * .82, 1.55); put(g, cyl(.07, .05, .14), C.ink, s * .65, .07, .3); }
  put(g, box(1.76, .14, 1.1, .05), C.blue, 0, 2.95); put(g, box(1.76, .14, 1.1, .05), C.blue, 0, .18); for (const y of [1.06, 1.9]) put(g, box(1.55, .05, .95, .02), C.white, 0, y);
  const d = group(g, .86, 1.56, .58); put(d, box(1.74, 2.9, .16, .08), C.blue, -.86, 0); put(d, box(.07, .7, .08, .03), C.white, -1.55, .3, .12); put(d, box(1.5, 2.6, .05, .02), '#e0e2de', -.86, 0, -.07, {bare: 1}); put(d, box(.3, .36, .02, .008), C.white, -.7, .55, .09, {r: [0, 0, .08], bare: 1}); put(d, ball(.05), '#b97870', -.7, .7, .1, {s: [1, 1, .5]});
  const l = new THREE.PointLight('#fff1d6', 0, 3); l.position.set(0, 2.6, .4); g.add(l);
  const pot = group(g, -.4, 3.02, 0); pot.add(build('plant', 'etc')); pot.scale.setScalar(1.3);
  f.anim = (o, t) => { d.rotation.y = o * 2; l.intensity = o * .6; pot.rotation.z = sin(t * 1.3) * .04; };
  f.slots = list => list.map((_, i) => ({x: -.48 + i % 3 * .48, y: [1.93, 1.09, .26][i / 3 | 0], z: .1, s: 1}));
}
{ // stationery: desk
  const f = furn('stationery', -3.9, -.45, PI / 2, 3.15, {y: 1.85, w: 2.7, h: 2.1}, 8), g = f.g;
  put(g, box(2.7, .12, 1.05), C.wood, 0, 1.2); for (const x of [-1.2, 1.2]) for (const z of [-.4, .4]) put(g, box(.11, 1.15, .11), C.dark, x, .58, z);
  put(g, box(.8, .5, .8), C.wood, .75, .9); const dr = put(g, box(.72, .2, .05, .02), '#c0a88f', .75, .98, .42); put(dr, ball(.04), C.white, 0, 0, .05);
  put(g, box(2.5, .08, .42), C.wood, 0, 1.98, -.28); for (const x of [-1.2, 1.2]) put(g, box(.08, .75, .42), C.wood, x, 1.6, -.28);
  const arm = group(g, 1.05, 2.02, -.28); put(arm, cyl(.13, .15, .05), C.green, 0, .025); const el = group(arm, 0, .05, 0); put(el, cyl(.025, .025, .5), C.ink, 0, .25); const hd = group(el, 0, .5, 0); put(hd, cyl(.06, .18, .22), C.green, 0, 0, .1, {r: [.5, 0, 0]}); const bulb = new THREE.MeshBasicMaterial({color: '#d8d0c4'}); put(hd, ball(.08), bulb, 0, -.1, .06, {bare: 1});
  const st = group(g, -.2, 0, 1.1); put(st, box(.75, .12, .7, .06), C.green, 0, .72); for (const x of [-.28, .28]) for (const z of [-.25, .25]) put(st, cyl(.035, .03, .68), C.dark, x, .34, z);
  const a = new THREE.Color('#d8d0c4'), b = new THREE.Color('#ffe9bf');
  f.anim = (o, t) => { bulb.color.lerpColors(a, b, o); el.rotation.z = .1 + o * .28 + sin(t) * .015; hd.rotation.x = o * .35; hd.rotation.z = o * .3; st.position.x = -.2 - o * 1.2; dr.position.z = .42 + o * .18; };
  f.slots = list => list.map((_, i) => ({x: -.9 + i % 4 * (i < 4 ? .6 : .52), y: i < 4 ? 1.26 : 2.02, z: i < 4 ? .2 : -.26, s: .95}));
}
{ // etc: trunk
  const f = furn('etc', -3.8, 3.1, PI / 2, 1.85, {y: 1.5, w: 2.5, h: 2.6}, 6), g = f.g;
  put(g, box(1.8, .08, 1.05), C.dark, 0, .06); for (const s of [-1, 1]) { put(g, box(.09, .85, 1.05), C.ochre, s * .86, .45); put(g, box(1.8, .85, .09), C.ochre, 0, .45, s * .48); put(g, box(.14, .88, 1.1, .03), C.dark, s * .6, .45); } put(g, box(1.62, .05, .9), '#6f6158', 0, .5, 0, {bare: 1});
  const lid = group(g, 0, .9, -.5); put(lid, box(1.86, .26, 1.1, .12), C.ochre, 0, .1, .52); for (const s of [-1, 1]) put(lid, box(.14, .29, 1.13, .05), C.dark, s * .6, .1, .52); put(lid, box(.2, .22, .06, .02), '#c4aa76', 0, .08, 1.05);
  f.anim = (o, t) => { lid.rotation.x = -o * 1.8 - (o < .05 && !calm ? max(0, sin(t * .7) - .96) * 2.5 * abs(sin(t * 14)) : 0); };
  f.slots = list => list.map((_, i) => ({x: -.6 + i % 3 * .6, y: i < 3 ? 1.1 : 1.85, z: .1, s: 1.15, float: 1}));
}
{ // bag for what has been bought
  const f = furn('bag', 3, 1.5, PI / 4, 1.5, {y: .75, w: 2.2, h: 2}, 6), g = f.g;
  put(g, cut([-.42, 0, .42, 0, .5, .8, -.5, .8], .05), C.white, 0, .02, .22); put(g, cut([-.42, 0, .42, 0, .5, .8, -.5, .8], .05), C.white, 0, .02, -.22); for (const s of [-1, 1]) put(g, box(.06, .8, .44, .02), '#ddd5ca', s * .46, .42, 0, {r: [0, 0, -s * .1]}); put(g, box(.86, .05, .44, .02), '#ddd5ca', 0, .04);
  for (const z of [-.24, .24]) put(g, ring(.22, .03, PI), C.dark, 0, .8, z);
  f.anim = () => {}; f.slots = list => list.map((_, i) => ({x: -.28 + i % 3 * .28, y: .5 + (i > 2 ? .06 : 0), z: i < 3 ? .06 : -.1, s: .9, r: (i % 3 - 1) * -.2}));
}

/* window, curtains, plant, lamp, clock, pictures */
const win = group(scene, 1.75, 2.75, -4.46);
const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; { const x = cv.getContext('2d'); x.fillStyle = '#bccad0'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#dfe4e2'; for (const [a, b, s] of [[60, 80, 1], [180, 150, .8]]) for (const [u, v, r] of [[0, 0, 22], [24, -8, 26], [50, 0, 20], [25, 6, 22]]) { x.beginPath(); x.arc(a + u * s, b + v * s, r * s, 0, 7); x.fill(); } }
const sky = new THREE.CanvasTexture(cv); sky.wrapS = THREE.RepeatWrapping; sky.colorSpace = THREE.SRGBColorSpace; const skyMat = new THREE.MeshBasicMaterial({map: sky});
const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.8), skyMat); pane.position.z = .03; win.add(pane);
for (const s of [-1, 1]) { put(win, box(.1, 2, .12), C.white, s * .72, 0); put(win, box(1.54, .1, .14), C.white, 0, s * .95); } put(win, box(.05, 1.8, .08, .02), C.white, 0, 0); put(win, box(1.4, .05, .08, .02), C.white, 0, .1); put(win, box(1.8, .08, .32), C.white, 0, -1.03, .1);
put(win, cyl(.03, .03, 2.1), C.ink, 0, 1.15, .18, {r: [0, 0, PI / 2]});
const folds = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = group(win, s * (.58 + i * .15), 1.12, .18); put(p, pill(.085, 1.95), '#d9cfc6', 0, -1.05, 0); folds.push([p, s, i]); }
const leafy = group(scene, 1.75, 0, -3.95), leaves = []; put(leafy, cyl(.36, .28, .6), '#b1998a', 0, .3); put(leafy, cyl(.33, .33, .05), '#7d6b5f', 0, .59, 0, {bare: 1});
for (let i = 0; i < 8; i++) { const a = i * 2.4, p = group(leafy, 0, .58, 0, a), q = group(p); q.rotation.x = .25 + (i % 3) * .25; put(q, cyl(.018, .022, .7 + i % 3 * .15), '#7f9077', 0, .35); put(q, ball(.2), i % 2 ? C.green : '#9dac92', 0, .85 + i % 3 * .12, 0, {s: [.75, 1.5, .25]}); leaves.push([q, q.rotation.x, i]); }
const lamp = group(scene, -3.95, 0, 1.55); lamp.userData.lamp = true; put(lamp, cyl(.3, .34, .08), C.dark, 0, .04); put(lamp, cyl(.035, .035, 2.5), C.ink, 0, 1.3); const shadeMat = new THREE.MeshToonMaterial({color: '#ddd0bd', emissive: '#e0a860', emissiveIntensity: 0}); const shade = group(lamp, 0, 2.75, 0); put(shade, cyl(.28, .48, .6), shadeMat, 0, 0, 0); lampLight.position.set(-3.4, 2.7, 1.6);
const clock = group(scene, -4.45, 3.75, -.4, PI / 2); put(clock, cyl(.38, .38, .1, 40), C.white, 0, 0, 0, {r: [PI / 2, 0, 0]}); const hands = [[.2, .045], [.29, .03]].map(([l, w]) => { const h = group(clock, 0, 0, .07); put(h, box(w, l, .02, .008), C.ink, 0, l / 2, 0, {bare: 1, cast: false}); return h; });
for (const [z, y, w, h, c] of [[2.75, 2.9, .8, 1, '#a9b4ad'], [3.65, 2.65, .6, .7, C.pink]]) { const p = group(scene, -4.45, y, z, PI / 2); put(p, box(w, h, .07, .02), C.wood); put(p, box(w - .14, h - .14, .08, .02), C.white, 0, 0, 0, {bare: 1}); put(p, ball(w * .22), c, 0, -.06, .04, {s: [1, 1, .1], bare: 1, cast: false}); put(p, ball(w * .1), '#d3b980', w * .15, h * .22, .04, {s: [1, 1, .1], bare: 1, cast: false}); }

/* cat */
const cat = group(scene, .6, .05, 1), catB = group(cat); cat.userData.cat = true; const FUR = '#e4ded5';
put(catB, pill(.24, .42), FUR, 0, .42, 0, {r: [PI / 2, 0, 0]});
const head = group(catB, 0, .66, .42); put(head, ball(.27), FUR, 0, 0, 0, {s: [1.1, .92, .95]}); const ears = [-1, 1].map(s => { const e = group(head, s * .16, .17, 0); put(e, cyl(.005, .1, .18, 12), FUR, 0, .06, 0, {r: [0, 0, -s * .2]}); return e; });
const eyes = [-1, 1].map(s => put(head, ball(.03), C.ink, s * .11, .01, .24, {bare: 1, cast: false})); put(head, ball(.022), '#b98d86', 0, -.05, .26, {bare: 1, cast: false});
const legs = [[-.13, .25], [.13, .25], [-.13, -.22], [.13, -.22]].map(([x, z]) => { const l = group(catB, x, .32, z); put(l, pill(.07, .16), FUR, 0, -.15); return l; });
const tail = []; { let p = group(catB, 0, .5, -.42); p.rotation.x = -.7; for (let i = 0; i < 6; i++) { put(p, ball(.075 - i * .004), FUR, 0, .05, 0, {s: [1, 1.2, 1]}); tail.push(p); p = group(p, 0, .1, 0); } }
const K = {to: null, idle: 3, hop: 0, sleep: 0, phase: 0, speed: 0}; const walk = (x, z) => { K.to = new THREE.Vector3(clamp(x, -2.6, 3.9), .05, clamp(z, -2.5, 4)); K.sleep = 0; };

/* dust in the light */
const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({length: 120}, (_, i) => i % 3 === 1 ? Math.random() * 4.5 : Math.random() * 8 - 4), 3)), new THREE.PointsMaterial({color: '#fffaf0', size: .035, transparent: true, opacity: .7})); motes.raycast = () => {}; scene.add(motes);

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
$('add').onsubmit = e => { e.preventDefault(); const n = $('addName').value.trim(); if (!n || !here) return; S.items.push(thing(here, n)); page = Math.floor((listFor(here).length - 1) / F[here].per); $('addName').value = ''; save(); layout(); K.hop = 1; };
$('card').onsubmit = e => { e.preventDefault(); if (document.activeElement?.tagName === 'INPUT') { document.activeElement.blur(); edited(); return; } buy(); };
$('got').onclick = e => { e.preventDefault(); buy(); };
$('del').onclick = () => { const o = objs.get(picked.id), id = picked.id; if (o) poof(o, false); S.items = S.items.filter(i => i.id !== id); picked = null; S.demo = false; save(); dock(); layout(); };
$('clear').onclick = () => { S.items = []; S.demo = false; save(); layout(); };
function bagPanel() {
  const list = S.items.filter(i => i.got), sum = list.reduce((a, i) => a + (i.price || 0), 0);
  $('bagList').replaceChildren(...list.map(i => { const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('span'); s.textContent = i.name; b.textContent = 'Put back'; b.onclick = () => { i.got = false; save(); layout(); bagPanel(); }; li.append(s, b); return li; }));
  $('total').textContent = !list.length ? 'Nothing bought yet' : sum ? '₩' + sum.toLocaleString('ko-KR') : `${list.length} bought`; $('empty').hidden = !list.length;
}
$('empty').onclick = () => { for (const o of [...objs.values()]) if (o.f.id === 'bag') poof(o, false); S.items = S.items.filter(i => !i.got); S.demo = false; save(); layout(); bagPanel(); K.hop = 2; };

// A thing leaves: bought things spin up to the bag button, removed things shrink away.
const flying = [];
function poof(o, toBag) { const m = o.m; scene.attach(m); flying.push({m, from: m.position.clone(), q: m.rotation.y, s: m.scale.x, t: 0, toBag}); drop(o); }
function buy() { edited(); const it = picked; if (!it) return; const o = objs.get(it.id); if (o) poof(o, true); it.got = true; picked = null; save(); dock(); layout(); K.hop = 2; setTimeout(() => { $('bagBtn').classList.remove('pulse'); void $('bagBtn').offsetWidth; $('bagBtn').classList.add('pulse'); }, calm ? 0 : 750); }

/* touch and mouse */
const ray = new THREE.Raycaster(), ptr = new Map(), cvs = $('room'); let moved = 0, pinch = 0, hover = null;
function hitAt(x, y) { ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); let first = null;
  for (const h of ray.intersectObjects(scene.children, true)) { let o = h.object, u = {}; while (o) { u = {...o.userData, ...u}; o = o.parent; } u.p = h.point; first ||= u; if (u.item || h.object.material !== hitMat) return u; } return first || {}; }
cvs.onpointerdown = e => { cvs.setPointerCapture(e.pointerId); if (!ptr.size) moved = 0; ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; document.activeElement?.blur(); };
cvs.onpointermove = e => {
  const p = ptr.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse') { const u = hitAt(e.clientX, e.clientY); hover = here ? null : u.go || null; cvs.style.cursor = u.item && here || hover || u.cat || u.lamp ? 'pointer' : 'grab'; } return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += abs(dx) + abs(dy);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) V.zoom = clamp(V.zoom * pinch / d, .5, 1.5); pinch = d; return; }
  const lim = here ? .4 : .7; V.off = clamp(V.off - dx * .005, -lim, lim); V.up = clamp(V.up + dy * .003, -.2, .35);
};
cvs.onpointerup = e => { const tap = ptr.delete(e.pointerId) && moved < 9 && !ptr.size; if (tap) tapAt(hitAt(e.clientX, e.clientY)); }; cvs.onpointercancel = e => ptr.delete(e.pointerId);
cvs.onwheel = e => { e.preventDefault(); V.zoom = clamp(V.zoom * exp(e.deltaY * .001), .5, 1.5); };
function tapAt(u) {
  if (u.cat) { K.hop = 2; K.sleep = 0; return; }
  if (u.lamp) { setNight(!night); return; }
  if (here) { if (u.item && objs.get(u.item)?.f.id === here) pick(u.item); else if (picked) unpick(); else if (u.go && u.go !== here) go(u.go); return; }
  if (u.go) go(u.go); else if (u.floor && u.p) walk(u.p.x, u.p.z);
}
addEventListener('keydown', e => { if (e.key === 'Escape') picked ? unpick() : go(null); });
addEventListener('gesturestart', e => e.preventDefault());
if (window.visualViewport) visualViewport.onresize = visualViewport.onscroll = () => { $('dock').style.bottom = max(0, innerHeight - visualViewport.height - visualViewport.offsetTop) + 'px'; scrollTo(0, 0); };

/* day and night follow the clock; the lamp switches them */
let night = false, nk = 0; const hr = new Date().getHours(); function setNight(n) { night = n; document.body.classList.toggle('night', n); } setNight(hr >= 19 || hr < 6);
const col = (a, b) => [new THREE.Color(a), new THREE.Color(b)], hs = col('#ffffff', '#9aa0bd'), sc = col('#fff4e6', '#8f9ac8'), kc = col('#ffffff', '#59617f');

/* ---------- every frame ---------- */
let W = 0, H = 0;
function fit() { W = innerWidth; H = innerHeight; const pr = min(devicePixelRatio, 2); R.setPixelRatio(pr); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); ink.uniforms.res.value.set(W * pr, H * pr); ink.uniforms.w.value = 1.15 * pr; }
addEventListener('resize', fit); fit();
const proj = new THREE.Vector3(), goal = new THREE.Vector3(), tanF = Math.tan(PI / 12);
function place(el, v, show) { proj.copy(v).project(cam); const on = show && proj.z < 1; el.style.visibility = on ? '' : 'hidden'; if (on) { const w = el.offsetWidth / 2; el.style.transform = `translate(${clamp((proj.x + 1) / 2 * W, w + 6, W - w - 6)}px,${(1 - proj.y) / 2 * H}px) translate(-50%,-50%)`; } }
let prev = performance.now(), T = 0;
function frame(now) {
  const dt = min(.1, (now - prev) / 1000); prev = now; T += dt; const t = calm ? 0 : T, k = 1 - exp(-dt * (calm ? 30 : 4.2)); intro += dt;
  ink.uniforms.t.value = t;
  // furniture: pops up at the start, wiggles under the mouse, opens when you are there
  let n = 0;
  for (const id in F) { const f = F[id]; f.open += ((here === id ? 1 : 0) - f.open) * k; f.tint += ((hover === id ? 1 : 0) - f.tint) * (1 - exp(-dt * 10)); const p = calm ? 1 : max(.001, spring(clamp((intro - .35 - n++ * .16) / 1.1, 0, 1))); f.g.scale.set(1 + (1 - p) * .25, p * (1 + f.tint * .03), 1 + (1 - p) * .25); f.g.rotation.z = f.tint * sin(t * 9) * .012; f.anim(f.open, t); }
  for (const [g, d] of [[rug, .1], [leafy, 1], [lamp, 1.2], [win, .5], [clock, 1.3]]) g.scale.setScalar(calm ? 1 : max(.001, spring(clamp((intro - d) / 1, 0, 1))));
  // things
  for (const o of objs.values()) {
    o.age += dt; const s = o.slot, sel = picked && picked.id === o.it.id; o.sel += ((sel ? 1 : 0) - o.sel) * (1 - exp(-dt * 9));
    const rise = (s.float ? o.f.open : 1), q = 1 - exp(-dt * 7), w = t * 1.6 + o.seed;
    goal.set(s.x * (1 - o.sel * .5), (s.float ? .3 + (s.y - .3) * rise + sin(w) * .05 * rise : s.y) + o.sel * .12, s.z + o.sel * .75); o.g.position.lerp(goal, q);
    o.g.scale.setScalar(max(.001, s.s * (calm ? 1 : spring(min(1, o.age / .9))) * (1 + o.sel * .35) * (s.float ? .25 + .75 * rise : 1)));
    o.m.rotation.y = o.sel > .02 && !calm ? (o.m.rotation.y + dt * 1.6 * o.sel) : o.m.rotation.y * (1 - q); if (o.m.rotation.y > PI && o.sel < .5) o.m.rotation.y -= PI * 2;
    if (s.hang) { o.m.position.y = -.53; o.hit.position.y = -.3; o.g.rotation.z = sin(w) * .06; } else { o.hit.position.y = .25; o.g.rotation.z = (s.r || 0) + (here === o.f.id && !s.r ? sin(w) * .03 : 0); if (here === o.f.id && !s.float) o.m.position.y = max(0, sin(w * .9)) ** 8 * .06; }
    o.g.getWorldPosition(tmp); tmp.y -= (s.hang ? .86 : .05) * s.s; place(o.b, tmp, here === o.f.id && here !== 'bag' && o.f.open > .7 && (!picked || sel) && o.sel < .3);
  }
  for (let i = flying.length; i--;) { const f = flying[i]; f.t += dt / (calm ? .01 : .8); const u = min(1, f.t); if (f.toBag) { proj.set(.82, .86, .9).unproject(cam).sub(cam.position).normalize().multiplyScalar(3).add(cam.position); f.m.position.lerpVectors(f.from, proj, u * u); f.m.position.y += sin(u * PI) * .35; } else f.m.position.y = f.from.y + sin(u * PI) * .25; f.m.rotation.y = f.q + u * 9; f.m.scale.setScalar(max(.001, f.s * (1 - u * u * (f.toBag ? .85 : 1)))); if (u >= 1) { f.m.removeFromParent(); flying.splice(i, 1); } }
  // room life
  if (!calm) sky.offset.x = t * .012; folds.forEach(([p, s, i]) => { p.rotation.z = sin(t * 1.1 + i * .7 + s) * .035 + s * .02; p.rotation.x = -.03 - abs(sin(t * .7 + i)) * .05; }); leaves.forEach(([q, b, i]) => q.rotation.x = b + sin(t * 1.2 + i) * .05); shade.rotation.z = sin(t * .9) * .015;
  const d = new Date(); hands[0].rotation.z = -(d.getHours() % 12 + d.getMinutes() / 60) / 12 * PI * 2; hands[1].rotation.z = -(d.getMinutes() + d.getSeconds() / 60) / 60 * PI * 2;
  motes.rotation.y = t * .03; motes.position.y = sin(t * .4) * .2;
  nk += ((night ? 1 : 0) - nk) * (1 - exp(-dt * 3)); hemi.color.lerpColors(...hs, nk); hemi.intensity = 2.1 - nk * .9; sun.color.lerpColors(...sc, nk); sun.intensity = 1.2 - nk * .7; lampLight.intensity = nk * 14; shadeMat.emissiveIntensity = nk * .8; skyMat.color.lerpColors(...kc, nk);
  live(dt, t);
  // camera
  const asp = W / H, tall = asp < .9, v = here && F[here].view; let gaz, gel, gd;
  if (v) { const f = F[here]; goal.set(0, v.y - v.h * .1, 0).applyMatrix4(tmpM.makeRotationY(f.face)).add(tmp.set(f.g.position.x, 0, f.g.position.z)); gaz = f.face + (f.turn || 0); gel = here === 'bag' ? .5 : .2; gd = max(v.h * 1.25 / 2 / tanF, v.w / 2 / (tanF * asp)) + .5; }
  else { const pan = tall ? V.off * 4 : V.off; goal.set(-.5 + cos(V.az) * pan, 1.35, -.5 - sin(V.az) * pan); gaz = PI / 4; gel = tall ? .52 : .44; gd = max(8.6 / 2 / tanF, (tall ? 7.6 : 12.5) / 2 / (tanF * asp)); }
  V.t.lerp(goal, k); V.az += (gaz + V.off + (here || calm ? 0 : sin(t * .25) * .03) - V.az) * k; V.el += (gel + V.up - V.el) * k; V.d += (gd * V.zoom - V.d) * (calm ? k : min(k, dt * 3));
  cam.position.set(V.t.x + sin(V.az) * cos(V.el) * V.d, V.t.y + sin(V.el) * V.d, V.t.z + cos(V.az) * cos(V.el) * V.d); cam.lookAt(V.t); cam.updateMatrixWorld();
  for (const id in tags) { tmp.set(0, F[id].tagY, 0).add(F[id].g.position); tags[id].style.opacity = !here && intro > 1.8 ? 1 : 0; tags[id].style.pointerEvents = here ? 'none' : ''; tags[id].tabIndex = here ? -1 : 0; place(tags[id], tmp, true); }
  R.render(scene, cam); requestAnimationFrame(frame);
}
const tmpM = new THREE.Matrix4();
function live(dt, t) { // the cat
  let want = 0;
  if (K.to) { tmp.copy(K.to).sub(cat.position); tmp.y = 0; const D = tmp.length(); if (D < .12) { K.to = null; K.idle = 3 + Math.random() * 6; } else { let a = Math.atan2(tmp.x, tmp.z) - cat.rotation.y; a = Math.atan2(sin(a), cos(a)); cat.rotation.y += a * min(1, dt * 6); want = abs(a) < 1.2 ? 1.5 : .2; cat.position.addScaledVector(tmp.set(sin(cat.rotation.y), 0, cos(cat.rotation.y)), min(D, K.speed * dt)); } }
  else if (!calm && (K.idle -= dt) < 0) { if (!K.sleep && Math.random() < .4) { K.sleep = 1; K.idle = 14; } else if (here) K.idle = 5; else walk(Math.random() * 5 - 2, Math.random() * 5 - 1.5); }
  K.speed += (want - K.speed) * min(1, dt * 5); K.phase += dt * K.speed * 7; const w = min(1, K.speed), lie = K.lie = (K.lie || 0) + ((K.sleep ? 1 : 0) - (K.lie || 0)) * min(1, dt * 2.5);
  legs.forEach((l, i) => { l.rotation.x = sin(K.phase + (i === 0 || i === 3 ? 0 : PI)) * .6 * w; l.scale.y = 1 - lie * .8; });
  K.hopT = (K.hopT || 0); if (K.hop > 0) { K.hopT += dt * 2.6; if (K.hopT >= 1) { K.hopT = 0; K.hop--; } } const j = sin(K.hopT * PI);
  catB.position.y = j * .55 + abs(sin(K.phase)) * .05 * w - lie * .18; const br = sin(t * 2) * .015; catB.scale.set(1 - j * .06 + br, 1 + j * .12 + br - lie * .06, 1);
  head.rotation.set(lie * .45 + sin(t * .5) * .05, sin(t * .7) * .25 * (1 - w) * (1 - lie), sin(t * .9) * .06 + lie * .15); ears.forEach((e, i) => e.rotation.z = max(0, sin(t * 1.7 + i * 2) - .93) * 5);
  const blink = lie > .5 || sin(t * 1.3) > .985 ? .15 : 1; eyes.forEach(e => e.scale.y = blink); tail.forEach((p, i) => { if (i) p.rotation.x = -.1 + lie * .1; p.rotation.z = sin(t * 1.8 - i * .6) * (.1 + i * .025); });
}
layout(); save(); requestAnimationFrame(frame);
if (location.hostname === 'localhost') window.__room = {go, pick, setNight, objs, get S() { return S; }, V};
