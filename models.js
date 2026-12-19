// Shapes, materials and the little 3D models for things on the list.
import * as THREE from 'three';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {mergeVertices, mergeGeometries} from './vendor/BufferGeometryUtils.js';

const ramp = new THREE.DataTexture(new Uint8Array([128, 200, 255]), 3, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const RICH = '\n  { float l = dot(diffuseColor.rgb, vec3(.299, .587, .114)); diffuseColor.rgb = clamp(mix(vec3(l), diffuseColor.rgb, 1.22) * .94, 0., 1.); }';
export const toon = o => { const m = new THREE.MeshToonMaterial({gradientMap: ramp, polygonOffset: true, polygonOffsetFactor: .6, polygonOffsetUnits: 1, ...o}); m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + RICH); }; return m; };
// What each surface is made of, so it can be shaded like it: guessed from its colour, or named with o.tex
export const TEX = new Map(), KIND = {plain: 0, wood: 1, fabric: 2, marble: 3, metal: 4, wax: 5, paper: 6, leather: 7, mirror: 8, ceramic: 9, plaster: 10};
function kindOfColor(hex) { if (TEX.has(hex)) return TEX.get(hex); const c = new THREE.Color(hex), h = {}; c.getHSL(h); const d = h.h * 360;
  if (h.l < .22 && h.s < .2) return KIND.metal; if (d >= 30 && d <= 52 && h.s > .14 && h.l > .38 && h.l < .7) return KIND.metal;
  if ((d < 42 || d > 345) && h.s > .08 && h.s < .5 && h.l > .16 && h.l < .5) return KIND.wood;
  if (h.s < .09 && h.l > .45 && h.l < .8) return KIND.plaster; if (h.l >= .8) return KIND.ceramic;
  if (h.s > .1 && h.l > .25 && h.l < .72) return KIND.fabric; return KIND.plain; }
const paint = toon({vertexColors: true});
export const WX = {uSnow: {value: 0}, uWet: {value: 0}};
paint.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, WX);
  // zb: each part of a merged piece sits on its own depth layer, a few steps of the depth buffer apart (well under a
  // millimetre at room distance), so where two parts share a face one always wins cleanly, from every angle, at every distance
  sh.vertexShader = 'attribute float kt; attribute float zb; varying float vKt; varying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKt = kt; vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);').replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z -= zb * 6e-7 * gl_Position.w;');
  sh.fragmentShader = `varying float vKt; varying vec3 vWP; varying vec3 vWN; uniform float uSnow, uWet;
  float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float gr = vn(vWP * 26.) * .55 + vn(vWP * 83.) * .3 + vn(vWP * 5.) * .15;
  vec3 P = vWP; int K = int(vKt + .5); float aa = clamp(1.5 - length(fwidth(P)) * 60., 0., 1.); // fine detail fades out where it would shimmer
  #define FBM(q) (vn(q) * .5 + vn((q) * 2.03) * .25 + vn((q) * 4.07) * .125 + vn((q) * 8.1) * .0625)
  if (K == 1) { // wood: long fibres along the board, darker late-wood streaks, knots now and then
    bool hz = abs(vWN.y) > .7; vec3 q = hz ? vec3(P.x * 2.5, P.y, P.z * 40.) : vec3(P.x * 3., P.y * 40., P.z * 3.); if (hz && abs(vWN.x) < .01) q = vec3(P.x * 40., P.y, P.z * 2.5);
    float g = FBM(q * .35), streak = smoothstep(.35, .8, fract(g * 9.)), fib = vn(q * 3.) * aa;
    diffuseColor.rgb *= .84 + .2 * g - .1 * streak + .06 * fib; }
  else if (K == 2) { // cloth: a woven grid of threads, slubs, a soft nap
    float w = (sin(P.x * 420.) * sin(P.y * 420.) + sin(P.z * 420.) * sin(P.y * 420.)) * aa, slub = FBM(P * vec3(60., 8., 60.));
    diffuseColor.rgb *= .9 + .07 * w + .13 * slub; }
  else if (K == 3) { // marble: soft clouds crossed by thin grey veins
    float v = FBM(P * 2.2), vein = 1. - smoothstep(.0, .045, abs(sin(P.x * 3.1 + P.y * 2.3 + P.z * 1.7 + v * 9.))), vein2 = 1. - smoothstep(.0, .02, abs(sin(P.x * 7. - P.z * 5. + v * 14.)));
    diffuseColor.rgb = mix(diffuseColor.rgb * (.95 + .08 * FBM(P * 9.)), diffuseColor.rgb * .58, vein * .65 + vein2 * .3 * aa); }
  else if (K == 4) { // metal: brushed lines and a bright edge where it turns to the light
    diffuseColor.rgb *= .86 + .2 * vn(vec3(P.x * 3., P.y * 160., P.z * 3.)) * aa + .1 * FBM(P * 6.); diffuseColor.rgb += .12 * pow(max(0., vWN.y), 6.); }
  else if (K == 5) { diffuseColor.rgb *= 1.05 + .05 * FBM(P * 18.); diffuseColor.rgb += vec3(.03, .02, 0.); } // wax
  else if (K == 6) { diffuseColor.rgb *= .94 + .06 * vn(P * 160.) * aa + .05 * FBM(P * 25.); } // paper and card
  else if (K == 7) { float c = vn(P * 110.); diffuseColor.rgb *= .88 + .14 * smoothstep(.25, .75, c) * aa + .1 * FBM(P * 7.); } // leather grain
  else if (K == 8) { float s = sin((P.x - P.y + P.z) * 5.) * .5 + .5, band = smoothstep(.82, .9, fract((P.x + P.y * .6 - P.z) * 1.3)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .88, .9), .18 + .2 * s + .35 * band); } // mirror
  else if (K == 9) { diffuseColor.rgb *= .97 + .06 * FBM(P * 6.) + .04 * pow(max(0., vWN.y), 8.); } // glaze
  else if (K == 10) { diffuseColor.rgb *= .9 + .12 * FBM(P * 7.) + .04 * vn(P * 120.) * aa - .05 * step(.86, vn(P * 60.)) * aa; } // plaster and stone
  else diffuseColor.rgb *= .92 + .13 * gr;` + RICH + `
  if (abs(vWP.x - .12) > 4.86 || abs(vWP.z - .12) > 4.86 || vWP.y < -.36) {
    float up = smoothstep(.45, .8, vWN.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.92, .92, .94), uSnow * up * (.7 + .3 * gr));
    diffuseColor.rgb *= 1. - uWet * (.16 + .1 * up);
  }`);
};
// Outline: a fixed number of pixels everywhere, so it never flickers.
export const ink = new THREE.ShaderMaterial({
  // pushed back in depth so an outline never shows through a neighbouring surface, only round silhouettes
  side: THREE.BackSide, fog: true, polygonOffset: true, polygonOffsetFactor: 2.5, polygonOffsetUnits: 6, uniforms: {...THREE.UniformsLib.fog, res: {value: new THREE.Vector2(1, 1)}, w: {value: 1.5}, col: {value: new THREE.Color('#2f2829')}},
  vertexShader: `#include <common>
  #include <skinning_pars_vertex>
  #include <fog_pars_vertex>
  uniform vec2 res;uniform float w;void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #ifdef USE_INSTANCING
  transformed=(instanceMatrix*vec4(transformed,1.)).xyz;objectNormal=mat3(instanceMatrix)*objectNormal;
  #endif
  vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);mvPosition.xyz*=1.+.02/length(mvPosition.xyz);vec4 p=projectionMatrix*mvPosition;vec3 n=normalMatrix*objectNormal;n/=max(length(n),1e-4);p.xy+=n.xy/max(length(n.xy),.3)*w*2.*p.w/res;gl_Position=p;
  #include <fog_vertex>
  }`,
  fragmentShader: `uniform vec3 col;
  #include <fog_pars_fragment>
  void main(){gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
  #include <fog_fragment>
  }`});
