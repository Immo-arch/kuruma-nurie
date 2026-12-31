/* 車のデータ。1台 = 1つの関数。
   車体は「まわりの壁」と「上のふた」でできた殻(shell)で、その表面に図形を描いてパーツに分ける。
   パーツ名は保存データに使うので、公開後は変えない。
   向き: x=前, y=上, z=車の右。単位はおよそメートル。 */
{
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* 点をなめらかに結ぶ曲線 */
const curve = p => x => {
  if (x <= p[0][0]) return p[0][1];
  if (x >= p.at(-1)[0]) return p.at(-1)[1];
  let i = 0; while (x > p[i + 1][0]) i++;
  const [x0, y0] = p[i], [x1, y1] = p[i + 1], h = x1 - x0, t = (x - x0) / h;
  const m = k => k <= 0 || k >= p.length - 1 ? 0 : (p[k + 1][1] - p[k - 1][1]) / (p[k + 1][0] - p[k - 1][0]);
  const m0 = i ? m(i) : (y1 - y0) / h, m1 = i + 2 < p.length ? m(i + 1) : (y1 - y0) / h;
  return (2*t**3 - 3*t*t + 1) * y0 + (t**3 - 2*t*t + t) * h * m0 + (3*t*t - 2*t**3) * y1 + (t**3 - t*t) * h * m1;
};
/* 角を丸めた多角形 */
const poly = (pts, r = .04) => {
  let d = '';
  pts.forEach((p, i) => {
    const a = pts.at(i - 1), b = pts[(i + 1) % pts.length];
    const cut = q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r / l, .5); return [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; };
    const s = cut(a), e = cut(b);
    d += `${i ? 'L' : 'M'}${s[0].toFixed(4)} ${s[1].toFixed(4)}Q${p[0]} ${p[1]} ${e[0].toFixed(4)} ${e[1].toFixed(4)}`;
  });
  return d + 'Z';
};
const rect = (x0, y0, x1, y1, r = .04) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r);
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
/* 角丸四角の輪。R(右) F(前) L(左) B(後ろ) の順に1周する */
function loop(x0, x1, hw, rx, rz, n = 30, m = 10) {
  const out = [], q = Math.PI / 4, c = 5;
  const arc = (side, sx, sz, a, b) => { for (let i = 0; i < c; i++) { const t = lerp(a, b, i / c), s = Math.sin(t), k = Math.cos(t);
    out.push({side, x: (sx > 0 ? x1 - rx : x0 + rx) + sx * rx * s, z: sz * (hw - rz + rz * k), nx: sx * s, nz: sz * k}); } };
  const line = (side, ax, az, bx, bz, k, nx, nz) => { for (let i = 0; i < k; i++) out.push({side, x: lerp(ax, bx, i / k), z: lerp(az, bz, i / k), nx, nz}); };
  arc('R', -1, 1, q, 0); line('R', x0 + rx, hw, x1 - rx, hw, n, 0, 1); arc('R', 1, 1, 0, q);
  arc('F', 1, 1, q, 2 * q); line('F', x1, hw - rz, x1, rz - hw, m, 1, 0); arc('F', 1, -1, 2 * q, q);
  arc('L', 1, -1, q, 0); line('L', x1 - rx, -hw, x0 + rx, -hw, n, 0, -1); arc('L', -1, -1, 0, q);
  arc('B', -1, -1, q, 2 * q); line('B', x0, rz - hw, x0, hw - rz, m, -1, 0); arc('B', -1, 1, 2 * q, q);
  return out;
}
const LR = [['R', 1], ['L', -1]];
const BIG = 'M-9 -9H9V9H-9Z';

/* ---------- スポーツカー ---------- */
function sports(k) {
  const mid = curve([[-2.2, .87], [-1.5, .9], [-.9, .87], [.6, .83], [1.2, .75], [1.75, .64], [2.25, .5]]);
  const fen = curve([[-2.2, .86], [-1.35, 1], [-.6, .87], [.5, .83], [1.32, .87], [1.85, .69], [2.25, .5]]);
  const wm = curve([[-2.2, .95], [-1.35, 1], [-.2, .93], [.4, .93], [1.36, 1], [2.25, .9]]);
  const top = (x, z) => lerp(mid(x), fen(x), smooth(.38, .72, Math.abs(z) / .95));
  const RX = -1.35, FX = 1.38, WR = .37, AR = .435;
  const arches = `${circle(RX, WR, AR)}${circle(FX, WR, AR)}`;
  const sh = {R: [], L: [], F: [], B: [], T: []};
  for (const [s, g] of LR) {
    sh[s].push(
      ['rear-fender-' + s, BIG],
      ['front-fender-' + s, 'M.68 -1V2H4V-1Z'],
      ['door-' + s, 'M-.6 .3C-.7 .5 -.66 .7 -.56 1.2H.7C.62 .7 .64 .5 .74 .3Z'],
      ['door-low-' + s, 'M-.64 .47C-.2 .4 .3 .4 .67 .46C.68 .4 .7 .35 .74 .3H-.6Z'],
      ['stripe-' + s, 'M-.67 .6C-.3 .72 .3 .74 .65 .68C.64 .62 .645 .57 .66 .52C.2 .6 -.3 .58 -.645 .47C-.665 .51 -.67 .55 -.67 .6Z'],
      ['skirt-' + s, 'M-1.35 0H1.4V.31H-1.35Z'],
      ['front-bumper', 'M1.86 -1V2H4V-1Z'], ['rear-bumper', 'M-1.84 -1V2H-4V-1Z'],
      ['front-corner-' + s, poly([[1.9, .24], [2.3, .24], [2.3, .4], [1.98, .41]], .04)],
      ['rear-corner-' + s, poly([[-1.9, .6], [-2.4, .6], [-2.4, .76], [-1.9, .76]], .04)],
      ['intake-' + s, poly([[-.72, .78], [-.96, .8], [-.86, .5], [-.75, .5]], .04)],
      [null, arches],
    );
    sh.T.push(['front-fender-' + s, `M.6 ${.44 * g}C1.2 ${.42 * g} 1.7 ${.46 * g} 2.4 ${.5 * g}V${2 * g}H.6Z`],
      ['rear-fender-' + s, `M-.6 ${.5 * g}H-3V${2 * g}H-.6Z`], ['door-' + s, `M-.6 ${.5 * g}H.66V${2 * g}H-.6Z`]);
  }
  sh.T.unshift(['hood', BIG], ['engine', 'M-.8 -.5H-3V.5H-.8Z']);
  sh.T.push(['front-bumper', 'M1.9 -2C1.98 -.5 1.98 .5 1.9 2H4V-2Z'],
    ['hood-stripe', 'M.4 -.13H1.96V.13H.4Z'], ['rear-bumper', 'M-1.98 -2V2H-4V-2Z'],
    ['engine-1', rect(-1.6, -.36, -1.45, .36, .05)], ['engine-2', rect(-1.85, -.36, -1.7, .36, .05)]);
  for (const [s, g] of LR) sh.T.push(
    ['headlight-' + s, poly([[1.44, .56 * g], [1.86, .5 * g], [2.03, .62 * g], [1.98, .74 * g], [1.62, .8 * g]], .09)],
    ['hood-vent-' + s, poly([[1.02, .2 * g], [1.3, .2 * g], [1.4, .38 * g], [1.06, .37 * g]], .04)]);
  sh.F.push(['front-bumper', BIG], ['grille', poly([[-.36, .25], [.36, .25], [.28, .41], [-.28, .41]])]);
  sh.B.push(['rear-panel', BIG], ['rear-bumper', 'M-3 -1H3V.54H-3Z'], ['diffuser', poly([[-.56, .1], [.56, .1], [.46, .33], [-.46, .33]])],
    ['plate', rect(-.2, .37, .2, .51, .02)]);
  for (const [s, g] of LR) {
    sh.F.push(['front-corner-' + s, poly([[.48 * g, .24], [1.2 * g, .24], [1.2 * g, .4], [.44 * g, .41]])]);
    sh.B.push(['rear-corner-' + s, rect(.69 * g, .6, 1.3 * g, .76)], ['tail-out-' + s, circle(.56 * g, .69, .085)], ['tail-in-' + s, circle(.34 * g, .69, .085)]);
  }
  k.shell({
    loop: loop(-2.2, 2.25, .95, .5, .42), rows: 9, top, sc: 430, shapes: sh, line: .021,
    deco: {R: 'M.42 .78H.58', L: 'M.42 .78H.58', F: 'M-.3 .33H.3', B: 'M-.2 .14V.31M0 .14V.31M.2 .14V.31'},
    at: (p, v, T) => {
      const i = .07 * (1 - v) ** 2 + .05 * v ** 3;
      const x = p.x - p.nx * i - .2 * v * v * smooth(1.5, 2.25, p.x) + .05 * v * smooth(-1.7, -2.2, p.x), z = p.z * wm(p.x) - p.nz * i;
      return [x, lerp(.17 + .04 * smooth(1.8, 2.25, p.x) + .05 * smooth(-1.8, -2.2, p.x), T(x, z), v), z];
    },
  });
  /* 屋根と窓 */
  const lo = loop(-1.62, .88, .74, .3, .25), hi = loop(-.78, .06, .54, .16, .16);
  lo.forEach((p, i) => { p.hi = hi[i]; });
  const roof = (x, z) => 1.215 + .035 * (1 - (z / .54) ** 2) - .05 * ((x + .3) / .5) ** 2;
  const cs = {F: [['frame', BIG], ['windshield', poly([[-.64, .1], [.64, .1], [.49, .9], [-.49, .9]], .08)]],
    B: [['frame', BIG], ['rear-glass', poly([[-.6, .34], [.6, .34], [.46, .9], [-.46, .9]], .07)], ['louver', poly([[-.64, .08], [.64, .08], [.61, .26], [-.61, .26]], .05)]],
    T: [['roof', BIG], ['roof-stripe', 'M-3 -.13H3V.13H-3Z']]};
  for (const [s] of LR) cs[s] = [['frame', BIG],
    ['window-' + s, poly([[.56, .9], [.02, 1.155], [-.42, 1.17], [-.5, .9]], .05)], ['small-window-' + s, poly([[-.59, .91], [-.52, 1.165], [-.74, 1.14], [-1.16, .95]], .04)]];
  k.shell({
    loop: lo, rows: 9, top: roof, sc: 520, shapes: cs, slope: true, line: .02, noBottom: true,
    deco: {F: 'M-.3 .5L-.12 .74M-.14 .46L.08 .76', R: 'M.02 .98L.1 1.06M-.1 .97L.02 1.09', L: 'M.02 .98L.1 1.06M-.1 .97L.02 1.09'},
    at: (p, v, T) => {
      const b = .05 * Math.sin(Math.PI * v), x = lerp(p.x, p.hi.x, v) + p.nx * b, z = lerp(p.z, p.hi.z, v) + p.nz * b;
      return [x, lerp(top(p.x, p.z) - .03, T(x, z), v), z];
    },
  });
  /* ウイング、ミラー、マフラー */
  const T3 = THREE;
  k.solid('wing', new T3.BoxGeometry(.4, .05, 1.66).rotateZ(.1).translate(-2.02, 1.27, 0), true);
  for (const [s, g] of LR) {
    k.solid('wing-end-' + s, new T3.BoxGeometry(.5, .26, .05).translate(-2.02, 1.24, .855 * g), true);
    k.solid('wing-post-' + s, new T3.BoxGeometry(.18, .42, .06).rotateZ(.25).translate(-1.93, 1.05, .42 * g), true);
    k.solid('mirror-' + s, new T3.SphereGeometry(.1, 16, 12).scale(.85, .8, 1.35).translate(.5, .93, .84 * g));
    k.solid('muffler-' + s, new T3.CylinderGeometry(.062, .062, .2, 20).rotateZ(Math.PI / 2).translate(-2.2, .3, .68 * g), true);
    k.wheel('rear-' + s, RX, WR, .95 * g, g, .25, 'star');
    k.wheel('front-' + s, FX, WR, .95 * g, g, .25, 'star');
    k.well(RX, WR, AR - .01, .95 * g, .66 * g); k.well(FX, WR, AR - .01, .95 * g, .66 * g);
  }
  return {cy: .62};
}

