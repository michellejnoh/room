// Shapes, materials and the little 3D models for things on the list.
import * as THREE from 'three';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {mergeVertices} from './vendor/BufferGeometryUtils.js';

const ramp = new THREE.DataTexture(new Uint8Array([165, 215, 255]), 3, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const mats = {};
export const mat = c => mats[c] ||= new THREE.MeshToonMaterial({color: c, gradientMap: ramp});
export const ink = new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: {res: {value: new THREE.Vector2(1, 1)}, w: {value: 1.5}, t: {value: 0}, col: {value: new THREE.Color('#4f4845')}},
  // Pushes the outline outward by a wavering number of pixels, so lines look drawn by hand.
  vertexShader: `uniform vec2 res;uniform float w,t;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec3 n=normalMatrix*normal;vec4 m=modelMatrix*vec4(position,1.);
    float k=.85+.4*sin(dot(m.xyz,vec3(5.1,7.3,6.2))+floor(t*4.)*2.4);p.xy+=normalize(n.xy+1e-5)*w*k*2.*p.w/res;gl_Position=p;}`,
  fragmentShader: `uniform vec3 col;void main(){gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
  }`});
const hulls = new WeakMap();
function hull(geo) {
  if (!hulls.has(geo)) { let g = geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); g = mergeVertices(g, 1e-3); g.computeVertexNormals(); hulls.set(geo, g); }
  return hulls.get(geo);
}
export function put(parent, geo, color, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, typeof color === 'string' ? mat(color) : color);
  m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); if (o.s) m.scale.set(...o.s);
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  if (!o.bare) { const l = new THREE.Mesh(hull(geo), ink); l.raycast = () => {}; m.add(l); }
  parent.add(m); return m;
}
const memo = {}, keep = (k, f) => memo[k] ||= f();
export const box = (w, h, d, r = .04) => keep('b' + [w, h, d, r], () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
export const cyl = (a, b, h, n = 24) => keep('c' + [a, b, h, n], () => new THREE.CylinderGeometry(a, b, h, n));
export const ball = r => keep('s' + r, () => new THREE.SphereGeometry(r, 24, 16));
export const pill = (r, l) => keep('p' + [r, l], () => new THREE.CapsuleGeometry(r, l, 6, 16));
export const ring = (r, t, arc = Math.PI * 2) => keep('t' + [r, t, arc], () => new THREE.TorusGeometry(r, t, 10, 32, arc));
// Flat cut-out with soft edges: list of x,y points
export const cut = (pts, d = .07) => keep('x' + pts + d, () => {
  const s = new THREE.Shape(); for (let i = 0; i < pts.length; i += 2) s[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]);
  const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelSize: .018, bevelThickness: .018, bevelSegments: 2}); g.translate(0, 0, -d / 2); return g;
});

