// The cat: one smooth body grown from bones, with feet that stay planted while it walks.
import * as THREE from 'three';
import {ink, toon} from './models.js';
const {sin, cos, PI, min, max, abs, sqrt, atan2, acos, hypot} = Math, clamp = (v, a, b) => min(b, max(a, v));

// name: [parent, x, y, z]
const J = {hips: [null, 0, .47, -.3], mid: ['hips', 0, .475, -.06], chest: ['mid', 0, .47, .2], neck: ['chest', 0, .53, .36], head: ['neck', 0, .64, .46]};
const TAIL = [[.5, -.4], [.495, -.52], [.51, -.64], [.55, -.75], [.61, -.84], [.69, -.9], [.77, -.93]];
TAIL.slice(0, 6).forEach(([y, z], i) => J['tail' + i] = [i ? 'tail' + (i - 1) : 'hips', 0, y, z]);
const toes = {};
for (const [k, s] of [['L', 1], ['R', -1]]) {
  J['f0' + k] = ['chest', s * .085, .42, .27]; J['f1' + k] = ['f0' + k, s * .09, .25, .235]; J['f2' + k] = ['f1' + k, s * .09, .075, .275]; toes['f' + k] = [s * .09, .04, .315];
  J['b0' + k] = ['hips', s * .085, .43, -.3]; J['b1' + k] = ['b0' + k, s * .11, .27, -.2]; J['b2' + k] = ['b1' + k, s * .1, .15, -.37]; toes['b' + k] = [s * .1, .04, -.28];
}
const at = n => J[n].slice(1);
// Flesh around each bone: bone, from, to, thickness at each end
const FLESH = [['hips', [0, .46, -.3], [0, .455, -.06], .138, .132], ['mid', [0, .455, -.06], [0, .45, .2], .132, .146], ['chest', [0, .45, .2], [0, .48, .3], .146, .125], ['neck', [0, .5, .32], [0, .62, .44], .108, .095],
  ['head', [0, .66, .455], [0, .655, .5], .135, .122], ['head', [-.05, .625, .52], [.05, .625, .52], .085, .085], ['head', [0, .612, .585], [0, .612, .6], .05, .046],
  ['head', [.075, .74, .455], [.112, .88, .45], .058, .006], ['head', [-.075, .74, .455], [-.112, .88, .45], .058, .006]];
for (let i = 0; i < 6; i++) FLESH.push(['tail' + i, [0, ...TAIL[i]], [0, ...TAIL[i + 1]], .043 - i * .003, .04 - i * .003]);
for (const k of ['L', 'R']) FLESH.push(['f0' + k, at('f0' + k), at('f1' + k), .072, .046], ['f1' + k, at('f1' + k), at('f2' + k), .044, .035], ['f2' + k, at('f2' + k), toes['f' + k], .036, .041],
  ['b0' + k, at('b0' + k), at('b1' + k), .108, .062], ['b1' + k, at('b1' + k), at('b2' + k), .054, .035], ['b2' + k, at('b2' + k), toes['b' + k], .034, .041]);
function dist(f, x, y, z) {
  const [, a, b, r, q] = f, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return hypot(px - bx * h, py - by * h, pz - bz * h) - r - (q - r) * h;
}
function body(x, y, z) { let d = 9, tail = 9; for (const f of FLESH) if (f[0][0] === 't') tail = min(tail, dist(f, x, y, z)); for (const f of FLESH) { if (f[0][0] === 't' && f[0] !== 'tail0') continue; const e = f[0] === 'tail0' ? tail : dist(f, x, y, z), k = f[0] === 'head' ? .03 : .05, h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * .25; } return d; }
const grad = (x, y, z, e = .004) => { const g = [body(x + e, y, z) - body(x - e, y, z), body(x, y + e, z) - body(x, y - e, z), body(x, y, z + e) - body(x, y, z - e)], l = hypot(...g) || 1; return g.map(v => v / l); };