const pencil = new THREE.LineBasicMaterial({color: '#2f2829', transparent: true, opacity: .5});
// lines lie exactly on the faces they trace: nudge them a hair toward the eye so they never shimmer in and out
pencil.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  gl_Position.z -= 4e-5 * gl_Position.w;'); };
const hulls = new WeakMap(), rims = new WeakMap();
function hull(geo) {
  if (!hulls.has(geo)) { let g = geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); g = mergeVertices(g, 1e-3); g.computeVertexNormals(); hulls.set(geo, g.toNonIndexed()); }
  return hulls.get(geo);
}
const rim = geo => { if (!rims.has(geo)) rims.set(geo, new THREE.EdgesGeometry(geo, 50)); return rims.get(geo); };
export function put(parent, geo, color, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, typeof color === 'string' ? paint : color);
  m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); if (o.s) m.scale.set(...o.s);
  m.castShadow = o.cast !== false; m.receiveShadow = true; m.userData.part = {color, o};
  parent.add(m); return m;
}
// Joins all the parts in each group into one shape plus its lines, which keeps phones fast.
const JC = new THREE.Vector3(), JM = new THREE.Matrix4(), JS = new THREE.Matrix4();
export function bake(root) {
  root.updateMatrixWorld(true); const groups = []; root.traverse(o => o.isGroup && groups.push(o));
  for (const g of groups) {
    const parts = [], inv = g.matrixWorld.clone().invert();
    (function walk(n) { for (const c of n.children) if (c.isMesh && c.userData.part) { parts.push(c); walk(c); } })(g);
    if (!parts.length) continue;
    const other = new Map(), solid = [[], []], outs = [], lines = [];
    for (const p of parts) {
      const {color, o} = p.userData.part, M = inv.clone().multiply(p.matrixWorld), k0 = parts.indexOf(p);
      // two parts of one piece that share a face would flicker against each other once merged into a single mesh; each
      // part is grown by its own hair's breadth (well under a millimetre) about its middle, so no two faces stay coplanar
      { const k = parts.indexOf(p), s = 1 + (k % 7) * .0007 + (k % 3) * .0002; if (!p.geometry.boundingBox) p.geometry.computeBoundingBox(); const c = p.geometry.boundingBox.getCenter(JC); M.multiply(JM.makeTranslation(c.x, c.y, c.z)).multiply(JS.makeScale(s, s, s)).multiply(JM.makeTranslation(-c.x, -c.y, -c.z)); }
      if (!o.bare) { if (!o.nohull) outs.push(hull(p.geometry).clone().applyMatrix4(M)); if (!o.nolines) { const e = rim(p.geometry); if (e.attributes.position.count) lines.push(e.clone().applyMatrix4(M)); } }
      if (typeof color !== 'string') { const q = (p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone()).applyMatrix4(M); q.clearGroups(); if (!other.has(color)) other.set(color, []); other.get(color).push(q); continue; }
      const q = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone(); q.deleteAttribute('uv'); q.applyMatrix4(M); q.clearGroups();
      const c = new THREE.Color(color), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
      q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.setAttribute('kt', new THREE.BufferAttribute(new Float32Array(n).fill(o.tex ?? kindOfColor(color.toLowerCase())), 1)); q.setAttribute('zb', new THREE.BufferAttribute(new Float32Array(n).fill(o.zb ?? (k0 * 7) % 16), 1)); solid[p.castShadow ? 1 : 0].push(q);
    }
    parts.forEach(p => p.removeFromParent());
    for (const [m, list] of other) { const k = new THREE.Mesh(mergeGeometries(list), m); k.castShadow = !m.isMeshBasicMaterial; k.receiveShadow = true; g.add(k); }
    solid.forEach((s, i) => { if (s.length) { const k = new THREE.Mesh(mergeGeometries(s), paint); k.castShadow = !!i; k.receiveShadow = true; g.add(k); } });
    if (outs.length) { const k = new THREE.Mesh(mergeGeometries(outs), ink); k.raycast = () => {}; g.add(k); }
    if (lines.length) { const k = new THREE.LineSegments(mergeGeometries(lines), pencil); k.raycast = () => {}; g.add(k); }
  }
  return root;
}
const memo = {}, keep = (k, f) => memo[k] ||= f();
// A padded cut-out: soft rounded edges, optionally curved back like cloth over a body
export const soft = (key, d, b, draw, bend = 0, warp) => keep('f' + key + d + b + bend, () => { const s = new THREE.Shape(); draw(s); let g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b * .9, bevelSegments: 3, curveSegments: 14}); g.translate(0, 0, -d / 2); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); if (bend) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - bend * p.getX(i) ** 2); } if (warp) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, warp(p.getX(i), p.getY(i), p.getZ(i))); } g.computeVertexNormals(); return g; });
export const rbox = (w, h, d, r) => keep('r' + [w, h, d, r], () => new RoundedBoxGeometry(w, h, d, 2, r));
export const box = (w, h, d) => { const s = Math.min(w, h, d); return s >= .1 ? rbox(w, h, d, Math.min(s * .2, .05)) : keep('b' + [w, h, d], () => new THREE.BoxGeometry(w, h, d)); };
export const dot = r => keep('d' + r, () => new THREE.SphereGeometry(r, 9, 6));
// Turned on a lathe: radius,height pairs joined by a smooth curve
export const lathe = (p, n = 22, k = 3) => keep('l' + p + n, () => { const v = []; for (let i = 0; i < p.length; i += 2) v.push(new THREE.Vector2(p[i], p[i + 1])); if (v[v.length - 1].y < v[0].y) v.reverse(); return new THREE.LatheGeometry(new THREE.SplineCurve(v).getPoints((v.length - 1) * k).map(q => new THREE.Vector2(Math.max(.0005, q.x), q.y)), n); });
// A bent rod through points, thinning from r0 to r1
export const rod = (p, r0, r1 = r0, n = 14, loop = false) => keep('o' + p + r0 + r1 + loop, () => { const c = new THREE.CatmullRomCurve3(p.map(a => new THREE.Vector3(...a)), loop), g = new THREE.TubeGeometry(c, n, 1, 5, loop), a = g.attributes.position, q = new THREE.Vector3(), o = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { const u = Math.floor(i / 6) / n; c.getPointAt(Math.min(u, 1), o); q.fromBufferAttribute(a, i).sub(o).multiplyScalar(r0 + (r1 - r0) * u).add(o); a.setXYZ(i, q.x, q.y, q.z); } return g; });
// A flat plate with a drawn outline
export const plate = (key, d, draw) => keep('q' + key + d, () => { const s = new THREE.Shape(); draw(s); const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: false, curveSegments: 7}); g.translate(0, 0, -d / 2); return g; });
export const cyl = (a, b, h, n = 28) => keep('c' + [a, b, h, n], () => new THREE.CylinderGeometry(a, b, h, n));
export const ball = r => keep('s' + r, () => new THREE.SphereGeometry(r, 18, 12));
export const pill = (r, l) => keep('p' + [r, l], () => new THREE.CapsuleGeometry(r, l, 4, 12));
export const ring = (r, t, arc = Math.PI * 2) => keep('t' + [r, t, arc], () => new THREE.TorusGeometry(r, t, 6, 32, arc));
// Cut-out from a list of x,y points
export const cut = (pts, d = .07) => keep('x' + pts + d, () => {
  // corners are rounded off
  const s = new THREE.Shape(), n = pts.length / 2, P = i => [pts[(i + n) % n * 2], pts[(i + n) % n * 2 + 1]], to = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(.4, .05 / l); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
  for (let i = 0; i < n; i++) { const p = P(i), a = to(p, P(i - 1)), b = to(p, P(i + 1)); s[i ? 'lineTo' : 'moveTo'](...a); s.quadraticCurveTo(...p, ...b); }
  const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: false, curveSegments: 5}); g.translate(0, 0, -d / 2); return g;
});

