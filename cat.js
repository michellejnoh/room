// The cat: one smooth body grown from bones, with feet that stay planted while it walks.
import * as THREE from 'three';
import {ink, toon} from './models.js';
const {sin, cos, PI, min, max, abs, sqrt, atan2, acos, hypot} = Math, clamp = (v, a, b) => min(b, max(a, v));

// One spring per joint. Each joint chases the one before it, so a turn flows from the head down to the tail tip.
export const chain = (n, k = 70, d = 11) => ({a: Array(n).fill(0), v: Array(n).fill(0), step(goal, dt) { for (let s = 0; s < 2; s++) { let p = goal; for (let i = 0; i < n; i++) { this.v[i] += ((p - this.a[i]) * k - this.v[i] * d) * dt / 2; this.a[i] += this.v[i] * dt / 2; p = this.a[i]; } } return this.a; }});

// name: [parent, x, y, z]
const SPINE = ['hips', 's1', 's2', 's3', 'chest'], SZ = [-.22, -.11, 0, .11, .22], TN = 9;
const J = {}; SPINE.forEach((n, i) => J[n] = [i ? SPINE[i - 1] : null, 0, .42, SZ[i]]); J.head = ['chest', 0, .6, .38]; J.earL = ['head', .17, .82, .42]; J.earR = ['head', -.17, .82, .42];
const TAIL = Array.from({length: TN + 1}, (_, i) => { const u = i / TN; return [.46 + u * .12 + u * u * .34, -.4 - u * .42 + u * u * .06]; });
TAIL.slice(0, TN).forEach(([y, z], i) => J['tail' + i] = [i ? 'tail' + (i - 1) : 'hips', 0, y, z]);
const toes = {};
for (const [k, s] of [['L', 1], ['R', -1]]) {
  J['f0' + k] = ['chest', s * .13, .33, .24]; J['f1' + k] = ['f0' + k, s * .13, .2, .225]; J['f2' + k] = ['f1' + k, s * .13, .085, .24]; toes['f' + k] = [s * .13, .07, .255];
  J['b0' + k] = ['hips', s * .13, .33, -.23]; J['b1' + k] = ['b0' + k, s * .13, .2, -.21]; J['b2' + k] = ['b1' + k, s * .13, .085, -.235]; toes['b' + k] = [s * .13, .07, -.22];
}
const at = n => J[n].slice(1);
// Flesh around each bone: bone, from, to, thickness at each end
const FLESH = [['spine', [0, .42, -.2], [0, .42, .2], .238, .235], ['head', [-.045, .665, .42], [.045, .665, .42], .245, .245], ['earL', [.165, .83, .42], [.205, .975, .415], .08, .014], ['earR', [-.165, .83, .42], [-.205, .975, .415], .08, .014]];
for (let i = 0; i < TN; i++) FLESH.push(['tail' + i, [0, ...TAIL[i]], [0, ...TAIL[i + 1]], .068 - i * .0018, .0662 - i * .0018]);
for (const k of ['L', 'R']) for (const e of ['f', 'b']) FLESH.push([e + '0' + k, at(e + '0' + k), at(e + '1' + k), .08, .072], [e + '1' + k, at(e + '1' + k), at(e + '2' + k), .072, .069], [e + '2' + k, at(e + '2' + k), toes[e + k], .069, .07]);
function dist(f, x, y, z) {
  const [, a, b, r, q] = f, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return hypot(px - bx * h, py - by * h, pz - bz * h) - r - (q - r) * h;
}
function body(x, y, z) { let d = 9, tail = 9; for (const f of FLESH) if (f[0][0] === 't') tail = min(tail, dist(f, x, y, z)); for (const f of FLESH) { if (f[0][0] === 't' && f[0] !== 'tail0') continue; const e = f[0] === 'tail0' ? tail : dist(f, x, y, z), k = f[0] === 'head' ? .1 : f[0][0] === 'e' ? .035 : .07, h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * .25; } return d; }
const grad = (x, y, z, e = .004) => { const g = [body(x + e, y, z) - body(x - e, y, z), body(x, y + e, z) - body(x, y - e, z), body(x, y, z + e) - body(x, y, z - e)], l = hypot(...g) || 1; return g.map(v => v / l); };

