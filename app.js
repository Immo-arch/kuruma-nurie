{
/* ===== 色 ===== 並びは左右2列。idは保存データに使うので変えない */
const COLORS = [
  ['red','あか','#ee2f2a'],['navy','こん','#23398f'],
  ['pink','ピンク','#ff86b8'],['purple','むらさき','#8a45c4'],
  ['orange','オレンジ','#ff8a1c'],['brown','ちゃいろ','#8b5030'],
  ['yellow','きいろ','#ffdc26'],['beige','ベージュ','#f6d3a8'],
  ['lime','きみどり','#9fdc2e'],['gold','きん','#c99a2e'],
  ['green','みどり','#1f9d4d'],['gray','はいいろ','#a9afb9'],
  ['sky','みずいろ','#6fd0f7'],['black','くろ','#4b4f5b'],
  ['blue','あお','#1f74e6'],['white','しろ','#ffffff'],
];
const HEX = Object.fromEntries(COLORS.map(c => [c[0], c[2]]));
const RGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

/* ===== 保存 ===== ほかのゲームと保存場所を共有するので、名前に専用の頭文字を付ける */
const KEY = 'kuruma-nurie:v2';
let save = {paint: {}, sound: true, color: 'red', turned: false};
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.paint) save = {...save, ...s}; } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

/* ===== 音 ===== */
let ac;
function tone(f0, f1, len, type = 'sine', vol = .18) {
  if (!save.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

/* ===== 3D ===== 動いたときだけ描き直す */
const $ = id => document.getElementById(id);
const stage = $('stage'), sheet = $('sheet');
const T = THREE;
let gl;
try { gl = new T.WebGLRenderer({canvas: $('gl'), antialias: true, alpha: true, preserveDrawingBuffer: true}); }
catch (e) {
  /* 3Dを表示できない端末では、真っ暗のままにせず理由を出す */
  stage.style.cssText = 'width:100%;height:100%;--u:5px';
  $('cards').textContent = 'この端末のブラウザでは、3Dの車を表示できません。Chromeを最新版にして、開き直してください。';
  throw e;
}
gl.outputColorSpace = T.LinearSRGBColorSpace; gl.setClearColor(0, 0);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .5, 60), ray = new T.Raycaster();
const HOME = {az: .72, el: .33, zoom: 1}, view = {...HOME};
/* 組み立てるのは開いた1台だけ。次を開くときに前の車のメモリを返す */
let built = null;
function model(c) {
  if (built && built.id === c.id) return built.m;
  if (built) { scene.clear(); built.m.dispose(); }
  built = {id: c.id, m: buildCar(c, Math.min(4, gl.capabilities.getMaxAnisotropy()))};
  return built.m;
}
let car = null, turned = false, W = 0, H = 0, queued = false;
const undos = {};   // 車ごとに50回分

const fillsOf = c => save.paint[c.id] || (save.paint[c.id] = {});
function colour(c) { const m = model(c), f = fillsOf(c); m.names.forEach((n, i) => { if (i) m.pal[i].set(...RGB(HEX[f[n]] || '#ffffff')); }); }
function aim(m, v, aspect) {
  const d = m.size * Math.max(1.8, 2.75 / aspect) / v.zoom;
  cam.aspect = aspect; cam.updateProjectionMatrix();
  cam.position.set(d * Math.cos(v.el) * Math.cos(v.az), m.cy + d * Math.sin(v.el), d * Math.cos(v.el) * Math.sin(v.az));
  cam.lookAt(0, m.cy - m.size * .035, 0); cam.updateMatrixWorld();
}
function frame(c, v, aspect) { const m = model(c); scene.clear(); scene.add(m.group); aim(m, v, aspect); gl.render(scene, cam); }
function render() { queued = false; if (car) { const s = size(); frame(car, view, s.w / s.h); } }
const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };
const size = () => ({w: sheet.clientWidth || 1, h: sheet.clientHeight || 1});

function layout() {
  const w = innerWidth, h = innerHeight;
  turned = h > w; W = turned ? h : w; H = turned ? w : h;
  stage.style.width = W + 'px'; stage.style.height = H + 'px';
  stage.style.transform = turned ? `translateX(${w}px) rotate(90deg)` : 'none';
  stage.style.setProperty('--u', Math.min(H / 100, W / 165) + 'px');
  if (car) { const s = size(); gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.setSize(s.w, s.h, false); render(); }
}
function show(id) { for (const v of document.querySelectorAll('.view')) v.classList.toggle('on', v.id === id); }

