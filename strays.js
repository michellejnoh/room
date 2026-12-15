// Three long-haired street cats who now and then come over the roofs of the block: you can see one
// set out from the far end of the row, pad along the ridges, hop up and down where the houses change
// height, drop onto the top of our walls, then down by the armoire or the dresser to meet our cat.
// They say hello, sometimes play a little, and go back the way they came.
import * as THREE from 'three';
import {makeCat} from './cat.js';
const {sin, cos, PI, abs, atan2, hypot, min, max, floor, random: R} = Math;

// soft 3D value noise for coats that look grown, not painted on
const h3 = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - floor(s); };
const sm = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t, cl = t => max(0, min(1, t));
function vn(x, y, z) { const i = floor(x), j = floor(y), k = floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k);
  return lerp(lerp(lerp(h3(i, j, k), h3(i + 1, j, k), u), lerp(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), lerp(lerp(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), lerp(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w); }
const fbm = (x, y, z) => vn(x, y, z) * .55 + vn(x * 2.1, y * 2.1, z * 2.1) * .3 + vn(x * 4.3, y * 4.3, z * 4.3) * .15;
const C = h => new THREE.Color(h), mix = (a, b, t) => '#' + C(a).lerp(C(b), cl(t)).getHexString();
const belly = (x, y, z) => sm(cl((.36 - y) / .16 + (fbm(x * 6, y * 6, z * 6) - .5) * .8));

// orange mackerel tabby: wavy stripes that wrap the body and ring the tail, a cream underside
const tabby = (x, y, z) => { const warp = fbm(x * 4, y * 4, z * 4) * 2.2, band = sin(z * 26 + warp * 3 + abs(x) * 6) * .5 + .5, ring = z < -.4 ? sin(hypot(y - .6, z + .6) * 30 + warp) * .5 + .5 : band;
  const base = mix('#d48c4c', '#e0a467', fbm(x * 3, y * 3, z * 3)), dark = mix('#9c5428', '#b4683a', fbm(x * 9, y * 9, z * 9)), stripe = sm(cl((ring - .58) * 3.5));
  return mix(mix(base, dark, stripe * (y > .3 || z < -.4 ? 1 : .4)), '#f2e2cc', belly(x, y, z) * .9); };
// tuxedo: black with a white bib, white socks and a white chin, the edges ragged like real fur
const tux = (x, y, z) => { const n = (fbm(x * 7, y * 7, z * 7) - .5) * .16, bib = z > .16 + n && y < .52 + n && abs(x) < .16 + n, chin = z > .5 && y < .63 + n * .5 && abs(x) < .1 + n * .5, sock = y < .16 + n;
  return bib || chin || sock || belly(x, y, z) > .6 ? mix('#f3efe9', '#e6e0d8', fbm(x * 9, y * 9, z * 9)) : mix('#29242a', '#3a3337', fbm(x * 5, y * 5, z * 5)); };
// calico: white with drifting patches of ginger and black that blur where they meet
const calico = (x, y, z) => { const a = fbm(x * 3.1 + 7, y * 3.1, z * 3.1), b = fbm(x * 3.4 - 3, y * 3.4 + 2, z * 3.4); let c = mix('#f5f1ea', '#e9e2d8', fbm(x * 8, y * 8, z * 8));
  if (y > .3 || z < -.3) { c = mix(c, '#c9783f', sm(cl((a - .52) * 6))); c = mix(c, '#2e292b', sm(cl((b - .58) * 6))); } return c; };

export function makeStrays(scene, calm, home, solid, tops, roofY, stackAt = () => false) {
  if (calm || !roofY) return Object.assign(() => {}, {now() {}});
  const coats = [{coat: tabby, nose: '#c27a6a', eye: '#d0a23e'}, {coat: tux, nose: '#9b6a6c', eye: '#8db35a'}, {coat: calico, nose: '#c8858a', eye: '#c9782f'}];
  const cats = coats.map(c => { const m = makeCat(scene, calm, solid, {...c, stray: true, scale: .66 + R() * .08}); m.root.visible = false; m.K.free = true; return m; });
  const A = tops.armoire, D = tops.buffet, WT = 4.82;
  // each route: a straight run over the rooftops (heights read from the city), then our walls and furniture
  const over = (x0, z0, x1, z1) => { const n = Math.ceil(hypot(x1 - x0, z1 - z0) / .35), pts = []; let last = null;
    const L = hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L;
    // the whole body must clear the roof, not just its middle: take the highest point under nose, tail and both flanks
    const under = (x, z) => { let y = null; for (const [a, s] of [[0, 0], [.38, 0], [-.38, 0], [0, .17], [0, -.17], [.2, .12], [.2, -.12], [-.2, .12], [-.2, -.12]]) { const px = x + dx * a - dz * s, pz = z + dz * a + dx * s; if (stackAt(px, pz)) return NaN; const h = roofY(px, pz); if (h !== null && (y === null || h > y)) y = h; } return y; };
    // a chimney in the way: step sideways to the nearest clear line, the way a cat skirts it
    const clear = (x, z) => { for (const o of [0, .3, -.3, .6, -.6, .9, -.9, 1.2, -1.2]) { const y = under(x - dz * o, z + dx * o); if (!Number.isNaN(y)) return [x - dz * o, y, z + dx * o]; } return [x, null, z]; };
    for (let i = 0; i <= n; i++) { const [x, y, z] = clear(lerp(x0, x1, i / n), lerp(z0, z1, i / n)); if (y === null) continue; pts.push([last !== null && abs(y - last) > .3 ? 'jump' : 'go', x, y + .02, z]); last = y; }
    if (pts.length) pts[0][0] = 'go'; return pts; };
  const routes = [
    () => [...over(-17.0, 1.7, -4.72, 1.7), ['jump', -4.62, WT, 1.7], ['go', -4.62, WT, -4.62], ['go', -3.0, WT, -4.62], ['jump', -3.0, A.y, A.z], ['jump', -2.2, .03, -2.35]],
    () => [...over(3.1, -17.0, 3.1, -4.72), ['jump', 3.1, WT, -4.62], ['go', 3.75, WT, -4.62], ['jump', 3.75, D.y, D.z], ['jump', 3.15, .03, -2.4]],
    () => [...over(-17.0, -1.9, -4.72, -1.9), ['jump', -4.62, WT, -1.9], ['go', -4.62, WT, -4.62], ['go', -3.0, WT, -4.62], ['jump', -3.0, A.y, A.z], ['jump', -2.2, .03, -2.35]],
  ];
  let next = 25 + R() * 20, v = null, force = null;
  // walk the route; a 'jump' node is reached with a real leap
  function step(s, dt) {
    const c = s.cat; if (c.K.leap) return false; const b = s.route[s.i + 1]; if (!b) return true;
    if (b[0] === 'jump') { c.jumpTo(b[1], b[2], b[3], null, true); s.i++; return false; }
    const p = c.root.position, dx = b[1] - p.x, dy = b[2] - p.y, dz = b[3] - p.z, d = hypot(dx, dy, dz), sp = .95 * dt;
    if (d <= sp) { p.set(b[1], b[2], b[3]); s.i++; } else { p.x += dx / d * sp; p.y += dy / d * sp; p.z += dz / d * sp; }
    if (hypot(dx, dz) > .02) { let a = atan2(dx, dz) - c.root.rotation.y; a = atan2(sin(a), cos(a)); c.root.rotation.y += a * min(1, dt * 8); }
    c.K.speed = .95; c.K.mode = 'stand'; return false; }
  const rev = r => [...r].reverse().map((p, i, a) => [i > 0 && a[i - 1][0] === 'jump' ? 'jump' : 'go', p[1], p[2], p[3]]);
  function start() { const n = force ?? floor(R() * 3); force = null; const c = cats[n], route = routes[n](); if (route.length < 6) { next = 30; return; }
    c.root.position.set(route[0][1], route[0][2], route[0][3]); c.root.rotation.y = atan2(route[1][1] - route[0][1], route[1][3] - route[0][3]);
    c.root.visible = true; c.K.free = true; c.K.to = null; c.K.mode = 'stand'; v = {cat: c, route, i: 0, phase: 'in', t: 0, play: R() < .55}; }
  const tick = (dt, t, cam) => {
    for (const c of cats) if (c.root.visible) c.update(dt, t, cam);
    if (!v) { if ((next -= dt) < 0) start(); return; }
    const c = v.cat, hp = home.root.position; v.t += dt;
    if (!c.K.free) { const dx = c.root.position.x - hp.x, dz = c.root.position.z - hp.z, d = hypot(dx, dz) || .01; if (d < .85) { c.root.position.x = hp.x + dx / d * .85; c.root.position.z = hp.z + dz / d * .85; } }
    if (v.phase === 'in' || v.phase === 'out') { if (step(v, dt)) { if (v.phase === 'out') { c.root.visible = false; v = null; next = 70 + R() * 90; return; }
        c.K.free = false; c.K.speed = 0; v.phase = 'approach'; v.t = 0; const dx = hp.x - c.root.position.x, dz = hp.z - c.root.position.z, d = hypot(dx, dz) || 1; c.walk(hp.x - dx / d, hp.z - dz / d); } return; }
    if (v.phase === 'approach') { if (!c.K.to || v.t > 9) { v.phase = 'greet'; v.t = 0; if (!home.K.perch && !home.K.leap) home.meet(c.root.position.x, c.root.position.z, v.play ? 8 : 6); c.meet(hp.x, hp.z, v.play ? 8 : 6); c.K.mode = 'sit'; } return; }
    if (v.phase === 'greet') {
      if (v.play && (abs(v.t - 2.5) < dt || abs(v.t - 4.2) < dt)) { c.K.mode = 'stand'; c.K.hop = 1; } if (v.play && !home.K.perch && (abs(v.t - 3.3) < dt || abs(v.t - 5.0) < dt)) { home.K.mode = 'stand'; home.K.hop = 1; }
      if (v.t > (v.play ? 7.5 : 5.5)) { v.phase = 'leave'; v.t = 0; const L = v.route[v.route.length - 1]; c.walk(L[1], L[3]); } return; }
    if (v.phase === 'leave') { if (!c.K.to || v.t > 10) { v.route = rev(v.route); v.i = 0; v.phase = 'out'; c.K.free = true; } return; }
  };
  tick.now = n => { next = 0; force = n; }; return tick;
}
