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
  return {cy: .62, size: 4.75};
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
  return {cy: 1.32, size: 6.7};
}

window.CARS = [{id: 'sports', name: 'スポーツカー', make: sports}, {id: 'bus', name: 'バス', make: bus}];
}