/* ---------- バス ---------- */
function bus(k) {
  const top = (x, z) => 2.44 + .06 * (1 - (z / 1.05) ** 2);
  const RX = -1.75, FX = 1.55, WR = .43, AR = .51;
  const arches = `${circle(RX, WR, AR)}${circle(FX, WR, AR)}`;
  const sh = {R: [], L: [], F: [], B: [], T: []};
  for (const [s] of LR) {
    sh[s].push(['band-' + s, BIG], ['roof-side-' + s, 'M-9 2.16H9V9H-9Z'], ['stripe-' + s, 'M-9 1.24H9V.98H-9Z'],
      ['side-mid-' + s, 'M-9 .98H9V-1H-9Z'], ['side-rear-' + s, 'M-1.75 .98H-9V-1H-1.75Z'], ['side-front-' + s, 'M1.55 .98H9V-1H1.55Z'],
      ['front-bumper', 'M2.86 .56H9V-1H2.86Z'], ['rear-bumper', 'M-2.7 .56H-9V-1H-2.7Z']);
    const win = s === 'R' ? [[-2.86, -2.18], [-2.08, -1.4], [-1.3, -.62], [-.52, .16], [.26, .94], [1.04, 1.72], [1.82, 2.72]] : [[-2.86, -2.18], [-2.08, -1.4], [-1.3, -.62], [.46, 1.06], [1.16, 1.86]];
    win.forEach(([a, b], i) => sh[s].push([`window-${s}${i + 1}`, rect(a, 1.36, b, 2.04, .08)]));
    sh[s].push([null, arches]);
  }
  /* 左側の乗り口。扉は2枚ずつ */
  [['front', 2.02, 2.38, 2.74], ['mid', -.5, -.08, .34]].forEach(([n, a, m, b]) => {
    sh.L.push([`door-${n}-1`, rect(a, .36, m, 2.1, .03)], [`door-${n}-2`, rect(m, .36, b, 2.1, .03)],
      [`door-glass-${n}-1`, rect(a + .06, 1.12, m - .05, 2.02, .06)], [`door-glass-${n}-2`, rect(m + .05, 1.12, b - .06, 2.02, .06)],
      [`door-low-${n}-1`, rect(a + .06, .46, m - .05, 1.02, .06)], [`door-low-${n}-2`, rect(m + .05, .46, b - .06, 1.02, .06)]);
  });
  sh.R.push(['fuel', rect(-.3, .52, .1, .84, .05)]);
  sh.F.push(['front-panel', BIG], ['front-top', 'M-3 2.08H3V9H-3Z'], ['front-stripe', 'M-3 1.13H3V.9H-3Z'], ['front-bumper', 'M-3 .56H3V-1H-3Z'],
    ['front-sign', rect(-.62, 2.14, .62, 2.36, .05)], ['front-plate', rect(-.22, .34, .22, .5, .02)], ['front-grille', rect(-.4, .63, .4, .83, .05)]);
  sh.B.push(['rear-panel', BIG], ['rear-top', 'M-3 2.08H3V9H-3Z'], ['rear-bumper', 'M-3 .56H3V-1H-3Z'], ['rear-window', rect(-.7, 1.42, .7, 2, .1)],
    ['rear-engine', rect(-.5, .66, .5, 1.28, .06)], ['rear-plate', rect(-.22, .34, .22, .5, .02)]);
  for (const [s, g] of LR) {
    sh.F.push(['windshield-' + s, poly([[.04 * g, 1.2], [.9 * g, 1.2], [.9 * g, 2.02], [.04 * g, 2.02]], .08)], ['headlight-' + s, circle(.68 * g, .73, .11)], ['fog-' + s, rect(.46 * g, .34, .84 * g, .5, .06)]);
    sh.B.push(['tail-1-' + s, circle(.74 * g, 1.16, .1)], ['tail-2-' + s, circle(.74 * g, .92, .1)], ['tail-3-' + s, circle(.74 * g, .68, .1)]);
  }
  sh.T.push(['roof', BIG], ['roof-hatch-1', rect(-2.7, -.4, -2.1, .4, .08)], ['roof-hatch-2', rect(1.7, -.4, 2.3, .4, .08)]);
  const vent = Array.from({length: 4}, (_, i) => `M-.4 ${(.79 + i * .12).toFixed(2)}H.4`).join('');
  k.shell({
    loop: loop(-3.1, 3.1, 1.05, .28, .28, 44, 10), rows: 16, top, sc: 310, shapes: sh, line: .028,
    deco: {F: 'M-.32 .73H.32M-.6 1.5L-.3 1.86M-.42 1.46L-.12 1.82M.3 1.5L.6 1.86', B: vent + 'M-.3 1.56L-.02 1.88M-.1 1.54L.18 1.86',
      L: 'M2.31 1.06V.98M2.45 1.06V.98M-.15 1.06V.98M-.01 1.06V.98', T: 'M1.8 0H2.2M-2.6 0H-2.2'},
    at: (p, v, T) => {
      const i = .05 * (1 - v) ** 3 + .03 * v + .13 * Math.max(0, (v - .88) / .12) ** 2, x = p.x - p.nx * i, z = p.z - p.nz * i;
      return [x, lerp(.27, T(x, z), v), z];
    },
  });
  const T3 = THREE;
  k.solid('cooler', new T3.BoxGeometry(1.5, .2, 1.2).translate(-.9, 2.58, 0), true);
  k.solid('cooler-top', new T3.BoxGeometry(1.1, .06, .8).translate(-.9, 2.71, 0), true);
  for (const [s, g] of LR) {
    k.solid('fan-' + s, new T3.CylinderGeometry(.24, .24, .07, 28).translate(.55 + (g < 0 ? .62 : 0), 2.52, 0), true);
    k.solid('mirror-' + s, new T3.BoxGeometry(.1, .4, .2).translate(3.22, 1.72, 1.14 * g), true);
    k.dark(new T3.BoxGeometry(.3, .04, .04).translate(3.08, 1.95, 1.08 * g));
    k.wheel('rear-' + s, RX, WR, 1.04 * g, g, .27, 'nuts');
    k.wheel('front-' + s, FX, WR, 1.04 * g, g, .27, 'nuts');
    k.well(RX, WR, AR - .01, 1.04 * g, .5 * g); k.well(FX, WR, AR - .01, 1.04 * g, .5 * g);
  }
  return {cy: 1.32};
}


/* ================= 共通の部品 ================= */
const box = (k, n, x, y, z, w, h, d, r = 0) => k.solid(n, new THREE.BoxGeometry(w, h, d).rotateZ(r).translate(x, y, z), true);
const tube = (k, n, x, y, z, r, len, axis = 'z', r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, len, 24); if (axis === 'z') g.rotateX(Math.PI / 2); if (axis === 'x') g.rotateZ(-Math.PI / 2); k.solid(n, g.translate(x, y, z), true); };
const ball = (k, n, x, y, z, a, b, c) => k.solid(n, new THREE.SphereGeometry(1, 20, 14).scale(a, b, c).translate(x, y, z));
/* 横から見た形(x,y)を z0〜z1 の厚みにする */
const slab = (k, n, pts, z0, z1) => k.solid(n, new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), {depth: Math.abs(z1 - z0), bevelEnabled: false}).translate(0, 0, Math.min(z0, z1)), true);
/* 上から見た形(x,z)を y0〜y1 の厚みにする */
const plate = (k, n, pts, y0, y1) => k.solid(n, new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), {depth: y1 - y0, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(0, y0, 0), true);
const dbox = (k, x, y, z, w, h, d) => k.dark(new THREE.BoxGeometry(w, h, d).translate(x, y, z));

