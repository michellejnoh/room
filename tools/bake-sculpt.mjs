// Carves the sculptures once, ahead of time, and saves them as compact binary meshes in models/, so the page only has
// to download them instead of computing them on the phone. Run after changing sculpt.js:  node tools/bake-sculpt.mjs
// Format: Uint32 vertexCount, indexCount; Float32 min[3], max[3]; Uint16 positions (quantised to the box);
// Int8 normals (padded to 4 bytes); Uint16 or Uint32 indices.
import {writeFileSync, readFileSync, mkdirSync} from 'fs';
import {fileURLToPath} from 'url';
import path from 'path';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), tmp = path.join(root, 'tools', '.sculpt.mjs');
writeFileSync(tmp, readFileSync(path.join(root, 'sculpt.js'), 'utf8').replace("from 'three'", `from '${path.join(root, 'vendor', 'three.module.min.js')}'`));
const S = await import(tmp);
const list = {victory: () => S.victory(), head: () => S.headBust(), holdall: () => S.holdall(), crestA: () => S.crest(1.7, .62), crestB: () => S.crest(.7, .3)};
mkdirSync(path.join(root, 'models'), {recursive: true});
for (const [name, make] of Object.entries(list)) {
  const t = Date.now(), g = make(), p = g.attributes.position.array, n = g.attributes.normal.array, idx = g.index.array, nv = p.length / 3, ni = idx.length;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p[i]); hi[i % 3] = Math.max(hi[i % 3], p[i]); }
  const big = nv > 65535, nb = Math.ceil(nv * 3 / 4) * 4, size = 8 + 24 + nv * 6 + (nv * 6 % 4) + nb + ni * (big ? 4 : 2), buf = new ArrayBuffer(size), dv = new DataView(buf); let o = 0;
  dv.setUint32(o, nv, true); o += 4; dv.setUint32(o, ni, true); o += 4; for (const v of [...lo, ...hi]) { dv.setFloat32(o, v, true); o += 4; }
  for (let i = 0; i < p.length; i++) { dv.setUint16(o, Math.round((p[i] - lo[i % 3]) / ((hi[i % 3] - lo[i % 3]) || 1) * 65535), true); o += 2; } o += nv * 6 % 4;
  for (let i = 0; i < n.length; i++) { dv.setInt8(o + i, Math.round(n[i] * 127)); } o += nb;
  for (let i = 0; i < ni; i++) { big ? dv.setUint32(o, idx[i], true) : dv.setUint16(o, idx[i], true); o += big ? 4 : 2; }
  writeFileSync(path.join(root, 'models', name + '.bin'), Buffer.from(buf)); console.log(name, nv, 'verts', ni / 3, 'tris', (size / 1024).toFixed(0) + ' KB', (Date.now() - t) + ' ms');
}
