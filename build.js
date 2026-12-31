/* 車のデータから3Dモデルを組み立てる。
   色はパーツ番号ごとの表(pal)で持つので、塗るときは表の1マスを変えるだけで済む。 */
{
const T = THREE, INK = '#22252e', MAX = 180;
const VERT = `attribute float pid;varying float vP;varying vec2 vU;varying vec3 vN;varying vec3 vV;
void main(){vP=pid;vU=uv;vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`;
const FRAG = tex => `uniform vec3 pal[${MAX}];varying float vP;varying vec2 vU;varying vec3 vN;varying vec3 vV;
${tex ? 'uniform sampler2D ids;uniform sampler2D ink;' : ''}
void main(){
${tex ? 'int i=int(texture2D(ids,vU).r*255.+.5);if(i==0)discard;float k=texture2D(ink,vU).r;' : 'int i=int(vP+.5);float k=1.;'}
vec3 c=pal[i],n=normalize(vN);
float d=smoothstep(-.4,.8,dot(n,normalize(vec3(-.35,.85,.45))));
c*=mix(vec3(.7,.73,.81),vec3(1.03),d);
float s=max(0.,dot(n,normalize(normalize(vec3(-.35,.85,.45))+vV)));
c+=(pow(s,38.)*.32)*(1.-c*.4);
gl_FragColor=vec4(mix(vec3(.133,.145,.18),c,k),1.);}`;

/* 三角形を1つにまとめる入れ物 */
const bag = () => ({p: [], n: [], id: []});
function put(b, geo, id = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, n = g.attributes.normal.array;
  for (let i = 0; i < p.length; i++) { b.p.push(p[i]); b.n.push(n[i]); }
  for (let i = 0; i < p.length / 3; i++) b.id.push(id);
}
function toGeo(b, uv) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3));
  g.setAttribute('pid', new T.Float32BufferAttribute(b.id, 1));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv || new Float32Array(b.id.length * 2), 2));
  return g;
}
/* 角のとなり合う面の向きを平均して少しふくらませ、裏側だけ描くと輪郭線になる */
function hull(b, src, w) {
  const m = new Map(), key = i => `${src.p[i].toFixed(3)},${src.p[i + 1].toFixed(3)},${src.p[i + 2].toFixed(3)}`;
  for (let i = 0; i < src.p.length; i += 3) { const k = key(i), v = m.get(k) || [0, 0, 0]; for (let j = 0; j < 3; j++) v[j] += src.n[i + j]; m.set(k, v); }
  for (let i = 0; i < src.p.length; i += 3) { const v = m.get(key(i)), l = Math.hypot(...v) || 1; for (let j = 0; j < 3; j++) { b.p.push(src.p[i + j] + v[j] / l * w); b.n.push(v[j] / l); } b.id.push(0); }
}
/* 2点を結ぶ太い線 */
function stick(b, a, c, r) {
  const A = new T.Vector3(...a), C = new T.Vector3(...c), d = C.clone().sub(A); if (d.length() < 1e-5) return; d.normalize();
  A.addScaledVector(d, -r * .4); C.addScaledVector(d, r * .4);
  const u = new T.Vector3(Math.abs(d.y) < .9 ? 0 : 1, Math.abs(d.y) < .9 ? 1 : 0, 0).cross(d).normalize(), v = d.clone().cross(u);
  const at = (P, i) => { const t = i * Math.PI / 2.5; return P.clone().addScaledVector(u, r * Math.cos(t)).addScaledVector(v, r * Math.sin(t)); };
  for (let i = 0; i < 5; i++) { const q = [at(A, i), at(A, i + 1), at(C, i + 1), at(A, i), at(C, i + 1), at(C, i)]; for (const x of q) { b.p.push(x.x, x.y, x.z); b.n.push(0, 1, 0); b.id.push(0); } }
}
const path = (b, pts, r, close) => pts.forEach((p, i) => { if (i || close) stick(b, pts.at(i - 1), p, r); });

