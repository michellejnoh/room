// Sculpture by distance fields: every form is a capsule or an ellipsoid, and neighbouring forms melt into one another
// with a smooth union, so the surface runs on in one continuous line the way carved marble or cast plaster does.
// The field is then turned into a mesh with surface nets (the same method that grows the cats).
import * as THREE from 'three';
const {hypot, max, min, abs, sqrt, sin, cos} = Math;
const clamp = (v, a, b) => min(b, max(a, v));

// soft-minimum: k is how far apart two forms can be and still flow together
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const cap = (a, b, r0, r1 = r0) => (x, y, z) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return hypot(px - bx * h, py - by * h, pz - bz * h) - (r0 + (r1 - r0) * h); };
export const ell = (c, r) => (x, y, z) => { const qx = (x - c[0]) / r[0], qy = (y - c[1]) / r[1], qz = (z - c[2]) / r[2], k0 = hypot(qx, qy, qz), k1 = hypot(qx / r[0], qy / r[1], qz / r[2]); return k0 * (k0 - 1) / (k1 || 1e-6); };
export const ball = (c, r) => (x, y, z) => hypot(x - c[0], y - c[1], z - c[2]) - r;
// a chain of capsules along a path, tapering from r0 to r1
export const chain = (pts, r0, r1) => { const n = pts.length - 1, parts = []; for (let i = 0; i < n; i++) parts.push(cap(pts[i], pts[i + 1], r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n)); return (x, y, z) => { let d = 9; for (const f of parts) d = min(d, f(x, y, z)); return d; }; };
// a group of forms seen through a turn about a pivot (for a head turned on its neck)
export const turned = (pivot, yaw, pitch, f) => { const cy = cos(-yaw), sy = sin(-yaw), cp = cos(-pitch), sp = sin(-pitch);
  return (x, y, z) => { let px = x - pivot[0], py = y - pivot[1], pz = z - pivot[2]; const qx = cy * px + sy * pz, qz = -sy * px + cy * pz; px = qx; pz = qz; const qy = cp * py - sp * pz; pz = sp * py + cp * pz; py = qy; return f(px + pivot[0], py + pivot[1], pz + pivot[2]); }; };
// union of [field, blend] pairs; a blend of 0 is a hard join
export const join = list => (x, y, z) => { let d = 9; for (const [f, k] of list) { const e = f(x, y, z); d = k ? smin(d, e, k) : min(d, e); } return d; };

export function carve(sdf, lo, hi, h) {
  const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), id = (x, y, z) => x + N[0] * (y + N[1] * z), val = new Float32Array(N[0] * N[1] * N[2]);
  for (let z = 0; z < N[2]; z++) for (let y = 0; y < N[1]; y++) for (let x = 0; x < N[0]; x++) val[id(x, y, z)] = sdf(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h);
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

// A Baroque putto, after the plaster and carved-wood figures of the 17th and 18th centuries: a large head turned aside,
// full cheeks and a mop of curls, a round belly, short soft limbs, standing in contrapposto on the left leg with the
// right knee forward; one hand laid on the chest, the other holding a cloth slung over the hip; small wings.
export function putto() {
  const head = turned([0, .42, .005], .45, -.12, join([
    [ell([0, .478, .012], [.077, .081, .077]), 0],
    [ell([.04, .457, .056], [.034, .03, .03]), .02], [ell([-.04, .457, .056], [.034, .03, .03]), .02],   // cheeks
    [ball([0, .427, .061], .021), .02], [ell([0, .472, .086], [.011, .013, .01]), .012],               // chin, nose
    [ell([0, .449, .074], [.016, .006, .008]), .006],                                                     // lips
    ...Array.from({length: 34}, (_, i) => { const u = i * 2.39996, v = .15 + (i / 34) * 1.25, r = .078, x = cos(u) * cos(v) * r, y = sin(v) * r * .95, z = sin(u) * cos(v) * r; return z > .05 && y < .03 ? null : [ball([x, .484 + y, .01 + z], .021), .012]; }).filter(Boolean),  // curls
  ]));
  const eyes = (x, y, z) => min(ball([.026, .487, .078], .009)(x, y, z), ball([-.026, .487, .078], .009)(x, y, z));
  const fig = join([
    [chain([[.035, .225, 0], [.04, .155, .012], [.036, .095, .008]], .043, .026), 0],
    [chain([[-.04, .225, 0], [-.05, .176, .074], [-.05, .105, .05]], .045, .026), .03],
    [ell([.036, .078, .028], [.026, .017, .046]), .02], [ell([-.05, .088, .072], [.025, .017, .045]), .02],
    [ell([0, .24, 0], [.09, .077, .077]), .04], [ell([.04, .225, -.04], [.05, .05, .045]), .03], [ell([-.04, .225, -.04], [.05, .05, .045]), .03],
    [ell([0, .287, .022], [.082, .078, .074]), .045], [ell([0, .342, 0], [.082, .068, .062]), .045],
    [cap([0, .37, 0], [0, .425, .008], .037), .03],
    [chain([[.07, .37, 0], [.11, .315, .045], [.05, .335, .082]], .031, .021), .03], [ell([.04, .338, .088], [.024, .02, .016]), .015],  // hand laid on the chest
    [chain([[-.07, .37, 0], [-.106, .3, .026], [-.096, .24, .07]], .031, .021), .03], [ell([-.094, .232, .078], [.022, .026, .019]), .015],
    [chain([[.096, .272, -.03], [.06, .226, .076], [-.02, .206, .086], [-.086, .226, .03], [-.1, .17, 0], [-.087, .11, .034], [-.077, .074, .05]], .021, .012), .012],  // the cloth
    ...[1, -1].map(s => [(x, y, z) => { let d = 9; for (let k = 0; k < 5; k++) { const a = .3 + k * .22, l = .07 - k * .006; d = min(d, cap([s * .04, .37, -.055], [s * (.04 + sin(a) * l), .37 + cos(a) * l * 1.1, -.075 - k * .012], .014, .006)(x, y, z)); } return d; }, .02]),  // wings
    [head, .03],
  ]);
  return carve((x, y, z) => smax(fig(x, y, z), -eyes(x, y, z), .008), [-.16, .05, -.17], [.17, .6, .17], .0075);
}

