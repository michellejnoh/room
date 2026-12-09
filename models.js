// Shapes, materials and the little 3D models for things on the list.
import * as THREE from 'three';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {mergeVertices, mergeGeometries} from './vendor/BufferGeometryUtils.js';

const ramp = new THREE.DataTexture(new Uint8Array([165, 215, 255]), 3, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
export const toon = o => new THREE.MeshToonMaterial({gradientMap: ramp, polygonOffset: true, polygonOffsetFactor: .6, polygonOffsetUnits: 1, ...o});
const paint = toon({vertexColors: true});
// Outline: a fixed number of pixels everywhere, so it never flickers.
export const ink = new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: {res: {value: new THREE.Vector2(1, 1)}, w: {value: 1.5}, col: {value: new THREE.Color('#2f2829')}},
  vertexShader: `#include <common>
  #include <skinning_pars_vertex>
  uniform vec2 res;uniform float w;void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 mv=modelViewMatrix*vec4(transformed,1.);mv.xyz*=1.+.02/length(mv.xyz);vec4 p=projectionMatrix*mv;vec3 n=normalMatrix*objectNormal;n/=max(length(n),1e-4);p.xy+=n.xy/max(length(n.xy),.3)*w*2.*p.w/res;gl_Position=p;}`,
  fragmentShader: `uniform vec3 col;void main(){gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
  }`});
