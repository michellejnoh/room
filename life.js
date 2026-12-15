// Life in the streets round our block: cars in the roads, a café terrace at our corner, smoke from a few chimneys.
import * as THREE from 'three';
import {toon, ink} from './models.js';
import {mergeGeometries, mergeVertices} from './vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
const {sin, cos, PI, abs, floor, random: R} = Math;

const CARS = ['#2b2d33', '#d8d4cc', '#6b7480', '#8a342f', '#37445e', '#b8b2a8', '#556052', '#1f2024'];

function inst(geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.raycast = () => {}; m.castShadow = false; return m; }

export function makeLife(scene, {X, Z, OX, OZ, GROUND, pots}) {
  const root = new THREE.Group(); scene.add(root); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const pave = (W, k) => W[k] === undefined ? 1.6 : W[k] >= 8 ? 2.6 : 1.4;

  // ---- cars: one-way traffic in the rues, both ways on the boulevards ----
  const shell = new RoundedBoxGeometry(1.9, .55, .85, 3, .14); shell.translate(0, .42, 0); const cab = new RoundedBoxGeometry(1.0, .44, .76, 3, .16); cab.translate(-.1, .86, 0); for (const g of [shell, cab]) { g.deleteAttribute('uv'); }
  const wheels = [[-.6, .38], [.6, .38], [-.6, -.38], [.6, -.38]].map(([x, z]) => new THREE.CylinderGeometry(.2, .2, .12, 10).rotateX(PI / 2).translate(x, .2, z));
  const carBody = mergeGeometries([shell, cab]), carWheel = mergeGeometries(wheels), glassG = new RoundedBoxGeometry(1.03, .26, .79, 2, .08).translate(-.1, .9, 0);
  const lanes = []; const road = (S, W, k, axis) => { const a = S[k][1] + pave(W, k), b = S[k + 1][0] - pave(W, k), mid = (a + b) / 2; if (W[k] >= 8) { lanes.push({axis, c: mid - .9, dir: 1}, {axis, c: mid + .9, dir: -1}); } else lanes.push({axis, c: mid, dir: R() < .5 ? 1 : -1}); };
  for (let k = 0; k < X.w.length; k++) road(X.s, X.w, k, 'z'); for (let k = 0; k < Z.w.length; k++) road(Z.s, Z.w, k, 'x'); // traffic on every street out to the haze
  const NC = 110, cars = inst(carBody, toon({}), NC), tyres = inst(carWheel, toon({color: '#1d1b1c'}), NC), glass = inst(glassG, toon({color: '#4d5560'}), NC); root.add(cars, tyres, glass);
  // the same ink outline as everything else
  const hullOf = g => { let h = g.clone(); for (const k of Object.keys(h.attributes)) if (k !== 'position') h.deleteAttribute(k); h = mergeVertices(h, 1e-3); h.computeVertexNormals(); return h; };
  const carInk = inst(hullOf(carBody), ink, NC), tyreInk = inst(hullOf(carWheel), ink, NC); root.add(carInk, tyreInk);
  const drivers = [];
  for (let n = 0; n < NC; n++) { const ln = lanes[n % lanes.length]; drivers.push({ln, t: R() * 300 - 150, v: 5 + R() * 4}); cars.setColorAt(n, col.set(CARS[floor(R() * CARS.length)])); }

  // ---- a café terrace on our boulevard pavement ----
  { const g = new THREE.Group(); g.position.set(0, GROUND + .16, 0); root.add(g); const wood = toon({color: '#3b302c'}), top = toon({color: '#d9d2c8'}), cane = toon({color: '#b89a6e'});
    const tbl = mergeGeometries([new THREE.CylinderGeometry(.32, .32, .04, 16).translate(0, .72, 0), new THREE.CylinderGeometry(.03, .03, .7, 6).translate(0, .36, 0), new THREE.CylinderGeometry(.2, .22, .03, 12)]);
    const chair = mergeGeometries([new THREE.BoxGeometry(.38, .05, .36).translate(0, .45, 0), new THREE.BoxGeometry(.38, .4, .04).translate(0, .67, -.18), ...[[-.16, -.15], [.16, -.15], [-.16, .15], [.16, .15]].map(([x, z]) => new THREE.CylinderGeometry(.02, .02, .45, 5).translate(x, .22, z))]);
    let k = 0; for (let x = -3.4; x <= 3.4; x += 1.7) { const z = 5.95, t = new THREE.Mesh(tbl, top); t.position.set(x, 0, z); g.add(t);
      for (const s of [-1, 1]) { const ch = new THREE.Mesh(chair, cane); ch.position.set(x + s * .5, 0, z); ch.rotation.y = s * PI / 2 + PI; ch.rotation.y = -s * PI / 2; g.add(ch);
      } }
    g.traverse(o => { if (o.isMesh) { o.raycast = () => {}; o.castShadow = false; } }); }

  // ---- smoke from a few chimneys: thin wisps that rise, lean with the wind, swell and thin out ----
  const wisp = [0, 1, 2].map(v => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    for (let i = 0; i < 26; i++) { const a = R() * 6.3, r = R() ** 1.5 * 34, px = 64 + cos(a) * r, py = 64 + sin(a) * r * .8, s = 10 + R() * 22, g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });
  const vents = pots.filter(([x, , z]) => Math.hypot(x, z) < 34 && Math.hypot(x, z) > 7).sort(() => R() - .5).slice(0, 5), smoke = [];
  for (const [x, y, z] of vents) { const lean = .6 + R() * .5; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: wisp[i % 3], color: '#d4d0cc', transparent: true, depthWrite: false, opacity: 0, rotation: R() * 6.3}));
    s.userData = {x, y, z, t: i / 16, lean, sp: (R() - .5) * .8, ph: R() * 6}; s.raycast = () => {}; root.add(s); smoke.push(s); } }

  return (dt, t, sk, calm) => {
    const go = calm ? 0 : dt;
    // cars: along their lane, wrapping round far beyond the fog
    drivers.forEach((d, n) => { d.t += d.v * d.ln.dir * go; if (d.t > 150) d.t -= 300; if (d.t < -150) d.t += 300; const {axis, c, dir} = d.ln;
      P.set(axis === 'x' ? d.t : c, GROUND, axis === 'x' ? c : d.t); Q.setFromAxisAngle(up, axis === 'x' ? (dir > 0 ? 0 : PI) : (dir > 0 ? -PI / 2 : PI / 2)); S.setScalar(1.9); M.compose(P, Q, S); cars.setMatrixAt(n, M); tyres.setMatrixAt(n, M); glass.setMatrixAt(n, M); carInk.setMatrixAt(n, M); tyreInk.setMatrixAt(n, M); });
    cars.instanceMatrix.needsUpdate = tyres.instanceMatrix.needsUpdate = glass.instanceMatrix.needsUpdate = carInk.instanceMatrix.needsUpdate = tyreInk.instanceMatrix.needsUpdate = true;
    // smoke: thicker when it is cold or dark, gone in heavy rain
    const thick = (.35 + sk.dark * .3 + sk.snow * .4) * (1 - sk.wet * .7), wind = 1 + sk.storm * 2;
    for (const s of smoke) { const u = s.userData; u.t = (u.t + go * .09) % 1; const T = u.t, rise = 1 - (1 - T) ** 2;
      s.position.set(u.x + T * T * 3.2 * u.lean * wind + sin(t * .7 + u.ph + T * 5) * .18 * T, u.y + rise * 4.2, u.z + T * T * 1.1 * u.lean + cos(t * .6 + u.ph + T * 4) * .15 * T);
      s.scale.setScalar(.6 + T * 3.6); s.material.rotation += go * u.sp * .2; s.material.opacity = thick * Math.min(1, T * 6) * (1 - T) ** 1.4 * 1.5; s.material.color.set(sk.dark > .5 ? '#8f8c94' : '#c4c0bd'); }
  };
}
