const $ = id => document.getElementById(id), KEY = 'shopping.v1';
const CATS = {food:'Food', clothes:'Clothes', beauty:'Bath', things:'Things'};
const SKINS = {cherry:['Cherry','#d93a45','#a8232f'], mint:['Mint','#2f7f5b','#1f5f42'], berry:['Berry','#4a62c4','#33479c']};
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const won = n => '₩' + Number(n || 0).toLocaleString('ko-KR');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const make = (name, qty, price) => { const icon = guessIcon(name) || 'gift'; return {id: uid(), name, qty, price, icon, cat: ICONS[icon][0], got: false}; };
const num = (v, min) => v === '' ? null : Math.max(min, Math.round(Number(v)) || min);

let S, tab = 'all', broken = false;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (!S || !Array.isArray(S.items)) S = {items: [make('Strawberry milk', 2, 1800), make('딸기', 1, 9900), make('Ramen', 4, 1200), make('Chocolate cake', 1, 6500), make('Striped socks', 3, 2000), make('Notebook', 1, 4500), make('Hip-hop CD', 1, 18000), make('Lip balm', 1, 7000)], demo: true, memo: '', skin: 'cherry', visits: 0, receipts: []};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); broken = false; } catch { broken = true; } };
S.visits++; save();

const pic = i => i.draw ? drawnURL(i.draw) : iconURL(i.icon);
const img = (src, size) => el('img', {src, width: size, height: size, className: 'px', alt: ''});
const say = t => $('says').textContent = t;
const cost = list => list.reduce((s, i) => s + (i.price || 0) * i.qty, 0);

function render() {
  const left = S.items.filter(i => !i.got), got = S.items.filter(i => i.got);
  document.documentElement.dataset.skin = S.skin;
  document.querySelector('.awning').style.backgroundImage = `url(${awningURL(SKINS[S.skin][1], SKINS[S.skin][2])})`;

  $('tabs').replaceChildren(...[['all', 'All'], ...Object.entries(CATS)].map(([k, t]) =>
    el('button', {type: 'button', textContent: t, ariaPressed: String(tab === k), onclick: () => { tab = k; render(); }})));

  const shown = left.filter(i => tab === 'all' || i.cat === tab), shelf = $('shelf');
  shelf.replaceChildren();
  if (!shown.length) shelf.append(el('p', {className: 'empty', textContent: left.length ? 'Nothing on this shelf.' : got.length ? 'Everything is in the basket. Time to check out.' : 'The shop is empty. Type something you need above.'}));
  for (const i of shown) {
    const b = el('button', {type: 'button', className: 'cell', title: i.name, onclick: () => toggle(i, b)}, img(pic(i), 60),
      el('span', {className: 'tag'}, el('b', {textContent: i.name}), el('span', {textContent: i.price ? won(i.price) : ''})));
    b.dataset.id = i.id; b.setAttribute('aria-label', `Put ${i.name} in the basket`);
    if (i.qty > 1) b.append(el('span', {className: 'many', textContent: 'x' + i.qty}));
    shelf.append(b);
  }
  fillShelf(shown.length);

  $('inside').replaceChildren(...got.slice(-9).map(i => {
    const b = el('button', {type: 'button', title: `Put ${i.name} back`, onclick: () => toggle(i, b)}, img(pic(i), 40));
    b.setAttribute('aria-label', `Put ${i.name} back on the shelf`); return b;
  }));
  $('count').textContent = got.length ? `${got.length} in here` : 'empty';
  $('checkout').disabled = !got.length;

  $('list').replaceChildren(...[...left, ...got].map(i => {
    const box = el('input', {type: 'checkbox', checked: i.got, onchange: () => toggle(i, box)});
    const edit = el('button', {type: 'button', className: 'link', textContent: 'edit', onclick: () => openEdit(i)});
    edit.setAttribute('aria-label', `Edit ${i.name}`);
    return el('li', {className: i.got ? 'got' : ''}, el('label', {}, box, el('span', {textContent: i.name + (i.qty > 1 ? ` x${i.qty}` : '')})), edit);
  }));
  if (!S.items.length) $('list').append(el('li', {textContent: 'Nothing yet.'}));
  $('sums').replaceChildren(el('dt', {textContent: 'On the shelf'}), el('dd', {textContent: won(cost(left))}), el('dt', {textContent: 'In the basket'}), el('dd', {textContent: won(cost(got))}));
  $('demo').hidden = !S.demo;

  $('receipts').replaceChildren(...S.receipts.slice(-6).reverse().map(r => el('li', {}, el('button', {type: 'button', className: 'link', textContent: new Date(r.at).toLocaleDateString('en-US', {month: 'short', day: 'numeric'}), onclick: () => showReceipt(r, false)}), el('span', {textContent: won(cost(r.items))}))));
  if (!S.receipts.length) $('receipts').append(el('li', {textContent: 'None yet.'}));
  $('skins').replaceChildren(...Object.entries(SKINS).map(([k, v]) => { const b = el('button', {type: 'button', textContent: v[0], ariaPressed: String(S.skin === k), onclick: () => { S.skin = k; commit(); }}); b.style.background = v[1]; return b; }));

  const news = broken ? 'This browser is not saving your list. Turn off private browsing to keep it.' : left.length ? `Today's shopping news: ${left.length} ${left.length === 1 ? 'thing' : 'things'} left to find! Next up: ${left.slice(0, 5).map(i => i.name).join(', ')}` : 'Today\'s shopping news: all done! Go home and have a snack.';
  if ($('ticker').textContent !== news) $('ticker').textContent = news;
}
function commit() { save(); render(); }