const W = '#d6ccbf', TAN = '#a88f76', BRN = '#6a5049', GRN = '#6f755c', RED = '#813d42', YEL = '#b39c69', INK = '#413839', GLD = '#97825a', PNK = '#ab8482', BLU = '#737c88';
// name: [category, words that call it, how to build it]. Each is about half a unit tall and stands on y = 0.
export const KINDS = {
 lipstick: ['makeup', 'lipstick lip rouge 립스틱 립', (g, c) => { put(g, cyl(.085, .085, .2), INK, 0, .1); put(g, cyl(.07, .07, .09), GLD, 0, .24); put(g, cyl(.04, .058, .16), c, 0, .36); }],
 tube: ['makeup', 'mascara tint gloss balm cream concealer eyeliner sunscreen 마스카라 틴트 립밤 글로스 크림 컨실러 선크림 아이라이너', (g, c) => { put(g, cyl(.06, .075, .14), W, 0, .07); put(g, cyl(.085, .07, .32), c, 0, .29); }],
 bottle: ['makeup', 'foundation lotion toner serum essence primer cleanser shampoo remover 파운데이션 로션 토너 스킨 세럼 에센스 프라이머 클렌저 샴푸', (g, c) => { put(g, box(.24, .32, .18), c, 0, .16); put(g, cyl(.06, .06, .14), W, 0, .38); }],
 compact: ['makeup', 'blush blusher cushion powder eyeshadow shadow palette highlighter bronzer 블러셔 블러쉬 쿠션 파우더 섀도우 아이섀도우 팔레트 하이라이터', (g, c) => { put(g, cyl(.2, .2, .07), W, 0, .035); put(g, cyl(.15, .15, .03), c, 0, .08); const l = put(g, cyl(.2, .2, .05), W, 0, .25, -.18, {r: [1.35, 0, 0]}); put(l, cyl(.15, .15, .02), '#c5d0d3', 0, .03, 0, {bare: 1}); }],
 brush: ['makeup', 'brush puff sponge 브러시 브러쉬 퍼프 스펀지', (g, c) => { put(g, cyl(.028, .02, .28), BRN, 0, .14); put(g, cyl(.05, .035, .07), GLD, 0, .31); put(g, ball(.09), c, 0, .41, 0, {s: [.9, 1.2, .9]}); }],
 perfume: ['makeup', 'perfume mist nail polish 향수 미스트 매니큐어', (g, c) => { put(g, ball(.17), c, 0, .17); put(g, cyl(.05, .05, .07), GLD, 0, .36); put(g, ball(.055), W, 0, .43); }],

 pencil: ['stationery', 'pencil crayon 연필 색연필 샤프 크레파스', (g, c) => { const p = new THREE.Group(); p.rotation.z = -.18; p.position.x = -.03; g.add(p); put(p, cyl(.04, .04, .34, 6), c, 0, .22); put(p, cyl(.041, .005, .09, 6), TAN, 0, .01 + .0); put(p, cyl(.042, .042, .05), PNK, 0, .42); }],
 pen: ['stationery', 'pen marker highlighter brush-pen fineliner 펜 볼펜 형광펜 네임펜 만년필 마커', (g, c) => { put(g, cyl(.045, .045, .26), c, 0, .13); put(g, cyl(.05, .05, .2), INK, 0, .34); put(g, box(.02, .16, .02), GLD, .06, .35); }],
 notebook: ['stationery', 'notebook planner diary sketchbook paper memo binder 노트 공책 플래너 다이어리 스케치북 종이 메모지 바인더', (g, c) => { put(g, box(.34, .44, .08), c, 0, .22); put(g, box(.2, .1, .02), W, .02, .31, .04, {bare: 1}); put(g, box(.03, .445, .085), INK, -.12, .22, .002, {bare: 1}); }],
 eraser: ['stationery', 'eraser glue correction 지우개 풀 수정테이프', (g, c) => { put(g, box(.34, .15, .16), W, 0, .075); put(g, box(.22, .16, .17), c, -.06, .08); }],
 tape: ['stationery', 'tape washi 테이프 마스킹테이프', (g, c) => put(g, ring(.14, .07), c, 0, .21, 0, {s: [1, 1, 1.3]})],
 stickers: ['stationery', 'sticker stickers sticky post-it 스티커 포스트잇', (g, c) => { put(g, box(.36, .42, .03), W, 0, .21); put(g, ball(.06), c, -.08, .3, .02, {s: [1, 1, .3]}); put(g, ball(.06), YEL, .08, .3, .02, {s: [1, 1, .3]}); put(g, ball(.06), BLU, -.08, .13, .02, {s: [1, 1, .3]}); put(g, ball(.06), GRN, .08, .13, .02, {s: [1, 1, .3]}); }],
 ruler: ['stationery', 'ruler scissors 자 가위', (g, c) => { put(g, box(.13, .5, .03), c, 0, .25); for (let i = 0; i < 6; i++) put(g, box(.05, .01, .01), INK, .035, .07 + i * .07, .016, {bare: 1}); }],

 // ---- food: soft, turned and moulded shapes that follow the real thing
 milk: ['food', 'milk juice yogurt 우유 주스 요거트 요구르트 두유', (g, c) => { put(g, rbox(.24, .3, .22, .022), W, 0, .15); put(g, soft('gable', .2, .012, s => { s.moveTo(-.115, 0); s.lineTo(.115, 0); s.lineTo(0, .1); s.lineTo(-.115, 0); }), W, 0, .3); put(g, rbox(.03, .05, .23, .01), W, 0, .415); put(g, rbox(.246, .12, .226, .02), c, 0, .14); put(g, soft('drop', .006, .006, s => { s.moveTo(0, .05); s.bezierCurveTo(.03, .01, .03, -.03, 0, -.03); s.bezierCurveTo(-.03, -.03, -.03, .01, 0, .05); }), W, -.05, .16, .118); for (let i = 0; i < 3; i++) put(g, rod([[.0, .22 - i * .025, .113], [.08 - i * .02, .22 - i * .025, .113]], .005, .005, 2), INK, 0, 0, 0, {bare: 1}); }],
 fruit: ['food', 'apple orange fruit peach pear tangerine grape grapes tomato 사과 귤 오렌지 과일 복숭아 배 포도 토마토', (g, c, n) => {
   if (/grape|포도/i.test(n)) { const P = '#6d5a6e'; for (let r = 0; r < 5; r++) for (let i = 0; i <= 4 - r; i++) for (const z of r < 3 ? [-.04, .04] : [0]) put(g, dot(.052), P, (i - (4 - r) / 2) * .085, .07 + r * .075, z + (r % 2) * .02, {s: [1, 1.08, 1]}); put(g, rod([[0, .42, 0], [.02, .48, 0], [.06, .5, 0]], .01, .008, 6), BRN); put(g, soft('leaf', .004, .007, LEAF), GRN, .07, .48, 0, {r: [0, .3, .4], s: [1.3, 1.3, 1]}); return; }
   const pear = /pear|배/.test(n), orange = /orange|tangerine|귤|오렌지/i.test(n), peach = /peach|복숭아/i.test(n), tom = /tomato|토마토/i.test(n);
   const col = orange ? '#b98a62' : peach ? '#c19a8c' : pear ? '#b6a575' : tom ? '#99453c' : RED;
   put(g, lathe(pear ? [.01, 0, .12, .005, .18, .08, .17, .18, .1, .27, .07, .35, .045, .41, .005, .42] : orange || tom ? [.01, .01, .13, 0, .2, .07, .215, .17, .185, .28, .1, .32, .02, .31] : [.01, .02, .09, 0, .17, .05, .2, .16, .185, .27, .11, .33, .03, .3, .002, .28], 24, 4), col);
   if (tom) { for (let i = 0; i < 5; i++) put(g, soft('leaf', .004, .007, LEAF), GRN, Math.cos(i * 1.26) * .03, .315, Math.sin(i * 1.26) * .03, {r: [0, -i * 1.26, -.35], s: [.8, .8, 1]}); return; }
   if (peach) put(g, rod([[0, .3, .02], [.04, .22, .16], [.05, .1, .17]], .006, .004, 10), '#9c7a6f', 0, 0, 0, {bare: 1});
   if (orange) for (let i = 0; i < 14; i++) { const a = i * 2.4, h = .06 + (i % 5) * .045; put(g, dot(.006), '#9c7350', Math.cos(a) * .19, h, Math.sin(a) * .19, {bare: 1}); }
   const top = pear ? .42 : orange ? .32 : .3; put(g, rod([[0, top - .02, 0], [.006, top + .04, 0], [.025, top + .08, 0]], .011, .008, 6), BRN); if (!orange) put(g, soft('leaf', .004, .007, LEAF), GRN, .025, top + .055, 0, {r: [0, .5, .35]}); else put(g, soft('leaf', .004, .007, LEAF), GRN, .01, top + .01, .02, {r: [-.3, .5, .1], s: [.8, .8, 1]});
 }],
 banana: ['food', 'banana bananas 바나나', g => { for (let i = 0; i < 3; i++) { const z = (i - 1) * .085, y = .045 + Math.abs(i - 1) * .005; put(g, rod([[-.2, y + .14, z * .4], [-.12, y + .03, z * .9], [0, y, z], [.12, y + .04, z * .95], [.21, y + .16, z * .7]], .046, .03, 18), YEL); put(g, dot(.026), BRN, .21, y + .16, z * .7); put(g, dot(.04), YEL, -.2, y + .14, z * .4); } put(g, rod([[-.2, .19, 0], [-.24, .24, 0], [-.25, .3, 0]], .028, .02, 6), '#8d8463'); }],
 berry: ['food', 'strawberry strawberries berry blueberry 딸기 블루베리', g => berry(g, 1)],
 bread: ['food', 'bread toast bagel sandwich croissant baguette 빵 식빵 베이글 샌드위치 크루아상 바게트', (g, c, n) => {
   const crust = '#a6815d', crumb = '#dccdb2';
   if (/croissant|크루아상/i.test(n)) { for (let i = 0; i < 7; i++) { const u = i / 6 - .5, a = u * 2.4, k = 1 - Math.abs(u) * 1.2; put(g, dot(.1), i % 2 ? crust : '#b38c66', Math.sin(a) * .19, .08 * k + .02, -Math.cos(a) * .19 + .12, {s: [.55 + k * .3, .7 * k + .25, 1], r: [0, a, 0]}); } return; }
   if (/bagel|베이글/i.test(n)) { put(g, ring(.115, .065), crust, 0, .07, 0, {r: [Math.PI / 2, 0, 0], s: [1, 1, .8]}); for (let i = 0; i < 18; i++) { const a = i * 2.4; put(g, dot(.008), crumb, Math.cos(a) * (.1 + (i % 3) * .02), .125, Math.sin(a) * (.1 + (i % 3) * .02), {bare: 1, s: [1, .4, 1.6]}); } return; }
   if (/toast|식빵|sandwich|샌드위치/i.test(n)) { const sl = (k, d) => soft('toast' + k, d, .02, s => { s.moveTo(-.15 * k, 0); s.lineTo(.15 * k, 0); s.lineTo(.15 * k, .25 * k); s.bezierCurveTo(.23 * k, .27 * k, .22 * k, .4 * k, .11 * k, .41 * k); s.lineTo(-.11 * k, .41 * k); s.bezierCurveTo(-.22 * k, .4 * k, -.23 * k, .27 * k, -.15 * k, .25 * k); s.lineTo(-.15 * k, 0); }); for (const z of [-.05, .03]) { put(g, sl(1, .04), crust, 0, .01, z); put(g, sl(.86, .042), crumb, 0, .035, z + .008, {bare: 1}); } return; }
   const long = /baguette|바게트/i.test(n), L = long ? .3 : .2;
   put(g, soft('loaf' + long, long ? .09 : .14, long ? .045 : .05, s => { s.moveTo(-L, 0); s.lineTo(L, 0); s.bezierCurveTo(L + .045, 0, L + .04, .12, L - .03, .17); s.bezierCurveTo(L * .5, .23, -L * .5, .23, -L + .03, .17); s.bezierCurveTo(-L - .04, .12, -L - .045, 0, -L, 0); }), crust, 0, .02, 0, {s: long ? [1, .62, 1] : [1, 1, 1]});
   for (let i = 0; i < (long ? 5 : 3); i++) { const x = (i - (long ? 2 : 1)) * (long ? .11 : .1); put(g, rod([[x - .035, long ? .135 : .215, -.06], [x, long ? .145 : .232, 0], [x + .035, long ? .135 : .215, .06]], .014, .01, 8), crumb, 0, 0, 0, {bare: 1}); }
 }],
 egg: ['food', 'egg eggs 계란 달걀', g => { const e = lathe([.001, 0, .06, .008, .1, .07, .105, .14, .08, .21, .04, .25, .001, .256], 20, 4); put(g, e, W, -.08, 0, 0); put(g, e, '#d2bda2', .09, 0, .06, {r: [0, 0, -.1]}); put(g, e, W, .02, 0, -.09, {r: [.05, 0, .06], s: [.95, .95, .95]}); put(g, cyl(.24, .22, .03, 28), '#9c938a', 0, -.01, 0); }],
 drink: ['food', 'water coke soda cola sprite cider beverage 물 생수 콜라 사이다 음료 음료수 탄산수', (g, c, n) => { const water = /water|물|생수/i.test(n), cola = /coke|cola|콜라/i.test(n); put(g, lathe([.001, 0, .1, 0, .11, .02, .11, .24, .1, .29, .055, .35, .043, .4, .044, .42], 24, 4), water ? '#adb7ba' : cola ? '#4a3a3a' : '#9eab98'); put(g, cyl(.112, .112, .1, 24), cola ? '#813d42' : c, 0, .15); put(g, cyl(.047, .047, .045, 18), cola ? '#813d42' : W, 0, .44); for (const y of [.12, .18]) put(g, cyl(.113, .113, .006, 24), W, 0, y, 0, {bare: 1}); }],
 cup: ['food', 'coffee latte tea boba ramen ramyeon noodle noodles pasta soup 커피 라떼 차 밀크티 버블티 라면 컵라면 국수 파스타 국', (g, c, n) => {
   if (/ramen|ramyeon|noodle|라면|국수|soup|국|pasta|파스타/i.test(n)) { put(g, lathe([.001, 0, .11, 0, .145, .26, .15, .27], 26, 3), W); put(g, lathe([.122, .06, .136, .17], 26, 2), c); put(g, ring(.15, .01), W, 0, .27, 0, {r: [Math.PI / 2, 0, 0]}); const lid = new THREE.Group(); lid.position.set(-.13, .275, 0); lid.rotation.z = .55; g.add(lid); put(lid, cyl(.15, .15, .008, 28), '#d8cfc4', .13, 0, 0); put(lid, soft('tab', .006, .006, s => { s.moveTo(0, -.03); s.lineTo(.05, -.02); s.quadraticCurveTo(.08, 0, .05, .02); s.lineTo(0, .03); }), '#d8cfc4', .28, 0, 0, {r: [Math.PI / 2, 0, 0]}); put(g, lathe([.001, .25, .1, .25, .12, .262, .001, .27], 20, 2), '#c9a875', 0, 0, 0, {bare: 1}); return; }
   if (/boba|버블|bubble|milk ?tea|밀크티/i.test(n)) { put(g, lathe([.001, 0, .085, 0, .115, .32], 24, 2), '#c3a88e'); put(g, lathe([.115, .32, .12, .33, .1, .38, .001, .4], 24, 3), W); for (let i = 0; i < 9; i++) put(g, dot(.022), '#3f3535', Math.cos(i * 2.4) * .083, .025 + (i % 3) * .01, Math.sin(i * 2.4) * .083, {bare: 1}); put(g, rod([[.02, .3, 0], [.035, .5, 0]], .016, .016, 2), c); return; }
   put(g, lathe([.001, 0, .095, 0, .13, .3], 24, 2), W); put(g, lathe([.108, .09, .124, .2], 24, 2), '#8f7360'); put(g, lathe([.128, .29, .142, .3, .14, .33, .112, .345, .001, .352], 24, 3), W); put(g, cyl(.012, .012, .008), INK, .07, .345, 0, {bare: 1});
 }],
 cake: ['food', 'cake dessert pie 케이크 디저트 파이', (g, c) => { put(g, lathe([.001, 0, .2, 0, .205, .16], 32, 2), '#c2a07c'); put(g, lathe([.21, .12, .214, .19, .2, .21, .001, .218], 32, 3), W); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, l = .03 + (i * 7 % 5) * .012; put(g, pill(.016, l), W, Math.cos(a) * .21, .19 - l / 2, Math.sin(a) * .21); put(g, dot(.024), c, Math.cos(a) * .17, .225, Math.sin(a) * .17, {s: [1, .7, 1]}); } const b = new THREE.Group(); b.position.y = .2; b.scale.setScalar(.45); g.add(b); berry(b, 0); put(g, cyl(.26, .25, .016, 32), '#9c938a', 0, 0); }],
 snack: ['food', 'chips snack cookie cookies chocolate candy jelly popcorn 과자 쿠키 초콜릿 초코 사탕 젤리 감자칩 간식 팝콘 비스킷 biscuit', (g, c, n) => {
   if (/cookie|쿠키|biscuit|비스킷/i.test(n)) { const ck = lathe([.001, 0, .12, 0, .13, .016, .12, .034, .001, .04], 24, 3); for (let i = 0; i < 3; i++) { put(g, ck, '#b08a63', i * .015 - .015, i * .042, 0, {r: [0, 0, (i - 1) * .06]}); for (let k = 0; k < 6; k++) put(g, dot(.017), '#4f3c34', Math.cos(k * 1.9 + i) * .07, i * .042 + .038, Math.sin(k * 1.9 + i) * .07, {s: [1, .5, 1], bare: 1}); } return; }
   if (/chocolate|초콜릿|초코/i.test(n)) { put(g, rbox(.24, .42, .04, .012), '#4f3c34', 0, .21, 0); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) put(g, rbox(.1, .085, .025, .01), '#5d4840', (i - .5) * .11, .33 + j * .095, .028); put(g, rbox(.26, .26, .05, .012), c, 0, .13, .002); put(g, soft('foil', .052, .004, s => { s.moveTo(-.13, 0); for (let i = 0; i < 6; i++) s.lineTo(-.13 + (i + .5) * .0433, .025 + (i % 2) * .02); s.lineTo(.13, .01); s.lineTo(.13, -.02); s.lineTo(-.13, -.02); }), '#c9c2ba', 0, .27, .002); put(g, rbox(.14, .07, .004, .01), W, 0, .13, .028); return; }
   if (/candy|사탕|jelly|젤리/i.test(n)) { for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.position.set((i - 1) * .14, .06 + (i === 1) * .1, (i === 1) * -.03); p.rotation.set(0, i * .7, (i - 1) * .3); g.add(p); const k = [c, YEL, PNK][i]; put(p, dot(.055), k, 0, 0, 0, {s: [1.15, .9, .9]}); for (const s of [-1, 1]) put(p, lathe([.005, 0, .02, .01, .045, .05, .04, .055], 12, 2), k, s * .055, 0, 0, {r: [0, 0, -s * Math.PI / 2]}); } return; }
   put(g, soft('chips', .03, .055, s => rr(s, .3, .32, .06, 0, .21)), c); for (const y of [.05, .37]) { put(g, rbox(.33, .045, .05, .012), c, 0, y); for (let i = 0; i < 10; i++) put(g, rod([[-.15 + i * .033, y - .02, .026], [-.15 + i * .033, y + .02, .026]], .003, .003, 2), INK, 0, 0, 0, {bare: 1}); }
   put(g, soft('lab', .006, .01, s => s.absellipse(0, 0, .09, .065, 0, Math.PI * 2)), W, 0, .21, .082); for (let i = 0; i < 4; i++) put(g, dot(.02), YEL, -.035 + (i % 2) * .05, .19 + (i >> 1) * .04, .09, {s: [1.2, .8, .3], bare: 1});
 }],
 icecream: ['food', 'icecream gelato cream 아이스크림', (g, c) => { const r = y => .006 + y / .27 * .1; put(g, lathe([.004, 0, .03, .05, .1, .25, .108, .27], 20, 2), '#b9926a'); for (let k = 0; k < 8; k++) for (const d of [1, -1]) { const pts = []; for (let i = 0; i <= 6; i++) { const y = .03 + i * .037, a = k * Math.PI / 4 + d * y * 9; pts.push([Math.cos(a) * r(y) * 1.03, y, Math.sin(a) * r(y) * 1.03]); } put(g, rod(pts, .003, .003, 12), '#8f6c4f', 0, 0, 0, {bare: 1}); } const sc = (y, k, col) => { put(g, dot(.115 * k), col, 0, y, 0, {s: [1, .88, 1]}); for (let i = 0; i < 8; i++) put(g, dot(.04 * k), col, Math.cos(i * .785) * .1 * k, y - .055 * k, Math.sin(i * .785) * .1 * k, {s: [1.2, .8, 1.2]}); }; sc(.32, 1, c); sc(.44, .8, W); put(g, pill(.014, .05), c, .08, .24, .06); }],
 carrot: ['food', 'carrot vegetable vegetables lettuce cabbage salad kimchi onion potato 당근 야채 채소 상추 양배추 배추 샐러드 김치 양파 감자', (g, c, n) => {
   if (/onion|양파/i.test(n)) { put(g, lathe([.001, 0, .08, .015, .15, .09, .145, .19, .07, .27, .025, .33, .012, .37], 24, 4), '#b09378'); for (let i = 0; i < 6; i++) { const a = i * 1.05, P = []; for (let k = 0; k <= 6; k++) { const y = .02 + k * .045, rr2 = [.08, .13, .15, .145, .11, .06, .025][k] + .003; P.push([Math.cos(a) * rr2, y, Math.sin(a) * rr2]); } put(g, rod(P, .003, .002, 12), '#8f7660', 0, 0, 0, {bare: 1}); } return; }
   if (/potato|감자/i.test(n)) { for (const [x, z, k, r] of [[-.08, 0, 1, 0], [.1, .05, .85, .8]]) { put(g, dot(.14 * k), '#a6855f', x, .1 * k, z, {s: [1.25, .78, 1], r: [0, r, .1]}); for (let i = 0; i < 4; i++) put(g, dot(.01), '#6d5a45', x + Math.cos(i * 2) * .12 * k, .12 * k, z + Math.sin(i * 2) * .1 * k, {bare: 1}); } return; }
   if (/lettuce|cabbage|salad|kimchi|상추|배추|샐러드|김치|야채|채소|vegetable/i.test(n)) { put(g, lathe([.001, 0, .12, .03, .18, .13, .17, .24, .09, .31, .001, .32], 24, 4), '#9aa07c'); for (let i = 0; i < 7; i++) { const p = new THREE.Group(); p.rotation.y = i * .9; g.add(p); put(p, soft('cab', .01, .012, s => { s.moveTo(-.1, 0); s.bezierCurveTo(-.16, .14, -.1, .3, 0, .3); s.bezierCurveTo(.1, .3, .16, .14, .1, 0); }, .9), i % 2 ? '#7f8a62' : '#8b9670', 0, .0, .15, {r: [-.18, 0, 0]}); put(p, rod([[0, .02, .17], [0, .15, .175], [0, .26, .16]], .007, .003, 6), '#c9c8a9', 0, 0, 0, {bare: 1}); } return; }
   const carrot = (x, z, rz) => { const p = new THREE.Group(); p.position.set(x, .02, z); p.rotation.set(0, 0, rz); g.add(p); put(p, lathe([.001, 0, .022, .03, .05, .18, .068, .32, .062, .35, .001, .36], 18, 3), '#ad7457'); for (const y of [.09, .16, .23]) put(p, rod([[-.05, y, .03], [0, y + .005, .06], [.05, y, .03]], .003, .003, 6), '#8a5a44', 0, 0, 0, {bare: 1}); for (let i = 0; i < 4; i++) { const a = (i - 1.5) * .35; put(p, rod([[0, .35, 0], [Math.sin(a) * .04, .44, 0], [Math.sin(a) * .1, .52, 0]], .008, .005, 8), GRN); put(p, dot(.035), GRN, Math.sin(a) * .1, .53, 0, {s: [1, 1.4, .4]}); } }; carrot(-.06, 0, .12); carrot(.07, .05, -.16);
 }],
 cheese: ['food', 'cheese butter tofu 치즈 버터 두부', (g, c, n) => {
   if (/tofu|두부/i.test(n)) { put(g, rbox(.34, .05, .26, .02), '#9c938a', 0, .025); put(g, rbox(.28, .14, .2, .035), W, 0, .11); return; }
   if (/butter|버터/i.test(n)) { put(g, rbox(.3, .12, .16, .03), '#d1bd88', 0, .07); put(g, rbox(.32, .125, .17, .012), '#c9c2ba', .07, .068, 0); put(g, rbox(.16, .05, .004, .01), YEL, .07, .07, .086); return; }
   put(g, soft('wedge', .14, .025, s => { s.moveTo(-.2, -.12); s.lineTo(.22, -.12); s.quadraticCurveTo(.23, -.06, .18, -.04); s.lineTo(-.18, .16); s.quadraticCurveTo(-.22, .16, -.21, .1); s.lineTo(-.2, -.12); }), '#c9ad6e', 0, .095, 0, {r: [-Math.PI / 2, 0, 0]});
   for (const [x, y, r] of [[-.1, .1, .025], [.06, .06, .02], [.14, .12, .015], [-.02, .15, .014]]) put(g, dot(r), '#a08648', x, y, .147, {s: [1, 1, .25], bare: 1}); for (const [x, z, r] of [[-.12, -.02, .03], [-.05, .06, .02], [.08, -.06, .022]]) put(g, dot(r), '#a08648', x, .196, z, {s: [1, .25, 1], bare: 1});
 }],
 meat: ['food', 'meat beef pork chicken steak ham fish salmon tuna bacon 고기 소고기 돼지고기 삼겹살 닭고기 닭 치킨 햄 생선 연어 참치 베이컨', (g, c, n) => {
   if (/fish|생선|tuna|참치|고등어/i.test(n)) { put(g, soft('fish', .07, .035, s => { s.moveTo(.21, .1); s.bezierCurveTo(.16, .19, -.04, .2, -.14, .11); s.lineTo(-.25, .19); s.quadraticCurveTo(-.21, .1, -.25, .01); s.lineTo(-.14, .09); s.bezierCurveTo(-.04, 0, .16, .01, .21, .1); }), '#8d939a', 0, .01, 0); put(g, dot(.016), INK, .15, .115, .07, {bare: 1}); put(g, rod([[.1, .16, .065], [.08, .1, .07], [.1, .05, .065]], .005, .004, 8), INK, 0, 0, 0, {bare: 1}); for (let i = 0; i < 4; i++) put(g, rod([[-.08 + i * .045, .15, .068], [-.06 + i * .045, .1, .072], [-.08 + i * .045, .05, .068]], .003, .002, 6), '#b4b8bc', 0, 0, 0, {bare: 1}); put(g, rbox(.5, .03, .22, .012), '#9c938a', 0, -.005); return; }
   if (/salmon|연어/i.test(n)) { put(g, soft('fillet', .08, .03, s => { s.moveTo(-.22, 0); s.bezierCurveTo(-.2, .12, .1, .14, .22, .06); s.quadraticCurveTo(.25, .0, .2, -.02); s.lineTo(-.22, 0); }), '#c08670', 0, .02, 0); for (let i = 0; i < 6; i++) put(g, rod([[-.16 + i * .065, .02, .07], [-.15 + i * .065, .07, .085], [-.13 + i * .065, .11, .07]], .005, .004, 6), '#e0c4b6', 0, 0, 0, {bare: 1}); return; }
   if (/chicken|닭|치킨/i.test(n)) { for (const [x, r] of [[-.06, .3], [.08, -.5]]) { const p = new THREE.Group(); p.position.set(x, .07, 0); p.rotation.y = r; g.add(p); put(p, dot(.1), '#a87850', -.06, 0, 0, {s: [1.3, .85, .9]}); put(p, cyl(.022, .025, .16, 10), W, .1, 0, 0, {r: [0, 0, Math.PI / 2]}); for (const z of [-.02, .02]) put(p, dot(.026), W, .18, 0, z); } return; }
   if (/bacon|베이컨|삼겹살|ham|햄/i.test(n)) { for (let i = 0; i < 3; i++) { const P = []; for (let k = 0; k <= 8; k++) P.push([-.22 + k * .055, .02 + Math.sin(k * 1.4 + i) * .015 + i * .03, (i - 1) * .07]); put(g, rod(P, .028, .028, 24), '#b07c76', 0, 0, 0, {s: [1, .5, 1.6]}); put(g, rod(P, .012, .012, 24), '#dcc8bd', 0, .006, .02, {bare: 1, s: [1, .5, 1]}); } return; }
   const blob = s => { s.moveTo(-.18, -.05); s.bezierCurveTo(-.22, .1, -.05, .15, .06, .11); s.bezierCurveTo(.18, .15, .24, .02, .17, -.08); s.bezierCurveTo(.1, -.15, -.12, -.16, -.18, -.05); };
   put(g, rbox(.5, .03, .4, .012), W, 0, .015); put(g, soft('steakfat', .05, .025, blob), '#dcc6bb', 0, .065, 0, {r: [-Math.PI / 2, 0, 0], s: [1.05, 1.05, 1]}); put(g, soft('steak', .056, .025, blob), '#884345', 0, .07, 0, {r: [-Math.PI / 2, 0, 0], s: [.9, .9, 1]}); for (let i = 0; i < 4; i++) put(g, rod([[-.1 + i * .05, .126, .07], [-.06 + i * .05, .127, 0], [-.1 + i * .06, .126, -.07]], .004, .003, 8), '#c9a6a2', 0, 0, 0, {bare: 1});
 }],
 rice: ['food', 'rice flour sugar salt cereal 쌀 밥 밀가루 설탕 소금 시리얼', (g, c, n) => {
   if (/cereal|시리얼/i.test(n)) { put(g, rbox(.3, .44, .12, .02), c, 0, .22); put(g, rbox(.22, .2, .004, .01), W, 0, .24, .062); put(g, lathe([.001, 0, .07, .0, .08, .04], 16, 2), YEL, 0, .2, .065, {r: [Math.PI / 2, 0, 0]}); return; }
   put(g, soft('sack', .12, .05, s => { s.moveTo(-.16, 0); s.lineTo(.16, 0); s.quadraticCurveTo(.2, 0, .2, .05); s.bezierCurveTo(.21, .2, .17, .3, .07, .36); s.lineTo(.1, .44); s.lineTo(-.1, .44); s.lineTo(-.07, .36); s.bezierCurveTo(-.17, .3, -.21, .2, -.2, .05); s.quadraticCurveTo(-.2, 0, -.16, 0); }), '#d1c7ba', 0, .01, 0); put(g, ring(.075, .012), BRN, 0, .37, 0, {r: [Math.PI / 2, 0, 0], s: [1, .75, 1]}); put(g, soft('slab', .008, .01, s => rr(s, .2, .14, .03, 0, 0)), c, 0, .18, .105); for (let i = 0; i < 2; i++) put(g, rod([[-.06, .19 - i * .03, .118], [.06, .19 - i * .03, .118]], .005, .005, 2), W, 0, 0, 0, {bare: 1});
 }],

 // ---- clothes: cut like real garments, softly padded, gently draped
 shirt: ['clothes', 'shirt t-shirt tshirt tee top blouse hoodie sweater cardigan knit sweatshirt 티 티셔츠 셔츠 블라우스 후드 후드티 니트 맨투맨 가디건 상의 옷', (g, c, n) => {
   const tee = /tee|t-shirt|tshirt|티셔츠|^티$/i.test(n), knit = /knit|니트|sweater|sweat|맨투맨|hoodie|후드|cardigan|가디건/i.test(n), blouse = !tee && !knit;
   const [ox, oy, ix, iy] = tee ? [.31, .33, .25, .29] : [.335, .21, .265, .19];
   put(g, soft('shirt' + tee + knit, .028, .028, s => { s.moveTo(-.075, .47); s.quadraticCurveTo(0, tee || knit ? .425 : .39, .075, .47); s.bezierCurveTo(.13, .47, .18, .462, .222, .43); s.lineTo(ox, oy); s.quadraticCurveTo((ox + ix) / 2 + .012, (oy + iy) / 2 - .02, ix, iy); s.bezierCurveTo(.235, .27, .205, .33, .182, .35); s.bezierCurveTo(.165, .24, .19, .1, .2, .02); s.bezierCurveTo(.1, -.025, -.1, -.025, -.2, .02); s.bezierCurveTo(-.19, .1, -.165, .24, -.182, .35); s.bezierCurveTo(-.205, .33, -.235, .27, -ix, iy); s.quadraticCurveTo(-(ox + ix) / 2 - .012, (oy + iy) / 2 - .02, -ox, oy); s.lineTo(-.222, .43); s.bezierCurveTo(-.18, .462, -.13, .47, -.075, .47); }, .25), c);
   if (blouse) { for (const s of [-1, 1]) put(g, soft('col' + s, .006, .01, q => { q.moveTo(0, .43); q.quadraticCurveTo(s * .07, .48, s * .125, .465); q.quadraticCurveTo(s * .125, .385, s * .025, .37); q.quadraticCurveTo(s * .008, .4, 0, .43); }), lt(c), 0, 0, .05); for (let i = 0; i < 4; i++) put(g, dot(.011), lt(c), 0, .32 - i * .085, .058); put(g, rod([[0, .37, .056], [0, .02, .057]], .004, .004, 2), dk(c), 0, 0, 0, {bare: 1}); }
   else { put(g, rod([[-.075, .47, .05], [-.04, .435, .056], [0, tee ? .427 : .427, .058], [.04, .435, .056], [.075, .47, .05]], .012, .012, 12), dk(c)); if (knit) { put(g, rod([[-.2, .03, .045], [-.1, -.005, .055], [0, -.012, .056], [.1, -.005, .055], [.2, .03, .045]], .018, .018, 14), dk(c)); for (const s of [-1, 1]) put(g, rod([[s * (ox - .01), oy + .03, .03], [s * (ix + .005), iy + .03, .035]], .016, .016, 4), dk(c)); for (let i = 0; i < 9; i++) put(g, rod([[-.12 + i * .03, .38, .056], [-.12 + i * .03, .05, .057]], .002, .002, 2), dk(c), 0, 0, 0, {bare: 1}); } }
   for (const s of [-1, 1]) put(g, rod([[s * .13, .32, .05], [s * .135, .2, .053], [s * .115, .06, .05]], .004, .003, 8), dk(c), 0, 0, 0, {bare: 1});
 }],
 coat: ['clothes', 'coat jacket padding blazer trench 코트 자켓 재킷 패딩 블레이저 트렌치', (g, c, n) => {
   put(g, soft('coat', .034, .03, s => { s.moveTo(-.08, .5); s.quadraticCurveTo(0, .45, .08, .5); s.bezierCurveTo(.15, .5, .2, .49, .245, .455); s.bezierCurveTo(.3, .3, .34, .12, .36, 0); s.quadraticCurveTo(.33, -.035, .285, -.02); s.bezierCurveTo(.26, .1, .23, .25, .205, .32); s.bezierCurveTo(.2, .15, .225, -.05, .235, -.2); s.bezierCurveTo(.12, -.235, -.12, -.235, -.235, -.2); s.bezierCurveTo(-.225, -.05, -.2, .15, -.205, .32); s.bezierCurveTo(-.23, .25, -.26, .1, -.285, -.02); s.quadraticCurveTo(-.33, -.035, -.36, 0); s.bezierCurveTo(-.34, .12, -.3, .3, -.245, .455); s.bezierCurveTo(-.2, .49, -.15, .5, -.08, .5); }, .22), c);
   for (const s of [-1, 1]) { put(g, soft('lap' + s, .006, .006, q => { q.moveTo(s * .075, .495); q.lineTo(s * .135, .41); q.lineTo(s * .1, .38); q.lineTo(s * .125, .33); q.quadraticCurveTo(s * .06, .25, s * .012, .17); q.quadraticCurveTo(s * .02, .35, s * .035, .455); q.lineTo(s * .075, .495); }), dk(c), 0, 0, .058); for (const y of [.1, -.03]) put(g, dot(.014), BRN, s * .05, y, .064); put(g, rod([[s * .2, -.02, .052], [s * .14, -.035, .058], [s * .08, -.02, .057]], .005, .005, 8), dk(c), 0, 0, 0, {bare: 1}); put(g, rod([[s * (.33), .02, .03], [s * .29, 0, .035]], .016, .016, 4), dk(c)); }
   put(g, rod([[0, .17, .062], [0, -.21, .062]], .003, .003, 2), dk(c), 0, 0, 0, {bare: 1}); if (/trench|트렌치/i.test(n)) { put(g, rod([[-.21, .2, .05], [-.1, .19, .062], [.1, .19, .062], [.21, .2, .05]], .014, .014, 12), dk(c)); put(g, rbox(.04, .04, .01, .006), GLD, .06, .19, .072); }
 }],
 pants: ['clothes', 'pants jeans shorts trousers leggings slacks 바지 청바지 반바지 슬랙스 레깅스', (g, c, n) => {
   const sh = /shorts|반바지/i.test(n), jean = /jean|denim|청/i.test(n), lo = sh ? .13 : -.12, cr = sh ? .26 : .22;
   put(g, soft('pants' + sh, .03, .026, s => { s.moveTo(-.17, .45); s.lineTo(.17, .45); s.bezierCurveTo(.19, .35, .195, sh ? .2 : .12, .175, lo); s.quadraticCurveTo(.11, lo - .018, .035, lo); s.bezierCurveTo(.03, sh ? .2 : .05, .02, cr - .06, 0, cr); s.bezierCurveTo(-.02, cr - .06, -.03, sh ? .2 : .05, -.035, lo); s.quadraticCurveTo(-.11, lo - .018, -.175, lo); s.bezierCurveTo(-.195, sh ? .2 : .12, -.19, .35, -.17, .45); }, .18), c);
   const st = jean ? '#a8916a' : dk(c); put(g, rod([[-.172, .415, .052], [0, .412, .057], [.172, .415, .052]], .004, .004, 8), st, 0, 0, 0, {bare: 1}); put(g, dot(.013), GLD, 0, .43, .058); for (const x of [-.13, -.06, .06, .13]) put(g, rbox(.016, .05, .012, .005), c, x, .43, .056);
   put(g, rod([[.0, .41, .057], [.03, .33, .057], [.004, .28, .057]], .004, .004, 8), st, 0, 0, 0, {bare: 1}); for (const s of [-1, 1]) { put(g, rod([[s * .17, .37, .05], [s * .11, .36, .056], [s * .085, .41, .055]], .004, .004, 8), st, 0, 0, 0, {bare: 1}); if (!sh) put(g, rod([[s * .1, .2, .055], [s * .105, .05, .054], [s * .105, -.1, .053]], .003, .002, 6), dk(c), 0, 0, 0, {bare: 1}); if (jean && !sh) put(g, rod([[s * .175, lo + .04, .045], [s * .105, lo + .03, .055], [s * .035, lo + .04, .05]], .013, .013, 8), dk(c)); }
 }],
 dress: ['clothes', 'dress skirt 원피스 치마 스커트 드레스', (g, c, n) => {
   const sk = /skirt|치마|스커트/i.test(n), lace = /lace|레이스/i.test(n);
   const hem = (s, w, y) => { const N = 8; for (let i = 0; i < N; i++) { const a = w - i * 2 * w / N, b = a - 2 * w / N; s.quadraticCurveTo((a + b) / 2, y - (i % 2 ? .035 : -.005), b, y); } };
   if (sk) { put(g, soft('skirt', .03, .025, s => { s.moveTo(-.13, .42); s.lineTo(.13, .42); s.bezierCurveTo(.18, .3, .25, .1, .29, -.08); hem(s, .29, -.08); s.bezierCurveTo(-.25, .1, -.18, .3, -.13, .42); }, .5), c); put(g, rod([[-.13, .405, .05], [0, .4, .055], [.13, .405, .05]], .016, .016, 10), dk(c)); }
   else { put(g, soft('dress', .03, .025, s => { s.moveTo(-.1, .5); s.lineTo(-.07, .5); s.quadraticCurveTo(0, .37, .07, .5); s.lineTo(.1, .5); s.bezierCurveTo(.13, .42, .12, .3, .095, .24); s.bezierCurveTo(.16, .12, .24, 0, .28, -.12); hem(s, .28, -.12); s.bezierCurveTo(-.24, 0, -.16, .12, -.095, .24); s.bezierCurveTo(-.12, .3, -.13, .42, -.1, .5); }, .5), c); put(g, rod([[-.07, .5, .045], [-.035, .45, .053], [0, .437, .055], [.035, .45, .053], [.07, .5, .045]], .007, .007, 10), lt(c)); put(g, rod([[-.1, .245, .048], [0, .238, .056], [.1, .245, .048]], .014, .014, 10), dk(c)); for (const s of [-1, 1]) { put(g, rod([[0, .24, .06], [s * .05, .275, .062], [s * .07, .245, .062], [s * .035, .228, .06], [0, .24, .06]], .008, .008, 12), dk(c)); put(g, rod([[s * .01, .235, .06], [s * .04, .17, .062], [s * .055, .12, .06]], .007, .005, 8), dk(c)); } }
   const top = sk ? .4 : .23, w = sk ? .27 : .26, bot = sk ? -.07 : -.11; for (let i = 0; i < 5; i++) { const u = (i - 2) / 2; put(g, rod([[u * .06, top, .055], [u * .13, (top + bot) / 2, .056 - u * u * .03], [u * w * .85, bot + .02, .05 - u * u * .1]], .004, .002, 8), dk(c), 0, 0, 0, {bare: 1}); }
   if (lace) for (let i = 0; i < 12; i++) put(g, dot(.022), W, -.26 + i * .047, bot - .008, .03 - Math.abs(i - 5.5) * .006, {s: [1, .8, .6]});
 }],
 shoes: ['clothes', 'shoe shoes sneakers boots boot sandals loafers heels 신발 운동화 스니커즈 구두 부츠 샌들 로퍼 힐', (g, c, n) => {
   const boot = /boot|부츠/i.test(n), dress = !boot && /loafer|로퍼|구두|heel|힐/i.test(n), up = boot ? '#4a4142' : c, soleC = boot || dress ? '#3a3335' : W;
   const prof = boot ? s => { s.moveTo(-.16, .04); s.lineTo(.2, .04); s.bezierCurveTo(.27, .04, .27, .12, .2, .135); s.bezierCurveTo(.14, .15, .07, .15, .055, .22); s.lineTo(.065, .47); s.quadraticCurveTo(-.05, .49, -.15, .47); s.bezierCurveTo(-.14, .3, -.18, .15, -.16, .04); } : dress ? s => { s.moveTo(-.17, .04); s.lineTo(.19, .04); s.bezierCurveTo(.26, .04, .27, .1, .21, .115); s.bezierCurveTo(.14, .13, .06, .135, 0, .155); s.quadraticCurveTo(-.08, .16, -.15, .155); s.bezierCurveTo(-.19, .12, -.19, .06, -.17, .04); } : s => { s.moveTo(-.17, .04); s.lineTo(.19, .04); s.bezierCurveTo(.26, .04, .27, .11, .21, .125); s.bezierCurveTo(.15, .14, .08, .15, .03, .21); s.quadraticCurveTo(-.06, .25, -.15, .22); s.bezierCurveTo(-.19, .17, -.19, .06, -.17, .04); };
   for (const sd of [-1, 1]) { const p = new THREE.Group(); p.position.set(sd * .1, 0, sd * .02); p.rotation.y = -Math.PI / 2 + sd * .12; g.add(p);
     const cl = v => Math.min(1, Math.max(0, v)), toe = (x, y, z) => z * (1 - .5 * cl((x - .06) / .2) ** 2) * (1 - .12 * cl((-.1 - x) / .08)), top = (x, y, z) => toe(x, y, z) * (1 - (boot ? .3 : .38) * cl((y - .1) / (boot ? .1 : .14)));
     put(p, soft('sole' + (boot || dress), .1, .035, s => { s.moveTo(-.18, 0); s.lineTo(.2, 0); s.quadraticCurveTo(.28, 0, .27, .05); s.lineTo(-.19, .05); s.quadraticCurveTo(-.2, 0, -.18, 0); }, 0, toe), soleC, 0, .0, 0);
     put(p, soft('up' + boot + dress, .085, .038, prof, 0, top), up, 0, .0, 0);
     if (!boot) put(p, dot(.07), '#3a3132', dress ? -.075 : -.065, dress ? .158 : .228, 0, {s: [1.35, .22, .62], r: [0, 0, dress ? 0 : .3], bare: 1});
     if (boot) { put(p, dot(.07), '#3a3132', -.045, .475, 0, {s: [1.45, .2, .68], r: [0, 0, .03], bare: 1}); for (let i = 0; i < 5; i++) put(p, rod([[.06 + i * .001, .24 + i * .045, -.05], [.075, .25 + i * .045, 0], [.06 + i * .001, .24 + i * .045, .05]], .006, .006, 6), BRN); put(p, rbox(.08, .07, .15, .02), soleC, -.13, .02); }
     else if (dress) { put(p, rod([[.08, .14, -.06], [.1, .15, 0], [.08, .14, .06]], .01, .01, 6), GLD); if (/heel|힐|구두/i.test(n)) put(p, rbox(.05, .09, .08, .015), soleC, -.15, -.03); }
     else { for (let i = 0; i < 4; i++) { const x = .13 - i * .03, y = .155 + i * .024; put(p, rod([[x, y, -.05], [x + .005, y + .012, 0], [x, y, .05]], .007, .007, 6), W); } for (const z of [-1, 1]) put(p, rod([[-.12, .09, z * .086], [0, .12, z * .087], [.1, .085, z * .085]], .008, .008, 8), lt(c), 0, 0, 0, {bare: 1}); }
   }
 }],
 hat: ['clothes', 'hat cap beanie beret 모자 비니 베레모 캡', (g, c, n) => {
   if (/beret|베레/i.test(n)) { put(g, lathe([.12, 0, .2, .03, .27, .08, .21, .13, .001, .14], 28, 4), c); put(g, cyl(.012, .006, .04), c, 0, .155); put(g, ring(.12, .012), dk(c), 0, .01, 0, {r: [Math.PI / 2, 0, 0]}); return; }
   if (/beanie|비니/i.test(n)) { put(g, lathe([.17, 0, .18, .07, .175, .13, .155, .21, .095, .27, .001, .29], 24, 4), c); put(g, lathe([.182, 0, .19, .03, .188, .085, .178, .09], 24, 2), dk(c)); put(g, dot(.06), lt(c), 0, .31); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; put(g, rod([[Math.cos(a) * .19, .01, Math.sin(a) * .19], [Math.cos(a) * .19, .08, Math.sin(a) * .19]], .003, .003, 2), INK, 0, 0, 0, {bare: 1}); } return; }
   if (/cap|캡/i.test(n)) { put(g, lathe([.15, 0, .16, .07, .13, .16, .06, .2, .001, .21], 24, 4), c); put(g, soft('brim', .012, .01, s => { s.moveTo(-.13, 0); s.bezierCurveTo(-.14, .12, .14, .12, .13, 0); s.quadraticCurveTo(0, .03, -.13, 0); }, .6), dk(c), 0, .015, .14, {r: [-Math.PI / 2 + .1, 0, 0]}); put(g, dot(.018), c, 0, .21); return; }
   put(g, lathe([.16, .02, .33, .028, .32, .05, .17, .06, .162, .2, .12, .255, .001, .265], 32, 4), c); put(g, ring(.166, .016), dk(c), 0, .085, 0, {r: [Math.PI / 2, 0, 0]}); put(g, dot(.03), lt(c), .15, .09, .07, {s: [1.4, .8, .5]});
 }],
 bag: ['clothes', 'bag purse backpack tote wallet 가방 백팩 에코백 지갑 핸드백', (g, c, n) => {
   if (/tote|에코백/i.test(n)) { put(g, soft('tote', .03, .02, s => { s.moveTo(-.19, 0); s.lineTo(.19, 0); s.bezierCurveTo(.2, .12, .19, .26, .2, .36); s.lineTo(-.2, .36); s.bezierCurveTo(-.19, .26, -.2, .12, -.19, 0); }, .3), '#d1c7ba'); for (const x of [-.09, .09]) put(g, rod([[x - .03, .35, .015], [x - .02, .5, .01], [x + .02, .5, .01], [x + .03, .35, .015]], .012, .012, 12), '#d1c7ba'); put(g, soft('print', .004, .006, s => s.absellipse(0, 0, .06, .06, 0, Math.PI * 2)), c, 0, .19, .042); return; }
   put(g, soft('bag', .09, .04, s => { s.moveTo(-.2, 0); s.lineTo(.2, 0); s.quadraticCurveTo(.24, 0, .235, .05); s.lineTo(.2, .28); s.quadraticCurveTo(.19, .31, .16, .31); s.lineTo(-.16, .31); s.quadraticCurveTo(-.19, .31, -.2, .28); s.lineTo(-.235, .05); s.quadraticCurveTo(-.24, 0, -.2, 0); }), c);
   put(g, soft('flap', .008, .008, s => { s.moveTo(-.185, .31); s.lineTo(.185, .31); s.lineTo(.175, .17); s.quadraticCurveTo(0, .07, -.175, .17); s.lineTo(-.185, .31); }), dk(c), 0, 0, .088); put(g, rbox(.05, .035, .02, .008), GLD, 0, .12, .095); put(g, rod([[-.13, .31, 0], [-.11, .43, 0], [0, .48, 0], [.11, .43, 0], [.13, .31, 0]], .014, .014, 14), dk(c));
 }],
 socks: ['clothes', 'sock socks tights stockings 양말 스타킹', (g, c) => { for (const [x, r] of [[-.08, .15], [.1, -.15]]) { const p = new THREE.Group(); p.position.x = x; p.rotation.y = r; g.add(p); const P = [[0, .44, 0], [0, .24, 0], [0, .14, .01], [0, .085, .07], [0, .07, .19]]; put(p, rod(P, .056, .056, 20), c); put(p, dot(.056), c, 0, .07, .19, {s: [1, 1, 1.15]}); put(p, cyl(.06, .06, .07, 16), W, 0, .42); for (const y of [.33, .36]) put(p, cyl(.058, .058, .012, 16), dk(c), 0, y, 0, {bare: 1}); put(p, dot(.058), dk(c), 0, .11, .0, {s: [1, 1, .9], bare: 1}); } }],


 parcel: ['any', '', (g, c) => { const K = '#b39a78', K2 = '#9f8665', TW = '#d6cab3';
   put(g, rbox(.32, .22, .26, .022), K, 0, .11); put(g, rbox(.33, .035, .27, .012), K2, 0, .2);
   for (const s of [-1, 1]) put(g, soft('fold', .004, .004, q => { q.moveTo(-.12, 0); q.lineTo(.12, 0); q.lineTo(.04, .07); q.lineTo(-.04, .07); q.lineTo(-.12, 0); }), K2, s * .162, .07, 0, {r: [0, s * Math.PI / 2, 0], bare: 1});
   put(g, rod([[-.17, .02, 0], [-.168, .2, 0], [-.12, .226, 0], [.12, .226, 0], [.168, .2, 0], [.17, .02, 0]], .007, .007, 18), TW); put(g, rod([[0, .02, -.14], [0, .2, -.138], [0, .226, -.1], [0, .226, .1], [0, .2, .138], [0, .02, .14]], .007, .007, 18), TW);
   for (const s of [-1, 1]) { put(g, rod([[0, .228, 0], [s * .05, .27, .01], [s * .09, .25, .01], [s * .05, .232, 0], [0, .228, 0]], .007, .007, 14), TW); put(g, rod([[0, .228, 0], [s * .04, .225, .05], [s * .06, .222, .09]], .006, .005, 8), TW); }
   const tag = new THREE.Group(); tag.position.set(.1, .2, .14); tag.rotation.set(-.3, 0, .25); g.add(tag); put(tag, soft('tag', .004, .004, q => { q.moveTo(-.035, 0); q.lineTo(.035, 0); q.lineTo(.035, -.07); q.lineTo(0, -.09); q.lineTo(-.035, -.07); q.lineTo(-.035, 0); }), c, 0, -.03, 0); put(tag, ring(.007, .002), W, 0, -.037, .006, {bare: 1}); for (let i = 0; i < 2; i++) put(tag, rbox(.04 - i * .012, .004, .004, .001), W, 0, -.065 - i * .012, .006, {bare: 1});
   for (let i = 0; i < 6; i++) put(g, rod([[-.15 + i * .06, .005, .132], [-.14 + i * .06, .1, .133], [-.15 + i * .06, .19, .132]], .0015, .0015, 4), K2, 0, 0, 0, {bare: 1, cast: false}); }],
 gift: ['etc', 'gift present 선물', (g, c) => { put(g, box(.38, .3, .38), c, 0, .15); put(g, box(.42, .09, .42), c, 0, .32); put(g, box(.07, .38, .43), W, 0, .19); for (const s of [-1, 1]) put(g, ball(.08), W, s * .08, .41, 0, {s: [1.2, .7, .6], r: [0, 0, s * .4]}); }],
 book: ['etc', 'book novel textbook manga 책 소설 만화 문제집', (g, c) => { put(g, box(.32, .44, .12), c, 0, .22); put(g, box(.31, .41, .09), W, .02, .22, 0, {bare: 1}); put(g, box(.16, .05, .01), W, 0, .32, .06, {bare: 1}); }],
 plant: ['etc', 'plant flower flowers cactus 화분 꽃 식물 선인장', g => { put(g, cyl(.15, .11, .2, 8), '#8f8c86', 0, .1); put(g, cyl(.135, .135, .01), '#4f4238', 0, .2); for (let i = 0; i < 6; i++) { const q = new THREE.Group(); q.position.y = .2; q.rotation.set(0, i * 1.05, 0); g.add(q); put(q, cut([-.02, 0, .02, 0, .045, .13, 0, .24 + i % 3 * .05, -.045, .13], .012), i % 2 ? GRN : '#84916f', 0, 0, .04, {r: [.3, 0, 0]}); } }],
 candle: ['etc', 'candle diffuser 향초 캔들 디퓨저', (g, c) => { put(g, cyl(.13, .13, .28), c, 0, .14); put(g, cyl(.01, .01, .06), INK, 0, .3); put(g, ball(.045), YEL, 0, .37, 0, {s: [.8, 1.5, .8]}); }],
 headphones: ['etc', 'headphones headphone earphones earbuds airpods 헤드폰 이어폰 에어팟 헤드셋', (g, c) => { put(g, ring(.19, .03, Math.PI), INK, 0, .2); for (const x of [-.19, .19]) put(g, cyl(.11, .11, .08), c, x, .16, 0, {r: [0, 0, 1.57]}); }],
 phone: ['etc', 'phone case charger cable battery 폰 폰케이스 핸드폰 케이스 충전기 배터리', (g, c) => { put(g, box(.25, .46, .05), c, 0, .23); put(g, box(.2, .36, .02), '#c5d0d3', 0, .24, .018, {bare: 1}); }],
 record: ['etc', 'cd vinyl record album lp music 음반 앨범 시디 레코드', (g, c) => { put(g, cyl(.23, .23, .03), INK, 0, .23, 0, {r: [1.57, 0, 0]}); put(g, cyl(.09, .09, .04), c, 0, .23, 0, {r: [1.57, 0, 0], bare: 1}); }],
 mug: ['etc', 'mug bowl plate tumbler 머그 머그컵 컵 그릇 접시 텀블러', (g, c) => { put(g, ring(.09, .025), c, .17, .17); put(g, cyl(.15, .14, .32), c, 0, .16); }],
 tissue: ['etc', 'tissue tissues towel toothpaste toothbrush soap detergent 휴지 티슈 수건 치약 칫솔 비누 세제', g => { put(g, cyl(.19, .19, .3), W, 0, .15); put(g, cyl(.06, .06, .31), TAN, 0, .15, 0, {bare: 1}); }],
 plush: ['etc', 'plush doll toy teddy keyring 인형 장난감 키링', (g, c) => { put(g, ball(.15), c, 0, .14); put(g, ball(.14), c, 0, .35); for (const s of [-1, 1]) { put(g, ball(.055), c, s * .1, .47); put(g, ball(.055), c, s * .13, .18, .06); put(g, ball(.016), INK, s * .05, .37, .13, {bare: 1}); } put(g, ball(.05), W, 0, .32, .11, {bare: 1}); }]
};
const dk = c => '#' + new THREE.Color(c).multiplyScalar(.78).getHexString(), lt = c => '#' + new THREE.Color(c).lerp(new THREE.Color('#e8e0d6'), .55).getHexString();
function rr(s, w, h, r, cx, cy) { const x = cx - w / 2, y = cy - h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); }
const LEAF = s => { s.moveTo(0, 0); s.bezierCurveTo(.03, .03, .07, .03, .1, 0); s.bezierCurveTo(.07, -.03, .03, -.03, 0, 0); };
const profR = (P, h) => { for (let i = 2; i < P.length; i += 2) if (P[i + 1] >= h) { const u = (h - P[i - 1]) / (P[i + 1] - P[i - 1] || 1); return P[i - 2] + (P[i] - P[i - 2]) * u; } return 0; };
function berry(g) { const P = [.001, 0, .045, .02, .1, .1, .126, .19, .115, .26, .07, .3, .001, .305]; put(g, lathe(P, 20, 4), '#8c393e'); for (let i = 0; i < 24; i++) { const h = .04 + (i % 7) * .034, R = profR(P, h) + .003, a = i * 2.4; put(g, dot(.008), '#c9b07a', Math.cos(a) * R, h, Math.sin(a) * R, {bare: 1, s: [1, 1.4, 1]}); } for (let i = 0; i < 5; i++) put(g, soft('leaf', .004, .007, LEAF), GRN, Math.cos(i * 1.26) * .02, .3, Math.sin(i * 1.26) * .02, {r: [0, -i * 1.26, -.25]}); put(g, rod([[0, .3, 0], [.005, .35, 0], [.02, .38, 0]], .01, .007, 6), GRN); }
const stripe = (g, w, y, z, c = INK, h = .012, x = 0) => put(g, box(w, h, .008), c, x, y, z, {bare: 1});
const band = (g, r, y, c, h = .015) => put(g, cyl(r, r, h), c, 0, y);
const MORE = {
 lipstick: g => { band(g, .088, .19, GLD); band(g, .073, .21, INK, .008); }, tube: g => { put(g, box(.17, .02, .03), W, 0, .46); band(g, .077, .14, INK, .01); stripe(g, .07, .32, .079); stripe(g, .05, .28, .076); },
 bottle: g => { put(g, box(.16, .16, .004), W, 0, .16, .093); stripe(g, .1, .19, .097); stripe(g, .07, .15, .097); put(g, box(.12, .03, .05), INK, .04, .46, 0); }, compact: g => { put(g, dot(.11), '#ddd2c6', .0, .095, 0, {s: [1, .2, 1]}); for (let i = 0; i < 12; i++) put(g, dot(.013), GLD, Math.sin(i * .524) * .2, .25 + Math.cos(i * .524) * .2, -.18 + Math.cos(i * .524) * .04); put(g, box(.1, .03, .03), GLD, 0, .07, -.19); band(g, .202, .035, GLD, .008); },
 brush: g => { band(g, .046, .33, INK, .006); band(g, .042, .3, INK, .006); }, perfume: g => { put(g, rod([[.05, .38, 0], [.16, .4, 0], [.22, .3, 0]], .009, .009, 10), BRN); put(g, dot(.05), RED, .23, .25); for (let i = 0; i < 4; i++) put(g, dot(.014), RED, .23, .19 - i * .02, (i % 2 - .5) * .02); put(g, box(.13, .1, .004), W, 0, .17, .169); stripe(g, .08, .18, .173); band(g, .056, .34, INK, .01); },
 pen: g => { put(g, cyl(.02, .004, .05), GLD, 0, -.0); band(g, .052, .25, GLD, .012); band(g, .051, .43, GLD, .012); }, pencil: () => {},
 notebook: g => { put(g, rod([[.12, .45, .045], [.12, .22, .048], [.12, -.0, .045]], .006, .006, 6), '#2f2829', 0, 0, 0, {bare: 1}); put(g, rod([[.02, .44, .02], [.03, .48, .03], [.05, .52, .025]], .008, .006, 6), RED); for (let i = 0; i < 9; i++) put(g, ring(.022, .005), GLD, -.17, .05 + i * .043, 0, {r: [Math.PI / 2, 0, 0]}); put(g, box(.31, .42, .065), W, .022, .22, 0); stripe(g, .14, .325, .054, INK, .01, .02); stripe(g, .1, .295, .054, INK, .01, .0); },
 eraser: g => { stripe(g, .14, .09, .088, W, .03, -.06); put(g, box(.01, .162, .172), INK, .05, .08, 0, {bare: 1}); }, tape: g => { put(g, ring(.1, .01), TAN, 0, .21, .08); put(g, box(.1, .12, .01), W, .14, .06, 0, {r: [0, 0, .2]}); },
 ruler: g => { for (let i = 0; i < 18; i++) stripe(g, i % 3 ? .02 : .035, .04 + i * .025, .017, INK, .004, .045); put(g, cyl(.02, .02, .035), W, 0, .46, 0, {r: [Math.PI / 2, 0, 0]}); },
 milk: g => { put(g, box(.2, .03, .02), W, 0, .46); put(g, cyl(.045, .045, .03), INK, .05, .4, .1, {r: [.8, 0, 0]}); stripe(g, .14, .16, .125, W, .02); stripe(g, .09, .12, .125, W); stripe(g, .18, .29, .122); },
 drink: g => { put(g, cyl(.113, .113, .13), W, 0, .17); stripe(g, .09, .2, .115); stripe(g, .06, .16, .115); band(g, .058, .41, INK, .008); for (const y of [.05, .28]) band(g, .113, y, INK, .005); },
 cup: g => { stripe(g, .1, .2, .155, W, .02); stripe(g, .07, .15, .15, W); band(g, .155, .385, INK, .008); put(g, box(.04, .012, .02), INK, 0, .39, .1); },
 cake: g => { for (let i = 0; i < 8; i++) put(g, cyl(.035, .01, .04), W, Math.sin(i * .785) * .16, .3, Math.cos(i * .785) * .16); band(g, .205, .12, RED, .015); put(g, cyl(.26, .24, .015), INK, 0, 0); },
 bread: g => { for (const y of [.12, .2, .28]) stripe(g, .12, y, .085, TAN, .008); }, cheese: g => { for (const [x, y] of [[-.1, .13], [.06, .08], [-.02, .19]]) put(g, cyl(.03, .03, .012), '#a98f52', x, y, .11, {r: [Math.PI / 2, 0, 0]}); },
 fruit: g => put(g, box(.07, .03, .004), W, .06, .22, .17, {r: [0, .35, 0]}), berry: g => { for (let i = 0; i < 12; i++) put(g, box(.012, .02, .01), YEL, Math.sin(i * 2.4) * .145, .14 + i % 4 * .05, Math.cos(i * 2.4) * .145, {bare: 1}); },
 carrot: g => { for (const y of [.1, .18, .26]) put(g, cyl(.03 + y * .24, .03 + y * .24, .005), BRN, 0, y, 0, {bare: 1}); }, icecream: g => { for (let i = 0; i < 3; i++) put(g, cyl(.065 + i * .025, .055 + i * .025, .006), BRN, 0, .1 + i * .055, 0, {bare: 1}); put(g, box(.03, .2, .03), BRN, .08, .5, 0, {r: [0, 0, -.5]}); },
 rice: g => { stripe(g, .14, .22, .112, W, .02); stripe(g, .1, .18, .112, W); stripe(g, .26, .05, .102); stripe(g, .26, .36, .102); }, meat: g => { put(g, box(.5, .03, .22), W, 0, 0); put(g, ball(.03), W, -.1, .24, .09, {s: [1.6, .6, .4], bare: 1}); }, egg: g => put(g, box(.42, .06, .28), '#8f8c86', 0, .03, .03),
 shirt: g => { stripe(g, .3, .025, .038); for (const s of [-1, 1]) { put(g, box(.1, .008, .008), INK, s * .255, .255, .038, {r: [0, 0, s * .8], bare: 1}); put(g, box(.1, .012, .02), INK, s * .035, .445, .036, {r: [0, 0, s * .7], bare: 1}); } put(g, box(.08, .09, .006), '#c9c4ba', .07, .31, .039); stripe(g, .08, .34, .044); },
 coat: g => { for (const s of [-1, 1]) { put(g, cut([0, 0, s * .1, .16, s * .03, .18, 0, .1], .02), '#4b4743', 0, .3, .058); put(g, box(.1, .012, .012), INK, s * .1, .02, .055, {bare: 1}); } stripe(g, .38, -.13, .055); },
 pants: g => { stripe(g, .32, .425, .038, INK, .01); for (const x of [-.11, -.05, .05, .11]) put(g, box(.014, .05, .012), INK, x, .44, .037, {bare: 1}); put(g, box(.008, .16, .008), INK, 0, .33, .038, {bare: 1}); put(g, ball(.014), GLD, 0, .445, .04); for (const s of [-1, 1]) { put(g, box(.07, .008, .008), INK, s * .12, .37, .038, {r: [0, 0, s * .6], bare: 1}); stripe(g, .13, -.09, .038, W, .008, s * .11); put(g, box(.006, .46, .008), INK, s * .155, .12, .037, {bare: 1, r: [0, 0, s * .04]}); } },
 dress: g => { for (const x of [-.12, -.06, 0, .06, .12]) put(g, box(.006, .3, .008), INK, x, .04, .038, {bare: 1, r: [0, 0, x * 1.6]}); stripe(g, .44, -.1, .038); for (let i = 0; i < 9; i++) put(g, dot(.03), W, -.22 + i * .055, -.125, 0, {s: [1, 1, 1.2]}); for (const s of [-1, 1]) { put(g, dot(.035), RED, s * .04, .25, .065, {s: [1.2, .8, .5]}); put(g, box(.012, .1, .008), RED, s * .025, .19, .066, {r: [0, 0, s * .25]}); } put(g, dot(.016), RED, 0, .25, .075); },
 hat: g => { put(g, ball(.018), INK, 0, .25, 0); put(g, box(.06, .06, .01), W, 0, .13, .17, {r: [-.4, 0, 0]}); }, socks: g => { for (const x of [-.08, .1]) for (const y of [.26, .29]) put(g, cyl(.073, .073, .01), INK, x, y, 0, {bare: 1}); },
 gift: g => { stripe(g, .38, .27, .192, INK, .006); put(g, box(.1, .06, .01), TAN, .12, .16, .2, {r: [0, 0, .2]}); }, book: g => { put(g, rod([[.05, .44, .02], [.06, .48, .03], [.08, .52, .02]], .01, .008, 6), RED); stripe(g, .22, .06, .062, W, .008); stripe(g, .22, .39, .062, W, .008); stripe(g, .1, .27, .062, W); for (let i = 0; i < 4; i++) put(g, box(.004, .4, .092), INK, .172, .22, -.03 + i * .02, {bare: 1, s: [1, 1, .03]}); },
 candle: g => { for (let i = 0; i < 7; i++) put(g, rod([[0, .28, 0], [0, .22, .006], [0, .28 - .08 - i % 3 * .05, 0]], .02, .026, 6), W, Math.sin(i * .9) * .128, 0, Math.cos(i * .9) * .128); put(g, box(.16, .12, .02), W, 0, .14, .122); stripe(g, .1, .16, .134); stripe(g, .07, .12, .134); band(g, .135, .28, INK, .01); }, headphones: g => { for (const s of [-1, 1]) { put(g, cyl(.085, .085, .03), INK, s * .14, .16, 0, {r: [0, 0, 1.57]}); put(g, cyl(.05, .05, .01), GLD, s * .235, .16, 0, {r: [0, 0, 1.57]}); put(g, box(.02, .1, .03), GLD, s * .19, .27); } },
 phone: g => { for (let i = 0; i < 9; i++) put(g, box(.035, .035, .006), ['#94696b', '#5b5160', '#9c865e', '#6d7159'][i % 4], -.055 + i % 3 * .055, .36 - (i / 3 | 0) * .055, .03, {bare: 1}); put(g, box(.06, .015, .01), INK, 0, .435, .026, {bare: 1}); put(g, box(.015, .07, .03), INK, .13, .3); },
 record: g => { for (const r of [.13, .16, .19, .21]) put(g, ring(r, .002), '#8a8580', 0, .23, .016, {bare: 1}); put(g, cyl(.012, .012, .05), W, 0, .23, 0, {r: [1.57, 0, 0]}); put(g, box(.44, .44, .02), '#5b5160', -.07, .22, -.04); }, mug: g => { put(g, cyl(.22, .2, .02, 28), W, 0, .0); put(g, cyl(.12, .12, .006, 24), BRN, 0, .3, 0, {bare: 1}); band(g, .152, .3, INK, .008); put(g, cyl(.135, .135, .01), BRN, 0, .318); stripe(g, .1, .18, .146, W, .02); },
 tissue: g => { put(g, box(.14, .12, .01), W, .13, .06, .13, {r: [0, .7, 0]}); for (const y of [.08, .15, .22]) put(g, cyl(.192, .192, .004), '#b9b4aa', 0, y, 0, {bare: 1}); }, plush: g => { put(g, box(.006, .12, .006), INK, 0, .14, .148, {bare: 1}); for (const y of [.1, .14, .18]) stripe(g, .03, y, .15, INK, .006); }
};
const PLAIN = {makeup: ['bottle', 'compact', 'tube'], stationery: ['notebook', 'pen', 'stickers'], food: ['snack', 'rice'], clothes: ['shirt', 'bag'], etc: ['gift']};
export const HANG = new Set(['shirt', 'coat', 'pants', 'dress']);
const TINTS = ['#94696b', '#6b3c43', '#737862', '#837087', '#6f7883', '#9c865e', '#b59c96'];
const COLORS = [[/burgundy|wine|버건디|와인/i, '#6b3c43'], [/red|빨간|빨강|레드/i, '#813d42'], [/pink|분홍|핑크/i, '#b08b8b'], [/orange|주황|coral|코랄/i, '#ad7f64'], [/yellow|노란|노랑/i, '#b8a273'], [/green|초록|그린|khaki|카키/i, '#757b64'], [/navy|남색|네이비|denim|jeans|청/i, '#59616f'], [/blue|파란|파랑|블루|하늘/i, '#7d8894'], [/purple|violet|보라/i, '#837087'], [/white|흰|하얀|화이트|ivory|아이보리/i, '#efe9e1'], [/black|검은|검정|블랙/i, '#5c5654'], [/gr[ae]y|회색|그레이/i, '#a39e9a'], [/brown|갈색|브라운|beige|베이지/i, '#b0957d']];
const hash = s => [...s].reduce((a, c) => (a * 31 + c.codePointAt(0)) >>> 0, 7);
export function kindOf(name, cat) {
  const s = name.toLowerCase().normalize('NFC'); let best = null, at = 0, len = 0;
  for (const k in KINDS) { if (KINDS[k][0] !== cat) continue; for (const w of KINDS[k][1].split(' ')) {
    let end = 0;
    if (/[a-z]/.test(w)) { for (const m of s.matchAll(new RegExp('(?<![a-z])' + w + '(s|es)?(?![a-z])', 'g'))) end = m.index + m[0].length; }
    else { const i = s.lastIndexOf(w); if (i >= 0 && (w.length > 1 || i === 0 || s[i - 1] === ' ')) end = i + w.length; }
    if (end > at || end && end === at && w.length > len) { best = k; at = end; len = w.length; }
  } }
  return best || 'parcel';
}
export function build(name, cat) {
  const g = new THREE.Group(), c = (COLORS.find(x => x[0].test(name)) || [0, TINTS[hash(name) % TINTS.length]])[1];
  KINDS[kindOf(name, cat)][2](g, c, name); if (cat !== 'food' && cat !== 'clothes') MORE[kindOf(name, cat)]?.(g, c); if (HANG.has(kindOf(name, cat))) { put(g, ring(.03, .007, 4.4), INK, 0, .555, 0, {r: [0, 0, -.8]}); for (const s of [-1, 1]) put(g, box(.2, .012, .02), BRN, s * .085, .495, 0, {r: [0, 0, -s * .32]}); return bake(g); }
  // whatever the model, it stands exactly on its shelf: no sinking in, no floating
  const out = bake(g), bb = new THREE.Box3(); out.updateMatrixWorld(true); out.traverse(o => { if (o.isMesh && o.material !== ink) bb.expandByObject(o, true); }); if (isFinite(bb.min.y)) for (const ch of out.children) ch.position.y -= bb.min.y; return out;
}