window.buildCar = function (car, aniso) {
  const S = car.size / 4.75;
  const names = [null], idOf = n => { let i = names.indexOf(n); if (i < 0) i = names.push(n) - 1; return i; };
  const pal = {value: Array.from({length: MAX}, () => new T.Vector3(1, 1, 1))};
  const group = new T.Group(), paint = [], solid = bag(), dark = bag(), line = bag(), rim = bag();

  const kit = {
    s: S,
    shell({loop, rows, top, sc, shapes, deco = {}, at, slope, line: lw, noBottom, plain}) {
      const N = loop.length, P = loop.map(p => Array.from({length: rows + 1}, (_, j) => at(p, j / rows, top)));
      const V = a => new T.Vector3(...a);
      const norm = (i, j) => { const a = V(P[(i + 1) % N][j]).sub(V(P[(i + N - 1) % N][j])), c = V(P[i][Math.min(rows, j + 1)]).sub(V(P[i][Math.max(0, j - 1)])); return a.cross(c).normalize(); };
      const Q = P.map((r, i) => r.map((_, j) => norm(i, j)));
      /* 展開図: 右、左、上、前後 */
      const ext = {}, look = (s, a, b) => { const e = ext[s] || (ext[s] = [1e9, 1e9, -1e9, -1e9]); e[0] = Math.min(e[0], a); e[1] = Math.min(e[1], b); e[2] = Math.max(e[2], a); e[3] = Math.max(e[3], b); };
      const flat = (s, p, j) => s === 'R' || s === 'L' ? [p[0], p[1]] : [p[2], slope ? j / rows : p[1]];
      const tri = [];
      for (let i = 0; i < N; i++) { const s = loop[i].side, i2 = (i + 1) % N;
        for (let j = 0; j < rows; j++) for (const [a, c] of [[i, j], [i2, j], [i2, j + 1], [i, j], [i2, j + 1], [i, j + 1]]) { const f = flat(s, P[a][c], c); look(s, ...f); tri.push([P[a][c], Q[a][c], s, f]); } }
      const half = loop.map((p, i) => ({p, q: P[i][rows]})).filter(o => o.q[2] >= -1e-6).map(o => o.q).sort((a, b) => a[0] - b[0]);
      const K = 24, up = (x, z) => { const e = .01; return new T.Vector3(-(top(x + e, z) - top(x - e, z)) / (2 * e), 1, -(top(x, z + e) - top(x, z - e)) / (2 * e)).normalize(); };
      const cell = (h, k) => { const z = h[2] * (1 - 2 * k / K), q = [h[0], top(h[0], z), z]; look('T', q[0], z); return [q, up(q[0], z), 'T', [q[0], z]]; };
      for (let i = 0; i + 1 < half.length; i++) { if (half[i + 1][0] - half[i][0] < 1e-6) continue;
        for (let k = 0; k < K; k++) { const a = cell(half[i], k), b = cell(half[i + 1], k), c = cell(half[i + 1], k + 1), d = cell(half[i], k + 1); tri.push(a, b, c, a, c, d); } }
      const pad = 8, size = s => [(ext[s][2] - ext[s][0]) * sc + 2 * pad, (ext[s][3] - ext[s][1]) * sc + 2 * pad], pos = {};
      let y = 0, W = 0;
      for (const s of ['R', 'L', 'T']) { pos[s] = [0, y]; y += size(s)[1]; W = Math.max(W, size(s)[0]); }
      pos.F = [0, y]; pos.B = [size('F')[0], y]; W = Math.max(W, size('F')[0] + size('B')[0]); y += Math.max(size('F')[1], size('B')[1]);
      W = Math.ceil(W / 4) * 4; const H = Math.ceil(y / 4) * 4;
      const px = (s, [a, b]) => [pos[s][0] + pad + (a - ext[s][0]) * sc, pos[s][1] + pad + (ext[s][3] - b) * sc];
      const cv = f => { const c = document.createElement('canvas'); c.width = W * f; c.height = H * f; return c; };
      const ci = cv(.5), cl = cv(1), gi = ci.getContext('2d', {willReadFrequently: true}), gl = cl.getContext('2d');
      gl.fillStyle = '#fff'; gl.fillRect(0, 0, W, H); gl.strokeStyle = '#000'; gl.lineJoin = gl.lineCap = 'round';
      for (const s of 'RLTFB') {
        for (const [g, f] of [[gi, .5], [gl, 1]]) {
          g.save(); g.scale(f, f); g.beginPath(); g.rect(...pos[s], ...size(s)); g.clip();
          g.translate(...px(s, [0, 0])); g.scale(sc, -sc);
        }
        for (const [n, d] of shapes[s]) {
          const p = new Path2D(d);
          gi.fillStyle = `rgb(${n ? idOf(n) : 0},0,0)`; gi.fill(p);
          gl.fillStyle = '#fff'; gl.fill(p); gl.lineWidth = lw * (n ? 1 : 2.4); gl.stroke(p);
        }
        if (deco[s]) { gl.lineWidth = lw * .8; gl.stroke(new Path2D(deco[s])); }
        gi.restore(); gl.restore();
      }
      const t1 = new T.CanvasTexture(ci); t1.minFilter = t1.magFilter = T.NearestFilter; t1.generateMipmaps = false;
      const t2 = new T.CanvasTexture(cl); t2.minFilter = T.LinearMipmapLinearFilter; t2.anisotropy = aniso;
      const b = bag(), uv = [];
      for (const [p, n, s, f] of tri) { b.p.push(...p); b.n.push(n.x, n.y, n.z); b.id.push(0); const q = px(s, f); uv.push(q[0] / W, 1 - q[1] / H); }
      const m = new T.Mesh(toGeo(b, uv), new T.ShaderMaterial({vertexShader: VERT, fragmentShader: FRAG(true), uniforms: {pal, ids: {value: t1}, ink: {value: t2}}}));
      const data = gi.getImageData(0, 0, ci.width, ci.height).data, w = ci.width, h = ci.height;
      m.userData.pick = hit => data[4 * (Math.min(h - 1, Math.floor((1 - hit.uv.y) * h)) * w + Math.min(w - 1, Math.floor(hit.uv.x * w)))];
      group.add(m); paint.push(m);
      hull(rim, b, lw * .7);
      if (plain) return;
      path(line, P.map(r => r[rows]), lw * .5, true);
      if (!noBottom) for (let i = 0; i < N; i++) { const a = P[i][0], c = P[(i + 1) % N][0]; if (!/[RL]/.test(loop[i].side) || !gapAt(shapes, loop[i].side, (a[0] + c[0]) / 2, a[1])) stick(line, a, c, lw * .6); }
      else path(line, P.map(r => r[0].map((v, i) => v + (i === 1 ? .05 : 0))), lw * .5, true);
    },
    solid(name, geo, edges) {
      const b = bag(); put(b, geo, idOf(name)); put(solid, geo, idOf(name)); hull(rim, b, .014 * S);
      if (edges) { const e = new T.EdgesGeometry(geo, 40).attributes.position.array; for (let i = 0; i < e.length; i += 6) stick(line, [...e.slice(i, i + 3)], [...e.slice(i + 3, i + 6)], .009 * S); }
    },
    dark: geo => put(dark, geo),
    well(x, y, r, z0, z1) {
      const l = Math.abs(z0 - z1) - .02, c = (z0 + z1) / 2;
      const g = new T.CylinderGeometry(r, r, l, 32, 1, true).rotateX(Math.PI / 2).translate(x, y, c).toNonIndexed(), p = g.attributes.position.array;
      for (let i = 0; i < p.length; i += 9) for (let j = 0; j < 3; j++) { const t = p[i + j]; p[i + j] = p[i + 3 + j]; p[i + 3 + j] = t; }
      put(dark, g); put(dark, new T.CircleGeometry(r, 32).rotateY(z0 > 0 ? 0 : Math.PI).translate(x, y, z1));
    },
    wheel(name, x, y, z, g, r, kind) {
      const R = y, w = .15, ring = (rad, zz, t) => path(line, Array.from({length: 36}, (_, i) => [x + rad * Math.cos(i * Math.PI / 18), y + rad * Math.sin(i * Math.PI / 18), zz]), t, true);
      const add = (n, geo) => { geo.translate(x, y, z); const b = bag(), id = idOf(n + '-' + name); put(b, geo, id); put(solid, geo, id); hull(rim, b, .012); };
      const prof = [[r, -w], [R - .035, -w], [R, -w + .04], [R, w - .04], [R - .035, w], [r, w]].map(q => new T.Vector2(...q));
      add('tire', new T.LatheGeometry(prof, 40).rotateX(Math.PI / 2).translate(0, 0, -w * g));
      add('wheel', new T.CylinderGeometry(r, r, .04, 36).rotateX(Math.PI / 2).translate(0, 0, -.02 * g));
      ring(r, z, .011); ring(R - .02, z - .01 * g, .009);
      const face = (n, pts, h) => {
        add(n, new T.ExtrudeGeometry(new T.Shape(pts.map(q => new T.Vector2(...q))), {depth: h, bevelEnabled: false}).translate(0, 0, g > 0 ? 0 : -h));
        path(line, pts.map(q => [x + q[0], y + q[1], z + h * g]), .008, true);
      };
      const at = (rad, t) => [rad * Math.cos(t), rad * Math.sin(t)], round = (rad, k = 20) => Array.from({length: k}, (_, i) => at(rad, i / k * 2 * Math.PI));
      if (/^star/.test(kind)) { const q = [], n = +kind.slice(4) || 5; for (let i = 0; i < n; i++) { const t = i * Math.PI * 2 / n + Math.PI / 2, w2 = 1.05 / n; q.push(at(r * .92, t - w2), at(r * .92, t + w2), at(r * (n > 6 ? .5 : .42), t + Math.PI / n)); } face('spoke', q, .025); face('cap', round(r * .3), .045); }
      else { face('cap', round(r * .5), .05); for (let i = 0; i < 8; i++) { const c = at(r * .76, i * Math.PI / 4); put(dark, new T.CylinderGeometry(.018, .018, .03, 8).rotateX(Math.PI / 2).translate(x + c[0], y + c[1], z + .01 * g)); } }
    },
  };
  /* タイヤの穴の下には線を引かない */
  function gapAt(shapes, s, x, y) { const p = shapes[s].find(q => !q[0]); return p && gapAt.g.isPointInPath(new Path2D(p[1]), x, y); }
  gapAt.g = document.createElement('canvas').getContext('2d');

  const info = car.make(kit);
  const sm = new T.Mesh(toGeo(solid), new T.ShaderMaterial({vertexShader: VERT, fragmentShader: FRAG(false), uniforms: {pal}}));
  sm.userData.pick = hit => sm.geometry.attributes.pid.array[hit.face.a];
  const flat = side => new T.MeshBasicMaterial({color: new T.Color().setStyle(INK, T.LinearSRGBColorSpace), side});
  const dm = new T.Mesh(toGeo(dark), flat(T.FrontSide)); dm.userData.pick = () => 0;
  group.add(sm, dm, new T.Mesh(toGeo(line), flat(T.FrontSide)), new T.Mesh(toGeo(rim), flat(T.BackSide)));
  /* 足もとの影 */
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 10, 64, 64, 64);
  const tint = info.water ? '40,130,215' : '40,48,70'; q.addColorStop(0, `rgba(${tint},.5)`); q.addColorStop(.6, `rgba(${tint},.28)`); q.addColorStop(1, `rgba(${tint},0)`); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  const sh = new T.Mesh(new T.PlaneGeometry(car.size * 1.22, car.size * .62).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({map: new T.CanvasTexture(c), transparent: true, depthWrite: false}));
  sh.position.y = .002; group.add(sh);
  return {group, names, pal: pal.value, targets: [...paint, sm, dm], size: car.size, ...info,
    /* 使い終わったらメモリを返す */
    dispose() { group.traverse(o => { if (!o.geometry) return; o.geometry.dispose(); const m = o.material; for (const t of [m.map, m.uniforms?.ids?.value, m.uniforms?.ink?.value]) if (t) { t.dispose(); t.image.width = t.image.height = 0; } m.dispose(); }); }};
};
}
