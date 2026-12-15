// Three street cats who now and then come over the roofs, drop into the room by the armoire or the
// dresser, say hello to our cat, sometimes play a little, and go back the way they came.
import * as THREE from 'three';
import {makeCat} from './cat.js';
const {sin, cos, PI, abs, atan2, hypot, min, max, random: R} = Math;

const tabby = (x, y, z) => { const top = y > .5 || z < -.35; if (y < .3 && abs(z) < .3 && abs(x) < .12) return '#f0dcc4'; if (z > .5 && y < .66 && y > .56) return '#f0dcc4'; return top && sin(z * 38 + y * 9) > .35 ? '#a8622f' : '#d9955a'; };
const tux = (x, y, z) => { if (y < .17) return '#f2eee8'; if (z > .2 && y < .5 && abs(x) < .14) return '#f2eee8'; if (z > .5 && y < .64 && abs(x) < .09) return '#f2eee8'; return '#2b2728'; };
const calico = (x, y, z) => { const n = sin(x * 9 + z * 6) + sin(z * 11 - y * 7) + sin(y * 13 + x * 5); if (y < .3 && z > -.2) return '#f4f0ea'; return n > 1.1 ? '#c7773f' : n < -1.2 ? '#2f2a2b' : '#f4f0ea'; };

export function makeStrays(scene, calm, home, solid, tops) {
  if (calm) return () => {};
  const coats = [{coat: tabby, nose: '#c27a6a'}, {coat: tux, nose: '#9b6a6c'}, {coat: calico, nose: '#c8858a'}];
  const cats = coats.map(c => { const m = makeCat(scene, calm, solid, {...c, stray: true, scale: .68 + R() * .08}); m.root.visible = false; m.K.free = true; return m; });
  // Routes: up a mansard from the street gutter, along the top of our wall, down by a tall piece of furniture.
  const A = tops.armoire, D = tops.buffet, WT = 4.82;
  const routes = [
    [['go', -6.6, -.2, 5.0], ['go', -6.6, WT - .02, 2.9], ['go', -4.62, WT, 2.2], ['go', -4.62, WT, -4.62], ['go', -3.0, WT, -4.62], ['jump', -3.0, A.y, A.z], ['jump', -2.2, .03, -2.35]],
    [['go', 5.0, -.2, -8.2], ['go', 4.4, WT - .04, -8.2], ['go', 3.75, WT, -8.2], ['go', 3.75, WT, -4.7], ['go', 3.75, WT, -4.62], ['jump', 3.75, D.y, D.z], ['jump', 3.15, .03, -2.4]],
    [['go', -6.0, -.2, -4.78], ['go', -6.0, WT - .02, -2.9], ['go', -4.62, WT, -2.9], ['go', -4.62, WT, -4.62], ['go', -3.0, WT, -4.62], ['jump', -3.0, A.y, A.z], ['jump', -2.2, .03, -2.35]],
  ];
  let next = 25 + R() * 20, v = null, force = null;
  const P = new THREE.Vector3();
  // follow a route forwards or backwards; walking legs keep pace, jumps arc
  function step(s, dt) {
    const a = s.route[s.i], b = s.route[s.i + 1]; if (!b) return true;
    const jump = b[0] === 'jump', len = hypot(b[1] - a[1], b[2] - a[2], b[3] - a[3]), dur = jump ? .7 + len * .05 : len / .75; s.u += dt / dur;
    const u = min(1, s.u), x = a[1] + (b[1] - a[1]) * u, z = a[3] + (b[3] - a[3]) * u, y = a[2] + (b[2] - a[2]) * (jump ? u * u * (3 - 2 * u) : u) + (jump ? sin(u * PI) * (.35 + max(0, b[2] - a[2]) * .3) : 0);
    s.cat.root.position.set(x, y, z); if (hypot(b[1] - a[1], b[3] - a[3]) > .05) s.cat.root.rotation.y = atan2(b[1] - a[1], b[3] - a[3]);
    s.cat.K.speed = jump ? 0 : .75; s.cat.K.mode = 'stand';
    if (u >= 1) { s.i++; s.u = 0; } return false; }
  function start() { const n = force ?? Math.floor(R() * 3); force = null; const c = cats[n]; c.root.visible = true; c.K.free = true; c.K.to = null; c.K.mode = 'stand';
    v = {cat: c, route: routes[n], i: 0, u: 0, dir: 1, phase: 'in', t: 0, play: R() < .55}; }
  function reverseRoute(r) { return [...r].reverse().map((p, i, a) => [i > 0 && a[i - 1][0] === 'jump' ? 'jump' : 'go', p[1], p[2], p[3]]); }
  const tick = (dt, t, cam) => {
    for (const c of cats) if (c.root.visible) c.update(dt, t, cam);
    if (!v) { if ((next -= dt) < 0) start(); return; }
    const c = v.cat, hp = home.root.position; v.t += dt;
    if (v.phase === 'in' || v.phase === 'out') { if (step(v, dt)) { if (v.phase === 'out') { c.root.visible = false; v = null; next = 70 + R() * 90; return; } c.K.free = false; c.K.speed = 0; v.phase = 'approach'; v.t = 0;
        const dx = hp.x - c.root.position.x, dz = hp.z - c.root.position.z, d = hypot(dx, dz) || 1; c.walk(hp.x - dx / d * 1.0, hp.z - dz / d * 1.0); } return; }
    // two cats never stand inside each other: the visitor keeps a nose's length away
    if (!c.K.free) { const dx = c.root.position.x - hp.x, dz = c.root.position.z - hp.z, d = hypot(dx, dz) || .01; if (d < .85) { c.root.position.x = hp.x + dx / d * .85; c.root.position.z = hp.z + dz / d * .85; } }
    if (v.phase === 'approach') { if (!c.K.to || v.t > 9) { v.phase = 'greet'; v.t = 0; home.meet(c.root.position.x, c.root.position.z, v.play ? 8 : 6); c.meet(hp.x, hp.z, v.play ? 8 : 6); c.K.mode = 'sit'; } return; }
    if (v.phase === 'greet') { // a sniff, and if they feel like it a couple of hops at each other
      if (v.play && (abs(v.t - 2.5) < dt || abs(v.t - 4.2) < dt)) { c.K.mode = 'stand'; c.K.hop = 1; } if (v.play && (abs(v.t - 3.3) < dt || abs(v.t - 5.0) < dt)) { home.K.mode = 'stand'; home.K.hop = 1; }
      if (v.t > (v.play ? 7.5 : 5.5)) { v.phase = 'leave'; v.t = 0; const L = v.route[v.route.length - 1]; c.walk(L[1], L[3]); } return; }
    if (v.phase === 'leave') { if (!c.K.to || v.t > 10) { v.route = reverseRoute(v.route); v.i = 0; v.u = 0; v.phase = 'out'; c.K.free = true; } return; }
  };
  tick.now = (n) => { next = 0; force = n; }; return tick;
}
