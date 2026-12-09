// Every picture is drawn from a few shapes on a 20x20 grid; the outline is added automatically.
// r = box (x y w h), e = oval (x y w h), p = polygon, l = line, X = erase box, E = erase oval
const INK = {K:'#4a2b2b',R:'#e0444f',D:'#a8232f',P:'#ffa9b8',O:'#f5924a',Y:'#ffd25e',y:'#fff0bd',G:'#6fb75a',g:'#3f8147',l:'#b9e08c',B:'#5b8fd9',b:'#a9d8f5',V:'#9a7bd0',W:'#ffffff',w:'#d8d3d6',N:'#8a5233',n:'#dca568'};

const ICONS = {
 milk:['food','r W 5 7 10 11;p W 5 8 8 3 12 3 15 8;r w 8 2 4 2;r B 5 10 10 4;e W 8 10 4 4','milk 우유 yogurt 요거트 요구르트'],
 bread:['food','e n 2 4 9 8;e n 9 4 9 8;r n 4 8 12 10;e y 4 6 7 5;e y 9 6 7 5;r y 6 8 8 8','bread toast bagel 빵 식빵 베이글'],
 egg:['food','e y 4 3 12 15;e W 7 6 3 4','egg 계란 달걀'],
 apple:['food','e R 2 6 10 12;e R 8 6 10 12;l N 10 3 10 7;e G 11 2 6 4;e P 4 8 2 4','apple 사과'],
 banana:['food','e Y 2 1 16 17;E - -2 -3 16 16;r N 16 4 2 3','banana 바나나'],
 strawberry:['food','e R 3 4 14 9;p R 3 9 17 9 11 18 9 18;e G 5 2 10 4;r Y 6 8 1 1;r Y 10 8 1 1;r Y 14 8 1 1;r Y 8 11 1 1;r Y 12 11 1 1;r Y 10 14 1 1','strawberry strawberries berries 딸기'],
 orange:['food','e O 3 4 15 14;e G 10 2 6 3;e Y 6 7 2 3','orange tangerine mandarin fruit 귤 오렌지 과일'],
 carrot:['food','p O 5 7 15 7 11 18 9 18;l D 7 10 9 10;l D 11 13 12 13;e G 4 2 5 6;e g 8 1 4 7;e G 11 2 5 6','carrot 당근'],
 greens:['food','e G 2 3 16 15;e l 5 6 10 11;l g 10 7 10 16;l g 10 12 7 9;l g 10 12 13 9','lettuce cabbage spinach salad vegetable kimchi 상추 배추 양배추 시금치 샐러드 야채 채소 김치'],
 meat:['food','e R 2 4 16 13;e P 4 6 12 9;e W 11 8 4 4','meat beef pork steak chicken bacon ham 고기 소고기 돼지고기 삼겹살 닭 닭고기 햄'],
 fish:['food','e b 1 5 13 10;p b 11 10 18 4 18 16;r K 4 9 1 1;l B 8 7 8 12','fish salmon tuna shrimp 생선 연어 참치 새우'],
 rice:['food','e W 3 5 14 14;r W 6 2 8 5;r R 5 5 10 1;e Y 7 9 6 6','rice flour sugar 쌀 밥 밀가루 설탕'],
 ramen:['food','p R 3 6 17 6 15 18 5 18;r W 3 4 14 3;r Y 6 10 8 4','ramen ramyeon noodles noodle pasta 라면 컵라면 국수 파스타'],
 coffee:['food','p W 5 6 15 6 14 18 6 18;r N 4 4 12 3;r N 6 2 8 2;r n 6 9 8 5','coffee latte espresso 커피 라떼 아메리카노'],
 boba:['food','p n 4 6 16 6 14 18 6 18;r W 4 5 12 2;l P 12 1 10 5;r K 7 15 2 2;r K 11 15 2 2;r K 9 12 2 2','tea boba 버블티 밀크티 차'],
 water:['food','r b 6 7 8 11;r b 8 4 4 4;r B 8 2 4 2;r W 6 10 8 4','water juice 물 생수 주스'],
 soda:['food','r R 5 3 10 15;r w 6 2 8 2;r w 6 17 8 1;e W 7 7 6 6','soda coke cola cider 콜라 사이다 탄산수 음료수'],
 cake:['food','r y 3 9 14 9;r P 3 8 14 3;r R 3 13 14 2;r P 4 11 2 2;r P 10 11 2 1;e R 8 3 5 5','cake dessert 케이크 디저트'],
 cookie:['food','e n 2 3 16 15;r N 6 7 2 2;r N 12 6 2 2;r N 9 11 2 2;r N 5 13 2 2;r N 13 12 2 2','cookie biscuit 쿠키 비스킷'],
 icecream:['food','p n 5 10 15 10 11 18 9 18;e P 4 3 12 10;e R 9 1 4 4','ice cream icecream gelato 아이스크림'],
 chocolate:['food','r N 4 2 12 16;l n 10 2 10 9;l n 4 6 15 6;r R 4 10 12 8;r Y 6 13 8 2','chocolate candy 초콜릿 초코 사탕 젤리'],
 chips:['food','r Y 4 3 12 15;r O 4 3 12 2;r O 4 16 12 2;e R 6 7 8 6','chips snack popcorn 과자 감자칩 팝콘 스낵'],
 cheese:['food','p Y 2 10 14 3 18 10;r Y 2 10 16 7;e O 4 11 4 4;e O 11 12 4 4','cheese butter 치즈 버터'],
 shirt:['clothes','p B 2 7 7 3 13 3 18 7 16 11 14 9 14 18 6 18 6 9 4 11;e W 8 2 4 3','shirt t-shirt tee top hoodie sweater jacket coat cardigan 티셔츠 셔츠 후드티 후드 니트 맨투맨 자켓 코트 옷'],
 pants:['clothes','r B 5 3 10 5;p B 5 7 10 7 9 18 4 18;p B 10 7 15 7 16 18 11 18;r n 5 3 10 1','pants jeans shorts trousers leggings 바지 청바지 반바지'],
 dress:['clothes','r P 7 3 6 6;p P 7 8 13 8 18 18 2 18;r R 7 8 6 1;X - 9 2 2 3','dress skirt 원피스 치마 스커트 드레스'],
 shoes:['clothes','p R 2 7 7 7 10 12 18 13 18 16 2 16;r W 2 15 16 3;l W 8 9 9 9;l W 9 11 11 11','shoe shoes sneakers boots sandals 신발 운동화 구두 부츠'],
 socks:['clothes','r W 6 2 7 11;e W 6 9 12 9;r R 6 4 7 1;r R 6 6 7 1;e P 6 12 5 5','sock socks tights 양말 스타킹'],
 hat:['clothes','e R 3 4 13 16;X - 0 12 20 8;r D 9 11 10 2','hat cap beanie 모자 비니'],
 bag:['clothes','e N 5 2 10 12;E - 7 4 6 9;r R 2 8 16 10;r D 2 8 16 2;r Y 9 10 2 3','bag purse backpack tote wallet 가방 백팩 에코백 지갑'],
 ring:['clothes','e Y 3 6 14 13;E - 6 9 8 7;p b 5 5 8 2 12 2 15 5 10 10','ring necklace earrings bracelet jewelry 반지 목걸이 귀걸이 팔찌'],
 lipstick:['beauty','r K 6 11 8 7;r Y 7 8 6 3;p R 7 8 7 4 11 2 13 3 13 8','lipstick lip tint balm makeup 립스틱 틴트 립밤 화장품'],
 lotion:['beauty','r P 5 8 10 10;r W 9 4 2 4;r W 6 3 6 2;r W 6 11 8 4','lotion shampoo conditioner soap cream sunscreen toner perfume wash detergent 로션 샴푸 린스 비누 크림 선크림 토너 향수 세제'],
 tissue:['beauty','e W 3 3 14 15;e w 7 7 6 7;E - 8 8 4 5','tissue tissues toilet paper towel 휴지 화장지 티슈 수건'],
 pencil:['things','p Y 4 12 13 3 17 7 8 16;p n 4 12 8 16 3 17;p P 13 3 15 1 19 5 17 7','pencil pen marker highlighter eraser 연필 펜 볼펜 샤프 형광펜 지우개'],
 notebook:['things','r B 4 2 12 16;r W 7 5 7 4;l W 5 2 5 17','notebook planner diary paper sketchbook 노트 공책 플래너 다이어리 스케치북'],
 book:['things','r D 4 2 12 16;r W 5 15 11 2;r Y 7 5 6 4','book novel textbook 책 소설 문제집 교과서'],
 headphones:['things','e V 3 2 14 16;E - 5 4 10 14;X - 0 11 20 9;r R 2 10 4 8;r R 14 10 4 8','headphones headphone earphones earbuds airpods 헤드폰 이어폰 에어팟'],
 phone:['things','r P 5 1 10 18;r b 7 4 6 11;r W 9 16 2 2','phone case charger cable 폰케이스 케이스 충전기'],
 record:['things','e K 2 2 16 16;e R 6 6 8 8;r W 9 9 2 2;l w 5 6 6 5;l w 13 14 14 13','cd vinyl record album lp 음반 앨범 시디'],
 plant:['things','e G 2 5 8 6;e G 10 4 8 6;e g 7 1 6 11;p O 5 11 15 11 13 18 7 18','plant flower flowers cactus 화분 꽃 식물'],
 candle:['things','e Y 8 2 4 6;r N 10 7 1 2;r V 5 9 10 9;r W 7 12 6 3','candle 향초 캔들'],
 mug:['things','e W 10 7 8 9;E - 12 9 4 5;r W 3 5 11 13;e R 5 9 4 4;e R 8 9 4 4;p R 5 12 12 12 9 15 8 15','mug cup plate bowl 머그컵 컵 접시 그릇'],
 gift:['things','r P 3 8 14 10;r P 2 6 16 3;r R 9 6 2 12;e R 4 2 6 4;e R 10 2 6 4','gift present 선물']
};

