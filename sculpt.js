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