/* 角の丸い箱。トラックの運転席や荷台、船の客室など */
function crate(k, {x0, x1, hw, y0, y1, r = .1, lean = 0, from = .45, crown = .03, soft = .05, shapes, deco, wheels = []}) {
  const sh = {R: [], L: [], F: [], B: [], T: [], ...shapes};
  if (wheels.length) for (const [s] of LR) sh[s] = [...sh[s], [null, wheels.map(w => circle(w[0], w[1], w[2])).join('')]];
  const top = (x, z) => y1 + crown * (1 - (z / hw) ** 2);
  k.shell({loop: loop(x0, x1, hw, r, r, 24, 8), rows: 14, top, sc: Math.min(420, 1960 / (x1 - x0), 900 / hw), shapes: sh, deco, line: .0205 * k.s,
    at: (p, v, T) => { const i = soft * Math.max(0, (v - .88) / .12) ** 2, x = p.x - p.nx * i - lean * Math.max(0, (v - from) / (1 - from)) * smooth(x0 + (x1 - x0) * .35, x1, p.x), z = p.z - p.nz * i; return [x, lerp(y0, T(x, z), v), z]; }});
  for (const [x, y, a] of wheels) for (const [, g] of LR) k.well(x, y, a - .01, hw * g, (hw - .3) * g);
}
const wheels = (k, list, z, r, kind) => { for (const [n, x, y] of list) for (const [s, g] of LR) k.wheel(`${n}-${s}`, x, y, z * g, g, r, kind); };
/* 屋根の赤いランプ */
const lamps = (k, x, y, w = 1.2) => { box(k, 'lamp-base', x, y, 0, .26, .05, w); for (const [s, g] of LR) { box(k, 'lamp-out-' + s, x, y + .09, g * w * .38, .22, .13, w * .2); box(k, 'lamp-in-' + s, x, y + .09, g * w * .17, .22, .13, w * .2); } box(k, 'lamp-mid', x, y + .09, 0, .2, .11, w * .12); };

/* ================= 乗用車の形 ================= */
function auto(k, o) {
  const {x0, x1, hw, RX, FX, WR, AR, y0 = .2, belt, roof, lo, hi, doors} = o, D = doors.length;
  const mid = curve(o.mid), fen = curve(o.fen || o.mid), wm = curve(o.wm || [[x0, .95], [RX, 1], [0, .97], [FX, 1], [x1, .92]]);
  const top = (x, z) => lerp(mid(x), fen(x), smooth(.38, .75, Math.abs(z) / hw));
  const sill = o.sill || y0 + .14, cowl = lo[1], sh = {R: [], L: [], F: [], B: [], T: []}, d0 = doors[0], d1 = doors[D - 1];
  const hl = o.hl || [.6, .74, .42], tl = o.tl || [.7, .86, .5];
  for (const [s, g] of LR) {
    sh[s].push(['rear-fender-' + s, BIG], ['front-fender-' + s, `M${d1} -1V3H9V-1Z`]);
    for (let i = 0; i + 1 < D; i++) sh[s].push([`door-${i + 1}-${s}`, poly([[doors[i], sill], [doors[i] - (i ? 0 : .04), 3], [doors[i + 1] - (i + 2 === D ? .05 : 0), 3], [doors[i + 1], sill]], .07)]);
    if (o.band) for (let i = 0; i + 1 < D; i++) sh[s].push([`door-low-${i + 1}-${s}`, poly([[doors[i], sill], [doors[i], o.band[0]], [doors[i + 1], o.band[1]], [doors[i + 1], sill]], .05)]);
    sh[s].push(['skirt-' + s, `M${RX} -1H${FX}V${sill - .02}H${RX}Z`], ['front-bumper', `M${FX + AR + .05} -1V${hl[0] - .04}H9V-1Z`], ['rear-bumper', `M${RX - AR - .05} -1V${tl[0] - .06}H-9V-1Z`]);
    if (o.arch) sh[s].push(['arch-rear-' + s, circle(RX, WR, AR + .1)], ['arch-front-' + s, circle(FX, WR, AR + .1)]);
    sh[s].push(['headlight-' + s, poly([[x1 - (o.hlx || .42), (hl[0] + hl[1]) / 2 + .02], [x1 + .3, hl[0]], [x1 + .3, hl[1]], [x1 - .3, hl[1]]], .03)], ['tail-light-' + s, rect(x0 - .3, tl[0], x0 + (o.tlx || .3), tl[1], .03)]);
    for (const [n, f] of o.side || []) sh[s].push([n + '-' + s, f]);
    sh[s].push([null, circle(RX, WR, AR) + circle(FX, WR, AR)]);
    sh.F.push(['headlight-' + s, poly([[g * hl[2], hl[0]], [g * 2, hl[0]], [g * 2, hl[1]], [g * (hl[2] + .04), hl[1] - .02]], .03)], ['fog-' + s, rect(g * hw * .58, y0 + .06, g * hw * .86, y0 + .18, .03)]);
    sh.B.push(['tail-light-' + s, rect(g * tl[2], tl[0], g * 2, tl[1], .03)], ['reflector-' + s, rect(g * hw * .55, y0 + .1, g * hw * .82, y0 + .18, .02)]);
    const zf = hw * (o.hoodw || .7);
    sh.T.push(['front-fender-' + s, `M${cowl - .3} ${zf * g}L${x1 + 1} ${zf * .92 * g}V${3 * g}H${cowl - .3}Z`], ['rear-fender-' + s, `M${lo[0] + .5} ${hw * .74 * g}H-9V${3 * g}H${lo[0] + .5}Z`]);
    for (let i = 0; i + 1 < D; i++) sh.T.push([`door-${i + 1}-${s}`, `M${doors[i]} ${hw * .7 * g}H${doors[i + 1] - .05}V${3 * g}H${doors[i]}Z`]);
  }
  const nose = x1 - (o.nose || .14);
  sh.F.unshift(['front-panel', BIG], ['front-bumper', `M-3 -1H3V${hl[0] - .04}H-3Z`]);
  sh.F.push(['grille', o.grille || poly([[-hl[2] + .03, hl[0] + .01], [hl[2] - .03, hl[0] + .01], [hl[2] - .06, hl[1] - .03], [-hl[2] + .06, hl[1] - .03]], .03)], ['intake', o.intake || rect(-hw * .5, y0 + .05, hw * .5, y0 + .19, .03)], ...(o.front || []));
  sh.B.unshift(['rear-panel', BIG], ['rear-bumper', `M-3 -1H3V${tl[0] - .06}H-3Z`]);
  sh.B.push(['plate', rect(-.2, tl[0] - .01, .2, tl[0] + .12, .02)], ...(o.back || []));
  sh.T.unshift(['hood', BIG], ['trunk', `M${lo[0] + .5} -3H-9V3H${lo[0] + .5}Z`]);
  sh.T.push(['front-panel', `M${nose} -3V3H9V-3Z`], ...(o.lid || []));
  const hx = doors.slice(0, -1).map((d, i) => `M${d + .1} ${belt - .11}h.17`).join('');
  k.shell({loop: loop(x0, x1, hw, o.rx || .45, o.rz || .4), rows: 9, top, sc: 1900 / (x1 - x0), shapes: sh, line: .0205 * k.s,
    deco: {R: hx + (o.sideDeco || ''), L: hx + (o.sideDeco || ''), F: `M${-hl[2] + .1} ${(hl[0] + hl[1]) / 2 - .01}H${hl[2] - .1}`, ...(o.deco || {})},
    at: (p, v, T) => {
      const i = .06 * (1 - v) ** 2 + .04 * v ** 3;
      const x = p.x - p.nx * i - (o.lean ?? .1) * v * v * smooth(x1 - .7, x1, p.x) + (o.tail ?? .04) * v * smooth(x0 + .5, x0, p.x), z = p.z * wm(p.x) - p.nz * i;
      return [x, lerp(y0 + .04 * smooth(x1 - .5, x1, p.x) + .04 * smooth(x0 + .4, x0, p.x), T(x, z), v), z];
    }});
  /* 屋根と窓 */
  const a = loop(lo[0], lo[1], lo[2], .26, .22), b = loop(hi[0], hi[1], hi[2], .16, .16); a.forEach((p, i) => { p.hi = b[i]; });
  const cx = (hi[0] + hi[1]) / 2, hl2 = (hi[1] - hi[0]) / 2, crown = o.crown ?? .035;
  const rf = (x, z) => roof + crown * (1 - (z / hi[2]) ** 2) - (o.drop ?? .035) * ((x - cx) / hl2) ** 2;
  const wy0 = belt + .075, wy1 = roof - .085, f = y => (y - belt) / (roof - belt), fe = y => lerp(lo[1], hi[1], f(y)) - .15, re = y => lerp(lo[0], hi[0], f(y)) + (o.rearPillar || .14);
  const cut = [null, ...(o.pillars || [doors[1]]), null], cs = {};
  for (const [s] of LR) { cs[s] = [['frame', BIG]];
    for (let i = 0; i + 1 < cut.length; i++) { const l = cut[i], r = cut[i + 1], q = y => l === null ? re(y) : l + .035, w = y => r === null ? fe(y) : r - .035; cs[s].push([`window-${i + 1}-${s}`, poly([[q(wy0), wy0], [w(wy0), wy0], [w(wy1), wy1], [q(wy1), wy1]], .05)]); } }
  const lw = lo[2] - .12, hwi = hi[2] - .07;
  cs.F = [['frame', BIG], ['windshield', poly([[-lw, .12], [lw, .12], [hwi, .9], [-hwi, .9]], .07)]];
  cs.B = [['frame', BIG], ['rear-glass', poly([[-lw, .26], [lw, .26], [hwi, .88], [-hwi, .88]], .07)]];
  cs.T = [['roof', BIG], ...(o.roofParts || [])];
  k.shell({loop: a, rows: 9, top: rf, sc: 1500 / (lo[1] - lo[0]), shapes: cs, slope: true, line: .0195 * k.s, noBottom: true,
    deco: {F: 'M-.3 .5L-.14 .72M-.14 .46L.06 .74M-.5 .1L-.1 .16M.05 .1L.45 .16', B: 'M-.25 .5L-.1 .7'},
    at: (p, v, T) => { const c = .045 * Math.sin(Math.PI * v), x = lerp(p.x, p.hi.x, v) + p.nx * c, z = lerp(p.z, p.hi.z, v) + p.nz * c; return [x, lerp(top(p.x, p.z) - .03, T(x, z), v), z]; }});
  for (const [s, g] of LR) {
    ball(k, 'mirror-' + s, lo[1] - .32, belt + .12, (hw * .97 + .03) * g, .085, .08, .13);
    k.well(RX, WR, AR - .01, hw * g, (hw - .28) * g); k.well(FX, WR, AR - .01, hw * g, (hw - .28) * g);
  }
  wheels(k, [['rear', RX, WR], ['front', FX, WR]], hw, WR * (o.rim || .66), o.wheel || 'star');
  return {cy: (roof + .1) / 2, top};
}
const pipes = (k, x, y, zs, r = .05) => { for (const [s, g] of LR) zs.forEach((z, i) => tube(k, `muffler-${i + 1}-${s}`, x, y, z * g, r, .16, 'x')); };