/* 車の一覧。1ページ6台。塗った車は最後に見た姿の小さな絵を保存しておいて見せる */
const PIC = id => 'kuruma-nurie:pic:' + id, PER = 6, PAGES = Math.ceil(CARS.length / PER);
let page = 0;
const picOf = c => { try { if (Object.keys(save.paint[c.id] || {}).length) return localStorage.getItem(PIC(c.id)) || ''; } catch (e) {} return ''; };
function snap(c) {
  gl.setPixelRatio(1); gl.setSize(420, 278, false); colour(c); frame(c, {az: .72, el: .3, zoom: 1.04}, 420 / 278);
  return $('gl').toDataURL('image/webp', .8);
}
function keepPic(c) { try { if (Object.keys(fillsOf(c)).length) localStorage.setItem(PIC(c.id), snap(c)); else localStorage.removeItem(PIC(c.id)); } catch (e) {} }
function drawCards() {
  $('cards').innerHTML = CARS.slice(page * PER, page * PER + PER).map(c => `<button data-car="${c.id}"><img alt="" src="${picOf(c) || `pic/${c.id}.webp`}">${c.name}</button>`).join('');
  $('dots').innerHTML = Array.from({length: PAGES}, (_, i) => `<i class="${i === page ? 'on' : ''}"></i>`).join('');
  $('prev').disabled = page === 0; $('next').disabled = page === PAGES - 1;
}
const flip = d => { page = Math.min(PAGES - 1, Math.max(0, page + d)); tone(400, 520, .1, 'triangle', .12); drawCards(); };
$('prev').addEventListener('click', () => flip(-1)); $('next').addEventListener('click', () => flip(1));
/* 一覧を横にすべらせてもページが変わる */
let swipe = null, swiped = false;
$('pick').addEventListener('pointerdown', e => { swipe = [e.clientX, e.clientY]; swiped = false; });
$('pick').addEventListener('pointerup', e => { if (!swipe) return; const d = turned ? e.clientY - swipe[1] : e.clientX - swipe[0]; swipe = null; if (Math.abs(d) > 50) { swiped = true; flip(d < 0 ? 1 : -1); setTimeout(() => { swiped = false; }, 60); } });
function openCar(id) {
  car = CARS.find(c => c.id === id); undos[id] = undos[id] || []; Object.assign(view, HOME); spin = null;
  show('paint'); $('hint').classList.toggle('off', save.turned); refresh(); layout();
}
$('cards').addEventListener('click', e => { const b = e.target.closest('[data-car]'); if (!b || swiped) return; tone(330, 660, .18, 'triangle'); b.classList.add('wait'); setTimeout(() => openCar(b.dataset.car), 40); });

function refresh() {
  colour(car); redraw();
  $('undo').disabled = !undos[car.id].length;
  $('clear').disabled = !Object.keys(fillsOf(car)).length;
}
function change(next) {
  const u = undos[car.id];
  u.push({...fillsOf(car)}); if (u.length > 50) u.shift();
  save.paint[car.id] = next; store(); refresh();
}

/* 触れた場所のパーツ。少し外なら、約5mm以内でいちばん近いパーツ */
const v2 = new T.Vector2();
function partAt(x, y) {
  const m = model(car), s = size(); v2.set(x / s.w * 2 - 1, 1 - y / s.h * 2); ray.setFromCamera(v2, cam);
  for (const h of ray.intersectObjects(m.targets, false)) { const i = h.object.userData.pick(h); if (i) return m.names[i]; if (h.object === m.targets.at(-1)) return null; }
  return null;
}
function nearest(x, y) {
  let p = partAt(x, y);
  for (let r = 6; r <= 26 && !p; r += 5) for (let i = 0; i < 12 && !p; i++) p = partAt(x + r * Math.cos(i * Math.PI / 6), y + r * Math.sin(i * Math.PI / 6));
  return p;
}
function tap(x, y) {
  const n = nearest(x, y); if (!n) return;
  const now = fillsOf(car), dot = document.createElement('i');
  dot.style.left = x + 'px'; dot.style.top = y + 'px';
  dot.style.borderColor = save.color === 'white' ? '#a9afb9' : HEX[save.color];
  sheet.append(dot); setTimeout(() => dot.remove(), 400);
  tone(520, 880, .12);
  if ((now[n] || 'white') === save.color) return;
  const next = {...now}; if (save.color === 'white') delete next[n]; else next[n] = save.color;
  change(next);
}