const W = '#efe9e1', TAN = '#c6a987', BRN = '#8a6f5e', GRN = '#8d9f84', RED = '#b97870', YEL = '#d3b980', INK = '#5c5552', GLD = '#c4aa76', PNK = '#d0a9a5', BLU = '#97a9b3';
// name: [category, words that call it, how to build it]. Each is about half a unit tall and stands on y = 0.
export const KINDS = {
 lipstick: ['makeup', 'lipstick lip rouge 립스틱 립', (g, c) => { put(g, cyl(.085, .085, .2), INK, 0, .1); put(g, cyl(.07, .07, .09), GLD, 0, .24); put(g, cyl(.04, .058, .16), c, 0, .36); }],
 tube: ['makeup', 'mascara tint gloss balm cream concealer eyeliner sunscreen 마스카라 틴트 립밤 글로스 크림 컨실러 선크림 아이라이너', (g, c) => { put(g, cyl(.06, .075, .14), W, 0, .07); put(g, cyl(.085, .07, .32), c, 0, .29); }],
 bottle: ['makeup', 'foundation lotion toner serum essence primer cleanser shampoo remover 파운데이션 로션 토너 스킨 세럼 에센스 프라이머 클렌저 샴푸', (g, c) => { put(g, box(.24, .32, .18, .07), c, 0, .16); put(g, cyl(.06, .06, .14), W, 0, .38); }],
 compact: ['makeup', 'blush blusher cushion powder eyeshadow shadow palette highlighter bronzer 블러셔 블러쉬 쿠션 파우더 섀도우 아이섀도우 팔레트 하이라이터', (g, c) => { put(g, cyl(.2, .2, .07), W, 0, .035); put(g, cyl(.15, .15, .03), c, 0, .08); const l = put(g, cyl(.2, .2, .05), W, 0, .25, -.18, {r: [1.35, 0, 0]}); put(l, cyl(.15, .15, .02), '#c5d0d3', 0, .03, 0, {bare: 1}); }],
 brush: ['makeup', 'brush puff sponge 브러시 브러쉬 퍼프 스펀지', (g, c) => { put(g, cyl(.028, .02, .28), BRN, 0, .14); put(g, cyl(.05, .035, .07), GLD, 0, .31); put(g, ball(.09), c, 0, .41, 0, {s: [.9, 1.2, .9]}); }],
 perfume: ['makeup', 'perfume mist nail polish 향수 미스트 매니큐어', (g, c) => { put(g, ball(.17), c, 0, .17); put(g, cyl(.05, .05, .07), GLD, 0, .36); put(g, ball(.055), W, 0, .43); }],

 pencil: ['stationery', 'pencil crayon 연필 색연필 샤프 크레파스', (g, c) => { const p = new THREE.Group(); p.rotation.z = -.18; p.position.x = -.03; g.add(p); put(p, cyl(.04, .04, .34, 6), c, 0, .22); put(p, cyl(.041, .005, .09, 6), TAN, 0, .01 + .0); put(p, cyl(.042, .042, .05), PNK, 0, .42); }],
 pen: ['stationery', 'pen marker highlighter brush-pen fineliner 펜 볼펜 형광펜 네임펜 만년필 마커', (g, c) => { put(g, cyl(.045, .045, .26), c, 0, .13); put(g, cyl(.05, .05, .2), INK, 0, .34); put(g, box(.02, .16, .02, .008), GLD, .06, .35); }],
 notebook: ['stationery', 'notebook planner diary sketchbook paper memo binder 노트 공책 플래너 다이어리 스케치북 종이 메모지 바인더', (g, c) => { put(g, box(.34, .44, .08, .025), c, 0, .22); put(g, box(.2, .1, .02, .008), W, .02, .31, .04, {bare: 1}); put(g, box(.03, .445, .085, .01), INK, -.12, .22, .002, {bare: 1}); }],
 eraser: ['stationery', 'eraser glue correction 지우개 풀 수정테이프', (g, c) => { put(g, box(.34, .15, .16, .05), W, 0, .075); put(g, box(.22, .16, .17, .03), c, -.06, .08); }],
 tape: ['stationery', 'tape washi 테이프 마스킹테이프', (g, c) => put(g, ring(.14, .07), c, 0, .21, 0, {s: [1, 1, 1.3]})],
 stickers: ['stationery', 'sticker stickers sticky post-it 스티커 포스트잇', (g, c) => { put(g, box(.36, .42, .03, .012), W, 0, .21); put(g, ball(.06), c, -.08, .3, .02, {s: [1, 1, .3]}); put(g, ball(.06), YEL, .08, .3, .02, {s: [1, 1, .3]}); put(g, ball(.06), BLU, -.08, .13, .02, {s: [1, 1, .3]}); put(g, ball(.06), GRN, .08, .13, .02, {s: [1, 1, .3]}); }],
 ruler: ['stationery', 'ruler scissors 자 가위', (g, c) => { put(g, box(.13, .5, .03, .012), c, 0, .25); for (let i = 0; i < 6; i++) put(g, box(.05, .01, .01, .004), INK, .035, .07 + i * .07, .016, {bare: 1}); }],

 milk: ['food', 'milk juice yogurt 우유 주스 요거트 요구르트 두유', (g, c) => { put(g, box(.26, .34, .24, .03), W, 0, .17); put(g, box(.265, .1, .245, .02), c, 0, .15, 0, {bare: 1}); put(g, cut([-.13, .34, .13, .34, 0, .46], .2), W); }],
 fruit: ['food', 'apple orange fruit peach pear tangerine grape tomato 사과 귤 오렌지 과일 복숭아 배 포도 토마토', (g, c, n) => { put(g, ball(.19), /orange|tangerine|귤|오렌지/i.test(n) ? '#cf9d6c' : /peach|복숭아/i.test(n) ? PNK : /pear|배/.test(n) ? YEL : RED, 0, .18, 0, {s: [1, .93, 1]}); put(g, cyl(.015, .02, .1), BRN, 0, .39); put(g, ball(.06), GRN, .07, .41, 0, {s: [1.2, .4, .7]}); }],
 banana: ['food', 'banana bananas 바나나', g => { put(g, ring(.2, .07, 2.3), YEL, 0, .28, 0, {r: [0, 0, 3.6]}); put(g, ring(.2, .06, 2.1), YEL, 0, .28, .1, {r: [0, .2, 3.7]}); }],
 berry: ['food', 'strawberry strawberries berry blueberry 딸기 블루베리', g => { put(g, pill(.13, .06), RED, 0, .2, 0, {s: [1.1, 1, 1.1]}); put(g, cyl(.02, .15, .07, 6), GRN, 0, .36); }],
 bread: ['food', 'bread toast bagel sandwich croissant 빵 식빵 베이글 샌드위치', g => { put(g, cut([-.18, 0, .18, 0, .18, .22, .23, .3, .19, .38, .09, .41, -.09, .41, -.19, .38, -.23, .3, -.18, .22], .12), TAN, 0, .02); put(g, cut([-.13, 0, .13, 0, .13, .2, .17, .26, .13, .31, -.13, .31, -.17, .26, -.13, .2], .13), W, 0, .06, .012, {bare: 1}); }],
 egg: ['food', 'egg eggs 계란 달걀', g => { put(g, ball(.15), W, -.08, .18, 0, {s: [.9, 1.2, .9]}); put(g, ball(.15), TAN, .1, .17, .1, {s: [.85, 1.12, .85]}); }],
 drink: ['food', 'water coke soda cola sprite cider beverage 물 생수 콜라 사이다 음료 음료수 탄산수', (g, c) => { put(g, cyl(.11, .11, .3), c, 0, .15); put(g, cyl(.05, .11, .1), c, 0, .35); put(g, cyl(.055, .055, .06), W, 0, .43); }],
 cup: ['food', 'coffee latte tea boba ramen ramyeon noodle noodles pasta soup 커피 라떼 차 밀크티 버블티 라면 컵라면 국수 파스타 국', (g, c) => { put(g, cyl(.16, .12, .32), W, 0, .16); put(g, cyl(.153, .135, .13), c, 0, .17, 0, {s: [1.03, 1, 1.03], bare: 1}); put(g, cyl(.15, .17, .06), BRN, 0, .35); }],
 cake: ['food', 'cake dessert pie 케이크 디저트 파이', (g, c) => { put(g, cyl(.2, .2, .12), TAN, 0, .06); put(g, cyl(.2, .2, .12), W, 0, .18); put(g, cyl(.205, .205, .05), c, 0, .26); put(g, ball(.06), RED, 0, .33); }],
 snack: ['food', 'chips snack cookie cookies chocolate candy jelly 과자 쿠키 초콜릿 초코 사탕 젤리 감자칩 간식', (g, c) => { put(g, box(.32, .38, .14, .07), c, 0, .22); put(g, box(.33, .05, .03, .01), W, 0, .42); put(g, box(.33, .05, .03, .01), W, 0, .03); put(g, ball(.09), W, 0, .23, .06, {s: [1, 1, .3], bare: 1}); }],
 icecream: ['food', 'icecream gelato cream 아이스크림', (g, c) => { put(g, cyl(.13, .02, .26), TAN, 0, .13); put(g, ball(.15), c, 0, .32); put(g, ball(.11), W, 0, .45); }],
 carrot: ['food', 'carrot vegetable vegetables lettuce cabbage salad kimchi onion potato 당근 야채 채소 상추 양배추 샐러드 김치 양파 감자', g => { put(g, cyl(.1, .015, .34), '#c99067', 0, .17); for (const a of [-.4, 0, .4]) put(g, ball(.06), GRN, a * .2, .42, 0, {s: [.6, 1.6, .6], r: [0, 0, -a]}); }],
 cheese: ['food', 'cheese butter tofu 치즈 버터 두부', g => { put(g, cut([-.22, 0, .22, 0, .22, .14, -.22, .3], .22), YEL, 0, .02); }],
 meat: ['food', 'meat beef pork chicken steak ham fish salmon egg-roll 고기 소고기 돼지고기 삼겹살 닭고기 치킨 햄 생선 연어', g => { put(g, ball(.2), RED, 0, .2, 0, {s: [1.1, .9, .4]}); put(g, ball(.14), PNK, -.02, .2, .05, {s: [1.1, .9, .3], bare: 1}); put(g, ball(.05), W, .06, .22, .09, {s: [1, 1, .4], bare: 1}); }],
 rice: ['food', 'rice flour sugar salt cereal 쌀 밥 밀가루 설탕 소금 시리얼', (g, c) => { put(g, box(.32, .4, .2, .08), W, 0, .2); put(g, box(.2, .14, .02, .008), c, 0, .2, .1, {bare: 1}); put(g, box(.24, .05, .08, .02), c, 0, .42); }],

 shirt: ['clothes', 'shirt t-shirt tshirt tee top blouse hoodie sweater cardigan knit 티 티셔츠 셔츠 블라우스 후드 후드티 니트 맨투맨 가디건 상의 옷', (g, c) => put(g, cut([-.15, 0, .15, 0, .15, .28, .23, .2, .3, .28, .15, .48, .07, .48, 0, .42, -.07, .48, -.15, .48, -.3, .28, -.23, .2, -.15, .28]), c)],
 coat: ['clothes', 'coat jacket padding blazer 코트 자켓 재킷 패딩', (g, c) => { put(g, cut([-.2, -.16, .2, -.16, .16, .28, .24, .02, .32, .06, .18, .48, -.18, .48, -.32, .06, -.24, .02, -.16, .28], .1), c); put(g, box(.012, .56, .01, .004), INK, 0, .16, .07, {bare: 1}); for (const y of [0, .14, .28]) put(g, ball(.022), W, .05, y, .07, {bare: 1}); }],
 pants: ['clothes', 'pants jeans shorts trousers leggings slacks 바지 청바지 반바지 슬랙스 레깅스', (g, c) => put(g, cut([-.18, -.12, -.04, -.12, 0, .26, .04, -.12, .18, -.12, .16, .46, -.16, .46]), c)],
 dress: ['clothes', 'dress skirt 원피스 치마 스커트 드레스', (g, c) => { put(g, cut([-.24, -.12, .24, -.12, .09, .24, .13, .46, .06, .46, 0, .38, -.06, .46, -.13, .46, -.09, .24]), c); put(g, box(.2, .03, .12, .01), W, 0, .24, 0, {bare: 1}); }],
 shoes: ['clothes', 'shoe shoes sneakers boots sandals loafers 신발 운동화 스니커즈 구두 부츠 샌들 로퍼', (g, c) => { for (const x of [-.11, .11]) { put(g, box(.16, .05, .38, .02), W, x, .025, .02); put(g, ball(.1), c, x, .08, .1, {s: [.78, .8, 1.2]}); put(g, box(.15, .18, .17, .06), c, x, .13, -.08); } }],
 hat: ['clothes', 'hat cap beanie beret 모자 비니 베레모 캡', (g, c) => { put(g, cyl(.28, .28, .03), c, 0, .02); put(g, ball(.18), c, 0, .08, 0, {s: [1, .95, 1]}); put(g, cyl(.185, .185, .04), W, 0, .07); }],
 bag: ['clothes', 'bag purse backpack tote wallet 가방 백팩 에코백 지갑 핸드백', (g, c) => { put(g, ring(.12, .022), BRN, 0, .32); put(g, box(.4, .3, .18, .06), c, 0, .15); put(g, ball(.03), GLD, 0, .2, .09); }],
 socks: ['clothes', 'sock socks tights stockings 양말 스타킹', (g, c) => { for (const x of [-.08, .1]) { put(g, pill(.07, .2), c, x, .22); put(g, pill(.07, .12), c, x, .07, .07, {r: [1.57, 0, 0]}); put(g, cyl(.078, .078, .06), W, x, .33); } }],

 gift: ['etc', 'gift present 선물', (g, c) => { put(g, box(.38, .3, .38, .03), c, 0, .15); put(g, box(.42, .09, .42, .03), c, 0, .32); put(g, box(.07, .38, .43, .015), W, 0, .19); for (const s of [-1, 1]) put(g, ball(.08), W, s * .08, .41, 0, {s: [1.2, .7, .6], r: [0, 0, s * .4]}); }],
 book: ['etc', 'book novel textbook manga 책 소설 만화 문제집', (g, c) => { put(g, box(.32, .44, .12, .02), c, 0, .22); put(g, box(.31, .41, .09, .01), W, .02, .22, 0, {bare: 1}); put(g, box(.16, .05, .01, .004), W, 0, .32, .06, {bare: 1}); }],
 plant: ['etc', 'plant flower flowers cactus 화분 꽃 식물 선인장', g => { put(g, cyl(.15, .11, .2), '#b98f78', 0, .1); for (let i = 0; i < 5; i++) put(g, ball(.08), GRN, Math.sin(i * 1.26) * .1, .32, Math.cos(i * 1.26) * .1, {s: [.6, 1.6, .6], r: [Math.cos(i * 1.26) * .5, 0, -Math.sin(i * 1.26) * .5]}); }],
 candle: ['etc', 'candle diffuser 향초 캔들 디퓨저', (g, c) => { put(g, cyl(.13, .13, .28), c, 0, .14); put(g, cyl(.01, .01, .06), INK, 0, .3); put(g, ball(.045), YEL, 0, .37, 0, {s: [.8, 1.5, .8]}); }],
 headphones: ['etc', 'headphones headphone earphones earbuds airpods 헤드폰 이어폰 에어팟 헤드셋', (g, c) => { put(g, ring(.19, .03, Math.PI), INK, 0, .2); for (const x of [-.19, .19]) put(g, cyl(.11, .11, .08), c, x, .16, 0, {r: [0, 0, 1.57]}); }],
 phone: ['etc', 'phone case charger cable battery 폰 폰케이스 핸드폰 케이스 충전기 배터리', (g, c) => { put(g, box(.25, .46, .05, .024), c, 0, .23); put(g, box(.2, .36, .02, .008), '#c5d0d3', 0, .24, .018, {bare: 1}); }],
 record: ['etc', 'cd vinyl record album lp music 음반 앨범 시디 레코드', (g, c) => { put(g, cyl(.23, .23, .03), INK, 0, .23, 0, {r: [1.57, 0, 0]}); put(g, cyl(.09, .09, .04), c, 0, .23, 0, {r: [1.57, 0, 0], bare: 1}); }],
 mug: ['etc', 'mug bowl plate tumbler 머그 머그컵 컵 그릇 접시 텀블러', (g, c) => { put(g, ring(.09, .025), c, .17, .17); put(g, cyl(.15, .14, .32), c, 0, .16); }],
 tissue: ['etc', 'tissue tissues towel toothpaste toothbrush soap detergent 휴지 티슈 수건 치약 칫솔 비누 세제', g => { put(g, cyl(.19, .19, .3), W, 0, .15); put(g, cyl(.06, .06, .31), TAN, 0, .15, 0, {bare: 1}); }],
 plush: ['etc', 'plush doll toy teddy keyring 인형 장난감 키링', (g, c) => { put(g, ball(.15), c, 0, .14); put(g, ball(.14), c, 0, .35); for (const s of [-1, 1]) { put(g, ball(.055), c, s * .1, .47); put(g, ball(.055), c, s * .13, .18, .06); put(g, ball(.016), INK, s * .05, .37, .13, {bare: 1}); } put(g, ball(.05), W, 0, .32, .11, {bare: 1}); }]
};
const PLAIN = {makeup: ['bottle', 'compact', 'tube'], stationery: ['notebook', 'pen', 'stickers'], food: ['snack', 'rice'], clothes: ['shirt', 'bag'], etc: ['gift']};
export const HANG = new Set(['shirt', 'coat', 'pants', 'dress']);
const TINTS = ['#bd8c86', '#9aa992', '#93a4b0', '#cbb589', '#a696a8', '#b79c83', '#c9b4ac'];
const COLORS = [[/red|빨간|빨강|레드/i, '#b5706a'], [/pink|분홍|핑크/i, '#d3a8a8'], [/orange|주황|coral|코랄/i, '#cc9a72'], [/yellow|노란|노랑/i, '#d6bf83'], [/green|초록|그린|khaki|카키/i, '#8fa285'], [/navy|남색|네이비|denim|jeans|청/i, '#707f92'], [/blue|파란|파랑|블루|하늘/i, '#8fa5b8'], [/purple|violet|보라/i, '#a08fae'], [/white|흰|하얀|화이트|ivory|아이보리/i, '#efe9e1'], [/black|검은|검정|블랙/i, '#5c5654'], [/gr[ae]y|회색|그레이/i, '#a39e9a'], [/brown|갈색|브라운|beige|베이지/i, '#b0957d']];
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
  KINDS[kindOf(name, cat)][2](g, c, name); if (HANG.has(kindOf(name, cat))) put(g, ring(.04, .01), INK, 0, .53); return g;
}