/* ---------- まるいスーパーカー(エンジンが後ろ) ---------- */
function supercar(k) {
  const o = auto(k, {x0: -2.15, x1: 2.25, hw: .98, RX: -1.3, FX: 1.38, WR: .36, AR: .425, y0: .15, belt: .8, roof: 1.13, lo: [-1.5, 1.2, .76], hi: [-.62, .3, .53], doors: [-.55, .72], pillars: [-.42],
    mid: [[-2.15, .84], [-1.3, .88], [-.4, .82], [.8, .76], [1.3, .66], [1.8, .56], [2.25, .44]], fen: [[-2.15, .86], [-1.25, .99], [-.4, .84], [.6, .8], [1.38, .85], [1.85, .68], [2.25, .44]],
    rx: .6, rz: .5, lean: .15, hl: [.3, .4, .5], hlx: .1, tl: [.64, .78, .42], rim: .7, wheel: 'star7', hoodw: .5, nose: .2, rearPillar: .5,
    side: [['scoop', poly([[-.62, .72], [-.98, .76], [-.84, .4], [-.62, .34]], .06)], ['swoosh', 'M-.5 .36C-.1 .5 .3 .52 .7 .46C.7 .42 .705 .38 .71 .34C.3 .4 -.1 .38 -.5 .29Z']],
    intake: poly([[-.42, .2], [.42, .2], [.36, .3], [-.36, .3]], .03), grille: circle(0, .37, .035),
    back: [['diffuser', poly([[-.6, .1], [.6, .1], [.5, .3], [-.5, .3]], .04)], ['mesh', rect(-.36, .62, .36, .78, .04)]],
    lid: [['nose-stripe-1', 'M.9 -.16H2.02V-.05H.9Z'], ['nose-stripe-2', 'M.9 .05H2.02V.16H.9Z'], ...LR.map(([s, g]) => ['eye-' + s, poly([[1.4, .62 * g], [1.95, .52 * g], [2, .64 * g], [1.6, .76 * g]], .07)]), ['vent-1', rect(-1.72, -.4, -1.62, .4, .04)], ['vent-2', rect(-1.9, -.4, -1.8, .4, .04)]],
    roofParts: [['roof-panel', rect(-.5, -.34, .12, .34, .08)]]});
  pipes(k, -2.14, .27, [.12, .27]);
  return o;
}
/* ---------- とがったスーパーカー ---------- */
function wedge(k) {
  const o = auto(k, {x0: -2.2, x1: 2.3, hw: 1, RX: -1.32, FX: 1.4, WR: .37, AR: .44, y0: .15, belt: .84, roof: 1.12, lo: [-1.75, 1.45, .76], hi: [-.55, .12, .5], doors: [-.6, .76], pillars: [-.5],
    mid: [[-2.2, .92], [-1.6, .93], [-.4, .86], [1, .77], [2.3, .42]], fen: [[-2.2, .94], [-1.32, 1], [-.5, .88], [.7, .84], [1.4, .86], [2.3, .42]],
    rx: .3, rz: .25, lean: .12, hl: [.27, .38, .46], hlx: .1, tl: [.7, .8, .3], rim: .72, wheel: 'star3', hoodw: .5, crown: .015, drop: .02, rearPillar: .62,
    side: [['wedge-1', poly([[-.64, .8], [-1, .84], [-.82, .5]], .02)], ['wedge-2', poly([[-.55, .34], [.7, .58], [.72, .46], [-.55, .22]], .02)], ['blade', poly([[-.86, .46], [-.62, .7], [-.62, .3]], .02)]],
    intake: poly([[-.2, .19], [.2, .19], [.12, .34], [-.12, .34]], .02), grille: poly([[-.42, .2], [-.26, .2], [-.18, .34], [-.4, .34]], .02),
    front: [['grille-2', poly([[.42, .2], [.26, .2], [.18, .34], [.4, .34]], .02)]],
    back: [['diffuser', poly([[-.7, .1], [.7, .1], [.56, .36], [-.56, .36]], .02)], ...LR.map(([s, g]) => ['mesh-' + s, poly([[.28 * g, .52], [.8 * g, .52], [.9 * g, .63], [.28 * g, .63]], .02)])],
    lid: [['hood-center', poly([[.9, -.3], [2.1, -.12], [2.1, .12], [.9, .3]], .03)], ...LR.map(([s, g]) => ['eye-' + s, poly([[1.62, .7 * g], [2.12, .42 * g], [2.16, .56 * g], [1.9, .76 * g]], .02)]), ...LR.map(([s, g]) => ['hood-line-' + s, poly([[1, .36 * g], [1.7, .28 * g], [1.4, .44 * g], [1.02, .47 * g]], .02)]), ['deck', rect(-2.1, -.5, -1.8, .5, .02)]],
    roofParts: LR.map(([s, g]) => ['roof-panel-' + s, poly([[-.5, .08 * g], [.1, .08 * g], [.06, .36 * g], [-.46, .3 * g]], .02)])});
  for (let i = 0; i < 3; i++) box(k, 'slat-' + (i + 1), -1.5 + i * .27, 1 + i * .05, 0, .2, .025, 1.0 - i * .06, .12);
  slab(k, 'spoiler', [[-2.3, 1.08], [-1.95, 1.04], [-1.95, 1.07], [-2.3, 1.13]], -.86, .86);
  for (const [s, g] of LR) slab(k, 'spoiler-leg-' + s, [[-2.1, .9], [-1.96, .9], [-2, 1.07], [-2.16, 1.07]], .52 * g, .58 * g);
  pipes(k, -2.2, .42, [.1, .22], .055); return o;
}
/* ---------- はなの長いスポーツカー ---------- */
function gt(k) {
  const o = auto(k, {x0: -2.2, x1: 2.4, hw: .95, RX: -1.38, FX: 1.5, WR: .37, AR: .435, y0: .18, belt: .9, roof: 1.27, lo: [-1.95, .62, .74], hi: [-1.05, -.2, .53], doors: [-.72, .5], pillars: [-.72],
    mid: [[-2.2, .9], [-1.4, .95], [-.4, .92], [.6, .92], [1.4, .87], [2, .76], [2.4, .6]], fen: [[-2.2, .88], [-1.38, 1.02], [-.5, .92], [.5, .9], [1.5, .94], [2.05, .78], [2.4, .6]],
    rx: .55, rz: .45, lean: .06, hl: [.44, .56, .62], hlx: .12, tl: [.7, .79, .36], rim: .7, wheel: 'star10', hoodw: .62, nose: .1, rearPillar: .3,
    band: [.52, .5], side: [['side-vent', poly([[.62, .74], [.96, .76], [.92, .62], [.6, .6]], .03)]],
    grille: 'M-.42 .42a.42 .115 0 1 0 .84 0a.42 .115 0 1 0 -.84 0Z', intake: rect(-.4, .21, .4, .28, .02),
    back: [['diffuser', poly([[-.5, .1], [.5, .1], [.42, .33], [-.42, .33]], .03)]],
    lid: [['hood-bulge', poly([[.7, -.3], [2.15, -.16], [2.15, .16], [.7, .3]], .08)], ...LR.map(([s, g]) => ['eye-' + s, `M1.72 ${.66 * g}a.22 .1 0 1 0 .44 0a.22 .1 0 1 0 -.44 0Z`]), ...LR.map(([s, g]) => ['hood-vent-' + s, poly([[1, .38 * g], [1.4, .34 * g], [1.4, .42 * g], [1, .47 * g]], .02)]), ['trunk-lip', 'M-2.02 -3H-9V3H-2.02Z']],
    roofParts: [['roof-stripe-1', 'M-3 -.17H3V-.05H-3Z'], ['roof-stripe-2', 'M-3 .05H3V.17H-3Z']]});
  pipes(k, -2.18, .29, [.5, .64]); return o;
}
/* ---------- コンパクトカー ---------- */
function compact(k) {
  const o = auto(k, {x0: -1.95, x1: 1.95, hw: .84, RX: -1.22, FX: 1.24, WR: .33, AR: .395, belt: .97, roof: 1.47, lo: [-1.9, 1.22, .75], hi: [-1.35, .12, .59], doors: [-.95, -.05, .84], pillars: [-.86, -.02],
    mid: [[-1.95, .98], [-1.2, 1], [.8, .98], [1.3, .91], [1.95, .7]], band: [.52, .46], hl: [.58, .72, .4], hlx: .5, tl: [.76, .96, .5], tlx: .24, wheel: 'star7',
    side: [['fuel', rect(-1.66, .8, -1.5, .92, .03)]], back: [['hatch-mark', circle(0, .93, .035)]],
    front: [['mark', circle(0, .76, .035)]], lid: [['hood-center', poly([[1.1, -.34], [1.74, -.24], [1.74, .24], [1.1, .34]], .06)]], roofParts: [['sunroof', rect(-.5, -.36, .02, .36, .08)]]});
  slab(k, 'spoiler', [[-1.6, 1.38], [-1.2, 1.43], [-1.2, 1.48], [-1.6, 1.43]], -.54, .54); ball(k, 'antenna', -1.05, 1.54, 0, .1, .05, .03);
  box(k, 'wiper', -1.72, 1.16, 0, .03, .03, .34); return o;
}
/* ---------- ミニバン ---------- */
function minivan(k) {
  const o = auto(k, {x0: -2.3, x1: 2.3, hw: .88, RX: -1.45, FX: 1.45, WR: .35, AR: .42, belt: 1.04, roof: 1.86, lo: [-2.26, 1.72, .82], hi: [-2.08, .68, .72], doors: [-1.02, .1, 1.1], pillars: [-1.05, .1, .98],
    mid: [[-2.3, 1.05], [1.2, 1.05], [1.7, .98], [2.3, .84]], band: [.56, .56], hl: [.74, .87, .44], hlx: .45, tl: [.84, 1.02, .6], tlx: .2, lean: .06, rearPillar: .12, drop: .02,
    grille: rect(-.56, .42, .56, .82, .05), intake: rect(-.44, .25, .44, .35, .03), side: [['rail', rect(-1.95, .94, -1.04, .99, .02)], ['fuel', rect(-2.02, .7, -1.86, .86, .03)]],
    front: [['grille-bar-1', rect(-.52, .5, .52, .56, .02)], ['grille-bar-2', rect(-.52, .62, .52, .68, .02)], ['mark', circle(0, .76, .05)]],
    roofParts: [['sunroof-1', rect(-.35, -.4, .35, .4, .08)], ['sunroof-2', rect(-1.4, -.4, -.6, .4, .08)]]});
  for (const [s, g] of LR) { slab(k, 'visor-' + s, [[-.9, 1.74], [.42, 1.74], [.42, 1.77], [-.9, 1.77]], .77 * g, .83 * g); ball(k, 'step-' + s, .55, .22, .84 * g, .3, .04, .06); }
  slab(k, 'spoiler', [[-2.32, 1.8], [-1.95, 1.85], [-1.95, 1.89], [-2.32, 1.84]], -.62, .62); return o;
}
/* ---------- SUV ---------- */
function suv(k) {
  const o = auto(k, {x0: -2.2, x1: 2.25, hw: .95, RX: -1.32, FX: 1.38, WR: .41, AR: .49, y0: .32, sill: .5, belt: 1.14, roof: 1.68, lo: [-2.05, 1.18, .82], hi: [-1.72, .32, .67], doors: [-.85, .02, .84], pillars: [-.98, .04],
    mid: [[-2.2, 1.14], [.9, 1.14], [1.5, 1.09], [2.25, .97]], band: [.66, .66], arch: true, rx: .3, rz: .28, hl: [.86, 1, .46], hlx: .4, tl: [.92, 1.08, .5], lean: .03, wheel: 'star',
    grille: rect(-.44, .7, .44, .98, .04), intake: rect(-.5, .5, .5, .64, .03), front: [['skid', poly([[-.4, .3], [.4, .3], [.34, .46], [-.34, .46]], .03)], ['mark', circle(0, .85, .06)]],
    back: [['rear-skid', poly([[-.4, .3], [.4, .3], [.34, .46], [-.34, .46]], .03)]], side: [['fuel', rect(-1.9, .98, -1.72, 1.1, .03)]],
    lid: LR.map(([s, g]) => ['hood-line-' + s, rect(1.2, .22 * g, 1.95, .4 * g, .05)]), roofParts: [['sunroof', rect(-.6, -.42, .16, .42, .08)]]});
  for (const [s, g] of LR) { box(k, 'rack-' + s, -.7, 1.77, .6 * g, 1.7, .05, .06); box(k, 'hook-' + s, 2.24, .42, .42 * g, .12, .08, .08); }
  for (let i = 0; i < 3; i++) box(k, 'rack-bar-' + (i + 1), -1.3 + i * .6, 1.79, 0, .08, .04, 1.14); return o;
}
/* ---------- セダン: タクシーとパトカーのもと ---------- */
const sedan = (k, more = {}) => auto(k, {x0: -2.35, x1: 2.3, hw: .9, RX: -1.4, FX: 1.42, WR: .345, AR: .41, belt: .97, roof: 1.45, lo: [-1.72, 1.1, .78], hi: [-1.08, .22, .62], doors: [-1, -.08, .86], pillars: [-.06],
  mid: [[-2.35, .97], [-1.4, 1], [.9, .99], [1.5, .92], [2.3, .76]], hl: [.62, .75, .44], tl: [.74, .9, .46], wheel: 'star7', band: [.56, .56], ...more});