function skin(names) { // turn the flesh into a single mesh
  const h = .02, o = [-.38, -.04, -.92], N = [39, 54, 82], id = (x, y, z) => x + N[0] * (y + N[1] * z), val = new Float32Array(N[0] * N[1] * N[2]);
  for (let z = 0; z < N[2]; z++) for (let y = 0; y < N[1]; y++) for (let x = 0; x < N[0]; x++) val[id(x, y, z)] = body(o[0] + x * h, o[1] + y * h, o[2] + z * h);
  const vert = new Int32Array(val.length).fill(-1), pos = [], nor = [], col = [], si = [], sw = [], idx = [];
  const fur = new THREE.Color('#d6cdc3');
  for (let z = 0; z < N[2] - 1; z++) for (let y = 0; y < N[1] - 1; y++) for (let x = 0; x < N[0] - 1; x++) {
    let sx = 0, sy = 0, sz = 0, n = 0; const c = k => val[id(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))];
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) { if (a & bit) continue; const b = a | bit, u = c(a), v = c(b); if ((u < 0) === (v < 0)) continue; const t = u / (u - v); sx += (a & 1) + (bit === 1 ? t : 0); sy += (a >> 1 & 1) + (bit === 2 ? t : 0); sz += (a >> 2) + (bit === 4 ? t : 0); n++; }
    if (!n) continue;
    let X = o[0] + (x + sx / n) * h, Y = o[1] + (y + sy / n) * h, Z = o[2] + (z + sz / n) * h, g = grad(X, Y, Z); const d = clamp(body(X, Y, Z), -h, h); X -= g[0] * d; Y -= g[1] * d; Z -= g[2] * d; g = grad(X, Y, Z);
    vert[id(x, y, z)] = pos.length / 3; pos.push(X, Y, Z); nor.push(...g);
    const best = []; for (const f of FLESH) { const e = max(0, dist(f, X, Y, Z)), w = 1 / (e + .03) ** 3; if (f[0] === 'spine') SPINE.forEach((n, i) => best.push([names.indexOf(n), w * Math.exp(-(((clamp(Z, -.26, .26) - SZ[i]) / .085) ** 2))])); else { const j = best.find(q => q[0] === names.indexOf(f[0])); if (j) j[1] = max(j[1], w); else best.push([names.indexOf(f[0]), w]); } }
    let ws = best.sort((a, b) => b[1] - a[1]).slice(0, 4); ws = ws.map(w => [w[0], w[1] < ws[0][1] * .03 ? 0 : w[1]]); const tot = ws.reduce((a, w) => a + w[1], 0);
    ws.forEach(w => { si.push(w[0]); sw.push(w[1] / tot); });
    fur.toArray(col, col.length);
  }
  const quad = (a, b, c, d) => { for (const t of [[a, b, c], [a, c, d]]) { const P = t.map(i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]), u = P[1].map((v, i) => v - P[0][i]), w = P[2].map((v, i) => v - P[0][i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], q = t[0] * 3; idx.push(...(m[0] * nor[q] + m[1] * nor[q + 1] + m[2] * nor[q + 2] < 0 ? [t[0], t[2], t[1]] : t)); } };
  for (let z = 1; z < N[2] - 1; z++) for (let y = 1; y < N[1] - 1; y++) for (let x = 1; x < N[0] - 1; x++) { const s = val[id(x, y, z)] < 0, v = (a, b, c) => vert[id(x - a, y - b, z - c)];
    if (s !== val[id(x + 1, y, z)] < 0) quad(v(0, 0, 0), v(0, 1, 0), v(0, 1, 1), v(0, 0, 1)); if (s !== val[id(x, y + 1, z)] < 0) quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1)); if (s !== val[id(x, y, z + 1)] < 0) quad(v(0, 0, 0), v(1, 0, 0), v(1, 1, 0), v(0, 1, 0)); }
  const geo = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['skinWeight', sw, 4]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setIndex(idx); return geo;
}