function skin(names) { // turn the flesh into a single mesh
  const h = .017, o = [-.23, -.03, -1.01], N = [28, 57, 102], id = (x, y, z) => x + N[0] * (y + N[1] * z), val = new Float32Array(N[0] * N[1] * N[2]);
  for (let z = 0; z < N[2]; z++) for (let y = 0; y < N[1]; y++) for (let x = 0; x < N[0]; x++) val[id(x, y, z)] = body(o[0] + x * h, o[1] + y * h, o[2] + z * h);
  const vert = new Int32Array(val.length).fill(-1), pos = [], nor = [], col = [], si = [], sw = [], idx = [];
  const fur = new THREE.Color('#837d75'), dark = new THREE.Color('#68625c'), pale = new THREE.Color('#d8d2c7');
  for (let z = 0; z < N[2] - 1; z++) for (let y = 0; y < N[1] - 1; y++) for (let x = 0; x < N[0] - 1; x++) {
    let sx = 0, sy = 0, sz = 0, n = 0; const c = k => val[id(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))];
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) { if (a & bit) continue; const b = a | bit, u = c(a), v = c(b); if ((u < 0) === (v < 0)) continue; const t = u / (u - v); sx += (a & 1) + (bit === 1 ? t : 0); sy += (a >> 1 & 1) + (bit === 2 ? t : 0); sz += (a >> 2) + (bit === 4 ? t : 0); n++; }
    if (!n) continue;
    let X = o[0] + (x + sx / n) * h, Y = o[1] + (y + sy / n) * h, Z = o[2] + (z + sz / n) * h, g = grad(X, Y, Z); const d = clamp(body(X, Y, Z), -h, h); X -= g[0] * d; Y -= g[1] * d; Z -= g[2] * d; g = grad(X, Y, Z);
    vert[id(x, y, z)] = pos.length / 3; pos.push(X, Y, Z); nor.push(...g);
    const best = {}; for (const f of FLESH) best[f[0]] = min(best[f[0]] ?? 9, max(0, dist(f, X, Y, Z)));
    let ws = Object.entries(best).map(([b, e]) => [names.indexOf(b), 1 / (e + .014) ** 3]).sort((a, b) => b[1] - a[1]).slice(0, 4); ws = ws.map(w => [w[0], w[1] < ws[0][1] * .02 ? 0 : w[1]]); const tot = ws.reduce((a, w) => a + w[1], 0);
    ws.forEach(w => { si.push(w[0]); sw.push(w[1] / tot); });
    const paw = Y < .095 && Z > -.45, face = Z > .55 && Y < .645, bib = Z > .26 && Y < .5 && Y > .3 && abs(X) < .085 - abs(Y - .42) * .4, stripe = Y > .47 && Z < .3 && sin(Z * 42 + abs(X) * 22) > .5;
    (paw || face || bib ? pale : stripe ? dark : fur).toArray(col, col.length);
  }
  const quad = (a, b, c, d) => { for (const t of [[a, b, c], [a, c, d]]) { const P = t.map(i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]), u = P[1].map((v, i) => v - P[0][i]), w = P[2].map((v, i) => v - P[0][i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], q = t[0] * 3; idx.push(...(m[0] * nor[q] + m[1] * nor[q + 1] + m[2] * nor[q + 2] < 0 ? [t[0], t[2], t[1]] : t)); } };
  for (let z = 1; z < N[2] - 1; z++) for (let y = 1; y < N[1] - 1; y++) for (let x = 1; x < N[0] - 1; x++) { const s = val[id(x, y, z)] < 0, v = (a, b, c) => vert[id(x - a, y - b, z - c)];
    if (s !== val[id(x + 1, y, z)] < 0) quad(v(0, 0, 0), v(0, 1, 0), v(0, 1, 1), v(0, 0, 1)); if (s !== val[id(x, y + 1, z)] < 0) quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1)); if (s !== val[id(x, y, z + 1)] < 0) quad(v(0, 0, 0), v(1, 0, 0), v(1, 1, 0), v(0, 1, 0)); }
  const geo = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['skinWeight', sw, 4]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setIndex(idx); return geo;
}