// Empty spots keep every plank full width, with at least two or three rows.
function fillShelf(n) {
  const shelf = $('shelf'); shelf.querySelectorAll('.spare').forEach(x => x.remove());
  const cols = getComputedStyle(shelf).gridTemplateColumns.split(' ').length, total = Math.max(innerWidth > 760 ? 3 : 2, Math.ceil(n / cols)) * cols;
  for (let k = n; k < total; k++) shelf.append(el('div', {className: 'cell spare'}, el('div', {className: 'gap'}), el('div', {className: 'blank'})));
}
let wide = innerWidth;
addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; fillShelf($('shelf').querySelectorAll('button').length); } });

function fly(src, from, to) {
  if (calm || !to) return;
  const f = img(src, 60); f.classList.add('fly'); f.style.left = from.left + from.width / 2 - 30 + 'px'; f.style.top = from.top + 'px'; document.body.append(f);
  const x = to.left + to.width / 2 - from.left - from.width / 2, y = to.top - from.top;
  f.animate([{transform: 'none'}, {transform: `translate(${x / 2}px,${Math.min(0, y) / 2 - 60}px)`, offset: .45}, {transform: `translate(${x}px,${y}px) scale(.6)`}], {duration: 520, easing: 'ease-in-out'}).onfinish = () => f.remove();
}
function toggle(i, from) {
  const rect = from.getBoundingClientRect(); i.got = !i.got;
  fly(pic(i), rect, i.got ? document.querySelector('.basket').getBoundingClientRect() : $('shelf').getBoundingClientRect());
  commit();
  const left = S.items.filter(x => !x.got).length;
  say(!i.got ? `${i.name}, back on the shelf.` : left ? `${i.name}, got it. ${left} to go.` : 'That is everything! Shall I ring it up?');
}

$('name').oninput = () => $('preview').src = iconURL(guessIcon($('name').value) || 'gift');
$('add').onsubmit = e => {
  e.preventDefault(); const name = $('name').value.trim(); if (!name) return;
  const i = make(name, num($('qty').value, 1) || 1, num($('price').value, 0));
  const from = $('preview').getBoundingClientRect(), src = pic(i), known = guessIcon(name);
  S.items.push(i); if (tab !== 'all') tab = i.cat; commit();
  const spot = $('shelf').querySelector(`[data-id="${i.id}"]`); fly(src, from, spot && spot.getBoundingClientRect());
  say(known ? `${name}, on the shelf!` : `I have never seen ${name}. Press edit to draw it for me.`);
  $('add').reset(); $('name').oninput(); $('name').focus();
};
$('clear').onclick = () => { S.items = []; S.demo = false; commit(); say('All clean. What do you need?'); };
$('memo').value = S.memo || ''; $('memo').oninput = () => { S.memo = $('memo').value; save(); };