function taxi(k) {
  const ch = []; for (let i = 0; i < 7; i++) ch.push([`check-${i % 2 ? 'b' : 'a'}${i + 1}`, `M${(-.96 + i * .255).toFixed(3)} .6h.255v.14h-.255Z`]);
  const o = sedan(k, {side: [...ch, ['fuel', rect(-1.98, .78, -1.8, .92, .03)]], front: [['mark', circle(0, .69, .05)]], roofParts: [['roof-stripe', 'M-3 -.2H3V.2H-3Z']], lid: [['hood-stripe', 'M1 -.2H2.1V.2H1Z']]});
  box(k, 'sign-base', -.4, 1.5, 0, .3, .05, .56); slab(k, 'sign', [[-.53, 1.52], [-.27, 1.52], [-.32, 1.7], [-.48, 1.7]], -.24, .24); for (const [s, g] of LR) box(k, 'sign-side-' + s, -.4, 1.6, .265 * g, .18, .13, .05);
  box(k, 'antenna', -1, 1.52, .3, .03, .14, .03); return o;
}
function police(k) {
  const o = sedan(k, {band: [.72, .72], side: [['badge', circle(.4, .84, .07)], ['side-line', 'M-9 .74H9V.7H-9Z']], front: [['badge-front', circle(0, .7, .07)]], back: [['badge-back', circle(0, .93, .035)]],
    lid: [['hood-center', poly([[1.1, -.45], [2.05, -.36], [2.05, .36], [1.1, .45]], .05)], ['trunk-lid', rect(-2.24, -.5, -1.86, .5, .05)]], roofParts: [['roof-number', circle(-.8, 0, .2)]]});
  lamps(k, -.35, 1.5, 1.15); for (const [s, g] of LR) { box(k, 'flash-' + s, 2.24, .5, .24 * g, .08, .09, .16); tube(k, 'search-' + s, .72, 1.13, .84 * g, .05, .12, 'x'); }
  box(k, 'antenna', -1.02, 1.56, 0, .03, .22, .03); return o;
}
/* ---------- 救急車 ---------- */
function ambulance(k) {
  const RX = -1.55, FX = 1.6, WR = .37, AR = .44, sh = {R: [], L: [], F: [], B: [], T: []};
  const heart = (x, y, r) => `M${x} ${y - r}C${x - r * 1.7} ${y} ${x - r} ${y + r * 1.2} ${x} ${y + r * .4}C${x + r} ${y + r * 1.2} ${x + r * 1.7} ${y} ${x} ${y - r}Z`;
  for (const [s, g] of LR) {
    sh[s].push(['side-up-' + s, BIG], ['roof-side-' + s, 'M-9 1.9H9V9H-9Z'], ['line-' + s, 'M-9 1.1H9V.92H-9Z'], ['side-low-' + s, 'M-9 .92H9V-1H-9Z'], ['front-side-' + s, 'M1.95 -1V1.05H9V-1Z'],
      ['front-door-' + s, poly([[1.02, .34], [1.02, 1.84], [1.62, 1.84], [2.02, 1.14], [2.02, .8], [1.06, .8]].filter((_, i) => i < 5), .06)], ['front-door-line-' + s, 'M1.03 .92H2.02V1.1H1.03Z'],
      ['slide-door-' + s, rect(-.42, .34, .96, 1.84, .06)], ['slide-line-' + s, 'M-.42 .92H.96V1.1H-.42Z'], ['front-window-' + s, poly([[1.1, 1.18], [1.93, 1.18], [1.58, 1.76], [1.1, 1.76]], .06)], ['slide-window-' + s, rect(-.32, 1.2, .86, 1.76, .07)],
      ['rear-window-' + s, rect(-2.2, 1.2, -.54, 1.76, .07)], ['heart-' + s, heart(-1.35, .74, .12)], ['front-bumper', 'M2.1 .52H9V-1H2.1Z'], ['rear-bumper', 'M-2.1 .46H-9V-1H-2.1Z'], ['head-side-' + s, rect(2.2, .66, 3, .86, .04)]);
    sh.F.push(['headlight-' + s, rect(.5 * g, .66, 2 * g, .86, .05)], ['fog-' + s, rect(.5 * g, .32, .8 * g, .44, .03)]);
    sh.B.push(['back-door-' + s, rect(.02 * g, .5, .84 * g, 1.86, .05)], ['back-window-' + s, rect(.1 * g, 1.22, .74 * g, 1.76, .06)], ['back-line-' + s, rect(.02 * g, .94, .84 * g, 1.1, .01)], ['tail-light-' + s, rect(.72 * g, .56, 2 * g, .86, .03)]);
  }
  sh.F.unshift(['front-panel', BIG], ['front-bumper', 'M-3 -1H3V.52H-3Z'], ['windshield', poly([[-.8, 1.12], [.8, 1.12], [.72, 1.78], [-.72, 1.78]], .08)], ['grille', rect(-.42, .68, .42, .84, .04)], ['front-line', 'M-3 .92H3V1.02H-3Z'], ['front-top', 'M-3 1.88H3V9H-3Z']);
  sh.B.unshift(['back-panel', BIG], ['rear-bumper', 'M-3 -1H3V.46H-3Z']); sh.B.push(['plate', rect(-.18, .28, .18, .4, .02)]);
  sh.T.push(['roof', BIG], ['roof-heart', heart(-1.1, 0, .3)], ['roof-hatch', rect(-.3, -.36, .3, .36, .06)]);
  crate(k, {x0: -2.4, x1: 2.45, hw: .92, y0: .26, y1: 2.06, r: .24, lean: .85, from: .44, crown: .05, soft: .07, shapes: sh, wheels: [[RX, WR, AR], [FX, WR, AR]],
    deco: {F: 'M-.3 1.3L-.1 1.6M-.1 1.28L.12 1.62M-.36 .76H.36', R: 'M.72 1.02h.14M1.1 1.02h.14', L: 'M.72 1.02h.14M1.1 1.02h.14', B: 'M-.1 .84V1M.1 .84V1'}});
  wheels(k, [['rear', RX, WR], ['front', FX, WR]], .92, .24, 'nuts'); lamps(k, 1.05, 2.13, 1.4);
  for (const [s, g] of LR) { box(k, 'mirror-' + s, 1.95, 1.34, 1.03 * g, .08, .24, .14); box(k, 'side-lamp-' + s, -1.4, 1.96, .93 * g, .22, .08, .05); box(k, 'back-lamp-' + s, -2.36, 2.1, .6 * g, .12, .12, .2); }
  return {cy: 1.12};
}