const pencil = new THREE.LineBasicMaterial({color: '#2f2829', transparent: true, opacity: .5});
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
export function bake(root) {
  root.updateMatrixWorld(true); const groups = []; root.traverse(o => o.isGroup && groups.push(o));
  for (const g of groups) {
    const parts = [], inv = g.matrixWorld.clone().invert();
    (function walk(n) { for (const c of n.children) if (c.isMesh && c.userData.part) { parts.push(c); walk(c); } })(g);
    if (!parts.length) continue;
    const other = new Map(), solid = [[], []], outs = [], lines = [];
    for (const p of parts) {
      const {color, o} = p.userData.part, M = inv.clone().multiply(p.matrixWorld);
      if (!o.bare) { outs.push(hull(p.geometry).clone().applyMatrix4(M)); const e = rim(p.geometry); if (e.attributes.position.count) lines.push(e.clone().applyMatrix4(M)); }
      if (typeof color !== 'string') { const q = (p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone()).applyMatrix4(M); q.clearGroups(); if (!other.has(color)) other.set(color, []); other.get(color).push(q); continue; }
      const q = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone(); q.deleteAttribute('uv'); q.applyMatrix4(M); q.clearGroups();
      const c = new THREE.Color(color), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
      q.setAttribute('color', new THREE.BufferAttribute(a, 3)); solid[p.castShadow ? 1 : 0].push(q);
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

const W = '#d6ccbf', TAN = '#a88f76', BRN = '#6a5049', GRN = '#6f755c', RED = '#85484c', YEL = '#b39c69', INK = '#413839', GLD = '#97825a', PNK = '#ab8482', BLU = '#737c88';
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

 milk: ['food', 'milk juice yogurt 우유 주스 요거트 요구르트 두유', (g, c) => { put(g, box(.26, .34, .24), W, 0, .17); put(g, box(.265, .1, .245), c, 0, .15, 0, {bare: 1}); put(g, cut([-.13, .34, .13, .34, 0, .46], .2), W); }],
 fruit: ['food', 'apple orange fruit peach pear tangerine grape tomato 사과 귤 오렌지 과일 복숭아 배 포도 토마토', (g, c, n) => { put(g, ball(.19), /orange|tangerine|귤|오렌지/i.test(n) ? '#cf9d6c' : /peach|복숭아/i.test(n) ? PNK : /pear|배/.test(n) ? YEL : RED, 0, .18, 0, {s: [1, .93, 1]}); put(g, cyl(.015, .02, .1), BRN, 0, .39); put(g, ball(.06), GRN, .07, .41, 0, {s: [1.2, .4, .7]}); }],
 banana: ['food', 'banana bananas 바나나', g => { put(g, ring(.2, .07, 2.3), YEL, 0, .28, 0, {r: [0, 0, 3.6]}); put(g, ring(.2, .06, 2.1), YEL, 0, .28, .1, {r: [0, .2, 3.7]}); }],
 berry: ['food', 'strawberry strawberries berry blueberry 딸기 블루베리', g => { put(g, pill(.13, .06), RED, 0, .2, 0, {s: [1.1, 1, 1.1]}); put(g, cyl(.02, .15, .07, 6), GRN, 0, .36); }],
 bread: ['food', 'bread toast bagel sandwich croissant 빵 식빵 베이글 샌드위치', g => { put(g, cut([-.18, 0, .18, 0, .18, .22, .23, .3, .19, .38, .09, .41, -.09, .41, -.19, .38, -.23, .3, -.18, .22], .12), TAN, 0, .02); put(g, cut([-.13, 0, .13, 0, .13, .2, .17, .26, .13, .31, -.13, .31, -.17, .26, -.13, .2], .13), W, 0, .06, .012, {bare: 1}); }],
 egg: ['food', 'egg eggs 계란 달걀', g => { put(g, ball(.15), W, -.08, .18, 0, {s: [.9, 1.2, .9]}); put(g, ball(.15), TAN, .1, .17, .1, {s: [.85, 1.12, .85]}); }],
 drink: ['food', 'water coke soda cola sprite cider beverage 물 생수 콜라 사이다 음료 음료수 탄산수', (g, c) => { put(g, cyl(.11, .11, .3), c, 0, .15); put(g, cyl(.05, .11, .1), c, 0, .35); put(g, cyl(.055, .055, .06), W, 0, .43); }],
 cup: ['food', 'coffee latte tea boba ramen ramyeon noodle noodles pasta soup 커피 라떼 차 밀크티 버블티 라면 컵라면 국수 파스타 국', (g, c) => { put(g, cyl(.16, .12, .32), W, 0, .16); put(g, cyl(.153, .135, .13), c, 0, .17, 0, {s: [1.03, 1, 1.03], bare: 1}); put(g, cyl(.15, .17, .06), BRN, 0, .35); }],
 cake: ['food', 'cake dessert pie 케이크 디저트 파이', (g, c) => { put(g, cyl(.2, .2, .12), TAN, 0, .06); put(g, cyl(.2, .2, .12), W, 0, .18); put(g, cyl(.205, .205, .05), c, 0, .26); put(g, ball(.06), RED, 0, .33); }],
 snack: ['food', 'chips snack cookie cookies chocolate candy jelly 과자 쿠키 초콜릿 초코 사탕 젤리 감자칩 간식', (g, c) => { put(g, cut([-.16, .03, .16, .03, .15, .1, .17, .22, .15, .36, .16, .42, -.16, .42, -.15, .36, -.17, .22, -.15, .1], .1), c); for (const y of [.02, .43]) { put(g, box(.33, .04, .02), W, 0, y); for (let i = 0; i < 8; i++) put(g, box(.005, .04, .024), INK, -.14 + i * .04, y, 0, {bare: 1}); } put(g, box(.24, .12, .11), W, 0, .25); put(g, box(.16, .025, .115), INK, 0, .27, 0, {bare: 1}); put(g, box(.1, .012, .115), INK, 0, .23, 0, {bare: 1}); }],
 icecream: ['food', 'icecream gelato cream 아이스크림', (g, c) => { put(g, cyl(.13, .02, .26), TAN, 0, .13); put(g, ball(.15), c, 0, .32); put(g, ball(.11), W, 0, .45); }],
 carrot: ['food', 'carrot vegetable vegetables lettuce cabbage salad kimchi onion potato 당근 야채 채소 상추 양배추 샐러드 김치 양파 감자', g => { put(g, cyl(.1, .015, .34), '#c99067', 0, .17); for (const a of [-.4, 0, .4]) put(g, ball(.06), GRN, a * .2, .42, 0, {s: [.6, 1.6, .6], r: [0, 0, -a]}); }],
 cheese: ['food', 'cheese butter tofu 치즈 버터 두부', g => { put(g, cut([-.22, 0, .22, 0, .22, .14, -.22, .3], .22), YEL, 0, .02); }],
 meat: ['food', 'meat beef pork chicken steak ham fish salmon egg-roll 고기 소고기 돼지고기 삼겹살 닭고기 치킨 햄 생선 연어', g => { put(g, ball(.2), RED, 0, .2, 0, {s: [1.1, .9, .4]}); put(g, ball(.14), PNK, -.02, .2, .05, {s: [1.1, .9, .3], bare: 1}); put(g, ball(.05), W, .06, .22, .09, {s: [1, 1, .4], bare: 1}); }],
 rice: ['food', 'rice flour sugar salt cereal 쌀 밥 밀가루 설탕 소금 시리얼', (g, c) => { put(g, box(.32, .4, .2), W, 0, .2); put(g, box(.2, .14, .02), c, 0, .2, .1, {bare: 1}); put(g, box(.24, .05, .08), c, 0, .42); }],

 shirt: ['clothes', 'shirt t-shirt tshirt tee top blouse hoodie sweater cardigan knit 티 티셔츠 셔츠 블라우스 후드 후드티 니트 맨투맨 가디건 상의 옷', (g, c) => put(g, cut([-.15, 0, .15, 0, .15, .28, .23, .2, .3, .28, .15, .48, .07, .48, 0, .42, -.07, .48, -.15, .48, -.3, .28, -.23, .2, -.15, .28]), c)],
 coat: ['clothes', 'coat jacket padding blazer 코트 자켓 재킷 패딩', (g, c) => { put(g, cut([-.2, -.16, .2, -.16, .16, .28, .24, .02, .32, .06, .18, .48, -.18, .48, -.32, .06, -.24, .02, -.16, .28], .1), c); put(g, box(.012, .56, .01), INK, 0, .16, .07, {bare: 1}); for (const y of [0, .14, .28]) put(g, ball(.022), W, .05, y, .07, {bare: 1}); }],
 pants: ['clothes', 'pants jeans shorts trousers leggings slacks 바지 청바지 반바지 슬랙스 레깅스', (g, c) => put(g, cut([-.18, -.12, -.04, -.12, 0, .26, .04, -.12, .18, -.12, .16, .46, -.16, .46]), c)],
 dress: ['clothes', 'dress skirt 원피스 치마 스커트 드레스', (g, c) => { put(g, cut([-.24, -.12, .24, -.12, .09, .24, .13, .46, .06, .46, 0, .38, -.06, .46, -.13, .46, -.09, .24]), c); put(g, box(.2, .03, .12), W, 0, .24, 0, {bare: 1}); }],
 shoes: ['clothes', 'shoe shoes sneakers boots sandals loafers 신발 운동화 스니커즈 구두 부츠 샌들 로퍼', (g, c) => { for (const x of [-.11, .11]) { const s = new THREE.Group(); s.position.x = x; s.rotation.y = -Math.PI / 2; g.add(s); put(s, cut([-.18, 0, .22, 0, .23, .05, -.19, .05], .15), W); put(s, cut([-.18, .05, .22, .05, .2, .1, .08, .13, -.02, .23, -.17, .23, -.19, .13], .13), c); put(s, cut([.1, .05, .22, .05, .2, .1, .1, .12], .135), W); put(s, cut([-.1, .07, -.06, .07, .02, .17, -.02, .17], .14), W); for (let i = 0; i < 3; i++) put(s, box(.012, .012, .1), W, .085 - i * .04, .135 + i * .035, 0, {bare: 1}); } }],
 hat: ['clothes', 'hat cap beanie beret 모자 비니 베레모 캡', (g, c) => { put(g, cyl(.28, .28, .03), c, 0, .02); put(g, ball(.18), c, 0, .08, 0, {s: [1, .95, 1]}); put(g, cyl(.185, .185, .04), W, 0, .07); }],
 bag: ['clothes', 'bag purse backpack tote wallet 가방 백팩 에코백 지갑 핸드백', (g, c) => { for (const z of [-.06, .06]) put(g, ring(.12, .012, Math.PI), INK, 0, .3, z); put(g, cut([-.22, 0, .22, 0, .18, .31, -.18, .31], .17), c, 0, 0); put(g, box(.3, .13, .012), c, 0, .12, .09); put(g, box(.37, .02, .18), INK, 0, .31); put(g, box(.04, .04, .02), GLD, 0, .18, .1); for (const x of [-.12, .12]) put(g, box(.025, .3, .012), INK, x, .155, .09, {bare: 1}); }],
 socks: ['clothes', 'sock socks tights stockings 양말 스타킹', (g, c) => { for (const x of [-.08, .1]) { put(g, pill(.07, .2), c, x, .22); put(g, pill(.07, .12), c, x, .07, .07, {r: [1.57, 0, 0]}); put(g, cyl(.078, .078, .06), W, x, .33); } }],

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
const stripe = (g, w, y, z, c = INK, h = .012, x = 0) => put(g, box(w, h, .008), c, x, y, z, {bare: 1});
const band = (g, r, y, c, h = .015) => put(g, cyl(r, r, h), c, 0, y);
const MORE = {
 lipstick: g => { band(g, .088, .19, GLD); band(g, .073, .21, INK, .008); }, tube: g => { put(g, box(.17, .02, .03), W, 0, .46); band(g, .077, .14, INK, .01); stripe(g, .07, .32, .079); stripe(g, .05, .28, .076); },
 bottle: g => { put(g, box(.16, .16, .004), W, 0, .16, .093); stripe(g, .1, .19, .097); stripe(g, .07, .15, .097); put(g, box(.12, .03, .05), INK, .04, .46, 0); }, compact: g => { for (let i = 0; i < 12; i++) put(g, dot(.013), GLD, Math.sin(i * .524) * .2, .25 + Math.cos(i * .524) * .2, -.18 + Math.cos(i * .524) * .04); put(g, box(.1, .03, .03), GLD, 0, .07, -.19); band(g, .202, .035, GLD, .008); },
 brush: g => { band(g, .046, .33, INK, .006); band(g, .042, .3, INK, .006); }, perfume: g => { put(g, rod([[.05, .38, 0], [.16, .4, 0], [.22, .3, 0]], .009, .009, 10), BRN); put(g, dot(.05), RED, .23, .25); for (let i = 0; i < 4; i++) put(g, dot(.014), RED, .23, .19 - i * .02, (i % 2 - .5) * .02); put(g, box(.13, .1, .004), W, 0, .17, .169); stripe(g, .08, .18, .173); band(g, .056, .34, INK, .01); },
 pen: g => { put(g, cyl(.02, .004, .05), GLD, 0, -.0); band(g, .052, .25, GLD, .012); band(g, .051, .43, GLD, .012); }, pencil: () => {},
 notebook: g => { for (let i = 0; i < 9; i++) put(g, ring(.022, .005), GLD, -.17, .05 + i * .043, 0, {r: [Math.PI / 2, 0, 0]}); put(g, box(.31, .42, .065), W, .022, .22, 0); stripe(g, .14, .325, .054, INK, .01, .02); stripe(g, .1, .295, .054, INK, .01, .0); },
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
 gift: g => { stripe(g, .38, .27, .192, INK, .006); put(g, box(.1, .06, .01), TAN, .12, .16, .2, {r: [0, 0, .2]}); }, book: g => { stripe(g, .22, .06, .062, W, .008); stripe(g, .22, .39, .062, W, .008); stripe(g, .1, .27, .062, W); for (let i = 0; i < 4; i++) put(g, box(.004, .4, .092), INK, .172, .22, -.03 + i * .02, {bare: 1, s: [1, 1, .03]}); },
 candle: g => { for (let i = 0; i < 7; i++) put(g, rod([[0, .28, 0], [0, .22, .006], [0, .28 - .08 - i % 3 * .05, 0]], .02, .026, 6), W, Math.sin(i * .9) * .128, 0, Math.cos(i * .9) * .128); put(g, box(.16, .12, .02), W, 0, .14, .122); stripe(g, .1, .16, .134); stripe(g, .07, .12, .134); band(g, .135, .28, INK, .01); }, headphones: g => { for (const s of [-1, 1]) { put(g, cyl(.085, .085, .03), INK, s * .14, .16, 0, {r: [0, 0, 1.57]}); put(g, cyl(.05, .05, .01), GLD, s * .235, .16, 0, {r: [0, 0, 1.57]}); put(g, box(.02, .1, .03), GLD, s * .19, .27); } },
 phone: g => { for (let i = 0; i < 9; i++) put(g, box(.035, .035, .006), ['#94696b', '#5b5160', '#9c865e', '#6d7159'][i % 4], -.055 + i % 3 * .055, .36 - (i / 3 | 0) * .055, .03, {bare: 1}); put(g, box(.06, .015, .01), INK, 0, .435, .026, {bare: 1}); put(g, box(.015, .07, .03), INK, .13, .3); },
 record: g => { for (const r of [.13, .16, .19, .21]) put(g, ring(r, .002), '#8a8580', 0, .23, .016, {bare: 1}); put(g, cyl(.012, .012, .05), W, 0, .23, 0, {r: [1.57, 0, 0]}); put(g, box(.44, .44, .02), '#5b5160', -.07, .22, -.04); }, mug: g => { band(g, .152, .3, INK, .008); put(g, cyl(.135, .135, .01), BRN, 0, .318); stripe(g, .1, .18, .146, W, .02); },
 tissue: g => { put(g, box(.14, .12, .01), W, .13, .06, .13, {r: [0, .7, 0]}); for (const y of [.08, .15, .22]) put(g, cyl(.192, .192, .004), '#b9b4aa', 0, y, 0, {bare: 1}); }, plush: g => { put(g, box(.006, .12, .006), INK, 0, .14, .148, {bare: 1}); for (const y of [.1, .14, .18]) stripe(g, .03, y, .15, INK, .006); }
};
const PLAIN = {makeup: ['bottle', 'compact', 'tube'], stationery: ['notebook', 'pen', 'stickers'], food: ['snack', 'rice'], clothes: ['shirt', 'bag'], etc: ['gift']};
export const HANG = new Set(['shirt', 'coat', 'pants', 'dress']);
const TINTS = ['#94696b', '#6f454b', '#737862', '#837087', '#6f7883', '#9c865e', '#b59c96'];
const COLORS = [[/burgundy|wine|버건디|와인/i, '#6f454b'], [/red|빨간|빨강|레드/i, '#85484c'], [/pink|분홍|핑크/i, '#b08b8b'], [/orange|주황|coral|코랄/i, '#ad7f64'], [/yellow|노란|노랑/i, '#b8a273'], [/green|초록|그린|khaki|카키/i, '#757b64'], [/navy|남색|네이비|denim|jeans|청/i, '#59616f'], [/blue|파란|파랑|블루|하늘/i, '#7d8894'], [/purple|violet|보라/i, '#837087'], [/white|흰|하얀|화이트|ivory|아이보리/i, '#efe9e1'], [/black|검은|검정|블랙/i, '#5c5654'], [/gr[ae]y|회색|그레이/i, '#a39e9a'], [/brown|갈색|브라운|beige|베이지/i, '#b0957d']];
const hash = s => [...s].reduce((a, c) => (a * 31 + c.codePointAt(0)) >>> 0, 7);
export function kindOf(name, cat) {
  const s = name.toLowerCase().normalize('NFC'); let best = null, at = 0, len = 0;
  for (const k in KINDS) { if (KINDS[k][0] !== cat) continue; for (const w of KINDS[k][1].split(' ')) {
    let end = 0;
    if (/[a-z]/.test(w)) { for (const m of s.matchAll(new RegExp('(?<![a-z])' + w + '(s|es)?(?![a-z])', 'g'))) end = m.index + m[0].length; }
    else { const i = s.lastIndexOf(w); if (i >= 0 && (w.length > 1 || i === 0 || s[i - 1] === ' ')) end = i + w.length; }
    if (end > at || end && end === at && w.length > len) { best = k; at = end; len = w.length; }
  } }
  return best || PLAIN[cat][hash(s) % PLAIN[cat].length];
}
export function build(name, cat) {
  const g = new THREE.Group(), c = (COLORS.find(x => x[0].test(name)) || [0, TINTS[hash(name) % TINTS.length]])[1];
  KINDS[kindOf(name, cat)][2](g, c, name); MORE[kindOf(name, cat)]?.(g, c); if (HANG.has(kindOf(name, cat))) { put(g, ring(.03, .007, 4.4), INK, 0, .555, 0, {r: [0, 0, -.8]}); for (const s of [-1, 1]) put(g, box(.2, .012, .02), BRN, s * .085, .495, 0, {r: [0, 0, -s * .32]}); } return bake(g);
}
