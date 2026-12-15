// Sculpture by distance fields: every form is a capsule or an ellipsoid, and neighbouring forms melt into one another
// with a smooth union, so the surface runs on in one continuous line the way carved marble or cast plaster does.
// The field is then turned into a mesh with surface nets (the same method that grows the cats).
import * as THREE from 'three';
const {hypot, max, min, abs, sqrt, sin, cos, PI} = Math;
const clamp = (v, a, b) => min(b, max(a, v));

// soft-minimum: k is how far apart two forms can be and still flow together
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
const bound = (f, c, R) => (f.b = [c[0], c[1], c[2], R], f);
export const cap = (a, b, r0, r1 = r0) => bound((x, y, z) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return hypot(px - bx * h, py - by * h, pz - bz * h) - (r0 + (r1 - r0) * h); }, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 + max(r0, r1));
export const ell = (c, r) => bound((x, y, z) => { const qx = (x - c[0]) / r[0], qy = (y - c[1]) / r[1], qz = (z - c[2]) / r[2], k0 = hypot(qx, qy, qz), k1 = hypot(qx / r[0], qy / r[1], qz / r[2]); return k0 * (k0 - 1) / (k1 || 1e-6); }, c, max(...r));
export const ball = (c, r) => bound((x, y, z) => hypot(x - c[0], y - c[1], z - c[2]) - r, c, r);
// a chain of capsules along a path, tapering from r0 to r1
export const chain = (pts, r0, r1) => { const n = pts.length - 1, parts = []; for (let i = 0; i < n; i++) parts.push(cap(pts[i], pts[i + 1], r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n)); const f = (x, y, z) => { let d = 9; for (const g of parts) d = min(d, g(x, y, z)); return d; }; const c = [0, 1, 2].map(i => pts.reduce((s, p) => s + p[i], 0) / pts.length); f.b = [...c, max(...pts.map(p => hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]))) + max(r0, r1)]; return f; };
// a group of forms seen through a turn about a pivot (for a head turned on its neck)
export const turned = (pivot, yaw, pitch, f) => { const cy = cos(-yaw), sy = sin(-yaw), cp = cos(-pitch), sp = sin(-pitch);
  return (x, y, z) => { let px = x - pivot[0], py = y - pivot[1], pz = z - pivot[2]; const qx = cy * px + sy * pz, qz = -sy * px + cy * pz; px = qx; pz = qz; const qy = cp * py - sp * pz; pz = sp * py + cp * pz; py = qy; return f(px + pivot[0], py + pivot[1], pz + pivot[2]); }; };
// union of [field, blend] pairs; a blend of 0 is a hard join
export const join = list => (x, y, z) => { let d = 9; for (const [f, k] of list) { const b = f.b; if (b && hypot(x - b[0], y - b[1], z - b[2]) - b[3] > d + k) continue; const e = f(x, y, z); d = k ? smin(d, e, k) : min(d, e); } return d; };
// a union whose own bounds are the union of its parts', so a whole cluster can be skipped at once
export const group = list => { const f = join(list), bs = list.map(([g]) => g.b).filter(Boolean); if (bs.length === list.length) { const c = [0, 1, 2].map(i => bs.reduce((s, b) => s + b[i], 0) / bs.length); f.b = [...c, max(...bs.map(b => hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]) + b[3]))]; } return f; };