/* ================= はたらく車 ================= */
/* トラックの運転席 */
function cab(k, {x0, x1, WR, AR, FX, two}) {
  const sh = {R: [], L: [], F: [], B: [], T: []}, m = two ? (x0 + FX - AR) / 2 + .12 : x0;
  for (const [s, g] of LR) {
    sh[s].push(['cab-side-' + s, BIG], ['cab-low-' + s, 'M-9 .86H9V-1H-9Z'], ['cab-door-' + s, poly([[m + .08, .6], [m + .08, 2.12], [x1 - .3, 2.12], [x1 - .16, 1.3], [x1 - .16, .9], [FX + AR * .5, .9], [FX - AR, .6]].slice(0, 5), .06)], ['cab-window-' + s, poly([[m + .18, 1.38], [x1 - .26, 1.38], [x1 - .4, 2.02], [m + .18, 2.02]], .07)]);
    if (two) sh[s].push(['crew-door-' + s, rect(x0 + .07, .6, m + .03, 2.12, .06)], ['crew-window-' + s, rect(x0 + .16, 1.38, m - .06, 2.02, .07)]);
    sh[s].push(['cab-corner-' + s, rect(x1 - .13, 1, 9, 1.3, .03)]);
    sh.F.push(['headlight-' + s, rect(.5 * g, .66, .92 * g, .84, .05)], ['winker-' + s, rect(.7 * g, .9, .94 * g, 1, .03)]);
  }
  sh.F.unshift(['cab-front', BIG], ['front-bumper', 'M-3 -1H3V.6H-3Z'], ['windshield', rect(-.88, 1.34, .88, 2.02, .09)], ['front-line', 'M-3 1.1H3V1.24H-3Z'], ['grille', rect(-.4, .68, .4, 1.02, .04)], ['front-top', 'M-3 2.12H3V9H-3Z']);
  sh.F.push(['plate', rect(-.2, .44, .2, .56, .02)]); sh.B.push(['cab-back', BIG], ['cab-back-window', rect(-.5, 1.5, .5, 2, .07)]); sh.T.push(['cab-roof', BIG], ['cab-hatch', rect((x0 + x1) / 2 - .25, -.32, (x0 + x1) / 2 + .25, .32, .06)]);
  crate(k, {x0, x1, hw: 1, y0: .42, y1: 2.24, r: .16, lean: .2, from: .5, crown: .04, soft: .08, shapes: sh, wheels: [[FX, WR, AR]],
    deco: {F: 'M-.3 1.5L-.08 1.86M-.1 1.48L.16 1.88M-.34 .8H.34M-.34 .9H.34', R: `M${m + .2} 1.12h.18`, L: `M${m + .2} 1.12h.18`}});
  for (const [s, g] of LR) { box(k, 'mirror-' + s, x1 + .02, 1.66, 1.16 * g, .08, .42, .18); dbox(k, x1 - .08, 1.9, 1.08 * g, .2, .04, .14); box(k, 'step-' + s, FX - AR - .1, .44, .96 * g, .3, .08, .16); }
}
/* トラックの足まわり */
function chassis(k, x0, x1, rears, WR) {
  for (const [s, g] of LR) { box(k, 'frame-' + s, (x0 + x1) / 2, .72, .42 * g, x1 - x0, .16, .12); }
  dbox(k, (x0 + x1) / 2, .7, 0, x1 - x0 - .1, .1, .7);
  for (const x of rears) k.dark(new THREE.CylinderGeometry(.07, .07, 1.7, 10).rotateX(Math.PI / 2).translate(x, WR, 0));
}
const tailLamps = (k, x, y, z = .72) => { for (const [s, g] of LR) { box(k, 'tail-red-' + s, x, y, z * g, .06, .13, .18); box(k, 'tail-orange-' + s, x, y, (z - .2) * g, .06, .13, .18); } box(k, 'rear-plate', x, y, 0, .05, .13, .36); };
function truck(k) {
  const WR = .42, FX = 2.2, sh = {R: [], L: [], F: [['box-front', BIG]], B: [], T: []};
  cab(k, {x0: 1.45, x1: 3, WR, AR: .5, FX}); chassis(k, -2.95, 1.6, [-1.15, -2.1], WR);
  for (const [s, g] of LR) { sh[s].push(['box-frame-' + s, BIG]); for (let i = 0; i < 4; i++) { const a = -2.88 + i * 1.04; sh[s].push([`panel-up-${i + 1}-${s}`, rect(a, 1.92, a + .96, 2.7, .04)], [`panel-low-${i + 1}-${s}`, rect(a, 1.08, a + .96, 1.52, .04)]); }
    sh[s].push(['box-stripe-' + s, 'M-9 1.6H9V1.84H-9Z']);
    sh.B.push(['box-door-' + s, rect(.02 * g, 1.06, .98 * g, 2.72, .04)], ['door-panel-' + s, rect(.12 * g, 1.9, .88 * g, 2.6, .05)]); }
  sh.B.unshift(['box-back', BIG]); for (let i = 0; i < 4; i++) sh.T.push([`box-roof-${i + 1}`, i ? `M${-2.95 + i * 1.06} -3H9V3H${-2.95 + i * 1.06}Z` : BIG]);
  crate(k, {x0: -3, x1: 1.3, hw: 1.06, y0: .92, y1: 2.84, r: .06, crown: .015, soft: .02, shapes: sh, deco: {B: 'M-.3 1.1V2.7M.3 1.1V2.7M-.36 1.5H-.2M.36 1.5H.2'}});
  wheels(k, [['rear', -2.1, WR], ['mid', -1.15, WR], ['front', FX, WR]], 1, .27, 'nuts');
  for (const [s, g] of LR) { tube(k, 'tank-' + s, .55, .58, .8 * g, .2, .8, 'x'); box(k, 'guard-' + s, -.3, .52, .94 * g, .6, .08, .05); box(k, 'flap-' + s, -2.68, .5, .84 * g, .04, .4, .3); slab(k, 'mud-' + s, [[-2.66, .8], [-.62, .8], [-.62, .9], [-2.66, .9]], .72 * g, 1.02 * g); }
  slab(k, 'wind-guard', [[1.6, 2.3], [2.5, 2.3], [1.75, 2.72], [1.6, 2.72]], -.7, .7); tailLamps(k, -3.02, .78); return {cy: 1.42};
}
function dump(k) {
  const WR = .46, FX = 2.05; cab(k, {x0: 1.3, x1: 2.85, WR, AR: .54, FX}); chassis(k, -2.6, 1.45, [-1, -2.02], WR);
  plate(k, 'bed-floor', [[-2.75, -1.05], [1.08, -1.05], [1.08, 1.05], [-2.75, 1.05]], .95, 1.05);
  for (const [s, g] of LR) {
    for (let i = 0; i < 4; i++) { const a = -2.7 + i * .94; slab(k, `bed-${i + 1}-${s}`, [[a, 1.05], [a + .9, 1.05], [a + .9, 1.85], [a, 1.85]], .98 * g, 1.06 * g); }
    for (let i = 0; i < 5; i++) box(k, `rib-${i + 1}-${s}`, -2.7 + i * .935, 1.42, 1.09 * g, .1, .94, .09);
    box(k, 'bed-rail-' + s, -.83, 1.9, 1.04 * g, 3.9, .1, .16); tube(k, 'tank-' + s, .72, .62, .82 * g, .2, .6, 'x'); box(k, 'flap-' + s, -2.62, .56, .84 * g, .04, .42, .32); box(k, 'hinge-' + s, -2.7, .86, .5 * g, .22, .14, .12);
    box(k, 'gate-rib-' + s, -2.83, 1.42, .5 * g, .08, .8, .1);
  }
  slab(k, 'bed-front', [[1, 1.05], [1.1, 1.05], [1.1, 2.3], [1, 2.3]], -1.05, 1.05); slab(k, 'canopy', [[1.02, 2.3], [2.3, 2.42], [2.3, 2.5], [1.02, 2.4]], -1, 1);
  slab(k, 'gate', [[-2.8, 1.02], [-2.72, 1.02], [-2.72, 1.88], [-2.8, 1.88]], -1.04, 1.04); tube(k, 'jack', .4, .82, 0, .12, .9, 'x');
  ball(k, 'sand-1', -1.6, 1.5, 0, 1, .66, .88); ball(k, 'sand-2', .02, 1.5, 0, .88, .56, .86); for (const [i, x, y, z] of [[1, -.75, 1.98, .2], [2, -1.3, 2.1, -.35], [3, .1, 2.03, -.2]]) k.solid('rock-' + i, new THREE.IcosahedronGeometry(.2).rotateY(i).translate(x, y - .02, z), true);
  wheels(k, [['rear', -2.02, WR], ['mid', -1, WR], ['front', FX, WR]], 1, .29, 'nuts'); tailLamps(k, -2.72, .72); return {cy: 1.3};
}
function fire(k) {
  const WR = .43, FX = 2.3, RX = -1.75, sh = {R: [], L: [], F: [['body-front', BIG]], B: [['body-back', BIG]], T: [['body-roof', BIG]]};
  cab(k, {x0: .95, x1: 3.1, WR, AR: .51, FX, two: true});
  for (const [s, g] of LR) {
    sh[s].push(['body-' + s, BIG], ['body-line-' + s, 'M-9 1.02H9V.88H-9Z'], ['body-low-' + s, 'M-9 .88H9V-1H-9Z'], ['shutter-1-' + s, rect(-2.95, 1.12, -1.72, 1.92, .04)], ['shutter-2-' + s, rect(-1.62, 1.12, -.42, 1.92, .04)], ['pump-' + s, rect(-.32, .56, .72, 1.92, .04)],
      ['hose-' + s, circle(-.05, .78, .13)], ['hose-in-' + s, circle(-.05, .78, .06)], ['hose-b-' + s, circle(.4, .78, .13)], ['hose-b-in-' + s, circle(.4, .78, .06)], ['meter-1-' + s, circle(-.1, 1.66, .1)], ['meter-2-' + s, circle(.2, 1.66, .1)], ['meter-3-' + s, circle(.5, 1.66, .1)], ['switch-' + s, rect(-.18, 1.12, .58, 1.42, .04)], ['locker-' + s, rect(-1.05, .5, -.42, .82, .03)]);
    box(k, 'ladder-' + s, -.7, 2.36, .3 * g, 4.3, .12, .07); tube(k, 'reel-' + s, -2.6, 2.2, .72 * g, .2, .3); box(k, 'roof-box-' + s, -.9, 2.16, .74 * g, 1.6, .2, .3); box(k, 'back-lamp-' + s, -3.02, 2.12, .8 * g, .14, .16, .2);
  }
  sh.B.push(['back-shutter', rect(-.6, 1, .6, 1.92, .04)], ['back-step', 'M-3 .62H3V-1H-3Z']);
  const slat = [1.28, 1.44, 1.6, 1.76].map(y => `M-2.9 ${y}H-1.77M-1.57 ${y}H-.47`).join('');
  crate(k, {x0: -3.05, x1: .86, hw: 1.03, y0: .42, y1: 2.04, r: .07, crown: .01, soft: .02, shapes: sh, wheels: [[RX, WR, .51]], deco: {R: slat, L: slat, B: 'M-.55 1.2H.55M-.55 1.4H.55M-.55 1.6H.55'}});
  for (let i = 0; i < 9; i++) box(k, `rung-${i + 1}`, -2.6 + i * .47, 2.36, 0, .07, .06, .54);
  tube(k, 'turn-table', -2.1, 2.14, 0, .36, .16, 'y'); box(k, 'basket', 1.72, 2.5, 0, .5, .34, .84); lamps(k, 2.35, 2.32, 1.5); box(k, 'big-bumper', 3.16, .5, 0, .2, .2, 1.9);
  wheels(k, [['rear', RX, WR], ['front', FX, WR]], 1.02, .27, 'nuts'); tailLamps(k, -3.08, .78, .84); return {cy: 1.28};
}
function bulldozer(k) {
  const ov = (x0, x1, y, r, n = 9) => { const p = []; for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + i / n * Math.PI; p.push([x1 + r * Math.cos(t), y + r * Math.sin(t)]); } for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + i / n * Math.PI; p.push([x0 + r * Math.cos(t), y + r * Math.sin(t)]); } return p; };
  for (const [s, g] of LR) {
    slab(k, 'track-' + s, ov(-1.15, 1.05, .45, .45), .62 * g, 1.08 * g); slab(k, 'track-in-' + s, ov(-1.15, 1.05, .45, .33), 1.08 * g, 1.1 * g);
    for (const [n, x, r] of [['rear', -1.15, .26], ['front', 1.05, .26]]) { tube(k, `gear-${n}-${s}`, x, .45, 1.12 * g, r, .08); tube(k, `gear-cap-${n}-${s}`, x, .45, 1.17 * g, r * .45, .06); }
    for (let i = 0; i < 4; i++) tube(k, `roller-${i + 1}-${s}`, -.62 + i * .38, .3, 1.12 * g, .13, .07);
    for (let i = 0; i < 9; i++) { const x = -1.2 + i * .29; box(k, `shoe-${i + 1}-${s}`, x, .93, .85 * g, .16, .07, .5); }
    box(k, 'fender-' + s, -.55, 1.05, .86 * g, 1.5, .07, .5); slab(k, 'arm-' + s, [[-.1, .36], [1.75, .3], [1.75, .46], [-.1, .52]], 1.18 * g, 1.3 * g);
    const j = new THREE.CylinderGeometry(.06, .06, 1, 16).rotateZ(1.05).translate(1.36, 1, .42 * g); k.solid('jack-' + s, j, true); tube(k, 'work-light-' + s, .1, 2.22, .46 * g, .09, .1, 'x');
  }
  const h = {R: [], L: [], F: [['nose', BIG], ['radiator', rect(-.36, .72, .36, 1.32, .05)]], B: [['hood-back', BIG]], T: [['hood', BIG], ['hood-panel', rect(.35, -.3, 1.05, .3, .05)]]};
  for (const [s, g] of LR) { h[s].push(['hood-side-' + s, BIG], ['hood-line-' + s, 'M-9 .8H9V-1H-9Z'], ['grille-1-' + s, rect(.24, .9, .66, 1.3, .04)], ['grille-2-' + s, rect(.76, .9, 1.18, 1.3, .04)]); h.F.push(['headlight-' + s, circle(.46 * g, 1.36, .07)]); }
  const sl = [1, 1.1, 1.2].map(y => `M.3 ${y}H.6M.82 ${y}H1.12`).join('');
  crate(k, {x0: 0, x1: 1.34, hw: .58, y0: .5, y1: 1.46, r: .1, crown: .04, shapes: h, deco: {R: sl, L: sl, F: 'M-.3 .86H.3M-.3 1H.3M-.3 1.14H.3'}});
  const c = {R: [], L: [], F: [['cab-front', BIG], ['front-glass', rect(-.54, 1.5, .54, 2.2, .06)]], B: [['cab-back', BIG], ['back-glass', rect(-.54, 1.5, .54, 2.2, .06)]], T: [['cab-top', BIG]]};
  for (const [s] of LR) c[s].push(['cab-side-' + s, BIG], ['cab-door-' + s, rect(-.72, .92, -.1, 2.24, .05)], ['door-glass-' + s, rect(-.65, 1.42, -.17, 2.17, .05)], ['cab-glass-' + s, rect(-1.14, 1.42, -.8, 2.17, .05)]);
  crate(k, {x0: -1.22, x1: .02, hw: .66, y0: .8, y1: 2.3, r: .08, crown: .01, shapes: c, deco: {R: 'M-.64 1.3h.16', L: 'M-.64 1.3h.16', F: 'M-.2 1.7L.02 2M.02 1.68L.24 1.98'}});
  plate(k, 'cab-roof', [[-1.34, -.78], [.16, -.78], [.16, .78], [-1.34, .78]], 2.3, 2.42); tube(k, 'chimney', .9, 1.78, .3, .06, .6, 'y'); tube(k, 'chimney-top', .9, 2.1, .3, .085, .08, 'y'); tube(k, 'lamp-base', -.6, 2.45, 0, .13, .06, 'y'); ball(k, 'lamp', -.6, 2.5, 0, .1, .14, .1);
  /* 前の板 */
  const bl = (z0, z1, n) => slab(k, n, [[1.78, .05], [2.02, .05], [1.9, .3], [1.86, .6], [1.9, .92], [2.04, 1.16], [1.92, 1.18], [1.76, .95], [1.72, .6]], z0, z1);
  for (let i = 0; i < 5; i++) bl(-1.45 + i * .58, -1.45 + (i + 1) * .58, 'blade-' + (i + 1));
  for (let i = 0; i < 5; i++) slab(k, 'edge-' + (i + 1), [[1.98, 0], [2.12, 0], [2.0, .16], [1.93, .16]], -1.42 + i * .58, -.94 + i * .58);
  box(k, 'ripper', -1.62, .72, 0, .28, .2, 1.1); [-.4, 0, .4].forEach((z, i) => slab(k, 'claw-' + (i + 1), [[-1.72, .75], [-1.56, .75], [-1.6, .3], [-1.42, .1], [-1.74, .28]], z - .06, z + .06)); box(k, 'back-tank', -1.38, 1.15, 0, .3, .6, 1.05);
  return {cy: 1.12};
}