/* 指1本: 動かさずに離すと塗る、すべらせると回る。指2本: 大きさを変える */
const local = e => { const r = sheet.getBoundingClientRect(); return turned ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top]; };
const fingers = new Map(); let moved = false, start = null, pinch = 0, spin = null;
const clampView = () => { view.el = Math.min(1.35, Math.max(.05, view.el)); view.zoom = Math.min(2.6, Math.max(.9, view.zoom)); };
const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
const learned = () => { if (!save.turned) { save.turned = true; store(); $('hint').classList.add('off'); } };
$('gl').addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button) return;
  e.preventDefault(); try { $('gl').setPointerCapture(e.pointerId); } catch (x) {}
  if (!fingers.size) { moved = false; start = local(e); spin = null; }
  fingers.set(e.pointerId, local(e));
  if (fingers.size === 2) { moved = true; pinch = gap(); }
});
$('gl').addEventListener('pointermove', e => {
  const old = fingers.get(e.pointerId); if (!old) return;
  const p = local(e);
  if (fingers.size === 1) {
    if (!moved && Math.hypot(p[0] - start[0], p[1] - start[1]) < 14) return;
    if (moved) { view.az += (p[0] - old[0]) * 5.2 / size().w; view.el += (p[1] - old[1]) * 2.6 / size().h; }
    else { moved = true; learned(); }
  }
  fingers.set(e.pointerId, p);
  if (fingers.size === 2) { const g = gap(); if (pinch > 0) view.zoom *= g / pinch; pinch = g; }
  clampView(); redraw();
});
const lift = ok => e => {
  if (!fingers.delete(e.pointerId)) return;
  if (ok && !fingers.size && !moved) tap(...start);
};
$('gl').addEventListener('pointerup', lift(true)); $('gl').addEventListener('pointercancel', lift(false));
$('gl').addEventListener('wheel', e => { e.preventDefault(); view.zoom *= Math.exp(-e.deltaY * .0012); clampView(); redraw(); }, {passive: false});
/* まわすボタン: 45度ずつ */
function turn(d) {
  const from = view.az, to = (spin ? spin.to : from) + d * Math.PI / 4, t0 = performance.now(), me = spin = {to};
  learned(); tone(300, 420, .12, 'triangle', .1);
  const step = t => { if (spin !== me) return; const k = Math.min(1, Math.max(0, (t - t0) / 260)); view.az = from + (to - from) * k * (2 - k); render(); if (k < 1) requestAnimationFrame(step); else spin = null; };
  requestAnimationFrame(step);
}
$('turnL').addEventListener('click', () => turn(-1)); $('turnR').addEventListener('click', () => turn(1));

/* パレット */
$('pots').innerHTML = COLORS.map(c => `<button data-c="${c[0]}" aria-label="${c[1]}" style="--c:${c[2]}"><b></b></button>`).join('');
function choose(id) {
  save.color = HEX[id] ? id : 'red';
  for (const b of $('pots').children) b.setAttribute('aria-pressed', b.dataset.c === save.color);
}
choose(save.color);
const pick = b => { choose(b.dataset.c); store(); const f = 262 * 2 ** ([...$('pots').children].indexOf(b) / 12); tone(f, f, .16, 'triangle'); };
$('pots').addEventListener('pointerdown', e => { const b = e.target.closest('[data-c]'); if (b) pick(b); });
$('pots').addEventListener('keydown', e => { const b = e.target.closest('[data-c]'); if (b && /^( |Enter)$/.test(e.key)) pick(b); });

/* ボタン */
$('back').addEventListener('click', () => { keepPic(car); car = null; drawCards(); tone(660, 330, .18, 'triangle'); show('pick'); });
$('undo').addEventListener('click', () => {
  const u = undos[car.id]; if (!u.length) return;
  save.paint[car.id] = u.pop(); store(); tone(600, 300, .15); refresh();
});
$('sound').addEventListener('click', () => { save.sound = !save.sound; store(); $('sound').setAttribute('aria-pressed', save.sound); tone(440, 660, .15); });
$('sound').setAttribute('aria-pressed', save.sound);
let hold = 0;
const stopHold = () => { clearTimeout(hold); $('clear').classList.remove('hold'); };
$('clear').addEventListener('pointerdown', () => {
  stopHold(); $('clear').classList.add('hold');
  hold = setTimeout(() => { stopHold(); change({}); tone(700, 180, .4); }, 1000);
});
for (const t of ['pointerup', 'pointerleave', 'pointercancel']) $('clear').addEventListener(t, stopHold);

/* 拡大、スクロール、長押しメニューを止める */
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchmove', e => e.preventDefault(), {passive: false});
document.addEventListener('gesturestart', e => e.preventDefault());
$('gl').addEventListener('webglcontextrestored', () => { if (car) refresh(); });

addEventListener('resize', layout); layout();
/* 前の版で塗った車の、小さな絵がまだないとき */
for (const c of CARS) { try { if (Object.keys(save.paint[c.id] || {}).length && !localStorage.getItem(PIC(c.id))) keepPic(c); } catch (e) {} }
drawCards();
/* オフライン対応（公開ページでだけ働く） */
if (location.protocol.startsWith('http') && window === window.top) try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
/* 動作テスト用 */
window.nurie = {snap: id => snap(CARS.find(c => c.id === id)), open: openCar, partAt, view, render, names: () => model(car).names.slice(1), size};
}