export function carve(sdf, lo, hi, h) {
  const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), id = (x, y, z) => x + N[0] * (y + N[1] * z), val = new Float32Array(N[0] * N[1] * N[2]);
  // a coarse pass every fourth point; the fine field is computed only where the surface could be
  const S = 4, M = N.map(n => Math.ceil((n - 1) / S) + 1), cid = (x, y, z) => x + M[0] * (y + M[1] * z), coarse = new Float32Array(M[0] * M[1] * M[2]);
  for (let z = 0; z < M[2]; z++) for (let y = 0; y < M[1]; y++) for (let x = 0; x < M[0]; x++) coarse[cid(x, y, z)] = sdf(lo[0] + x * S * h, lo[1] + y * S * h, lo[2] + z * S * h);
  const far = S * h * 1.9;
  for (let z = 0; z < N[2]; z++) for (let y = 0; y < N[1]; y++) for (let x = 0; x < N[0]; x++) { const cv = coarse[cid(Math.round(x / S), Math.round(y / S), Math.round(z / S))]; val[id(x, y, z)] = abs(cv) > far ? cv : sdf(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h); }
  const e = h * .35, grad = (x, y, z) => { const g = [sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)], l = hypot(...g) || 1; return g.map(v => v / l); };
  const vert = new Int32Array(val.length).fill(-1), pos = [], nor = [], idx = [];
  for (let z = 0; z < N[2] - 1; z++) for (let y = 0; y < N[1] - 1; y++) for (let x = 0; x < N[0] - 1; x++) {
    let sx = 0, sy = 0, sz = 0, n = 0; const c = k => val[id(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))];
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) { if (a & bit) continue; const b = a | bit, u = c(a), v = c(b); if ((u < 0) === (v < 0)) continue; const t = u / (u - v); sx += (a & 1) + (bit === 1 ? t : 0); sy += (a >> 1 & 1) + (bit === 2 ? t : 0); sz += (a >> 2) + (bit === 4 ? t : 0); n++; }
    if (!n) continue;
    let X = lo[0] + (x + sx / n) * h, Y = lo[1] + (y + sy / n) * h, Z = lo[2] + (z + sz / n) * h, g = grad(X, Y, Z); const d = clamp(sdf(X, Y, Z), -h, h); X -= g[0] * d; Y -= g[1] * d; Z -= g[2] * d; g = grad(X, Y, Z);
    vert[id(x, y, z)] = pos.length / 3; pos.push(X, Y, Z); nor.push(...g);
  }
  const quad = (a, b, c, d) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; for (const t of [[a, b, c], [a, c, d]]) { const P = t.map(i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]), u = P[1].map((v, i) => v - P[0][i]), w = P[2].map((v, i) => v - P[0][i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], q = t[0] * 3; idx.push(...(m[0] * nor[q] + m[1] * nor[q + 1] + m[2] * nor[q + 2] < 0 ? [t[0], t[2], t[1]] : t)); } };
  for (let z = 1; z < N[2] - 1; z++) for (let y = 1; y < N[1] - 1; y++) for (let x = 1; x < N[0] - 1; x++) { const s = val[id(x, y, z)] < 0, v = (a, b, c) => vert[id(x - a, y - b, z - c)];
    if (s !== val[id(x + 1, y, z)] < 0) quad(v(0, 0, 0), v(0, 1, 0), v(0, 1, 1), v(0, 0, 1)); if (s !== val[id(x, y + 1, z)] < 0) quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1)); if (s !== val[id(x, y, z + 1)] < 0) quad(v(0, 0, 0), v(1, 0, 0), v(1, 1, 0), v(0, 1, 0)); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx); return geo;
}

const spiral = (cx, cy, r0, r1, a0, a1, n = 12, z = 0, sx = 1) => Array.from({length: n + 1}, (_, i) => { const t = i / n, a = a0 + (a1 - a0) * t, r = r0 + (r1 - r0) * t; return [cx + sx * cos(a) * r, cy + sin(a) * r, z]; });
const golden = (n, f) => Array.from({length: n}, (_, i) => { const y = 1 - 2 * (i + .5) / n, r = sqrt(1 - y * y), a = i * 2.39996; return f(cos(a) * r, y, sin(a) * r, i); });