/* ================= ひこうき ================= */
function plane(k) {
  const R = curve([[-3.25, .07], [-2.5, .26], [-1.5, .43], [1.9, .43], [2.5, .36], [2.95, .22], [3.2, .06]]), C = curve([[-3.25, 1.42], [-1.5, 1.1], [2, 1.1], [3.2, 1.02]]);
  const top = (x, z) => C(x) + Math.sqrt(Math.max(1e-4, R(x) ** 2 - z * z)), sh = {R: [], L: [], F: [['nose', BIG]], B: [['tail-cone', BIG]], T: [['back', BIG]]};
  for (const [s, g] of LR) {
    sh[s].push(['body-' + s, BIG], ['belly-' + s, 'M-9 .93H9V-9H-9Z'], ['line-' + s, 'M-9 1.0H9V.93H-9Z'], ['nose', 'M2.72 -9V9H9V-9Z'], ['tail-cone', 'M-2.86 -9V9H-9V-9Z'], ['door-front-' + s, rect(1.98, .96, 2.2, 1.34, .04)], ['door-rear-' + s, rect(-1.82, .98, -1.6, 1.36, .04)]);
    for (let i = 0; i < 11; i++) sh[s].push([`window-${i + 1}-${s}`, rect(-1.44 + i * .305, 1.13, -1.27 + i * .305, 1.31, .05)]);
    sh[s].push(['cockpit-side-' + s, poly([[2.3, 1.2], [2.6, 1.17], [2.56, 1.4], [2.3, 1.45]], .03)]);
    sh.T.push(['cockpit-' + s, poly([[2.42, .02 * g], [2.68, .02 * g], [2.6, .24 * g], [2.36, .3 * g]], .03)]);
  }
  sh.T.push(['nose', 'M2.8 -9V9H9V-9Z'], ['tail-cone', 'M-2.86 -9V9H-9V-9Z'], ['back-line-1', 'M1.4 -9H1.62V9H1.4Z'], ['back-line-2', 'M1.76 -9H1.98V9H1.76Z']);
  k.shell({loop: loop(-3.25, 3.2, 1, .03, .03, 60, 4), rows: 14, top, sc: 300, shapes: sh, line: .02 * k.s, plain: true,
    at: (p, v, T) => { const a = lerp(-1.45, Math.PI / 4, v), r = R(p.x), z = p.z * r * Math.cos(a); return [p.x, C(p.x) + r * Math.sin(a) + (v > .999 ? T(p.x, z) - C(p.x) - r * Math.sin(a) : 0), z]; }});
  for (const [s, g] of LR) {
    const at = pts => pts.map(([x, z]) => [x, z * g]);
    plate(k, 'wing-in-' + s, at([[.95, .3], [.42, 1.35], [-.42, 1.35], [-.42, .3]]), .84, .92); plate(k, 'wing-out-' + s, at([[.42, 1.35], [-.5, 3], [-.86, 3], [-.52, 1.35]]), .85, .91);
    plate(k, 'flap-1-' + s, at([[-.44, .38], [-.44, .82], [-.7, .82], [-.7, .38]]), .85, .9); plate(k, 'flap-2-' + s, at([[-.44, .86], [-.44, 1.32], [-.7, 1.32], [-.7, .86]]), .85, .9);
    plate(k, 'aileron-' + s, at([[-.6, 1.6], [-.84, 2.8], [-1, 2.8], [-.8, 1.6]]), .86, .9);
    slab(k, 'winglet-' + s, [[-.5, .88], [-.88, .88], [-1.12, 1.36], [-.94, 1.36]], 2.98 * g, 3.05 * g);
    tube(k, 'engine-' + s, .5, .6, 1.12 * g, .19, .72, 'x', .24); tube(k, 'engine-ring-' + s, .9, .6, 1.12 * g, .25, .1, 'x'); tube(k, 'fan-' + s, .94, .6, 1.12 * g, .19, .06, 'x'); ball(k, 'spinner-' + s, .97, .6, 1.12 * g, .1, .07, .07); tube(k, 'jet-' + s, .06, .6, 1.12 * g, .11, .2, 'x', .16); slab(k, 'pylon-' + s, [[.66, .78], [.7, .88], [0, .88], [.2, .74]], 1.08 * g, 1.16 * g);
    plate(k, 'tail-wing-' + s, at([[-2.28, .12], [-2.8, 1.18], [-3.04, 1.18], [-2.84, .12]]), 1.3, 1.36); plate(k, 'elevator-' + s, at([[-2.86, .16], [-3.05, 1.14], [-3.2, 1.14], [-3.08, .16]]), 1.31, 1.35);
    for (const [i, x] of [[1, -.05], [2, -.36]]) { tube(k, `tire-${i}-${s}`, x, .17, .46 * g, .17, .13); tube(k, `hub-${i}-${s}`, x, .17, .535 * g, .08, .03); } box(k, 'leg-' + s, -.2, .5, .42 * g, .09, .66, .08);
    tube(k, 'nose-tire-' + s, 2.2, .14, .09 * g, .14, .09);
  }
  box(k, 'nose-leg', 2.2, .45, 0, .08, .6, .07);
  slab(k, 'fin', [[-1.95, 1.45], [-2.75, 2.65], [-3.02, 2.65], [-2.86, 1.5]], -.045, .045); slab(k, 'rudder', [[-2.88, 1.56], [-3.04, 2.6], [-3.22, 2.6], [-3.12, 1.56]], -.035, .035); 
  for (const [s, g] of LR) slab(k, 'fin-mark-' + s, [[-2.36, 1.9], [-2.7, 2.38], [-2.9, 2.38], [-2.82, 1.9]], .045 * g, .06 * g);
  return {cy: 1.15};
}