function raster(spec, w, h, outline = true) {
  const g = new Array(w * h).fill('');
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) g[y * w + x] = c; };
  for (const part of spec.split(';')) {
    const [k, col, ...s] = part.trim().split(' '), n = s.map(Number), c = k === 'X' || k === 'E' ? '' : col;
    if (k === 'l') {
      let [x, y, X, Y] = n; const t = Math.max(Math.abs(X - x), Math.abs(Y - y)) || 1;
      for (let i = 0; i <= t; i++) set(Math.round(x + (X - x) * i / t), Math.round(y + (Y - y) * i / t), c);
    } else for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = x + .5, b = y + .5; let hit = false;
      if (k === 'r' || k === 'X') hit = a > n[0] && b > n[1] && a < n[0] + n[2] && b < n[1] + n[3];
      else if (k === 'e' || k === 'E') hit = ((a - n[0] - n[2] / 2) / (n[2] / 2)) ** 2 + ((b - n[1] - n[3] / 2) / (n[3] / 2)) ** 2 <= 1;
      else if (k === 'p') for (let i = 0, j = n.length - 2; i < n.length; j = i, i += 2)
        if ((n[i + 1] > b) !== (n[j + 1] > b) && a < (n[j] - n[i]) * (b - n[i + 1]) / (n[j + 1] - n[i + 1]) + n[i]) hit = !hit;
      if (hit) set(x, y, c);
    }
  }
  return paint(outline ? addOutline(g, w, h) : g, w, h);
}
function addOutline(g, w, h) {
  return g.map((c, i) => {
    if (c) return c; const x = i % w, y = (i / w) | 0;
    return (x && g[i - 1]) || (x < w - 1 && g[i + 1]) || (y && g[i - w]) || (y < h - 1 && g[i + w]) ? 'K' : '';
  });
}
function paint(g, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = c.getContext('2d');
  g.forEach((k, i) => { if (k) { t.fillStyle = INK[k] || k; t.fillRect(i % w, (i / w) | 0, 1, 1); } });
  return c.toDataURL();
}
const spriteCache = {};
const iconURL = id => spriteCache[id] ||= raster((ICONS[id] || ICONS.gift)[1], 20, 20);
// A hand-drawn picture is 256 letters (16x16); '.' is empty.
const drawnURL = d => spriteCache[d] ||= (() => {
  const g = new Array(400).fill('');
  [...d].forEach((k, i) => { if (k !== '.') g[(((i / 16) | 0) + 2) * 20 + i % 16 + 2] = k; });
  return paint(addOutline(g, 20, 20), 20, 20);
})();
const bunnyURL = shut => raster('e W 8 1 6 15;e W 18 1 6 15;e P 10 4 2 9;e P 20 4 2 9;e W 6 22 20 14;e W 5 10 22 16;p R 9 25 23 25 25 32 7 32;r W 13 28 6 3;e P 7 19 4 3;e P 21 19 4 3;'
  + (shut ? 'r K 10 18 3 1;r K 19 18 3 1' : 'r K 11 16 2 3;r K 19 16 2 3') + ';r R 15 19 2 1;r K 14 21 1 1;r K 17 21 1 1;r K 15 22 2 1', 32, 32);
