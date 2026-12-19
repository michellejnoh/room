// The sky outside follows the real time and weather where you are.
import * as THREE from 'three';
const {sin, cos, PI, min, max, abs, exp} = Math, clamp = (v, a, b) => min(b, max(a, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const C = h => new THREE.Color(h);
const PAL = {night: [C('#222638'), C('#45465a')], day: [C('#8aa3bb'), C('#dad4cd')], gold: [C('#69668a'), C('#d9a28f')], grey: [C('#8f9198'), C('#b9b7b5')], greyN: [C('#26262d'), C('#3d3c44')], fog: [C('#bdbab6'), C('#c9c6c2')]};
const LIGHT = {hemi: [C('#fffaf7'), C('#ffe5d6'), C('#8a83a2')], sun: [C('#ffeede'), C('#ffbf9c'), C('#857fae')]};
const KEY = 'room.sky.v1', q = new URLSearchParams(location.search);

export function makeSky(cvs) {
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
  async function weather() {
    if (st.lat == null) return;
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${st.lat.toFixed(3)}&longitude=${st.lon.toFixed(3)}&current=weather_code,cloud_cover&daily=sunrise,sunset&timezone=auto&forecast_days=1`), j = await r.json();
      const hrs = s => { const m = /T(\d+):(\d+)/.exec(s); return m ? +m[1] + m[2] / 60 : null; };
      Object.assign(st, {code: j.current.weather_code, cover: j.current.cloud_cover / 100, rise: hrs(j.daily.sunrise[0]), set: hrs(j.daily.sunset[0]), off: j.utc_offset_seconds, at: Date.now()}); save();
    } catch {}
  }
  function locate() { if (!navigator.geolocation || st.asked) return; st.asked = 1; save(); navigator.geolocation.getCurrentPosition(p => { st.lat = p.coords.latitude; st.lon = p.coords.longitude; save(); weather(); }, () => {}, {maximumAge: 36e5, timeout: 15000}); }
  // ask once: a stored place is reused on every visit
  if (st.lat == null) locate(); else weather(); setInterval(weather, 15 * 6e4);

  // what is happening up there right now
  const s = {top: C('#000'), hor: C('#000'), hemi: C('#fff'), sun: C('#fff'), dark: 0, cover: 0, wet: 0, snow: 0, fog: 0, storm: 0, flash: 0, day: 1, hour: 12};
  const W = {clear: [0, 0], cloud: [3, .85], rain: [63, .95], snow: [73, .95], storm: [95, 1], fog: [45, 1]};
  let flashT = 6, clouds = [], stars = [];
  const SW = 520, SH = 240;
  for (let i = 0; i < 24; i++) { const P = [], flat = i >= 16, n = flat ? 60 : 110; for (let j = 0; j < n; j++) { const u = (Math.random() + Math.random() + Math.random()) / 3 - .5, H = flat ? 26 : 120 * Math.pow(Math.max(0, 1 - (u * 2.1) ** 2), .75), y = 175 - Math.random() ** .8 * H, r = (flat ? 22 : 16) + Math.random() * (flat ? 26 : 30) * (1 - Math.abs(u)); P.push([SW / 2 + u * (flat ? 470 : 360), y, r]); } P.sort((p, q) => q[1] - p[1]); clouds.push({x: Math.random() * 1.3, y: flat ? .3 + Math.random() * .25 : .04 + Math.random() * .4, k: .55 + Math.random() * .8, v: .003 + Math.random() * .005, n: P, flat, img: document.createElement('canvas')}); }
  let paintKey = '';
  // each cloud sprite is repainted on its own, a couple per sky frame, so a change of light never costs one long frame
  let todo = [], pal = null;
  function paint(c, lite, base, shade) { { const cv = c.img; cv.width = SW; cv.height = SH; const x = cv.getContext('2d'); for (const [px, py, r] of c.n) { const t = Math.min(1, Math.max(0, (175 - py) / 120)), col = shade.clone().lerp(base, Math.min(1, t * 1.6)).lerp(lite, Math.max(0, t - .45) * 1.6), g = x.createRadialGradient(px - r * .3, py - r * .35, r * .1, px, py, r), h = '#' + col.getHexString(); g.addColorStop(0, h + 'f0'); g.addColorStop(.55, h + 'b0'); g.addColorStop(1, h + '00'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); } x.globalCompositeOperation = 'destination-out'; const f = x.createLinearGradient(0, 168, 0, 200); f.addColorStop(0, '#0000'); f.addColorStop(1, '#000f'); x.fillStyle = f; x.fillRect(0, 168, SW, SH); x.globalCompositeOperation = 'source-over'; } }
  for (let i = 0; i < 110; i++) stars.push([Math.random(), Math.random() * .6, Math.random()]);
  function update(dt) {
    const now = Date.now(), hour = st.off != null ? ((now / 1000 + st.off) % 86400 + 86400) % 86400 / 3600 : new Date().getHours() + new Date().getMinutes() / 60;
    let h = hour; const force = {night: 0, dawn: st.rise ?? 6.8, day: 13, dusk: st.set ?? 18.2}[q.get('sky')]; if (force != null) h = force; if (q.get('hour')) h = +q.get('hour');
    const rise = st.rise ?? 6.8, set = st.set ?? 18.2;
    let [code, cover] = [st.code ?? 1, st.cover ?? .2]; const f = W[q.get('wx')]; if (f) [code, cover] = f; else if (st.lat == null && !q.get('wx')) [code, cover] = [1, .25];
    const wet = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95 ? (code <= 55 ? .5 : 1) : 0, snow = (code >= 71 && code <= 77) || code === 85 || code === 86 ? 1 : 0, fog = code === 45 || code === 48 ? 1 : 0, storm = code >= 95 ? 1 : 0;
    const day = sm(rise - .6, rise + .7, h) * (1 - sm(set - .7, set + .6, h)), gold = clamp(exp(-(((h - rise) / .75) ** 2)) + exp(-(((h - set) / .75) ** 2)), 0, 1), grey = clamp(max(cover * .85, wet, snow * .85), 0, 1);
    const k = s.ready ? clamp(1 - exp(-dt * 1.5), 0, 1) : 1, mix = i => { const c = PAL.night[i].clone().lerp(PAL.day[i], day).lerp(PAL.gold[i], gold * (1 - grey * .8) * .85); c.lerp(PAL.greyN[i].clone().lerp(PAL.grey[i], day), grey * .8); return c.lerp(PAL.fog[i].clone().multiplyScalar(.35 + .65 * day), fog * .9); };
    s.top.lerp(mix(0), k); s.hor.lerp(mix(1), k); const lt = (L, x) => L[2].clone().lerp(L[0], day).lerp(L[1], gold * (1 - grey) * .7);
    s.hemi.lerp(lt(LIGHT.hemi), k); s.sun.lerp(lt(LIGHT.sun), k);
    for (const [key, v] of [['dark', 1 - day], ['cover', fog ? 1 : cover], ['wet', wet], ['snow', snow], ['fog', fog], ['storm', storm], ['day', day]]) s[key] += (v - s[key]) * k;
    s.ready = 1; s.hour = h; s.rise = rise; s.set = set; s.flash *= exp(-dt * 7); if (storm && (flashT -= dt) < 0) { flashT = 5 + Math.random() * 9; s.flash = 1; s.boltX = .15 + Math.random() * .7; }
    draw(dt, rise, set, h);
    return s;
  }
  const x = cvs.getContext('2d'); let acc = 1, w = 0, ht = 0;
  function draw(dt, rise, set, h) {
    if ((acc += dt) < 1 / 20) return; acc = 0;
    { const cw = cvs.clientWidth || innerWidth, ch = cvs.clientHeight || innerHeight; if (w !== cw || ht !== ch) { w = cvs.width = cw; ht = cvs.height = ch; } }
    const g = x.createLinearGradient(0, 0, 0, ht); g.addColorStop(0, '#' + s.top.getHexString()); g.addColorStop(.75, '#' + s.hor.getHexString()); g.addColorStop(1, '#' + s.hor.getHexString()); x.fillStyle = g; x.fillRect(0, 0, w, ht);
    const clear = 1 - s.cover;
    if (s.dark > .4) { x.fillStyle = '#efe8dc'; for (const [u, v, b] of stars) { x.globalAlpha = (s.dark - .4) / .6 * clear * (.35 + .65 * b) * (.75 + .25 * sin(performance.now() / 900 + b * 20)); x.fillRect(u * w, v * ht, 1.6, 1.6); } }
    // sun by day, moon by night, arcing across
    const dayU = clamp((h - rise) / (set - rise), 0, 1), nightU = ((h - set + 24) % 24) / ((rise - set + 24) % 24 || 12), u = s.day > .5 ? dayU : nightU, R = min(w, ht) * .035;
    x.globalAlpha = clamp(clear * 1.3 - .2, 0, 1) * (1 - s.fog); const sx = w * (.12 + u * .76), sy = ht * (.42 - sin(u * PI) * .3);
    if (s.day > .5) { const r = x.createRadialGradient(sx, sy, 0, sx, sy, R * 4); r.addColorStop(0, '#fff3dcaa'); r.addColorStop(1, '#fff3dc00'); x.fillStyle = r; x.fillRect(sx - R * 4, sy - R * 4, R * 8, R * 8); x.fillStyle = '#f6ead6'; x.beginPath(); x.arc(sx, sy, R, 0, 7); x.fill(); }
    else { x.fillStyle = '#e4ddd2'; x.beginPath(); x.arc(sx, sy, R * .8, 0, 7); x.fill(); x.fillStyle = '#' + s.top.getHexString(); x.beginPath(); x.arc(sx + R * .35, sy - R * .15, R * .7, 0, 7); x.fill(); }
    // clouds: more of them, greyer and lower, as the sky closes in
    const n = Math.round(2 + s.cover * s.cover * 14 + s.cover * 8), cc = s.hor.clone().lerp(C('#f4efe9'), .5 * s.day + .1).lerp(s.top, s.wet * .35);
    x.fillStyle = '#' + cc.getHexString();
    const lite = cc.clone().lerp(C('#fbf6ef'), .55 * s.day + .1).lerp(C('#f2c9b4'), clamp(1 - abs(s.day - .5) * 2.2, 0, 1) * .5), shade = cc.clone().lerp(s.top, .4).lerp(C('#6b6470'), s.wet * .35), key = [lite, cc, shade].map(c => c.getHexString().replace(/(.)./g, '$1')).join('');
    if (key !== paintKey) { const first = !paintKey; paintKey = key; pal = [lite, cc, shade]; todo = clouds.slice(); if (first) while (todo.length) paint(todo.pop(), ...pal); }
    for (let i = 0; i < 2 && todo.length; i++) paint(todo.pop(), ...pal);
    for (let i = 0; i < n; i++) { const c = clouds[i % clouds.length]; c.x = (c.x + c.v * dt * 3 * (1 + s.storm * 1.5)) % 1.3; /* clouds drift slowly; a storm hurries them */ const k = c.k * min(w, ht) / SW * (.72 + s.cover * .5), cx = (c.x - .15) * w, cy = (c.y + s.cover * .06) * ht; x.globalAlpha = (.55 + s.cover * .45) * (1 - s.fog * .5); x.drawImage(c.img, cx - SW * k / 2, cy - SH * k / 2, SW * k, SH * k); }
    x.fillStyle = '#' + cc.getHexString();
    x.globalAlpha = s.cover * .35 + s.fog * .4; x.fillStyle = '#' + s.hor.getHexString(); x.fillRect(0, 0, w, ht);
    if (s.wet > .05) { x.strokeStyle = '#e6e8ee'; x.lineWidth = 1.2; x.globalAlpha = s.wet * .45; x.beginPath(); const T = performance.now() / 1000; for (let i = 0; i < 160; i++) { const u = (i * 97.13 % 1 + i * .618) % 1, v = ((i * .37 + T * (1.6 + (i % 3) * .3)) % 1); x.moveTo(u * w + v * 14, v * ht); x.lineTo(u * w + v * 14 + 5, v * ht + 26 + (i % 4) * 8); } x.stroke(); }
    if (s.snow > .05) { x.fillStyle = '#ffffff'; const T = performance.now() / 1000; for (let i = 0; i < 300; i++) { const u = (i * .618 + i * i * .0007) % 1, v = ((i * .29 + T * (.05 + (i % 4) * .015)) % 1), r = 1.2 + (i % 5) * .7; x.globalAlpha = s.snow * (.45 + (i % 3) * .2); x.beginPath(); x.arc(u * w + sin(T * .6 + i) * 12, v * ht, r, 0, 7); x.fill(); } }
    if (s.flash > .02) { x.globalAlpha = s.flash * .55; x.fillStyle = '#f3f1f6'; x.fillRect(0, 0, w, ht); if (s.flash > .4) { x.globalAlpha = s.flash; x.strokeStyle = '#fbfaff'; x.lineWidth = 2.5; x.beginPath(); let bx = s.boltX * w, by = 0; x.moveTo(bx, by); while (by < ht * .55) { bx += (Math.random() - .5) * 46; by += 18 + Math.random() * 22; x.lineTo(bx, by); } x.stroke(); } }
    x.globalAlpha = 1;
  }
  return {update, state: s, info: () => ({...st})};
}

// Rain and snow fall everywhere except inside the room.
export function makeFall(scene) {
  const fc = document.createElement('canvas'); fc.width = fc.height = 64; { const x = fc.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#ffffffcc'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } const flake = new THREE.CanvasTexture(fc);
  const N = 3600, rp = new Float32Array(N * 6), sp = new Float32Array(N * 3), seed = Array.from({length: N}, () => [0, 0, 0, Math.random() * 9]);
  const spot = i => { let x, z; const R = i % 5 < 3 ? 15 : 42; do { x = .12 + (Math.random() - .5) * 2 * R; z = .12 + (Math.random() - .5) * 2 * R; } while (abs(x - .12) < 5.1 && abs(z - .12) < 5.1); seed[i][0] = x; seed[i][2] = z; seed[i][1] = (i % 5 < 3 ? -10 : -24) + Math.random() * (i % 5 < 3 ? 24 : 40); };
  for (let i = 0; i < N; i++) spot(i);
  const rain = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(rp, 3)), new THREE.LineBasicMaterial({color: '#e2e5ec', transparent: true, opacity: 0, depthWrite: false, fog: false}));
  const snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)), new THREE.PointsMaterial({color: '#ffffff', size: .42, map: flake, transparent: true, opacity: 0, depthWrite: false, fog: false}));
  for (const o of [rain, snow]) { o.frustumCulled = false; o.raycast = () => {}; o.visible = false; scene.add(o); }
  return (dt, t, s, calm) => {
    rain.material.opacity = s.wet * .62; snow.material.opacity = s.snow; rain.visible = s.wet > .03; snow.visible = s.snow > .03; if (!rain.visible && !snow.visible) return;
    for (let i = 0; i < N; i++) { const p = seed[i]; p[1] -= dt * (calm ? 0 : rain.visible ? 17 : 1.3); if (p[1] < (i % 5 < 3 ? -10 : -24)) { spot(i); p[1] = 14; } const sw = snow.visible ? sin(t * .8 + p[3]) * .3 : 0;
      rp[i * 6] = p[0] + .08; rp[i * 6 + 1] = p[1]; rp[i * 6 + 2] = p[2]; rp[i * 6 + 3] = p[0]; rp[i * 6 + 4] = p[1] + 1.0; rp[i * 6 + 5] = p[2]; sp[i * 3] = p[0] + sw; sp[i * 3 + 1] = p[1]; sp[i * 3 + 2] = p[2] + sw * .6; }
    rain.geometry.attributes.position.needsUpdate = snow.geometry.attributes.position.needsUpdate = true;
  };
}