let GEO = null; // the body is grown once; every cat shares its shape and paints its own coat
// the coat is plain painted colour, no fur texture. A patterned coat is drawn per pixel from the cat's rest
// shape, so the edge between two colours is one clean line wherever the body bends.
// Placement follows the textbook markings:
//  tuxedo (1): black jacket; white inverted-V blaze down to the muzzle and chin, white bib, belly stripe, four white paws
//  mackerel tabby (2): 'M' on the forehead, lines from the eye corners over the cheeks, a dark line down the spine with
//    narrow stripes branching down the sides like a fish skeleton, bracelets on the legs, an evenly ringed tail, paler chin and belly
//  calico (3): white underparts, legs, chest and muzzle; large, separate patches of orange and black on back, head and tail
const PAT = `
float G(float v, float k) { return mix(-1., v, k); } // a region test: v inside the mask, far outside elsewhere
float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
// fur edge: a wandering line, then tufts where the two colours comb into each other
float tuft(vec3 p) { return (vn(p * 70.) - .5) * .022 + (vn(p * vec3(140., 40., 140.)) - .5) * .016; }
float edge(float v, vec3 p) { v += tuft(p); return smoothstep(-.011, .011, v); }
vec3 coat(vec3 p0) {
  vec3 p = p0 + (vec3(vn(p0 * 8.), vn(p0 * 8. + 7.1), vn(p0 * 8. + 3.3)) - .5) * .07 + (vec3(vn(p0 * 19. + 1.), vn(p0 * 19. + 5.), vn(p0 * 19. + 9.)) - .5) * .025;
  vec3 hc = p - vec3(0., .665, .42); float hd = length(hc / vec3(1.15, 1., 1.)) - .27;
  float onHead = step(hd, 0.) * step(.2, p.z), body = 1. - onHead;
  float tu = clamp(length(p.yz - vec2(.46, -.4)) / .6, 0., 1.), /* how far along the tail, following its curve */ onTail = step(p.z, -.42) * step(.4, p.y);
  float leg = step(p.y, .185) * (1. - onTail), trunk = body * (1. - onTail) * (1. - leg);
  float fx = abs(p.x), fy = p.y;
#if PAT == 1
  vec3 W = vec3(.95, .935, .91), K = vec3(.055, .05, .058);
  float m = G(min(.705 - fx * 1.45 - fy, p.z - .5), onHead);                     // inverted-V blaze down to the muzzle
  m = max(m, G(min(.52 - fy, p.z - .25), onHead));                              // chin and throat
  m = max(m, G(min(min(.56 - fy, .1 + (.56 - fy) * .55 - fx), p.z - .1), trunk)); // bib
  m = max(m, G(min(min(.255 - fy, .085 - fx), p.z + .1), trunk));               // belly stripe, stopping short of the hind legs
  m = max(m, G(p.z > 0. ? 1. : .15 - fy, leg));                                  // white forelegs under the bib, white socks behind
  return mix(K, W, edge(m, p0));
#elif PAT == 2
  vec3 O = vec3(.86, .56, .3), D = vec3(.5, .23, .1), Cr = vec3(.96, .89, .78);
  float pale = max(G(.265 + .012 * sin(p.z * 22.) - fy, trunk), G(min(.628 - fy, p.z - .5), onHead));
  pale = max(pale, G(.5 - fy, onHead));
  float ln = G(min(.032 - fx, fy - .5), trunk * step(p.z, .3));                  // the line down the spine
  float s = fract((p.z + (.66 - fy) * .3) / .088) - .5, sw = .21 * smoothstep(.27, .5, fy);
  ln = max(ln, G((sw - abs(s)) * .088, trunk * step(p.z, .3)));                  // stripes branching down the sides
  float nk = fract((fy - .3) / .07) - .5; ln = max(ln, G(.016 - abs(nk) * .07, trunk * step(.3, p.z) * step(fy, .44))); // necklaces
  float br = fract(fy / .058) - .5; ln = max(ln, G(.017 - abs(br) * .058, leg * step(.075, fy)));  // bracelets
  float tr = fract(tu / .16) - .5; ln = max(ln, G(max(.05 - abs(tr) * .16, tu - .86), onTail));  // tail rings, dark tip
  // forehead: thin lines that start between the eyes and fan out as they rise toward the ears, tapering at both ends
  float fh = -1.; for (int k = -2; k <= 2; k++) { float xk = float(k) * .03 * (.75 + (fy - .7) * 3.2) + (vn(p0 * 22. + float(k)) - .5) * .012;
    float wk = (k == 0 ? .0095 : .0075) * smoothstep(.705, .77, fy) * (1. - smoothstep(.86, .92, fy)) * (abs(float(k)) == 2. ? .8 : 1.); fh = max(fh, wk - abs(p.x - xk)); }
  ln = max(ln, G(fh * 1.4, onHead * step(.45, p.z)));
  ln = max(ln, G(min(max(.012 - fx, .011 - abs(fx - .06)), fy - .8), onHead * step(p.z, .5))); // lines back over the crown
  float ck = min(abs(fy - .66 + (fx - .17) * .35), abs(fy - .6 + (fx - .17) * .25));
  ln = max(ln, G(min(.011 - ck, fx - .17), onHead * step(.3, p.z)));              // from the eye corners over the cheeks
  float L = edge(ln, p0) * (.75 + .25 * vn(p0 * 30.)); /* stripes are fur, a little broken */
  return mix(mix(O, D, L), Cr, edge(pale, p0 + 3.) * (1. - L * .7));
#else
  vec3 W = vec3(.96, .945, .92), Or = vec3(.82, .46, .2), Bk = vec3(.06, .055, .06);
  // patches from two slow noise fields, so they fall where they fall, big and few, as on a real calico
  float n1 = vn(p * 3.1 + 11.) * .62 + vn(p * 6.4 + 3.) * .28 + vn(p * 12.5) * .1, n2 = vn(p * 3.4 - 7.) * .62 + vn(p * 6.9 + 1.) * .28 + vn(p * 13.5 + 4.) * .1;
  float under = .36 + .04 * sin(p.z * 9. + p.x * 7.) - fy;                         // white below this line, waving a little
  float bl = .03 + (.92 - fy) * .22 - fx, muz = .635 - fy;                          // white blaze and muzzle
  float coloured = max(G(-under, trunk), G(-max(bl, muz), onHead)); coloured = max(coloured, G(1., onTail));
  float O = min(coloured, (n1 - .47) * 1.6), B = min(coloured, (n2 - .53) * 1.6 + onHead * .06);
  return mix(mix(W, Or, edge(O, p0)), Bk, edge(B, p0 + 5.));
#endif
}`;
function furMat(pat) { if (!pat) return toon({vertexColors: true}); const m = toon({vertexColors: true}); m.defines = {PAT: pat}; m.onBeforeCompile = sh => {
  sh.vertexShader = 'varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position;');
  sh.fragmentShader = 'varying vec3 vRest;\n' + PAT + '\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = coat(vRest);');
}; m.customProgramCacheKey = () => 'coat' + pat; return m; }
// the outline stays a smooth, even line; the fur lives in the painting inside it
const furInk = ink;
export function makeCat(scene, calm, solid = [], o = {}) { const PL = o.plats || [];
  const root = new THREE.Group(), names = Object.keys(J), B = {};
  for (const n of names) { const [p, x, y, z] = J[n], b = B[n] = new THREE.Bone(), q = p ? at(p) : [0, 0, 0]; b.position.set(x - q[0], y - q[1], z - q[2]); (p ? B[p] : root).add(b); }
  root.updateMatrixWorld(true); const bones = new THREE.Skeleton(names.map(n => B[n])), geo = (GEO ||= skin(names)).clone();
  if (o.coat) { const p = geo.attributes.position, col = geo.attributes.color.clone(), cc = new THREE.Color(); for (let i = 0; i < p.count; i++) { cc.set(o.coat(p.getX(i), p.getY(i), p.getZ(i))); col.setXYZ(i, cc.r, cc.g, cc.b); } geo.setAttribute('color', col); }
  for (const m of [furMat(o.pattern), furInk]) { const s = new THREE.SkinnedMesh(geo, m); s.bind(bones, new THREE.Matrix4()); s.frustumCulled = false; s.raycast = () => {}; s.castShadow = m !== furInk; s.receiveShadow = m !== furInk; root.add(s); }
  // face
  const H = at('head'), front = (x, y) => { let z = .9; while (body(x, y, z) > 0 && z > .3) z -= .002; return z; }, dab = (x, y, r, c, sx = 1, sy = 1, dz = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({color: c})); m.position.set(x, y - H[1], front(x, y) - H[2] + dz); m.scale.set(sx, sy, .4); m.raycast = () => {}; B.head.add(m); return m; };
  const eyes = [-1, 1].map(s => dab(s * .112, .675, .031, o.eye || '#2f2829', 1, 1.1)); const eyeY = 1.1;
  dab(0, .615, .022, o.nose || '#94696b', 1.2, .8);
  if (!o.stray) { const hit = new THREE.Mesh(new THREE.BoxGeometry(.5, .95, 1.3), new THREE.MeshBasicMaterial({visible: false})); hit.position.set(0, .45, 0); root.add(hit); root.userData.cat = true; }
  root.scale.setScalar(o.scale || .76); root.position.set(.6, .03, 1); root.rotation.y = .6; scene.add(root);

  const LEGS = [['b', 'L', 0], ['f', 'L', .25], ['b', 'R', .5], ['f', 'R', .75]].map(([e, k, ph]) => { const a = at(e + '0' + k), b = at(e + '1' + k), c = at(e + '2' + k), v = (p, q) => [q[1] - p[1], q[2] - p[2]], u = v(a, b), l = v(b, c), d = v(a, c); const A = w => atan2(w[1], w[0]);
    return {hind: e === 'b', ph, up: B[e + '0' + k], lo: B[e + '1' + k], paw: B[e + '2' + k], rest: c, lu: hypot(...u), ll: hypot(...l), au: A(u), al: A(l), bend: Math.sign(sin(A(u) - A(d)))}; });
  const K = {to: null, wait: 3, speed: 0, turn: 0, cyc: 0, mode: 'stand', yaw: 0, gy: 0, gp: 0, look: 0, blink: 3, see: 0, hop: 0, jumpU: -1, jumpP: 0, leap: null, perch: null, plan: null, face: 0, slow: 0, purr: 0, taps: 0, tapAt: -9, head: root.rotation.y}, T = new THREE.Vector3(), M = new THREE.Matrix4();
  const bend = chain(5, 90, 13), wag = chain(TN, 110, 13), lift = chain(TN, 90, 11), nod = chain(1, 60, 10), ear = chain(1, 130, 9), pose = {sit: chain(1, 26, 8.5), lie: chain(1, 18, 7.5)};
  const ease = u => u * u * (3 - 2 * u);
  function leapStep(dt) { const L = K.leap; L.u += dt / L.dur; const u = min(1, L.u), air = clamp((u - .22) / .6, 0, 1), d = hypot(L.b.x - L.a.x, L.b.z - L.a.z);
    root.position.lerpVectors(L.a, L.b, ease(air)); root.position.y += sin(air * PI) * (.22 + max(0, L.b.y - L.a.y) * .3 + d * .1);
    if (d > .05) { let a = atan2(L.b.x - L.a.x, L.b.z - L.a.z) - root.rotation.y; a = atan2(sin(a), cos(a)); root.rotation.y += a * min(1, dt * 10); }
    K.jumpU = u; K.jumpP = clamp(-(L.b.y - L.a.y) * .28, -.5, .5); K.speed = 0; K.mode = 'stand';
    if (u >= 1) { K.leap = null; K.jumpU = -1; K.free = !!K.perch || !!L.keepFree; L.then?.(); } }
  function jumpTo(x, y, z, then, keepFree) { const a = root.position.clone(), b = new THREE.Vector3(x, y, z); K.leap = {a, b, u: 0, dur: .62 + a.distanceTo(b) * .1, then, keepFree}; K.free = true; K.to = null; }
  root.rotation.order = 'YXZ'; const was = new THREE.Vector3(), vel = new THREE.Vector3(); let pitch = 0;
  function update(dt, t, cam) {
    if (!was.ok) { was.copy(root.position); was.ok = true; }
    let want = 0, turn = 0; if (K.leap) leapStep(dt);
    else if (K.perch && K.free && !calm && (K.wait -= dt) < 0) { // down off the furniture, onto a clear bit of floor
      const p = K.perch, dx = -p.x * .3 + (Math.random() - .5), dz = 1.2 - p.z * .3, d = hypot(dx, dz) || 1, x = clamp(p.x + dx / d * (p.r + .55), -2.4, 3.8), z = clamp(p.z + dz / d * (p.r + .55), -2.2, 3.4);
      jumpTo(x, .03, z, () => { K.perch = null; K.free = false; K.wait = 2 + Math.random() * 3; }); } const sit = pose.sit.step(K.mode === 'sit' ? 1 : 0, dt)[0], lie = pose.lie.step(K.mode === 'lie' ? 1 : 0, dt)[0];
    if (K.free) { /* driven from outside */ } else if (K.to) {
      const dx = K.to.x - root.position.x, dz = K.to.z - root.position.z, D = hypot(dx, dz); let a = atan2(dx, dz) - root.rotation.y; a = atan2(sin(a), cos(a)); K.mode = 'stand';
      if (D < .12) { K.to = null; K.wait = 1.5; if (K.plan) { const p = K.plan; K.plan = null; jumpTo(p.x, p.y, p.z, () => { K.perch = p; K.free = true; K.mode = Math.random() < .5 ? 'sit' : 'lie'; K.wait = 10 + Math.random() * 14; }); } } else if (sit + lie < .3) { turn = clamp(a * 2.4, -1.9, 1.9); want = min(.85, .2 + D) * clamp(1.25 - abs(a) * .7, .3, 1); }
    } else if (K.face > 0 || K.purr > 0) { // turn the whole body round to you
      K.face -= dt; K.purr -= dt; if (K.mode === 'lie' && K.purr <= 0 && K.taps < 3) K.mode = 'sit';
      const tp = K.meet || cam; let a = atan2(tp.x - root.position.x, tp.z - root.position.z) - root.rotation.y; a = atan2(sin(a), cos(a)); if (abs(a) > .3 && sit + lie < .3) turn = clamp(a * 2.2, -1.6, 1.6); if (K.face <= 0 && K.purr <= 0) K.meet = null; else if (K.mode === 'stand' && K.face > 1) K.mode = 'sit';
      K.gy = clamp(a, -1.1, 1.1); K.gp = K.purr > 0 ? -.2 : -.38; K.wait = max(K.wait, 3);
    } else if (!calm && (K.wait -= dt) < 0) {
      if (PL.length && !K.perch && Math.random() < .3) { const p = PL[Math.floor(Math.random() * PL.length)], dx = .3 - p.x * .2, dz = 1 - p.z * .2, d = hypot(dx, dz) || 1; K.plan = p; go(p.x + dx / d * (p.r + .45), p.z + dz / d * (p.r + .45)); }
      else if (K.mode === 'stand') { K.mode = Math.random() < .6 ? 'sit' : 'lie'; K.wait = 7 + Math.random() * 8; } else if (K.mode === 'sit' && Math.random() < .3) { K.mode = 'lie'; K.wait = 14; } else go(Math.random() * 4.6 - 1.8, Math.random() * 4.6 - 1.2);
    }
    const before = K.speed; if (!K.free) { K.speed += clamp(want - K.speed, -1.7 * dt, 1.3 * dt); K.turn += (turn - K.turn) * (1 - Math.exp(-5 * dt)); root.rotation.y += K.turn * dt;
    root.position.x += sin(root.rotation.y) * K.speed * dt; root.position.z += cos(root.rotation.y) * K.speed * dt;
    for (const [x, z, R] of solid) { const ox = root.position.x - x, oz = root.position.z - z, D = hypot(ox, oz) || .01; if (D < R) { root.position.x = x + ox / D * R; root.position.z = z + oz / D * R; const side = Math.sign(ox * cos(root.rotation.y) - oz * sin(root.rotation.y)) || 1; if (K.to) K.turn += side * 5 * dt; } }
    root.position.x = clamp(root.position.x, -2.6, 4); root.position.z = clamp(root.position.z, -2.4, 4); if (K.to && (K.tired = (K.tired || 0) + dt) > 9) K.to = null; } else K.turn *= .9;
    // the body follows the ground and the flight: nose up climbing a slope or rising in a leap, nose down coming down
    if (dt > 0) { vel.subVectors(root.position, was).divideScalar(dt); const fwd = vel.x * sin(root.rotation.y) + vel.z * cos(root.rotation.y), aim = K.leap ? clamp(-atan2(vel.y, max(.4, abs(fwd))) * .55, -.6, .6) : (abs(fwd) > .1 ? clamp(-atan2(vel.y, abs(fwd)), -.75, .75) : 0);
      pitch += (aim - pitch) * (1 - Math.exp(-dt * (K.leap ? 9 : 6))); root.rotation.x = pitch; } was.copy(root.position); // motion is measured from one frame to the next, whoever moved the cat
    const sp = K.speed / .92, w = min(1, sp / .5), stir = min(1, abs(K.turn)) * (1 - w) * .6, freq = .8 + 1.9 * sp, L = .64 * sp / freq; if (sp > .02 || stir > .05) K.cyc += freq * dt; const P = K.cyc * 2 * PI;
    // where the head wants to look; the rest of the body follows joint by joint
    if ((K.look -= dt) < 0) { K.look = 2 + Math.random() * 3.5; K.gy = w > .2 ? 0 : (Math.random() - .5) * 1.1; K.gp = (Math.random() - .5) * .2; }
    if (K.see > 0) { K.see -= dt; let a = atan2(cam.x - root.position.x, cam.z - root.position.z) - root.rotation.y; a = atan2(sin(a), cos(a)); K.gy = clamp(a, -1.1, 1.1); K.gp = -.28; }
    const gaze = calm ? 0 : K.gy * (1 - lie * .85) + K.turn * .45, b = bend.step(gaze, dt); // b[0] head ... b[4] hips
    nod.step(K.gp * (1 - lie) + lie * .3, dt);
    // a small, smooth hop when tapped
    // a leap in four beats: crouch and gather, spring out long, reach the forepaws for the landing, sink into it
    const JU = K.jumpU, crouch = JU < 0 ? 0 : JU < .22 ? ease(JU / .22) : JU > .84 ? (1 - JU) / .16 * .85 : 0, fly = JU < .22 || JU > .84 ? 0 : sin((JU - .22) / .62 * PI), late = JU < 0 ? 0 : clamp((JU - .5) / .34, 0, 1);
    const jp = JU < 0 ? 0 : K.jumpP * (JU < .22 ? JU / .22 : JU > .84 ? (1 - JU) / .16 : cos((JU - .22) / .62 * PI));
    let up = 0, tip = 0; if (K.hop > 0) { K.hop = max(0, K.hop - dt / .75); const u = 1 - K.hop; up = u < .22 ? -sin(u / .22 * PI) * .045 : sin((u - .22) / .78 * PI) * .3; tip = u < .22 ? 0 : -cos((u - .22) / .78 * PI) * .22; }
    const sway = sin(P) * .06 * w, breathe = sin(t * (K.purr > 0 ? 3.2 : 1.8)), groove = 0, cuddle = K.purr > 0 ? min(1, K.purr) : 0;
    B.hips.position.set(0, .42 + sin(P * 2) * .007 * w - sit * .14 - lie * .175 + up + breathe * .004 - crouch * .13, SZ[0]);
    B.hips.rotation.set(-sit * .5 + tip + jp - crouch * .12 * (JU < .5 ? 1 : -1), -b[4] * .3 + sway - K.turn * .1, sway * .5); const part = (n, k, s) => B[n].rotation.set(sit * k - lie * .0 - tip * .12, (b[4 - s] - b[min(4, 5 - s)]) * .22 + K.turn * .075 - sway * .5, -sway * .12);
    part('s1', -.05, 1); part('s2', .0, 2); part('s3', .04, 3); part('chest', .06, 4);
    // the spine in a leap, segment by segment: gathered into a hump on the crouch, stretched long and hollow in the
    // push-off, then folding again as the forepaws take the landing and the hind end comes down after them
    if (JU >= 0) { const ext = fly * (1 - late), land = fly * late + (JU > .84 ? crouch : 0), hump = JU < .22 ? crouch : 0, k = hump * .16 - ext * .13 + land * .11;
      B.s1.rotation.x += k; B.s2.rotation.x += k * .7; B.s3.rotation.x -= k * .7; B.chest.rotation.x -= k; B.hips.rotation.x += ext * .12 - land * .1; }
    // climbing: the hind end pushes, the shoulders reach; going down, the forelegs brace and the head lifts
    { const sl = -pitch; B.s3.rotation.x += sl * .12; B.chest.rotation.x += sl * .1; B.head.rotation.x += 0; }
    // the head holds steady while the body sways under it, as cats do
    B.head.rotation.set(sit * .45 + lie * .18 + nod.a[0] - tip * .5 + groove - jp * .6 - pitch * .45, b[0] * .75 + sway, -sway * .02 - b[0] * .08 + cuddle * .22 * sin(t * .8) + groove * .6);
    const e = ear.step(clamp(bend.v[0] * .05, -.3, .3), dt)[0]; if (!calm && Math.random() < dt * .3) K.tw = [.3, Math.random() < .5 ? 1 : -1]; let tw = 0; if (K.tw && (K.tw[0] -= dt) > 0) tw = sin(K.tw[0] * 42) * .28; // an ear flicks now and then
    B.earL.rotation.set(nod.v[0] * .04 + up * .5 - fly * .3, 0, e + (K.tw?.[1] > 0 ? tw : 0)); B.earR.rotation.set(nod.v[0] * .04 + up * .5 - fly * .3, 0, e + (K.tw?.[1] < 0 ? tw : 0));
    if ((K.blink -= dt) < -.18) K.blink = 2.5 + Math.random() * 4; if (K.slow > 0) K.slow -= dt; const slowShut = K.slow > 0 && K.slow < 1.1 ? sin((1.1 - K.slow) / 1.1 * PI) : 0; const shut = K.purr > 0 ? .9 : lie > .75 && K.see <= 0 && K.face <= 0 ? 1 : max(slowShut, K.blink < 0 ? sin(-K.blink / .18 * PI) : 0); eyes.forEach(q => q.scale.y = eyeY * max(.12, 1 - shut));
    // tail: each joint a beat later than the last; the tip swings past once and settles
    const g = wag.step(sin(t * (K.purr > 0 ? .5 : .9)) * .2 - K.turn * .5 - b[4] * .25 + sway * 1.5, dt), h = lift.step(clamp((K.speed - before) / max(dt, .004) * -.12, -.3, .3) + w * .12 - sit * .3 - lie * .55 - up * .9 - fly * .45 + crouch * .2, dt);
    for (let i = 0; i < TN; i++) B['tail' + i].rotation.set((i ? h[i] - h[i - 1] * .55 : h[0]) * .35 + (i ? 0 : sit * .5), (i ? g[i] * .22 : g[0] * .5) + (sit * .1 + lie * .2), 0);
    // feet reach for their footprints
    root.updateMatrixWorld(true); M.copy(root.matrixWorld).invert(); const flat = min(1, sit + lie);
    for (const q of LEGS) {
      const ph = ((K.cyc + q.ph) % 1 + 1) % 1; let z = 0, hi = 0; if (ph < .64) z = L * (.5 - ph / .64); else { const u = (ph - .64) / .36; z = L * (u * u * (3 - 2 * u) - .5); hi = sin(u * PI) * max(w * .065, stir * .05); }
      T.setFromMatrixPosition(q.up.matrixWorld).applyMatrix4(M);
      const ty = q.rest[1] + hi + max(0, up) * .85 + fly * (q.hind ? .04 : .1 - late * .1) + crouch * .1, tz = q.rest[2] + z + (q.hind ? flat * .1 - fly * .17 : lie * .16 - sit * .05 + fly * (.1 + late * .08)), dy = ty - T.y, dz = tz - T.z, d = clamp(hypot(dy, dz), .06, q.lu + q.ll - .002), a = atan2(dz, dy);
      const A = a + q.bend * acos(clamp((q.lu * q.lu + d * d - q.ll * q.ll) / (2 * q.lu * d), -1, 1)), ky = cos(A) * q.lu, kz = sin(A) * q.lu, l = atan2(sin(a) * d - kz, cos(a) * d - ky), pitch = q.hind ? B.hips.rotation.x : SPINE.reduce((s, n) => s + B[n].rotation.x, 0);
      const U = A - q.au, W = l - q.al; q.up.rotation.x = U - pitch; q.lo.rotation.x = W - U; q.paw.rotation.x = hi * 4 - W;
    }
  }
  function go(x, z) { x = clamp(x, -2.4, 3.8); z = clamp(z, -2.2, 3.4); for (let n = 0; n < 3; n++) for (const [a, b, R] of solid) { const d = hypot(x - a, z - b) || .01; if (d < R + .1) { x = a + (x - a) / d * (R + .15); z = b + (z - b) / d * (R + .15); } } K.to = {x: clamp(x, -2.5, 3.9), z: clamp(z, -2.3, 3.6)}; K.tired = 0; K.see = 0; }
  // tap once: she turns to face you and gives a slow blink; twice: a little hop; three times: flops down and keeps watching
  function tap(now) { K.taps = now - K.tapAt < 2.4 ? K.taps + 1 : 1; K.tapAt = now; K.to = null; K.see = 5; K.face = 5; K.wait = max(K.wait, 6);
    if (K.taps === 1) { K.slow = 2.4; if (K.mode === 'lie') K.mode = 'sit'; } else if (K.taps === 2) { if (!K.hop && !calm) { K.mode = 'stand'; K.hop = 1; } } else { K.mode = 'lie'; K.slow = 2; } }
  // a long press or a stroke: eyes shut, purring breath, head tipped into your hand
  function pet() { K.to = null; K.purr = 4; K.face = 4; K.see = 0; if (K.mode === 'stand') K.mode = 'sit'; K.wait = max(K.wait, 6); }
  // another cat has come: turn to it and sit for a while
  function meet(x, z, d) { K.to = null; K.meet = {x, z}; K.face = d; K.see = 0; K.wait = max(K.wait, d + 1); if (K.mode === 'lie') K.mode = 'sit'; }
  return {root, update, walk: go, jumpTo, tap, pet, meet, look() { K.see = 2.2; if (!K.hop && !calm && K.mode === 'stand') K.hop = 1; if (K.mode === 'lie') K.mode = 'sit'; K.wait = max(K.wait, 4); }, K};
}
