// Life in the streets round our block: people on the pavements, cars in the roads,
// pigeons wheeling over the roofs, a café terrace at our corner and smoke from a few chimneys.
import * as THREE from 'three';
import {toon} from './models.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
const {sin, cos, PI, abs, floor, random: R} = Math;

const CLOTHES = ['#2f3440', '#6b4147', '#c9bba7', '#454c3f', '#8a7d72', '#1f1f24', '#b98f86', '#5d6b7e', '#d8d0c4', '#7a5c44'];
const SKIN = ['#e8cbb2', '#c99f84', '#8d6650', '#f0d8c4'];
const CARS = ['#2b2d33', '#d8d4cc', '#6b7480', '#8c3f3b', '#3f4a62', '#b8b2a8', '#556052', '#1f2024'];

function inst(geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.raycast = () => {}; m.castShadow = false; return m; }

export function makeLife(scene, {X, Z, OX, OZ, GROUND, pots}) {
  const root = new THREE.Group(); scene.add(root); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const pave = (W, k) => W[k] === undefined ? 1.6 : W[k] >= 8 ? 2.6 : 1.4;

  // ---- people walk loops round the pavements of the nine blocks nearest us ----
  const loops = [];
  for (let i = OX - 1; i <= OX + 1; i++) for (let j = OZ - 1; j <= OZ + 1; j++) { const [x0, x1] = X.s[i], [z0, z1] = Z.s[j], l = pave(X.w, i - 1) * .55, r = pave(X.w, i) * .55, f = pave(Z.w, j - 1) * .55, b = pave(Z.w, j) * .55;
    loops.push([[x0 - l, z0 - f], [x1 + r, z0 - f], [x1 + r, z1 + b], [x0 - l, z1 + b]]); }
  const NP = 90, body = new THREE.CylinderGeometry(.17, .2, 1.05, 8); body.translate(0, .95, 0); const legs = new THREE.CylinderGeometry(.15, .1, .5, 6); legs.translate(0, .25, 0);
  const people = inst(mergeGeometries([body, legs]), toon({}), NP), heads = inst(new THREE.SphereGeometry(.15, 10, 8).translate(0, 1.66, 0), toon({}), NP); root.add(people, heads);
  const walkers = [];
  for (let n = 0; n < NP; n++) { const L = loops[floor(R() * loops.length)], len = L.reduce((s, p, k) => s + Math.hypot(L[(k + 1) % 4][0] - p[0], L[(k + 1) % 4][1] - p[1]), 0);
    walkers.push({L, len, s: R() * len, v: (R() < .5 ? -1 : 1) * (1 + R() * .5), side: (R() - .5) * .7, h: .9 + R() * .2, ph: R() * 6, stop: 0});
    people.setColorAt(n, col.set(CLOTHES[floor(R() * CLOTHES.length)])); heads.setColorAt(n, col.set(SKIN[floor(R() * SKIN.length)])); }
  const along = (w) => { let s = ((w.s % w.len) + w.len) % w.len; for (let k = 0; k < 4; k++) { const a = w.L[k], b = w.L[(k + 1) % 4], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= d) { const t = s / d, dx = (b[0] - a[0]) / d, dz = (b[1] - a[1]) / d; return [a[0] + (b[0] - a[0]) * t - dz * w.side, a[1] + (b[1] - a[1]) * t + dx * w.side, Math.atan2(dx * Math.sign(w.v), dz * Math.sign(w.v))]; } s -= d; } return [w.L[0][0], w.L[0][1], 0]; };

  // ---- cars: one-way traffic in the rues, both ways on the boulevards ----
  const shell = new RoundedBoxGeometry(1.9, .55, .85, 3, .14); shell.translate(0, .42, 0); const cab = new RoundedBoxGeometry(1.0, .44, .76, 3, .16); cab.translate(-.1, .86, 0); for (const g of [shell, cab]) { g.deleteAttribute('uv'); }
  const wheels = [[-.6, .38], [.6, .38], [-.6, -.38], [.6, -.38]].map(([x, z]) => new THREE.CylinderGeometry(.2, .2, .12, 10).rotateX(PI / 2).translate(x, .2, z));
  const carBody = mergeGeometries([shell, cab]), carWheel = mergeGeometries(wheels), glassG = new RoundedBoxGeometry(1.03, .26, .79, 2, .08).translate(-.1, .9, 0);
  const lanes = []; const road = (S, W, k, axis) => { const a = S[k][1] + pave(W, k), b = S[k + 1][0] - pave(W, k), mid = (a + b) / 2; if (W[k] >= 8) { lanes.push({axis, c: mid - .9, dir: 1}, {axis, c: mid + .9, dir: -1}); } else lanes.push({axis, c: mid, dir: R() < .5 ? 1 : -1}); };
  for (let k = OX - 2; k <= OX + 1; k++) road(X.s, X.w, k, 'z'); for (let k = OZ - 2; k <= OZ + 1; k++) road(Z.s, Z.w, k, 'x');
  const NC = 26, cars = inst(carBody, toon({}), NC), tyres = inst(carWheel, toon({color: '#1d1b1c'}), NC), glass = inst(glassG, toon({color: '#4d5560'}), NC); root.add(cars, tyres, glass);
  const drivers = [];
  for (let n = 0; n < NC; n++) { const ln = lanes[n % lanes.length]; drivers.push({ln, t: R() * 160 - 80, v: 5 + R() * 4}); cars.setColorAt(n, col.set(CARS[floor(R() * CARS.length)])); }

  // ---- pigeons over the roofs ----
  const flocks = [0, 1].map(k => ({c: new THREE.Vector3(-8 + k * 18, 9 + k * 3, -10 + k * 6), r: 9 + k * 5, w: (.25 + k * .1) * (k ? -1 : 1), birds: Array.from({length: 7}, (_, i) => ({a: i * .35, dy: (R() - .5) * 1.4, dr: (R() - .5) * 1.6, ph: R() * 6}))}));
  const wing = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.12, 0, 0, .12, .42, 0, 0], 3)); wing.computeVertexNormals();
  const birdBody = new THREE.SphereGeometry(.12, 8, 6).scale(1.8, .9, 1);
  const NB = 14, bodies = inst(birdBody, toon({color: '#77757c'}), NB), wl = inst(wing, toon({color: '#8a8890', side: THREE.DoubleSide}), NB), wr = inst(wing, toon({color: '#8a8890', side: THREE.DoubleSide}), NB); root.add(bodies, wl, wr);

  // ---- a café terrace on our boulevard pavement ----
  { const g = new THREE.Group(); g.position.set(0, GROUND + .16, 0); root.add(g); const wood = toon({color: '#3b302c'}), top = toon({color: '#d9d2c8'}), cane = toon({color: '#b89a6e'});
    const tbl = mergeGeometries([new THREE.CylinderGeometry(.32, .32, .04, 16).translate(0, .72, 0), new THREE.CylinderGeometry(.03, .03, .7, 6).translate(0, .36, 0), new THREE.CylinderGeometry(.2, .22, .03, 12)]);
    const chair = mergeGeometries([new THREE.BoxGeometry(.38, .05, .36).translate(0, .45, 0), new THREE.BoxGeometry(.38, .4, .04).translate(0, .67, -.18), ...[[-.16, -.15], [.16, -.15], [-.16, .15], [.16, .15]].map(([x, z]) => new THREE.CylinderGeometry(.02, .02, .45, 5).translate(x, .22, z))]);
    const seated = mergeGeometries([new THREE.CylinderGeometry(.16, .19, .7, 8).translate(0, .82, 0), new THREE.SphereGeometry(.14, 10, 8).translate(0, 1.32, 0)]);
    let k = 0; for (let x = -3.4; x <= 3.4; x += 1.7) { const z = 5.95, t = new THREE.Mesh(tbl, top); t.position.set(x, 0, z); g.add(t);
      for (const s of [-1, 1]) { const ch = new THREE.Mesh(chair, cane); ch.position.set(x + s * .5, 0, z); ch.rotation.y = s * PI / 2 + PI; ch.rotation.y = -s * PI / 2; g.add(ch);
        if ((k++ % 3) === 0) { const p = new THREE.Mesh(seated, toon({color: CLOTHES[k % CLOTHES.length]})); p.position.set(x + s * .5, 0, z); g.add(p); } } }
    g.traverse(o => { if (o.isMesh) { o.raycast = () => {}; o.castShadow = false; } }); }

  // ---- smoke from a few chimneys on cold days and at night ----
  const puff = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, '#ffffffaa'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const vents = pots.filter(([x, , z]) => Math.hypot(x, z) < 30).sort(() => R() - .5).slice(0, 6), smoke = [];
  for (const [x, y, z] of vents) for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: puff, color: '#d9d6d2', transparent: true, depthWrite: false, opacity: 0})); s.userData = {x, y, z, t: i / 6}; s.raycast = () => {}; root.add(s); smoke.push(s); }

  return (dt, t, sk, calm) => {
    const go = calm ? 0 : dt;
    // people: stroll, sometimes pause to look in a window
    walkers.forEach((w, n) => { if (w.stop > 0) w.stop -= go; else { w.s += w.v * go; if (R() < go * .02) w.stop = 1 + R() * 4; } const [x, z, a] = along(w), bob = w.stop > 0 ? 0 : abs(sin(t * 7 + w.ph)) * .04;
      P.set(x, GROUND + .16 + bob, z); Q.setFromAxisAngle(up, a); S.setScalar(w.h); M.compose(P, Q, S); people.setMatrixAt(n, M); heads.setMatrixAt(n, M); });
    people.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    // cars: along their lane, wrapping round far beyond the fog
    drivers.forEach((d, n) => { d.t += d.v * d.ln.dir * go; if (d.t > 90) d.t -= 180; if (d.t < -90) d.t += 180; const {axis, c, dir} = d.ln;
      P.set(axis === 'x' ? d.t : c, GROUND, axis === 'x' ? c : d.t); Q.setFromAxisAngle(up, axis === 'x' ? (dir > 0 ? 0 : PI) : (dir > 0 ? -PI / 2 : PI / 2)); S.setScalar(1.9); M.compose(P, Q, S); cars.setMatrixAt(n, M); tyres.setMatrixAt(n, M); glass.setMatrixAt(n, M); });
    cars.instanceMatrix.needsUpdate = tyres.instanceMatrix.needsUpdate = glass.instanceMatrix.needsUpdate = true;
    // pigeons: wheel round, wings beating
    let n = 0; for (const f of flocks) for (const b of f.birds) { const a = t * f.w + b.a, r = f.r + b.dr, flap = sin(t * 14 + b.ph) * .9;
      P.set(f.c.x + cos(a) * r, f.c.y + b.dy + sin(t * .7 + b.ph) * .5, f.c.z + sin(a) * r); Q.setFromAxisAngle(up, -a + (f.w > 0 ? 0 : PI)); S.setScalar(1); M.compose(P, Q, S); bodies.setMatrixAt(n, M);
      wl.setMatrixAt(n, M.clone().multiply(new THREE.Matrix4().makeRotationY(PI / 2)).multiply(new THREE.Matrix4().makeRotationZ(flap)));
      wr.setMatrixAt(n, M.clone().multiply(new THREE.Matrix4().makeRotationY(-PI / 2)).multiply(new THREE.Matrix4().makeRotationZ(flap))); n++; }
    bodies.instanceMatrix.needsUpdate = wl.instanceMatrix.needsUpdate = wr.instanceMatrix.needsUpdate = true;
    const show = !(sk.wet > .5 || sk.snow > .5); for (const m of [bodies, wl, wr]) m.visible = show; // pigeons sit out the rain
    // smoke: thicker when it is cold or dark
    const thick = .2 + sk.dark * .35 + sk.snow * .4;
    for (const s of smoke) { const u = s.userData; u.t = (u.t + go * .12) % 1; s.position.set(u.x + u.t * 1.6, u.y + u.t * 3.5, u.z + u.t * .6); s.scale.setScalar(.6 + u.t * 2.6); s.material.opacity = thick * sin(u.t * PI) * .7; }
  };
}