export function makeCat(scene, calm) {
  const root = new THREE.Group(), names = Object.keys(J), B = {};
  for (const n of names) { const [p, x, y, z] = J[n], b = B[n] = new THREE.Bone(), q = p ? at(p) : [0, 0, 0]; b.position.set(x - q[0], y - q[1], z - q[2]); (p ? B[p] : root).add(b); }
  root.updateMatrixWorld(true); const bones = new THREE.Skeleton(names.map(n => B[n])), geo = skin(names);
  for (const m of [toon({vertexColors: true}), ink]) { const s = new THREE.SkinnedMesh(geo, m); s.bind(bones, new THREE.Matrix4()); s.frustumCulled = false; s.raycast = () => {}; s.castShadow = m !== ink; s.receiveShadow = m !== ink; root.add(s); }
  // face
  const H = at('head'), front = (x, y) => { let z = .8; while (body(x, y, z) > 0 && z > .3) z -= .002; return z; }, dab = (x, y, r, c, sx = 1, sy = 1, dz = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({color: c})); m.position.set(x, y - H[1], front(x, y) - H[2] + dz); m.scale.set(sx, sy, .4); m.raycast = () => {}; B.head.add(m); return m; };
  const eyes = [-1, 1].flatMap(s => [dab(s * .058, .675, .025, '#34312f', 1.15, 1), dab(s * .058, .675, .02, '#a69455', 1.15, 1, .004), dab(s * .058, .675, .014, '#23201f', .6, 1.2, .01)]); const eyeY = eyes.map(e => e.scale.y);
  dab(0, .634, .014, '#6b4c45', 1.3, .8, .002);
  const hair = []; for (const s of [-1, 1]) { for (const k of [-1, 0, 1]) hair.push(s * .035, .605 - H[1] + k * .008, .15, s * .19, .6 - H[1] + k * .03, .1); hair.push(0, .625 - H[1], front(0, .62) - H[2] + .004, s * .022, .598 - H[1], front(s * .022, .598) - H[2] + .004); }
  const wl = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(hair, 3)), new THREE.LineBasicMaterial({color: '#34312f'})); wl.raycast = () => {}; B.head.add(wl);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(.5, .95, 1.3), new THREE.MeshBasicMaterial({visible: false})); hit.position.set(0, .45, 0); root.add(hit);
  root.userData.cat = true; root.scale.setScalar(.92); root.position.set(.6, .03, 1); root.rotation.y = .6; scene.add(root);

  const LEGS = [['b', 'L', 0], ['f', 'L', .25], ['b', 'R', .5], ['f', 'R', .75]].map(([e, k, ph]) => { const a = at(e + '0' + k), b = at(e + '1' + k), c = at(e + '2' + k), v = (p, q) => [q[1] - p[1], q[2] - p[2]], u = v(a, b), l = v(b, c), d = v(a, c); const A = w => atan2(w[1], w[0]);
    return {hind: e === 'b', ph, up: B[e + '0' + k], lo: B[e + '1' + k], paw: B[e + '2' + k], rest: c, lu: hypot(...u), ll: hypot(...l), au: A(u), al: A(l), bend: Math.sign(sin(A(u) - A(d)))}; });
  const K = {to: null, wait: 3, speed: 0, turn: 0, cyc: 0, sit: 0, lie: 0, mode: 'stand', yaw: 0, pit: 0, gy: 0, gp: 0, look: 0, blink: 3, flick: 0}, T = new THREE.Vector3(), M = new THREE.Matrix4();
  const soft = (v, g, r, dt) => v + (g - v) * (1 - Math.exp(-r * dt));
  function update(dt, t, cam) {
    // where to go
    let want = 0, turn = 0;
    if (K.to) {
      const dx = K.to.x - root.position.x, dz = K.to.z - root.position.z, D = hypot(dx, dz); let a = atan2(dx, dz) - root.rotation.y; a = atan2(sin(a), cos(a)); K.mode = 'stand';
      if (D < .1) { K.to = null; K.wait = 1.5; } else if (K.sit + K.lie < .25) { turn = clamp(a * 2.2, -1.7, 1.7); want = min(.95, .15 + D * 1.1) * clamp(1.25 - abs(a) * .7, .25, 1); }
    } else if (!calm && (K.wait -= dt) < 0) {
      if (K.mode === 'stand') { K.mode = Math.random() < .65 ? 'sit' : 'lie'; K.wait = 7 + Math.random() * 8; } else if (K.mode === 'sit' && Math.random() < .3) { K.mode = 'lie'; K.wait = 14; } else go(Math.random() * 4.6 - 1.8, Math.random() * 4.6 - 1.2);
    }
    K.speed += clamp(want - K.speed, -1.8 * dt, 1.1 * dt); K.turn = soft(K.turn, turn, 5, dt); root.rotation.y += K.turn * dt * (K.to ? 1 : .0);
    root.position.x += sin(root.rotation.y) * K.speed * dt / 1; root.position.z += cos(root.rotation.y) * K.speed * dt;
    K.sit = soft(K.sit, K.mode === 'sit' ? 1 : 0, 2.2, dt); K.lie = soft(K.lie, K.mode === 'lie' ? 1 : 0, 1.8, dt);
    const sp = K.speed / .92, w = min(1, sp / .5), turning = min(1, abs(K.turn)) * (1 - w) * .5, freq = .55 + 1.1 * sp, L = .64 * sp / freq; if (sp > .02 || turning > .05) K.cyc += freq * dt; const P = K.cyc * 2 * PI;
    // spine
    const {sit, lie} = K; B.hips.position.y = .47 + sin(P * 2) * .007 * w - sit * .235 - lie * .3 + sin(t * 1.7) * .003; B.hips.position.x = sin(P) * .008 * w;
    B.hips.rotation.set(-sit * .42, sin(P) * .05 * w - K.turn * .1, sin(P) * .025 * w); B.mid.rotation.set(0, K.turn * .13 - sin(P) * .04 * w, 0); B.chest.rotation.set(0, K.turn * .13 - sin(P) * .03 * w, -sin(P) * .03 * w);
    // head looks about, blinks
    if ((K.look -= dt) < 0) { K.look = 1.8 + Math.random() * 3.5; K.gy = w > .2 ? 0 : (Math.random() - .5) * 1.1; K.gp = (Math.random() - .5) * .25; }
    if (K.see > 0) { K.see -= dt; let a = atan2(cam.x - root.position.x, cam.z - root.position.z) - root.rotation.y; a = atan2(sin(a), cos(a)); K.gy = clamp(a, -1, 1); K.gp = -.3; }
    K.yaw = soft(K.yaw, calm ? 0 : K.gy * (1 - lie * .8), 4, dt); K.pit = soft(K.pit, K.gp, 4, dt);
    B.neck.rotation.set(sit * .16 + lie * .3 - sin(P * 2) * .02 * w, K.yaw * .45 + K.turn * .12, 0); B.head.rotation.set(sit * .24 + lie * .12 + K.pit * (1 - lie) + sin(P * 2) * .02 * w, K.yaw * .55 + K.turn * .1, 0);
    if ((K.blink -= dt) < -.16) K.blink = 2.5 + Math.random() * 4; const lid = max(lie > .7 && !(K.see > 0) ? .12 : 0, K.blink < 0 ? .12 : 1) * (lie > .7 && !(K.see > 0) ? .12 : 1); eyes.forEach((e, i) => e.scale.y = eyeY[i] * max(.12, lid));
    // tail: one slow, quiet curve
    if ((K.flick -= dt) < -1.2) K.flick = 5 + Math.random() * 6; const fl = K.flick < 0 ? sin(-K.flick / 1.2 * PI) : 0;
    for (let i = 0; i < 6; i++) B['tail' + i].rotation.set(-(sit * (i ? .13 : -.12) + lie * (i ? .15 : .05)), sin(t * .75 - i * .22) * .045 + (sit * .3 + lie * .4) * (i ? 1 : .5) - K.turn * .06 + (i > 3 ? fl * .22 : 0), 0);
    // legs reach for their footprints
    root.updateMatrixWorld(true); M.copy(root.matrixWorld).invert();
    for (const g of LEGS) {
      const ph = ((K.cyc + g.ph) % 1 + 1) % 1; let z = 0, lift = 0;
      if (ph < .64) z = L * (.5 - ph / .64); else { const u = (ph - .64) / .36; z = L * (u * u * (3 - 2 * u) - .5); lift = sin(u * PI) * max(w * .07, turning * .05); }
      T.setFromMatrixPosition(g.up.matrixWorld).applyMatrix4(M); const flat = min(1, sit + lie);
      const ty = g.rest[1] + lift - (g.hind ? flat * .085 : lie * .025), tz = g.rest[2] + z + (g.hind ? sit * .03 + lie * .06 : lie * .13 - sit * .07), dy = ty - T.y, dz = tz - T.z, d = clamp(hypot(dy, dz), abs(g.lu - g.ll) + .01, g.lu + g.ll - .003), a = atan2(dz, dy);
      const up = a + g.bend * acos(clamp((g.lu * g.lu + d * d - g.ll * g.ll) / (2 * g.lu * d), -1, 1)), ky = cos(up) * g.lu, kz = sin(up) * g.lu, lo = atan2(sin(a) * d - kz, cos(a) * d - ky), pitch = g.hind ? B.hips.rotation.x : B.hips.rotation.x + B.mid.rotation.x + B.chest.rotation.x;
      const U = up - g.au, W = lo - g.al; g.up.rotation.x = U - pitch; g.lo.rotation.x = W - U; g.paw.rotation.x = lift * 7 - (g.hind ? flat * .8 : 0) - W;
    }
  }
  function go(x, z) { K.to = {x: clamp(x, -2.4, 3.6), z: clamp(z, -2.2, 3.8)}; K.see = 0; }
  return {root, update, walk: go, look() { K.see = 2.2; if (K.mode === 'lie') K.mode = 'sit'; K.wait = max(K.wait, 4); }, K};
}