const awningURL = (a, b) => {
  const g = new Array(32 * 22).fill('');
  for (let x = 0; x < 32; x++) { const dx = x % 16 + .5 - 8, end = 13 + Math.floor(Math.sqrt(64 - dx * dx) * .8);
    for (let y = 0; y <= end; y++) g[y * 32 + x] = y === end || x % 16 === 0 && y > 12 ? 'K' : y > end - 3 ? (x < 16 ? b : '#d8d3d6') : x < 16 ? a : 'W'; }
  return paint(g, 32, 22);
};

// Pick a picture from a name. In English and Korean the main noun comes last
// ("chocolate milk", "초코 우유"), so the match that ends latest wins; ties go to the longer word.
function guessIcon(name) {
  const s = name.toLowerCase().normalize('NFC'); let best = null, at = 0, len = 0;
  for (const id in ICONS) for (const raw of ICONS[id][2].split(' ')) {
    const w = raw.replace(' ', ' '); let end = 0;
    if (/[a-z]/.test(w)) { for (const m of s.matchAll(new RegExp('(?<![a-z])' + w + '(s|es)?(?![a-z])', 'g'))) end = m.index + m[0].length; }
    else { const i = s.lastIndexOf(w); // one-syllable Korean words must start a word: 물 should not match 선물
      if (i >= 0 && (w.length > 1 || i === 0 || s[i - 1] === ' ')) end = i + w.length; }
    if (end > at || end && end === at && w.length > len) { best = id; at = end; len = w.length; }
  }
  return best;
}