// A marble bust after the antique: a truncated chest with the pectorals and collarbones felt under the skin, a drape
// slung over the left shoulder, a long neck with its two muscles, the head turned to the right; a straight nose, full
// lips and a round chin; the hair parted and waved back into a knot.
export function bust() {
  const head = turned([0, .45, 0], .35, -.05, join([
    [ell([0, .6, 0], [.093, .113, .108]), 0],
    [ell([0, .528, .04], [.07, .066, .074]), .05],                                                             // jaw
    [cap([-.045, .603, .084], [.045, .603, .084], .016), .02],                                               // brow
    [cap([0, .6, .093], [0, .546, .114], .011, .017), .015],                                                 // nose
    [cap([-.022, .516, .1], [.022, .516, .1], .009), .01], [cap([-.019, .502, .097], [.019, .502, .097], .01), .01],  // lips
    [ball([0, .483, .083], .026), .025],                                                                    // chin
    [ell([.094, .565, 0], [.012, .03, .02]), .01], [ell([-.094, .565, 0], [.012, .03, .02]), .01],          // ears
    [(x, y, z) => smax(ell([0, .628, -.012], [.101, .113, .116])(x, y, z), .57 - y + z * .45, .02), .015], // hair cap
    [ball([0, .64, -.122], .056), .03],                                                                     // the knot
    ...[-.06, -.03, 0, .03, .06].map(o => [chain([[o * .4, .728, .05], [o, .7, .055 + abs(o) * .2], [o * 1.4, .64, .045], [o * 1.55, .58, -.03], [o * .8, .62, -.1]], .014, .011), .01]),  // waves
  ]));
  const sockets = (x, y, z) => min(ball([.036, .579, .094], .021)(x, y, z), ball([-.036, .579, .094], .021)(x, y, z));
  const torso = join([
    [ell([0, .27, 0], [.25, .13, .13]), 0], [cap([-.22, .315, -.01], [.22, .315, -.01], .07), .07],
    [ell([.07, .27, .07], [.075, .06, .05]), .04], [ell([-.07, .27, .07], [.075, .06, .05]), .04],
    [cap([-.03, .345, .06], [-.15, .36, .03], .014), .03], [cap([.03, .345, .06], [.15, .36, .03], .014), .03],   // collarbones
    [cap([0, .33, 0], [0, .47, .02], .056, .05), .035],
    [cap([.045, .495, -.01], [.012, .345, .055], .018), .03], [cap([-.045, .495, -.01], [-.012, .345, .055], .018), .03],
    [chain([[.24, .33, -.03], [.17, .28, .08], [.06, .23, .115], [-.07, .2, .11], [-.2, .2, .05]], .03, .021), .02],   // drape
    [chain([[.21, .31, .02], [.11, .25, .105], [-.02, .215, .115]], .017, .014), .015],
    [head, .035],
  ]);
  const shaped = (x, y, z) => smax(smax(torso(x, y, z), .17 - y, .03), abs(x) - .255, .03);
  return carve((x, y, z) => smax(shaped(x, y, z), -sockets(x, y, z), .01), [-.3, .14, -.22], [.3, .8, .24], .0095);
}