// The Winged Victory of Samothrace: headless and armless, striding forward on the left leg with the right leg trailing,
// the torso leaning into the wind; a thin chiton clinging to breasts and belly in fine ripples, belted under the breast,
// a heavy himation knotted at the hips and blown back between the legs in deep folds; the great wings raised behind,
// feathers fanning back and up.
export function victory() {
  const parts = [], P = (f, k) => parts.push([f, k]);
  // legs: the left striding forward with the knee bent, the right trailing back onto its toes
  P(chain([[.08, .76, .0], [.095, .43, .16], [.08, .1, .15]], .088, .05), 0); P(ell([.08, .045, .2], [.05, .035, .1]), .03);
  P(chain([[-.08, .76, -.02], [-.085, .42, -.17], [-.08, .12, -.31]], .088, .05), .04); P(ell([-.08, .07, -.37], [.045, .04, .09]), .03);
  // pelvis, waist, the torso leaning forward into the wind, breasts, shoulders, the broken neck
  P(ell([0, .79, -.01], [.17, .13, .12]), .06); P(ell([0, .94, .02], [.128, .11, .098]), .07); P(ell([0, 1.07, .05], [.162, .13, .112]), .07);
  P(ell([.066, 1.055, .125], [.068, .062, .05]), .04); P(ell([-.066, 1.055, .125], [.068, .062, .05]), .04);
  P(cap([-.17, 1.16, .02], [.17, 1.16, .02], .066), .05); P(cap([-.17, 1.16, .02], [-.22, 1.05, .03], .058, .05), .04); P(cap([.17, 1.16, .02], [.2, 1.1, .03], .058, .05), .04);
  P(cap([0, 1.18, .03], [0, 1.27, .05], .056, .05), .04);
  // the thin chiton: a belt under the breasts and fine ripples running over breasts and belly
  P(chain(Array.from({length: 17}, (_, i) => { const a = i / 16 * PI * 2; return [sin(a) * .138, .99 + sin(a * 3) * .006, cos(a) * .116 + .035]; }), .009, .009), .02);
  for (let i = 0; i < 6; i++) { const x = -.1 + i * .04; P(chain([[x, .975, .13], [x * 1.15 + .012, .92, .115], [x * 1.05, .86, .118]], .006, .005), .02); }
  for (let i = 0; i < 6; i++) { const x = -.075 + i * .03; P(chain([[x, 1.15, .12], [x * .8, 1.09, .17], [x * .9, 1.02, .14]], .006, .006), .014); }
  // the himation: a thick roll knotted at the left hip, wrapped across and round the right thigh
  P(chain([[.15, .83, .07], [.06, .77, .15], [-.06, .71, .15], [-.15, .63, .08], [-.19, .48, -.04], [-.16, .3, -.2], [-.11, .14, -.36]], .058, .036), .05);
  P(chain(Array.from({length: 15}, (_, i) => { const a = i / 14 * PI * 2; return [sin(a) * .178, .81 + sin(a * 2) * .015, cos(a) * .138]; }), .03, .03), .035);
  // the mass blown back between and behind the legs, full and heavy, cut by deep vertical folds
  P(ell([-.04, .5, -.28], [.17, .3, .17]), .09); P(ell([-.07, .26, -.4], [.15, .22, .14]), .09); P(ell([.02, .72, -.14], [.15, .14, .12]), .07);
  for (let k = 0; k < 6; k++) { const x = -.16 + k * .06, d = (k % 2) * .05; P(chain([[x, .74, -.14 - d], [x * 1.2, .52, -.4 - d], [x * 1.1, .3, -.52 - d], [x * .9, .1, -.48 - d * .5]], .035, .022), .045); }
  // cloth clinging to the forward leg: ridges running down over the thigh and round the knee
  for (let k = 0; k < 7; k++) { const t = k / 6; P(chain([[.02 + t * .12, .7, .08], [.04 + t * .11, .5, .21], [.04 + t * .09, .3, .21], [.04 + t * .08, .12, .2]], .01, .008), .014); }
  // the wings: from each shoulder blade a strong leading edge sweeps back and up; coverts lie along it and long
  // primaries hang from it, overlapping into one fanned mass with a scalloped trailing edge
  for (const s of [-1, 1]) { const lead = [[s * .09, 1.2, -.1], [s * .14, 1.43, -.3], [s * .17, 1.63, -.56], [s * .18, 1.74, -.84]], at = t => { const f = t * 3, i = min(2, Math.floor(f)), u = f - i, a = lead[i], b = lead[i + 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
    P(chain(lead, .07, .035), .05); P(ell([s * .11, 1.18, -.26], [.05, .17, .17]), .06); P(ell([s * .14, 1.36, -.46], [.045, .2, .16]), .06);
    for (let i = 0; i < 8; i++) { const p = at(i / 7); P(ell([p[0], p[1] - .07, p[2] - .02], [.04, .075, .12]), .04); }
    for (let i = 0; i < 12; i++) { const t = i / 11, p = at(.05 + t * .95), len = .2 + t * .16; P(ell([p[0] + s * .005, p[1] - .1 - len * .45, p[2] - .1 - t * .12], [.026, len, .07]), .035); } }
  const body = join(parts);
  // the figure ends at the broken neck
  // (the cut only crosses the neck and shoulders, never the wings behind)
  return carve((x, y, z) => { const d = body(x, y, z); return abs(x) < .26 && z > -.16 ? smax(d, y - 1.28 + z * .2, .015) : d; }, [-.36, 0, -1.15], [.36, 1.86, .42], .016);
}

// A Renaissance head and bust in plaster: the head bowed and turned aside on a long neck, a heavy brow, straight nose and
// full lips, the hair a deep mass of thick curls; shoulders cut steeply away, a zig-zag edge of drapery across the chest.
export function headBust() {
  const sockets = (x, y, z) => min(ball([.034, .53, .098], .012)(x, y, z), ball([-.034, .53, .098], .012)(x, y, z));
  const face = join([
    [ell([0, .55, 0], [.084, .1, .1]), 0], [ell([0, .478, .045], [.064, .062, .066]), .05],
    [cap([-.042, .556, .081], [.042, .556, .081], .015), .02], [cap([0, .556, .09], [0, .5, .113], .01, .016), .015],
    [cap([-.022, .471, .098], [.022, .471, .098], .009), .01], [cap([-.018, .457, .095], [.018, .457, .095], .01), .01], [ball([0, .438, .08], .024), .025],
    [ell([.05, .505, .075], [.025, .02, .02]), .02], [ell([-.05, .505, .075], [.025, .02, .02]), .02],
    [ell([.086, .52, 0], [.012, .028, .02]), .01], [ell([-.086, .52, 0], [.012, .028, .02]), .01],
    // the hair: a deep mass of thick curls over the crown, temples and nape, leaving the face clear
    [group(golden(80, (x, y, z, i) => { const yy = y * .105 + .56, zz = z * .112 - .005, xx = x * .11; return (zz > .055 && yy < .615) || yy < .47 + (zz < 0 ? -.04 : .045) ? null : [ball([xx * 1.08, yy + .014, zz * 1.04], .027 + (i % 3) * .006), .012]; }).filter(Boolean)), .02],
  ]);
  // the head is bowed and turned to its left, as the reference is; its eyes are cut in its own frame
  const head = turned([0, .41, .02], -.5, .28, (x, y, z) => smax(face(x, y, z), -sockets(x, y, z), .01));
  const torso = join([
    [ell([0, .19, 0], [.2, .12, .125]), 0], [cap([-.17, .25, -.01], [.17, .25, -.01], .06), .06], [cap([0, .24, 0], [.01, .42, .03], .056, .05), .04],
    [cap([.042, .44, .0], [.012, .27, .07], .017), .03], [cap([-.042, .44, .0], [-.012, .27, .07], .017), .03],
    [chain(Array.from({length: 11}, (_, i) => [-.15 + i * .03, .14 + (i % 2) * .045, .115 + (i % 2) * .012]), .013, .013), .012],
  ]);
  // shoulders cut away steeply up to the neck, the chest cut flat underneath, as on a plaster cast
  const cutTorso = (x, y, z) => smax(smax(torso(x, y, z), .1 - y, .015), abs(x) - .22 + clamp(y - .1, 0, .22) * .6, .02);
  return carve((x, y, z) => smin(cutTorso(x, y, z), head(x, y, z), .035), [-.24, .1, -.2], [.24, .72, .22], .0085);
}

// A soft leather holdall: a wide flat base narrowing to a zipped top, the ends pushed out into little ears, the hide
// slumped and creased.
export function holdall() {
  const L = .5, H = .56, D = .23, r = .07;
  return carve((x, y, z) => { const t = clamp(y / H, 0, 1), hl = L + .04 * t, hd = D * (1 - .62 * t) + .02, sag = .03 * (1 - (x / hl) ** 2) * t;
    const qx = abs(x) - (hl - r), qy = abs(y - H / 2 + sag / 2) - (H / 2 - r - sag / 2), qz = abs(z) - (hd - r);
    let d = hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
    d = smin(d, min(ell([L + .02, H - .04, 0], [.07, .03, .035])(x, y, z), ell([-L - .02, H - .04, 0], [.07, .03, .035])(x, y, z)), .04);
    return d + .006 * sin(x * 23 + y * 17) * sin(z * 19 - y * 11) + .004 * sin(x * 41 - z * 37); }, [-.64, -.02, -.3], [.64, .6, .3], .016);
}

// carved rocaille cresting: a cartouche of three roses between C-scrolls and leaves, symmetrical, cut in relief
export function crest(w = 1, h = .5) {
  const parts = [], P = (f, k) => parts.push([f, k]);
  for (const s of [-1, 1]) { P(chain(spiral(s * w * .3, h * .3, h * .05, h * .32, PI * 1.6, PI * .1, 16, 0, s), .022, .03), .02); P(chain(spiral(s * w * .44, h * .12, h * .04, h * .2, -PI * .6, PI * .8, 12, 0, s), .02, .025), .02);
    P(chain([[s * w * .08, h * .78, 0], [s * w * .2, h * .7, .01], [s * w * .28, h * .52, 0]], .02, .012), .02); P(ell([s * w * .16, h * .52, .01], [.07, .035, .025]), .02); }
  P(chain(spiral(0, h * .66, .0, h * .16, PI * .5, PI * 2.4, 14), .024, .02), .02);
  for (const [cx, cy, rr] of [[0, h * .42, .06], [-w * .14, h * .36, .045], [w * .14, h * .36, .045]]) { P(ball([cx, cy, .02], rr * .5), .01); for (let k = 0; k < 5; k++) { const a = k * PI * 2 / 5 + .3; P(ell([cx + cos(a) * rr * .7, cy + sin(a) * rr * .7, .01], [rr * .45, rr * .45, .02]), .012); } }
  P(cap([-w * .48, 0, 0], [w * .48, 0, 0], .03), .03);
  return carve(join(parts), [-w * .62, -.05, -.06], [w * .62, h + .1, .07], .0115);
}

// The sculptures are carved ahead of time by tools/bake-sculpt.mjs; the page only reads the saved meshes.
export async function loadMesh(name) {
  const url = new URL(`./models/${name}.bin`, import.meta.url); url.search = new URL(import.meta.url).search;
  const buf = await (await fetch(url)).arrayBuffer(), dv = new DataView(buf), nv = dv.getUint32(0, true), ni = dv.getUint32(4, true), lo = [0, 1, 2].map(i => dv.getFloat32(8 + i * 4, true)), hi = [0, 1, 2].map(i => dv.getFloat32(20 + i * 4, true));
  let o = 32; const q = new Uint16Array(buf.slice(o, o + nv * 6)); o += nv * 6 + nv * 6 % 4; const nn = new Int8Array(buf, o, nv * 3); o += Math.ceil(nv * 3 / 4) * 4;
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) { const k = i % 3; pos[i] = lo[k] + q[i] / 65535 * (hi[k] - lo[k]); nor[i] = nn[i] / 127; }
  const idx = nv > 65535 ? new Uint32Array(buf.slice(o, o + ni * 4)) : new Uint16Array(buf.slice(o, o + ni * 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