/* ================= ふね ================= */
function ship(k) {
  const W = curve([[-3.2, .8], [-2.2, 1], [.6, 1], [1.8, .8], [2.7, .4], [3.15, .06]]), deck = curve([[-3.2, 1], [-1, .94], [1, .98], [3.6, 1.34]]);
  const sh = {R: [], L: [], F: [['bow', BIG]], B: [['stern', BIG], ['stern-low', 'M-3 .3H3V-1H-3Z'], ['stern-window', rect(-.4, .5, .4, .76, .05)]], T: [['deck', BIG], ['deck-bow', 'M1.7 -3V3H9V-3Z'], ['hatch', rect(1.9, -.22, 2.4, .22, .05)], ['deck-stern', 'M-2.4 -3V3H-9V-3Z']]};
  for (const [s, g] of LR) {
    [-9, -1.6, 0, 1.6].forEach((x, i) => sh[s].push([`hull-${i + 1}-${s}`, `M${x} -1V9H9V-1Z`]));
    sh[s].push(['hull-line-' + s, 'M-9 .4H9V.3H-9Z'], ['hull-low-' + s, 'M-9 .3H9V-1H-9Z'], ['bow', 'M2.75 .4V9H9V.4Z'], ['anchor-' + s, 'M2.44 .98h.06v-.1h.08v-.05h-.08v-.17q.1 .02 .12 .1l.05 -.02q-.04 -.18 -.2 -.18t-.2 .18l.05 .02q.02 -.08 .12 -.1v.17h-.08v.05h.08Z']);
    for (let i = 0; i < 9; i++) sh[s].push([`porthole-${i + 1}-${s}`, circle(-2.75 + i * .56, .64, .085)]);
  }
  k.shell({loop: loop(-3.2, 3.15, .92, .16, .2, 50, 6), rows: 12, top: (x, z) => deck(x), sc: 290, shapes: sh, line: .02 * k.s,
    at: (p, v, T) => { const w = W(p.x), x = p.x + .45 * v * smooth(1.2, 3.15, p.x) - .14 * v * smooth(-2.6, -3.2, p.x), z = p.z * w * lerp(.7, 1, Math.pow(v, .6)); return [x, lerp(0, T(x, z), v), z]; }});
  const house = (n, x0, x1, hw, y0, y1, win, lean) => { const t = {R: [], L: [], F: [[n + '-front', BIG]], B: [[n + '-back', BIG], [n + '-back-door', rect(-.12, y0 + .02, .12, y1 - .1, .03)]], T: [[n + '-deck', BIG]]}, st = (x1 - x0 - .24) / win;
    for (const [s, g] of LR) { t[s].push([n + '-side-' + s, BIG]); for (let i = 0; i < win; i++) t[s].push([`${n}-window-${i + 1}-${s}`, rect(x0 + .12 + i * st + st * .14, y1 - .3, x0 + .12 + (i + 1) * st - st * .14, y1 - .1, .04)]); t.F.push([`${n}-front-window-${s}`, rect(.05 * g, y1 - .3, (hw - .1) * g, y1 - .1, .04)]); }
    crate(k, {x0, x1, hw, y0, y1, r: .14, crown: .005, soft: .01, lean, from: 0, shapes: t}); };
  house('first', -2.2, 1.55, .66, .9, 1.4, 4, .1); house('second', -1.8, 1.15, .54, 1.4, 1.82, 3, .08); house('bridge', .1, .95, .46, 1.82, 2.2, 2, .1);
  for (const [i, x] of [[1, -.35], [2, -1.15]]) { tube(k, 'funnel-' + i, x, 2.06, 0, .21, .5, 'y', .19); tube(k, 'funnel-band-' + i, x, 2.38, 0, .205, .14, 'y'); tube(k, 'funnel-top-' + i, x, 2.5, 0, .19, .1, 'y'); }
  for (const [s, g] of LR) for (const [i, x] of [[1, .5], [2, -.6], [3, -1.65]]) { ball(k, `boat-${i}-${s}`, x, 1.52, .72 * g, .3, .11, .12); box(k, `boat-top-${i}-${s}`, x, 1.6, .72 * g, .36, .05, .15); }
  tube(k, 'mast', .5, 2.62, 0, .035, .84, 'y'); box(k, 'radar', .5, 3.06, 0, .1, .09, .62); ball(k, 'dome', .28, 2.28, .2, .11, .12, .11); slab(k, 'flag', [[-3.1, 1.5], [-2.74, 1.5], [-2.74, 1.74], [-3.1, 1.74]], -.02, .02); tube(k, 'flag-pole', -2.72, 1.36, 0, .02, .78, 'y');
  plate(k, 'pool', [[-2.62, -.3], [-2.3, -.3], [-2.3, .3], [-2.62, .3]], .94, 1.03); tube(k, 'crane', 2.62, 1.3, 0, .05, .4, 'y'); 
  return {cy: 1.25, water: true};
}

/* 一覧に出す順。1ページに6台。size は全体が画面に入る大きさ */
window.CARS = [
  ['sports', 'スポーツカー', 4.75, sports], ['supercar', 'スーパーカー', 4.7, supercar], ['wedge', 'とがったスーパーカー', 4.8, wedge], ['gt', 'はなのながいくるま', 4.9, gt], ['compact', 'コンパクトカー', 4.5, compact], ['minivan', 'ミニバン', 5.1, minivan],
  ['suv', 'オフロードカー', 5, suv], ['taxi', 'タクシー', 5, taxi], ['police', 'パトカー', 5, police], ['ambulance', 'きゅうきゅうしゃ', 5.4, ambulance], ['fire', 'しょうぼうしゃ', 6.8, fire], ['bus', 'バス', 6.7, bus],
  ['truck', 'トラック', 7, truck], ['dump', 'ダンプカー', 6.3, dump], ['bulldozer', 'ブルドーザー', 5.7, bulldozer], ['plane', 'ひこうき', 7.4, plane], ['ship', 'ふね', 7.3, ship],
].map(([id, name, size, make]) => ({id, name, size, make}));
}