/* edit window */
let cur, draft, ink = 'R';
const prev = () => { $('ePrev').src = pic(draft); };
Object.entries(CATS).forEach(([k, t]) => $('eCat').append(el('option', {value: k, textContent: t})));
function openEdit(i) {
  cur = i; draft = {icon: i.icon, draw: i.draw || ''};
  $('eName').value = i.name; $('eQty').value = i.qty; $('ePrice').value = i.price ?? ''; $('eCat').value = i.cat;
  $('picker').hidden = $('draw').hidden = true; prev(); $('edit').returnValue = ''; $('edit').showModal();
}
$('edit').onclose = () => {
  if ($('edit').returnValue !== 'save') return;
  Object.assign(cur, {name: $('eName').value.trim() || cur.name, qty: num($('eQty').value, 1) || 1, price: num($('ePrice').value, 0), cat: $('eCat').value, icon: draft.icon, draw: /[^.]/.test(draft.draw) ? draft.draw : ''});
  S.demo = false; commit(); say(`${cur.name}, all updated.`);
};
$('remove').onclick = () => { S.items = S.items.filter(x => x !== cur); $('edit').close(''); commit(); say(`${cur.name} is off the list.`); };
$('pickTab').onclick = () => { $('picker').hidden = false; $('draw').hidden = true; picker(); };
function picker() {
  $('picker').replaceChildren(...Object.keys(ICONS).map(k => { const b = el('button', {type: 'button', ariaPressed: String(!draft.draw && draft.icon === k), onclick: () => { draft = {icon: k, draw: ''}; $('eCat').value = ICONS[k][0]; prev(); $('picker').querySelectorAll('button').forEach(x => x.ariaPressed = String(x === b)); }}, img(iconURL(k), 40)); b.setAttribute('aria-label', k); return b; }));
}
$('drawTab').onclick = () => { $('picker').hidden = true; $('draw').hidden = false; if (!draft.draw) draft.draw = '.'.repeat(256); inks(); pad(); };
function inks() {
  $('inks').replaceChildren(...[...Object.keys(INK), '.'].map(k => { const b = el('button', {type: 'button', ariaPressed: String(ink === k), onclick: () => { ink = k; inks(); }}); if (k === '.') b.textContent = 'rub'; else b.style.background = INK[k]; b.setAttribute('aria-label', k === '.' ? 'Eraser' : 'Color ' + INK[k]); return b; }));
}
function pad() {
  const t = $('pad').getContext('2d');
  [...draft.draw].forEach((k, n) => { const x = n % 16, y = (n / 16) | 0; t.fillStyle = k === '.' ? ((x + y) % 2 ? '#f4eeee' : '#fff') : INK[k]; t.fillRect(x * 16, y * 16, 16, 16); });
}
let last = null;
function dab(e) {
  const r = $('pad').getBoundingClientRect(), b = $('pad').clientLeft, w = $('pad').clientWidth;
  const at = [Math.floor((e.clientX - r.left - b) / w * 16), Math.floor((e.clientY - r.top - b) / w * 16)], a = [...draft.draw], from = last || at;
  const n = Math.max(Math.abs(at[0] - from[0]), Math.abs(at[1] - from[1])) || 1;
  for (let k = 0; k <= n; k++) { const x = Math.round(from[0] + (at[0] - from[0]) * k / n), y = Math.round(from[1] + (at[1] - from[1]) * k / n); if (x >= 0 && y >= 0 && x < 16 && y < 16) a[y * 16 + x] = ink; }
  last = at; draft.draw = a.join(''); pad();
}
$('pad').onpointerdown = e => { $('pad').setPointerCapture(e.pointerId); last = null; dab(e); };
$('pad').onpointermove = e => { if (e.buttons) dab(e); };
$('pad').onpointerup = $('pad').onpointercancel = () => { last = null; prev(); };
$('wipe').onclick = () => { draft.draw = '.'.repeat(256); pad(); prev(); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close(''));

/* checkout */
function showReceipt(r, fresh) {
  $('paper').replaceChildren(el('h3', {textContent: "Michelle's little shop"}), el('h3', {textContent: new Date(r.at).toLocaleString('en-US', {dateStyle: 'medium', timeStyle: 'short'})}),
    ...r.items.map(i => el('div', {}, el('span', {textContent: i.name + (i.qty > 1 ? ` x${i.qty}` : '')}), el('span', {textContent: i.price ? won(i.price * i.qty) : ''}))),
    el('div', {}, el('span', {textContent: 'Total'}), el('span', {textContent: won(cost(r.items))})));
  $('finish').hidden = !fresh; $('receipt').showModal();
}
const bought = () => ({at: Date.now(), items: S.items.filter(i => i.got).map(({name, qty, price}) => ({name, qty, price}))});
$('checkout').onclick = () => showReceipt(bought(), true);
$('finish').onclick = () => { S.receipts.push(bought()); S.receipts = S.receipts.slice(-50); S.items = S.items.filter(i => !i.got); S.demo = false; $('receipt').close(); commit(); say('Thank you, come again!'); };

/* opening the shop */
$('bunny').src = bunnyURL(false);
if (!calm) setInterval(() => { $('bunny').src = bunnyURL(true); setTimeout(() => $('bunny').src = bunnyURL(false), 140); }, 4200);
$('today').textContent = new Date().toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'});
$('visits').replaceChildren(...String(S.visits).padStart(5, '0').split('').map(d => el('i', {textContent: d})));
say(S.items.length ? 'Welcome! Tap something to put it in your basket.' : 'Welcome! What do you need today?');
$('name').oninput(); render();
