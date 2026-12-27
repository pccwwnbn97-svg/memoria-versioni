/* Atlante 3D: cellule del sistema nervoso (neuroni e glia), generate a codice.
   Ogni cellula ha le sue parti cliccabili e, in grigio, le cellule con cui interagisce. */
(() => {
const NEU = [['pyr', 'Piramidale'], ['purk', 'Purkinje'], ['gran', 'Granulo del cervelletto'], ['mn', 'Motoneurone α'], ['psu', 'Pseudounipolare (DRG)'], ['bip', 'Bipolare (retina)'], ['bask', 'A canestro'], ['chan', 'A candelabro'], ['msn', 'Spinoso medio (striato)']];
const GLI = [['aprot', 'Astrocita protoplasmatico'], ['afib', 'Astrocita fibroso'], ['olig', 'Oligodendrocita'], ['schw', 'Cellula di Schwann'], ['micro', 'Microglia in sorveglianza'], ['microa', 'Microglia attivata'], ['epen', 'Cellule ependimali'], ['radial', 'Glia radiale'], ['sat', 'Cellule satelliti'], ['opc', 'Precursori NG2 (OPC)']];
const COL = { soma: ['#ff8a7a', '#e7c3b2'], nucleus: ['#7b5cd6', '#a68fcb'], dend: ['#ffb08a', '#e0bfa9'], apical: ['#ff9566', '#dcb59d'], spine: ['#ffd6ae', '#ecd3c0'], axon: ['#59c9de', '#d3c4b4'], ais: ['#1f9fc4', '#c5b19f'],
  myelin: ['#f3efe2', '#f6f2ea'], node: ['#e0473c', '#c98275'], term: ['#ffd166', '#e8cf9a'], muscle: ['#c75b5b', '#c98b80'], nmj: ['#ffd166', '#e8c38a'], ghost: ['#9aa7b4', '#b7aca3'], pf: ['#8fb7e8', '#cbbfb2'], cf: ['#ff6fae', '#d9a7a0'],
  astro: ['#8fd16e', '#d9cdb8'], olig: ['#c08af0', '#dccbe0'], micro: ['#f2b45a', '#e2c7a2'], schw: ['#f5a3c7', '#ecd2d6'], epen: ['#7cc6ea', '#d8cbbd'], radial: ['#9bd3a8', '#d6cbbb'], sat: ['#e8c26a', '#e4d2b0'], opc: ['#d98cd0', '#dfc9d6'], vessel: ['#e0473c', '#c5675c'], cilia: ['#bfe6f5', '#e6ddd2'] };

function builder(id) {
  const m = /^cell:(\w+)$/.exec(id); if (!m) return null;
  const t = m[1];
  return h => build(t, h);
}
function build(t, h) {
  const { T, V, V3, tube, ell, merge, noise3, rng, lerp, addMesh, reg, mkMat } = h;
  const R = rng(t.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const isN = NEU.some(x => x[0] === t);
  const key = (isN ? 'cell_' : 'gl_') + t;
  V.cur = { id: 'cell:' + t, minD: 1.2, maxD: 80, box: null, modes: false, mainKey: key,
    picker: { neu: NEU, gli: GLI, cur: t, isN },
    views: [['Frontale', { yaw: 0, pitch: 0.05 }], ['Laterale', { yaw: Math.PI / 2, pitch: 0.05 }], ['Dall\'alto', { yaw: 0.01, pitch: 1.4 }], ['Dal basso', { yaw: 0.01, pitch: -1.35 }]],
    home: { yaw: 0.55, pitch: 0.18, dist: 20, tx: 0, ty: 0, tz: 0 } };
  /* la cellula stessa: voce senza mesh, apre la scheda */
  V.st.set(key, { key, meshes: [], col: '#ffffff', nat: '#ffffff', anchors: [], vis: true, lab: false, pri: 0, kind: 'deep', noPick: true });
  const add = (k, geo, c, o) => addMesh(k, geo, COL[c][0], Object.assign({ nat: COL[c][1], pri: 3 }, o || {}));
  const rv = s => V3((R() - 0.5) * 2 * s, (R() - 0.5) * 2 * s, (R() - 0.5) * 2 * s);
  /* crescita ramificata: restituisce i segmenti {pts, r0, r1, depth} */
  function grow(o, out, lvl) {
    lvl = lvl || 0;
    const steps = o.steps || 6, pts = [o.p.clone()]; let d = o.dir.clone().normalize(), c = o.p.clone();
    for (let i = 0; i < steps; i++) {
      d.add(rv(o.wob != null ? o.wob : 0.35)).normalize();
      if (o.planar) { d.sub(o.planar.clone().multiplyScalar(d.dot(o.planar))).normalize(); }
      if (o.pull) d.add(o.pull.clone().multiplyScalar(0.15)).normalize();
      c = c.clone().add(d.clone().multiplyScalar(o.len / steps)); pts.push(c);
    }
    const r1 = Math.max(o.rmin || 0.012, o.r0 * (o.taper || 0.62));
    out.push({ pts, r0: o.r0, r1, lvl });
    if (o.depth > 0) {
      const kids = o.kids || 2;
      for (let k = 0; k < kids; k++) {
        let ax = o.planar ? o.planar.clone() : V3(0, 1, 0).cross(d).normalize(); if (!o.planar && ax.lengthSq() < 0.01) ax = V3(1, 0, 0);
        if (!o.planar) ax.applyAxisAngle(d, R() * Math.PI * 2);
        const ang = (o.spread || 0.6) * (kids === 1 ? (R() - 0.5) : (k / (kids - 1) - 0.5) * 2) + (R() - 0.5) * 0.25;
        const nd = d.clone().applyAxisAngle(ax, ang);
        grow(Object.assign({}, o, { p: c, dir: nd, len: o.len * (o.lenK || 0.78) * (0.8 + R() * 0.4), r0: r1 * 0.92, depth: o.depth - 1, steps: Math.max(3, steps - 1) }), out, lvl + 1);
      }
    }
    return out;
  }
  const segGeo = (segs, rad) => merge(segs.map(s => tube(s.pts, s.r0, s.r1, rad || (s.r0 > 0.08 ? 10 : 6), Math.max(8, s.pts.length * 4))));
  /* spine dendritiche e bottoni: InstancedMesh */
  function dots(k, c, segs, n, r, minLvl, offs, o) {
    const g = new T.SphereGeometry(r, 8, 6), mat = mkMat(COL[c][0]), im = new T.InstancedMesh(g, mat, n), M = new T.Matrix4(), q = new T.Quaternion(), sc = V3(1, 1, 1);
    const pool = segs.filter(s => s.lvl >= (minLvl || 0)); let made = 0;
    for (let i = 0; i < n && pool.length; i++) {
      const s = pool[Math.floor(R() * pool.length)], j = Math.floor(R() * (s.pts.length - 1)), a = s.pts[j], b = s.pts[j + 1], u = R();
      const p = a.clone().lerp(b, u), dir = rv(1).normalize(); p.add(dir.multiplyScalar((offs != null ? offs : s.r0) + r * 0.6));
      M.compose(p, q, sc); im.setMatrixAt(made++, M);
    }
    im.count = made; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere && im.computeBoundingSphere();
    return reg(k, im, Object.assign({ col: COL[c][0], nat: COL[c][1], pri: 2 }, o || {}));
  }
  function dotsAt(k, c, pts, r, o) {
    const g = new T.SphereGeometry(r, 10, 8), mat = mkMat(COL[c][0]), im = new T.InstancedMesh(g, mat, pts.length), M = new T.Matrix4(), q = new T.Quaternion(), sc = V3(1, 1, 1);
    pts.forEach((p, i) => { M.compose(p, q, sc); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true;
    return reg(k, im, Object.assign({ col: COL[c][0], nat: COL[c][1], pri: 2 }, o || {}));
  }
  /* guaina mielinica lungo una curva: internodi (lathe) separati dai nodi */
  function myelinate(curve, u0, u1, ra, th, len, gap, o) {
    const L = curve.getLength(), sheaths = [], nodes = [];
    let s = u0 * L;
    while (s + len * 0.6 < u1 * L) {
      const a = s, b = Math.min(u1 * L, s + len), mid = curve.getPointAt((a + b) / 2 / L), tg = curve.getTangentAt((a + b) / 2 / L), hl = (b - a) / 2;
      const prof = [[ra, -hl], [ra + th * 0.55, -hl + th * 0.35], [ra + th, -hl + th * 1.1], [ra + th, hl - th * 1.1], [ra + th * 0.55, hl - th * 0.35], [ra, hl]].map(q => new T.Vector2(q[0], q[1]));
      const g = new T.LatheGeometry(prof, 22); g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), tg))); g.translate(mid.x, mid.y, mid.z);
      sheaths.push(g); nodes.push(curve.getPointAt(Math.min(1, (b + gap / 2) / L)));
      s = b + gap;
    }
    if (sheaths.length) add('pt_myelin', merge(sheaths), 'myelin', Object.assign({ pri: 4 }, o || {}));
    if (nodes.length > 1) dotsAt('pt_node', 'node', nodes.slice(0, -1), ra * 1.25, { pri: 3 });
    return nodes;
  }
  const soma = (c, r, f, k, col, o) => add(k || 'pt_soma', ell(c, r, q => { const n = noise3(q.x * 2.2 + 5, q.y * 2.2, q.z * 2.2) * 0.05; q.multiplyScalar(1 + n); if (f) f(q); }, 48, 36), col || 'soma', Object.assign({ pri: 6, op: 0.82 }, o || {}));
  const nucleus = (c, r) => { add('pt_nucleus', ell(c, r, null, 32, 24), 'nucleus', { pri: 5 }); add('pt_nucleus', ell([c[0] + r[0] * 0.25, c[1] + r[1] * 0.2, c[2]], [r[0] * 0.3, r[0] * 0.3, r[0] * 0.3]), 'nucleus', { pri: 1 }); };
  const ghostPyr = (c, s) => { add('pt_neighbor', ell(c, [0.45 * s, 0.6 * s, 0.45 * s], q => { if (q.y > 0) { const k = 1 - q.y / (0.6 * s) * 0.75; q.x *= k; q.z *= k; } }), 'ghost', { op: 0.5, pri: 1, sub: 'neuroni piramidali bersaglio' }); add('pt_neighbor', tube([[c[0], c[1] + 0.5 * s, c[2]], [c[0], c[1] + 3.2 * s, c[2]]], 0.12 * s, 0.05 * s, 8), 'ghost', { op: 0.4, pri: 0 }); };

  if (t === 'pyr') {
    soma([0, 0, 0], [0.62, 0.78, 0.62], q => { if (q.y > 0) { const k = 1 - q.y / 0.8 * 0.78; q.x *= k; q.z *= k; } });
    nucleus([0, -0.05, 0], [0.3, 0.32, 0.3]);
    const ap = [], trunk = [V3(0, 0.7, 0)]; for (let i = 1; i <= 10; i++) trunk.push(V3(Math.sin(i * 0.7) * 0.12, 0.7 + i * 0.68, Math.cos(i * 0.9) * 0.1));
    ap.push({ pts: trunk, r0: 0.2, r1: 0.075, lvl: 0 });
    for (let i = 1; i < 9; i++) grow({ p: trunk[i], dir: V3((i % 2 ? 1 : -1), 0.5 + R() * 0.4, (R() - 0.5) * 1.2), len: 1.6 + R() * 0.8, r0: 0.07, depth: 1, kids: 2, spread: 0.7, taper: 0.6 }, ap, 1);
    for (let k = 0; k < 4; k++) grow({ p: trunk[10], dir: V3(Math.cos(k * 1.6), 0.9, Math.sin(k * 1.6)), len: 1.4, r0: 0.07, depth: 3, kids: 2, spread: 0.9, taper: 0.7 }, ap, 1);
    add('pt_apical', segGeo(ap), 'apical', { pri: 6, anchor: [0.2, 4.2, 0] });
    const bs = []; for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; grow({ p: V3(Math.cos(a) * 0.35, -0.45, Math.sin(a) * 0.35), dir: V3(Math.cos(a), -0.55 - R() * 0.5, Math.sin(a)), len: 1.5, r0: 0.1, depth: 3, kids: 2, spread: 0.8, taper: 0.66 }, bs); }
    add('pt_dend', segGeo(bs), 'dend', { pri: 5, anchor: [1.6, -1.4, 0] });
    dots('pt_spine', 'spine', ap.concat(bs), 1400, 0.045, 1, null, { anchor: [-1.4, 5.8, 0] });
    add('pt_hillock', tube([[0, -0.72, 0], [0, -0.92, 0]], 0.2, 0.07, 14), 'ais', { pri: 3 });
    add('pt_ais', tube([[0, -0.9, 0], [0.02, -1.4, 0], [0.04, -1.85, 0]], 0.065, 0.055, 10), 'ais', { pri: 4, anchor: [0.2, -1.4, 0] });
    const axC = new T.CatmullRomCurve3([V3(0.04, -1.85, 0), V3(0.15, -4, 0.1), V3(0.3, -7, -0.1), V3(0.4, -10, 0)]);
    add('pt_axon', tube(axC.getPoints(40), 0.055, 0.05, 8, 120), 'axon', { pri: 5, anchor: [0.6, -6, 0] });
    myelinate(axC, 0.02, 0.98, 0.055, 0.1, 1.05, 0.1);
    const col = []; grow({ p: axC.getPointAt(0.04), dir: V3(1, 0.2, 0.3), len: 2.2, r0: 0.03, depth: 2, kids: 2, spread: 0.7, taper: 0.8 }, col); grow({ p: axC.getPointAt(0.3), dir: V3(-1, 0.1, -0.2), len: 2.0, r0: 0.03, depth: 2, kids: 2, spread: 0.7, taper: 0.8 }, col);
    add('pt_axon', segGeo(col), 'axon', { pri: 1 });
    dotsAt('pt_term', 'term', col.filter(s => s.lvl === 2).map(s => s.pts[s.pts.length - 1]), 0.09, { anchor: [2.4, -2, 0.5] });
    V.cur.home = { yaw: 0.55, pitch: 0.12, dist: 26, tx: 0, ty: -0.5, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_apical' }, { k: 'pt_dend' }, { k: 'pt_spine' }, { k: 'pt_hillock' }, { k: 'pt_ais' }, { k: 'pt_axon', kids: [{ k: 'pt_myelin' }, { k: 'pt_node' }, { k: 'pt_term' }] }] }];
  }

  if (t === 'purk') {
    soma([0, 0, 0], [0.7, 0.85, 0.7], q => { if (q.y > 0.2) { const k = 1 - (q.y - 0.2) / 0.7 * 0.55; q.x *= k; q.z *= k; } });
    nucleus([0, -0.1, 0], [0.32, 0.32, 0.32]);
    const Z = V3(0, 0, 1), ds = [];
    ds.push({ pts: [V3(0, 0.75, 0), V3(0.05, 1.3, 0), V3(0.0, 1.9, 0)], r0: 0.26, r1: 0.2, lvl: 0 });
    for (const sx of [-1, 1]) grow({ p: V3(0, 1.9, 0), dir: V3(sx * 0.8, 1, 0), len: 1.3, r0: 0.17, depth: 6, kids: 2, spread: 0.85, taper: 0.8, lenK: 0.82, planar: Z, wob: 0.22, pull: V3(0, 1, 0), rmin: 0.02 }, ds, 1);
    add('pt_dend', segGeo(ds), 'dend', { pri: 6, anchor: [1.5, 4.8, 0] });
    dots('pt_spine', 'spine', ds, 2600, 0.035, 3, null, { anchor: [-2.6, 6.2, 0] });
    const axC = new T.CatmullRomCurve3([V3(0, -0.85, 0), V3(0.1, -2.5, 0), V3(-0.1, -4.5, 0.1), V3(0, -7.5, 0)]);
    add('pt_ais', tube([[0, -0.85, 0], [0.04, -1.5, 0]], 0.07, 0.055, 10), 'ais', { pri: 3 });
    add('pt_axon', tube(axC.getPoints(30), 0.055, 0.05, 8, 90), 'axon', { pri: 5, anchor: [0.4, -5, 0] });
    myelinate(axC, 0.12, 0.98, 0.055, 0.09, 0.95, 0.1);
    /* fibre parallele perpendicolari al piano del dendrite */
    const pf = []; for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * 8, y = 2.4 + R() * 5.2; pf.push(tube([[x, y, -5], [x + (R() - 0.5) * 0.1, y, 0], [x, y, 5]], 0.022, null, 5, 20)); }
    add('pt_pf', merge(pf), 'pf', { op: 0.55, pri: 3, anchor: [3.6, 7.2, 3] });
    /* fibra rampicante attorno al tronco e ai rami principali */
    const cf = []; const main = ds.filter(s => s.lvl <= 2);
    for (const s of main) { const c = new T.CatmullRomCurve3(s.pts), pts = []; for (let i = 0; i <= 30; i++) { const u = i / 30, p = c.getPointAt(u), a = u * Math.PI * 7; pts.push(V3(p.x + Math.cos(a) * (s.r0 + 0.07), p.y, p.z + Math.sin(a) * (s.r0 + 0.07))); } cf.push(tube(pts, 0.03, null, 5, 90)); }
    cf.push(tube([[0.3, -3, 0.3], [0.3, -1, 0.35], [0.25, 0.75, 0.3]], 0.035, null, 6));
    add('pt_cf', merge(cf), 'cf', { pri: 4, anchor: [0.5, 1.2, 0.35] });
    V.cur.home = { yaw: 0.35, pitch: 0.1, dist: 24, tx: 0, ty: 1.5, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_dend' }, { k: 'pt_spine' }, { k: 'pt_ais' }, { k: 'pt_axon', kids: [{ k: 'pt_myelin' }, { k: 'pt_node' }] }] }, { n: 'Ingressi', id: 'in', kids: [{ k: 'pt_pf' }, { k: 'pt_cf' }] }];
  }

  if (t === 'gran') {
    soma([0, 0, 0], [0.3, 0.3, 0.3]); nucleus([0, 0, 0], [0.2, 0.2, 0.2]);
    const ds = [], claws = [];
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.3, end = V3(Math.cos(a) * 1.0, -0.35 + R() * 0.3, Math.sin(a) * 1.0); ds.push({ pts: [V3(Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25), V3(Math.cos(a) * 0.6, -0.15, Math.sin(a) * 0.6), end], r0: 0.06, r1: 0.05, lvl: 0 });
      for (let f = 0; f < 3; f++) { const fa = a + (f - 1) * 0.7; claws.push({ pts: [end, V3(end.x + Math.cos(fa) * 0.25, end.y - 0.15, end.z + Math.sin(fa) * 0.25), V3(end.x + Math.cos(fa) * 0.35, end.y - 0.35, end.z + Math.sin(fa) * 0.35)], r0: 0.035, r1: 0.025, lvl: 1 }); } }
    add('pt_dend', segGeo(ds.concat(claws)), 'dend', { pri: 5, anchor: [1.1, -0.6, 0] });
    add('pt_neighbor', ell([1.0, -0.85, 0.15], [0.35, 0.3, 0.35], q => q.multiplyScalar(1 + noise3(q.x * 4, q.y * 4, q.z * 4) * 0.15)), 'ghost', { op: 0.6, pri: 2, sub: 'rosetta di fibra muschiosa' });
    const ax = [V3(0, 0.3, 0), V3(0.05, 2, 0.02), V3(-0.05, 4, 0), V3(0, 6, 0)];
    add('pt_axon', tube(ax, 0.035, 0.03, 6), 'axon', { pri: 4, anchor: [0.2, 3, 0] });
    const pfC = new T.CatmullRomCurve3([V3(0, 6, -7), V3(0, 6.02, -3), V3(0, 6, 0), V3(0, 5.98, 3), V3(0, 6, 7)]);
    add('pt_pf', tube(pfC.getPoints(40), 0.03, null, 6, 120), 'axon', { pri: 5, anchor: [0, 6.3, 4] });
    const bt = []; for (let i = 0; i < 26; i++) bt.push(pfC.getPointAt(0.02 + i / 26 * 0.96));
    dotsAt('pt_term', 'term', bt, 0.07, { anchor: [0, 5.6, -5] });
    for (const z of [-4.5, -1.5, 1.5, 4.5]) { const g = []; grow({ p: V3(0, 3.6, z), dir: V3(0, 1, 0), len: 1.1, r0: 0.09, depth: 4, kids: 2, spread: 0.9, taper: 0.75, planar: V3(0, 0, 1), wob: 0.2, pull: V3(0, 1, 0) }, g); add('pt_neighbor', segGeo(g), 'ghost', { op: 0.35, pri: 1, sub: 'dendriti di Purkinje' }); }
    V.cur.home = { yaw: 1.0, pitch: 0.15, dist: 20, tx: 0, ty: 2.8, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_dend' }, { k: 'pt_axon' }, { k: 'pt_pf' }, { k: 'pt_term' }] }, { k: 'pt_neighbor' }];
  }

  if (t === 'mn') {
    soma([0, 0, 0], [1.0, 0.85, 0.9], q => q.multiplyScalar(1 + noise3(q.x * 1.5, q.y * 1.5, q.z * 1.5) * 0.12)); nucleus([0.05, 0.05, 0], [0.38, 0.38, 0.38]);
    const ds = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.4, b = (R() - 0.5) * 1.4; const dir = V3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)); if (dir.x > 0.75) continue; grow({ p: dir.clone().multiplyScalar(0.8), dir, len: 2.4, r0: 0.22, depth: 3, kids: 2, spread: 0.75, taper: 0.62 }, ds); }
    add('pt_dend', segGeo(ds), 'dend', { pri: 5, anchor: [-2.5, 1.2, 0] });
    dots('pt_spine', 'spine', ds, 300, 0.04, 2, null, { lab: false });
    add('pt_hillock', tube([[0.9, 0, 0], [1.3, 0, 0]], 0.3, 0.1, 14), 'ais', { pri: 3 });
    add('pt_ais', tube([[1.25, 0, 0], [1.9, 0.02, 0], [2.4, 0, 0]], 0.1, 0.09, 10), 'ais', { pri: 4, anchor: [1.9, 0.25, 0] });
    const axC = new T.CatmullRomCurve3([V3(2.4, 0, 0), V3(5, -0.2, 0.2), V3(8, 0.1, -0.1), V3(11.5, 0, 0)]);
    add('pt_axon', tube(axC.getPoints(40), 0.09, 0.085, 10, 140), 'axon', { pri: 5, anchor: [6, -0.5, 0] });
    myelinate(axC, 0.01, 0.97, 0.09, 0.15, 1.5, 0.14);
    add('pt_muscle', tube([[13.6, -1.2, -5], [13.6, -1.2, 0], [13.6, -1.2, 5]], 0.9, null, 26, 30), 'muscle', { pri: 4, anchor: [13.6, -2.3, 3] });
    const nm = [], bt = []; const tips = [V3(12.9, -0.55, -0.7), V3(12.9, -0.5, 0), V3(12.9, -0.55, 0.7)];
    for (const tp of tips) { nm.push(tube([V3(11.5, 0, 0), V3(12.4, -0.15, tp.z * 0.5), tp], 0.05, 0.04, 6)); for (let i = 0; i < 4; i++) { const p = V3(tp.x + 0.2 + (R() - 0.5) * 0.2, -0.35 - R() * 0.1, tp.z + (R() - 0.5) * 0.5); nm.push(tube([tp, p], 0.03, 0.03, 5)); bt.push(p); } }
    add('pt_nmj', merge(nm), 'nmj', { pri: 4, anchor: [12.6, 0.3, 0] }); dotsAt('pt_term', 'term', bt, 0.09, { lab: false });
    V.cur.home = { yaw: 0.25, pitch: 0.25, dist: 26, tx: 5.5, ty: 0, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_dend' }, { k: 'pt_spine' }, { k: 'pt_hillock' }, { k: 'pt_ais' }, { k: 'pt_axon', kids: [{ k: 'pt_myelin' }, { k: 'pt_node' }, { k: 'pt_nmj' }, { k: 'pt_term' }] }] }, { k: 'pt_muscle' }];
  }

  if (t === 'psu') {
    soma([0, 1.6, 0], [0.8, 0.8, 0.8]); nucleus([0, 1.65, 0], [0.32, 0.32, 0.32]);
    const coil = []; for (let i = 0; i <= 24; i++) { const u = i / 24; coil.push(V3(Math.sin(u * 12) * 0.25 * (1 - u), 0.8 - u * 1.5, Math.cos(u * 12) * 0.25 * (1 - u))); }
    add('pt_axon', tube(coil, 0.07, 0.065, 8, 80), 'axon', { pri: 3, sub: 'processo unico (glomerulo iniziale)' });
    const per = new T.CatmullRomCurve3([V3(0, -0.7, 0), V3(-2, -0.75, 0.1), V3(-6, -0.6, -0.1), V3(-10.5, -0.8, 0)]);
    const cen = new T.CatmullRomCurve3([V3(0, -0.7, 0), V3(2, -0.7, 0), V3(5, -0.6, 0.1), V3(8.5, -0.7, 0)]);
    add('pt_axon', merge([tube(per.getPoints(40), 0.08, 0.08, 8, 120), tube(cen.getPoints(40), 0.06, 0.06, 8, 100)]), 'axon', { pri: 5, anchor: [-4, -0.2, 0], sub: 'ramo periferico e ramo centrale' });
    myelinate(per, 0.05, 0.95, 0.08, 0.12, 1.3, 0.12); myelinate(cen, 0.08, 0.92, 0.06, 0.1, 1.1, 0.1);
    const fe = []; grow({ p: V3(-10.5, -0.8, 0), dir: V3(-1, 0.3, 0), len: 1.2, r0: 0.04, depth: 3, kids: 2, spread: 0.9, taper: 0.7 }, fe);
    add('pt_term', segGeo(fe), 'term', { pri: 3, sub: 'terminazioni libere (recettori)', anchor: [-11.6, -0.3, 0] });
    const ce = []; grow({ p: V3(8.5, -0.7, 0), dir: V3(1, -0.3, 0), len: 1.0, r0: 0.04, depth: 3, kids: 2, spread: 0.9, taper: 0.7 }, ce);
    add('pt_term', segGeo(ce), 'term', { pri: 1, lab: false });
    const caps = []; for (let i = 0; i < 10; i++) { const ph = (i % 5) / 5 * Math.PI * 2, th = i < 5 ? 0.35 : 1.1; caps.push(new T.SphereGeometry(0.95, 10, 8, ph, 1.15, th, 0.75).translate(0, 1.6, 0)); }
    add('pt_neighbor', merge(caps), 'sat', { op: 0.35, pri: 1, sub: 'cellule satelliti' });
    V.cur.home = { yaw: 0.2, pitch: 0.2, dist: 26, tx: -1, ty: 0.4, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_axon', kids: [{ k: 'pt_myelin' }, { k: 'pt_node' }, { k: 'pt_term' }] }] }, { k: 'pt_neighbor' }];
  }

  if (t === 'bip') {
    soma([0, 0, 0], [0.38, 0.6, 0.38]); nucleus([0, 0, 0], [0.24, 0.36, 0.24]);
    const ds = [{ pts: [V3(0, 0.55, 0), V3(0.02, 1.3, 0), V3(0, 2.0, 0)], r0: 0.09, r1: 0.06, lvl: 0 }];
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; ds.push({ pts: [V3(0, 2.0, 0), V3(Math.cos(a) * 0.35, 2.35, Math.sin(a) * 0.35), V3(Math.cos(a) * 0.55, 2.6, Math.sin(a) * 0.55)], r0: 0.04, r1: 0.03, lvl: 1 }); }
    add('pt_dend', segGeo(ds), 'dend', { pri: 5, anchor: [0.3, 1.4, 0] });
    add('pt_axon', tube([[0, -0.55, 0], [0, -1.6, 0.02], [0, -2.6, 0]], 0.07, 0.06, 8), 'axon', { pri: 5, anchor: [0.3, -1.6, 0] });
    const te = []; for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.4; te.push(V3(Math.cos(a) * 0.4, -2.95, Math.sin(a) * 0.4)); }
    add('pt_term', merge(te.map(p => tube([V3(0, -2.6, 0), p], 0.035, 0.03, 6))), 'term', { pri: 2 }); dotsAt('pt_term', 'term', te, 0.1, { lab: false });
    const rods = []; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, x = Math.cos(a) * 0.6, z = Math.sin(a) * 0.6; rods.push(ell([x, 3.0, z], [0.13, 0.12, 0.13]), tube([[x, 3.1, z], [x, 4.4, z]], 0.07, null, 8), tube([[x, 4.4, z], [x, 6.4, z]], 0.13, k % 2 ? 0.13 : 0.04, 10)); }
    add('pt_neighbor', merge(rods), 'ghost', { op: 0.55, pri: 2, sub: 'fotorecettori (bastoncelli e coni)', anchor: [1.0, 5.6, 0] });
    add('pt_neighbor', ell([0, -3.9, 0], [0.55, 0.5, 0.55]), 'ghost', { op: 0.55, pri: 2, sub: 'cellula gangliare' });
    const gd = []; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; grow({ p: V3(Math.cos(a) * 0.4, -3.6, Math.sin(a) * 0.4), dir: V3(Math.cos(a), 0.6, Math.sin(a)), len: 0.9, r0: 0.05, depth: 1, kids: 2, spread: 0.7 }, gd); }
    add('pt_neighbor', segGeo(gd), 'ghost', { op: 0.45, pri: 1 });
    add('pt_neighbor', tube([[0, -4.4, 0], [0.1, -6, 0], [0.4, -7.5, 0]], 0.06, null, 6), 'ghost', { op: 0.45, pri: 1, sub: 'assone gangliare (nervo ottico)' });
    V.cur.home = { yaw: 0.6, pitch: 0.12, dist: 18, tx: 0, ty: 0, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_dend' }, { k: 'pt_axon' }, { k: 'pt_term' }] }, { k: 'pt_neighbor' }];
  }

  if (t === 'bask' || t === 'chan') {
    soma([0, 0, 0], [0.5, 0.48, 0.5]); nucleus([0, 0, 0], [0.27, 0.27, 0.27]);
    const ds = []; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; grow({ p: V3(Math.cos(a) * 0.4, (k % 2 ? 0.2 : -0.2), Math.sin(a) * 0.4), dir: V3(Math.cos(a), (k % 2 ? 0.9 : -0.9), Math.sin(a)), len: 1.4, r0: 0.08, depth: 2, kids: 2, spread: 0.7 }, ds); }
    add('pt_dend', segGeo(ds), 'dend', { pri: 5, anchor: [1.4, 1.6, 0] });
    const nb = t === 'bask' ? [[3, 0.3, 0], [-2.6, 0.2, 1.6], [0.6, 0.1, -3.0], [-0.8, -0.2, 3.0], [-3.2, 0, -1.4]] : [[2.6, 2.5, 0], [-2.3, 2.6, 1.2], [0.5, 2.4, -2.6], [-0.6, 2.5, 2.6], [2.2, 2.6, 2.1], [-2.4, 2.4, -1.6]];
    nb.forEach(c => ghostPyr(c, 1));
    const ax = [], bt = [];
    for (const c of nb) {
      const tgt = t === 'bask' ? V3(c[0], c[1], c[2]) : V3(c[0], c[1] - 1.3, c[2]);
      const mid = V3(c[0] * 0.5, (t === 'bask' ? -0.6 : -0.9), c[2] * 0.5);
      ax.push({ pts: [V3(0, -0.45, 0), V3(0, -0.8, 0), mid, V3(tgt.x * 0.92, tgt.y - (t === 'bask' ? 0.7 : 0.6), tgt.z * 0.92)], r0: 0.04, r1: 0.03, lvl: 0 });
      if (t === 'bask') {
        for (let l = 0; l < 7; l++) { const a0 = R() * Math.PI * 2, tilt = (R() - 0.5) * 1.6, pts = []; for (let i = 0; i <= 18; i++) { const a = a0 + i / 18 * Math.PI * 1.3, p = V3(Math.cos(a) * 0.62, Math.sin(tilt) * Math.sin(a) * 0.62 - 0.1, Math.sin(a) * Math.cos(tilt) * 0.62); pts.push(p.add(tgt)); }
          ax.push({ pts, r0: 0.025, r1: 0.02, lvl: 1 }); for (let i = 3; i < 18; i += 4) bt.push(pts[i].clone()); }
      } else {
        for (let cpt = 0; cpt < 2; cpt++) { const ox = (cpt ? 0.1 : -0.1), pts = []; for (let i = 0; i <= 6; i++) pts.push(V3(tgt.x + ox, tgt.y + 0.6 - i * 0.22, tgt.z + 0.08)); ax.push({ pts, r0: 0.025, r1: 0.022, lvl: 1 }); pts.forEach((p, i) => i % 1 === 0 && bt.push(p.clone())); }
      }
    }
    add('pt_axon', segGeo(ax), 'axon', { pri: 5, anchor: [1.6, -0.9, 0] });
    dotsAt('pt_term', 'term', bt, t === 'bask' ? 0.07 : 0.065, { anchor: t === 'bask' ? [3.6, 0.9, 0] : [2.7, 1.0, 0.2], sub: t === 'bask' ? 'canestri perisomatici' : 'cartucce sul segmento iniziale' });
    if (t === 'chan') add('pt_ais', merge(nb.map(c => tube([[c[0], c[1] - 0.55, c[2]], [c[0], c[1] - 2.1, c[2]]], 0.06, 0.05, 8))), 'ais', { pri: 4, op: 0.85, sub: 'segmento iniziale dei piramidali' });
    V.cur.home = { yaw: 0.5, pitch: 0.3, dist: 17, tx: 0, ty: t === 'chan' ? 1 : 0, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_dend' }, { k: 'pt_axon', kids: [{ k: 'pt_term' }] }] }, { n: 'Bersagli', id: 'nb', kids: [{ k: 'pt_neighbor' }].concat(t === 'chan' ? [{ k: 'pt_ais' }] : []) }];
  }

  if (t === 'msn') {
    soma([0, 0, 0], [0.55, 0.55, 0.55]); nucleus([0, 0, 0], [0.3, 0.3, 0.3]);
    const ds = []; for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, b = (R() - 0.5) * 1.6; const dir = V3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)); grow({ p: dir.clone().multiplyScalar(0.45), dir, len: 1.3, r0: 0.09, depth: 3, kids: 2, spread: 0.7, taper: 0.72, lenK: 0.9 }, ds); }
    add('pt_dend', segGeo(ds), 'dend', { pri: 5, anchor: [2.2, 1.2, 0] });
    dots('pt_spine', 'spine', ds, 3200, 0.04, 1, null, { anchor: [-2.6, -1.8, 0] });
    const axC = new T.CatmullRomCurve3([V3(0, -0.55, 0), V3(0.3, -2, 0.2), V3(0.2, -4, 0), V3(0.5, -6.5, 0)]);
    add('pt_axon', tube(axC.getPoints(30), 0.04, 0.035, 6, 90), 'axon', { pri: 4, anchor: [0.6, -4, 0] });
    const col = []; grow({ p: axC.getPointAt(0.25), dir: V3(1, 0.4, 0), len: 1.6, r0: 0.025, depth: 2, kids: 2, spread: 0.8 }, col); add('pt_axon', segGeo(col), 'axon', { pri: 1, lab: false });
    const da = []; for (let i = 0; i <= 30; i++) { const u = i / 30; da.push(V3(-3.5 + u * 7, 2.4 + Math.sin(u * 9) * 0.3, -1 + Math.cos(u * 5) * 0.6)); }
    add('pt_neighbor', tube(da, 0.025, null, 5, 100), 'cf', { pri: 2, sub: 'fibra dopaminergica dalla sostanza nera', anchor: [2.5, 2.7, -0.5] });
    dotsAt('pt_neighbor', 'cf', da.filter((p, i) => i % 3 === 0), 0.07, { lab: false });
    V.cur.home = { yaw: 0.5, pitch: 0.2, dist: 15, tx: 0, ty: -0.4, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_dend' }, { k: 'pt_spine' }, { k: 'pt_axon' }] }, { k: 'pt_neighbor' }];
  }

  /* ================= glia ================= */
  if (t === 'aprot' || t === 'afib') {
    const P = t === 'aprot';
    soma([0, 0, 0], [0.45, 0.42, 0.45], null, 'pt_soma', 'astro'); nucleus([0, 0, 0], [0.26, 0.24, 0.26]);
    const ps = [];
    const n0 = P ? 12 : 7;
    for (let k = 0; k < n0; k++) { const y = 1 - (k + 0.5) / n0 * 2, r = Math.sqrt(1 - y * y), a = k * 2.4; const dir = V3(Math.cos(a) * r, y, Math.sin(a) * r); if (P && dir.x > 0.6 && dir.y < -0.2) continue;
      grow(P ? { p: dir.clone().multiplyScalar(0.35), dir, len: 0.9, r0: 0.11, depth: 4, kids: 3, spread: 1.0, taper: 0.6, lenK: 0.68, wob: 0.5, rmin: 0.012 } : { p: dir.clone().multiplyScalar(0.35), dir, len: 3.6, r0: 0.07, depth: 1, kids: 2, spread: 0.35, taper: 0.7, wob: 0.12 }, ps); }
    add('pt_proc', segGeo(ps), 'astro', { pri: 5, anchor: [-1.6, 1.4, 0] });
    if (P) {
      const vy = -1.9, vx = 2.4;
      add('pt_vessel', tube([[vx, vy, -5], [vx, vy, 0], [vx, vy, 5]], 0.55, null, 28, 30), 'vessel', { op: 0.85, pri: 4, anchor: [vx, vy - 0.8, 3.5] });
      add('pt_proc', tube([[0.3, -0.3, 0], [1.2, -0.9, 0.1], [vx - 0.5, vy + 0.45, 0]], 0.1, 0.09, 10), 'astro', { pri: 1, lab: false });
      const ef = new T.CylinderGeometry(0.62, 0.62, 1.6, 28, 1, true, Math.PI * 0.6, Math.PI * 1.3); ef.rotateX(Math.PI / 2); ef.translate(vx, vy, 0);
      add('pt_endfoot', ef, 'astro', { pri: 5, anchor: [vx - 0.8, vy + 0.6, 0.6] });
      const syn = []; for (const p of [V3(-1.4, 1.2, 0.9), V3(1.1, 1.4, -1.0), V3(-0.8, -1.3, -1.2)]) { syn.push(ell([p.x, p.y + 0.12, p.z], [0.16, 0.12, 0.16]), ell([p.x, p.y - 0.12, p.z], [0.14, 0.1, 0.14])); }
      add('pt_neighbor', merge(syn), 'ghost', { pri: 2, sub: 'sinapsi avvolte (sinapsi tripartita)', anchor: [1.1, 1.7, -1.0] });
      V.cur.home = { yaw: 0.5, pitch: 0.2, dist: 13, tx: 0.6, ty: -0.4, tz: 0 };
      V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_proc' }, { k: 'pt_endfoot' }] }, { n: 'Contesto', id: 'ctx', kids: [{ k: 'pt_vessel' }, { k: 'pt_neighbor' }] }];
    } else {
      const axs = []; for (let i = 0; i < 5; i++) { const y = -2.2 + i * 1.1, z = (i % 2 ? 1.6 : -1.6) + (R() - 0.5); const c = new T.CatmullRomCurve3([V3(-6, y, z), V3(0, y + 0.05, z), V3(6, y, z)]); axs.push(c); }
      add('pt_axon', merge(axs.map(c => tube(c.getPoints(10), 0.09, null, 8, 40))), 'axon', { pri: 3, sub: 'assoni della sostanza bianca', anchor: [-4.5, 2.4, 1.6] });
      axs.forEach(c => myelinate(c, 0.02, 0.98, 0.09, 0.13, 1.8, 0.18));
      V.cur.home = { yaw: 0.6, pitch: 0.2, dist: 16, tx: 0, ty: 0, tz: 0 };
      V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_proc' }] }, { n: 'Contesto', id: 'ctx', kids: [{ k: 'pt_axon' }, { k: 'pt_myelin' }, { k: 'pt_node' }] }];
    }
  }

  if (t === 'olig') {
    soma([0, 0, 0], [0.42, 0.4, 0.42], null, 'pt_soma', 'olig'); nucleus([0, 0, 0], [0.28, 0.27, 0.28]);
    const ax = [[-2.2, 2.0], [-0.8, 2.6], [0.9, 2.5], [2.3, 1.8], [-2.5, -1.6], [2.4, -1.8]].map(([x, y]) => ({ x, y, c: new T.CatmullRomCurve3([V3(x, y, -7), V3(x, y, 0), V3(x, y, 7)]) }));
    add('pt_axon', merge(ax.map(a => tube(a.c.getPoints(8), 0.12, null, 10, 30))), 'axon', { pri: 3, anchor: [-2.2, 2.4, -5.8] });
    const procs = [], mine = [], others = [];
    ax.forEach((a, i) => {
      const z0 = (i - 2.5) * 0.9, len = 2.6;
      const prof = (zc, l) => { const hl = l / 2, ra = 0.12, th = 0.17; const g = new T.LatheGeometry([[ra, -hl], [ra + th * 0.55, -hl + th * 0.3], [ra + th, -hl + th], [ra + th, hl - th], [ra + th * 0.55, hl - th * 0.3], [ra, hl]].map(q => new T.Vector2(q[0], q[1])), 22); g.rotateX(Math.PI / 2); g.translate(a.x, a.y, zc); return g; };
      mine.push(prof(z0, len));
      others.push(prof(z0 - len - 0.12, len), prof(z0 + len + 0.12, len));
      const tip = V3(a.x * 0.88, a.y - Math.sign(a.y) * 0.32, z0);
      procs.push(tube([V3(0, 0, 0), V3(a.x * 0.4, a.y * 0.45, z0 * 0.4), tip], 0.07, 0.05, 8));
    });
    add('pt_myelin', merge(mine), 'olig', { pri: 5, sub: 'internodi di questo oligodendrocita', anchor: [0.9, 2.95, -0.9] });
    add('pt_proc', merge(procs), 'olig', { pri: 4, anchor: [-1.1, 1.0, -0.6] });
    add('pt_neighbor', merge(others), 'myelin', { op: 0.55, pri: 2, sub: 'internodi di altri oligodendrociti' });
    const nodes = []; ax.forEach((a, i) => { const z0 = (i - 2.5) * 0.9; nodes.push(V3(a.x, a.y, z0 - 1.36), V3(a.x, a.y, z0 + 1.36)); });
    dotsAt('pt_node', 'node', nodes, 0.15, { pri: 3 });
    V.cur.home = { yaw: 0.75, pitch: 0.25, dist: 17, tx: 0, ty: 0.4, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_proc' }, { k: 'pt_myelin' }] }, { n: 'Contesto', id: 'ctx', kids: [{ k: 'pt_axon' }, { k: 'pt_node' }, { k: 'pt_neighbor' }] }];
  }

  if (t === 'schw') {
    const c = new T.CatmullRomCurve3([V3(-9, 0, 0), V3(0, 0, 0), V3(9, 0, 0)]);
    add('pt_axon', tube(c.getPoints(10), 0.16, null, 12, 60), 'axon', { pri: 4, anchor: [-8.2, 0.45, 0] });
    const sh = [], nucs = [], nodes = []; const L = 3.4, g = 0.2;
    for (let i = 0; i < 5; i++) {
      const zc = -8 + L / 2 + i * (L + g), hl = L / 2, ra = 0.16, th = 0.32;
      const geo = new T.LatheGeometry([[ra, -hl], [ra + th * 0.55, -hl + th * 0.3], [ra + th, -hl + th], [ra + th, hl - th], [ra + th * 0.55, hl - th * 0.3], [ra, hl]].map(q => new T.Vector2(q[0], q[1])), 26); geo.rotateZ(-Math.PI / 2); geo.translate(zc, 0, 0); sh.push(geo);
      nucs.push(ell([zc + 0.2, ra + th + 0.08, 0], [0.55, 0.12, 0.22]));
      if (i < 4) nodes.push(V3(zc + hl + g / 2, 0, 0));
    }
    add('pt_myelin', merge(sh), 'schw', { pri: 5, sub: 'un internodo per cellula', anchor: [-2.6, 0.6, 0.4] });
    add('pt_nucleus', merge(nucs), 'nucleus', { pri: 4, anchor: [1.2, 0.75, 0] });
    dotsAt('pt_node', 'node', nodes, 0.2, { pri: 3 });
    /* fascio di Remak: una cellula di Schwann non mielinizzante con più fibre C */
    const rk = []; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; rk.push(tube([[-6, -2.6 + Math.sin(a) * 0.32, Math.cos(a) * 0.32], [6, -2.6 + Math.sin(a) * 0.32, Math.cos(a) * 0.32]], 0.06, null, 6, 20)); }
    add('pt_neighbor', merge(rk), 'axon', { pri: 2, sub: 'fibre C nel fascio di Remak' });
    add('pt_remak', ell([0, -2.6, 0], [6.2, 0.62, 0.62]), 'schw', { op: 0.35, pri: 3, anchor: [3, -2.0, 0] });
    V.cur.home = { yaw: 0.35, pitch: 0.25, dist: 19, tx: 0, ty: -1, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_myelin' }, { k: 'pt_nucleus' }, { k: 'pt_remak' }] }, { n: 'Contesto', id: 'ctx', kids: [{ k: 'pt_axon' }, { k: 'pt_node' }, { k: 'pt_neighbor' }] }];
  }

  if (t === 'micro' || t === 'microa') {
    const A = t === 'microa';
    soma([0, 0, 0], A ? [0.85, 0.75, 0.8] : [0.42, 0.3, 0.3], q => { if (A) q.multiplyScalar(1 + noise3(q.x * 2.5, q.y * 2.5, q.z * 2.5) * 0.18); }, 'pt_soma', 'micro');
    nucleus([0, 0, 0], A ? [0.38, 0.32, 0.34] : [0.28, 0.18, 0.18]);
    const ps = [];
    for (let k = 0; k < (A ? 7 : 6); k++) { const y = 1 - (k + 0.5) / (A ? 7 : 6) * 2, r = Math.sqrt(1 - y * y), a = k * 2.4; const dir = V3(Math.cos(a) * r, y * 0.8, Math.sin(a) * r);
      grow(A ? { p: dir.clone().multiplyScalar(0.6), dir, len: 0.6, r0: 0.18, depth: 0, taper: 0.5 } : { p: dir.clone().multiplyScalar(0.28), dir, len: 1.5, r0: 0.07, depth: 4, kids: 2, spread: 1.0, taper: 0.62, lenK: 0.72, wob: 0.45, rmin: 0.012 }, ps); }
    add('pt_proc', segGeo(ps), 'micro', { pri: 5, anchor: [A ? 1.2 : 2.2, 0.8, 0] });
    if (A) {
      const ph = []; for (let i = 0; i < 6; i++) ph.push(ell([(R() - 0.5) * 0.8, (R() - 0.5) * 0.6, (R() - 0.5) * 0.8], [0.12, 0.12, 0.12]));
      add('pt_neighbor', merge(ph), 'ghost', { pri: 2, sub: 'fagosomi con detriti', op: 0.9 });
      const db = []; for (let i = 0; i < 5; i++) { const a = i * 1.3; db.push(ell([Math.cos(a) * 2.0, (R() - 0.5) * 1.2, Math.sin(a) * 2.0], [0.2, 0.16, 0.18], q => q.multiplyScalar(1 + noise3(q.x * 9, q.y * 9, q.z * 9) * 0.3))); }
      add('pt_neighbor', merge(db), 'ghost', { op: 0.7, pri: 1, lab: false });
    }
    V.cur.home = { yaw: 0.5, pitch: 0.25, dist: A ? 9 : 11, tx: 0, ty: 0, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_proc' }] }].concat(A ? [{ k: 'pt_neighbor' }] : []);
  }

  if (t === 'epen') {
    const cells = [], nucs = [], cil = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
      const x = (i - 2.5) * 1.0 + (j % 2) * 0.5, z = (j - 1.5) * 0.9;
      cells.push(ell([x, 0, z], [0.47, 0.9, 0.43], q => { if (q.y < 0) { q.x *= 1.04; } else { const k = 1 - Math.pow(Math.max(0, q.y - 0.6) / 0.35, 2) * 0.35; q.x *= k; q.z *= k; } }, 18, 14));
      nucs.push(ell([x, -0.3, z], [0.22, 0.28, 0.2], null, 14, 10));
      for (let c = 0; c < 14; c++) { const bx = x + (R() - 0.5) * 0.6, bz = z + (R() - 0.5) * 0.55, ph = R() * 6, pts = []; for (let s = 0; s <= 6; s++) pts.push(V3(bx + Math.sin(ph + s * 0.5) * 0.06 * s, 0.85 + s * 0.2, bz + 0.05 * s)); cil.push(tube(pts, 0.018, 0.012, 4, 12)); }
    }
    add('pt_soma', merge(cells), 'epen', { op: 0.75, pri: 5, sub: 'cellule ependimali', anchor: [3.4, 0.2, 2.0] });
    add('pt_nucleus', merge(nucs), 'nucleus', { pri: 3 });
    add('pt_cilia', merge(cil), 'cilia', { pri: 5, anchor: [-2.4, 2.4, 0] });
    const base = new T.BoxGeometry(7.5, 0.25, 4.6); base.translate(0, -1.05, 0);
    add('pt_neighbor', base, 'ghost', { op: 0.5, pri: 1, sub: 'tessuto nervoso sottostante' });
    V.cur.home = { yaw: 0.55, pitch: 0.4, dist: 11, tx: 0, ty: 0.4, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_cilia' }] }, { k: 'pt_neighbor' }];
  }

  if (t === 'radial') {
    const sl = (y, s) => { const g = new T.BoxGeometry(9, 0.2, 3.6); g.translate(0, y, 0); return g; };
    add('pt_neighbor', merge([sl(-6.2), sl(6.4)]), 'ghost', { op: 0.35, pri: 1, sub: 'superficie ventricolare (sotto) e piale (sopra)' });
    const rg = [], som = [], ef = [];
    for (const x of [-2.4, 0, 2.4]) {
      som.push(ell([x, -5.2, 0], [0.32, 0.6, 0.3]));
      const pts = []; for (let i = 0; i <= 12; i++) pts.push(V3(x + Math.sin(i * 0.6 + x) * 0.15, -4.6 + i * 0.88, Math.cos(i * 0.4) * 0.1));
      rg.push(tube(pts, 0.11, 0.06, 8, 60), tube([[x, -5.7, 0], [x, -6.1, 0]], 0.08, 0.1, 8));
      for (let k = 0; k < 4; k++) ef.push(tube([V3(x, 5.9, 0), V3(x + (k - 1.5) * 0.25, 6.15, (R() - 0.5) * 0.4)], 0.04, 0.08, 6));
    }
    add('pt_soma', merge(som), 'radial', { pri: 5, anchor: [0.5, -5.2, 0] });
    add('pt_proc', merge(rg), 'radial', { pri: 5, sub: 'processo radiale', anchor: [0.35, 1.0, 0] });
    add('pt_endfoot', merge(ef), 'radial', { pri: 3, sub: 'piedi sulla superficie piale' });
    add('pt_neighbor', merge([ell([0.32, -0.5, 0.18], [0.24, 0.55, 0.24]), tube([[0.3, 0.05, 0.18], [0.12, 1.6, 0.12]], 0.06, 0.02, 6), tube([[0.32, -1.0, 0.18], [0.3, -1.9, 0.18]], 0.035, null, 6)]), 'soma', { pri: 4, sub: 'neurone che migra lungo la glia', anchor: [0.7, -0.6, 0.3] });
    V.cur.home = { yaw: 0.4, pitch: 0.12, dist: 19, tx: 0, ty: 0, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma' }, { k: 'pt_proc' }, { k: 'pt_endfoot' }] }, { k: 'pt_neighbor' }];
  }

  if (t === 'sat') {
    add('pt_neighbor', ell([0, 0, 0], [1.35, 1.35, 1.35]), 'soma', { op: 0.6, pri: 3, sub: 'neurone del ganglio della radice dorsale' });
    add('pt_neighbor', tube([[0, -1.3, 0], [0.1, -3.0, 0], [0, -5, 0]], 0.14, null, 8), 'axon', { pri: 1, lab: false });
    const caps = [], nucs = [];
    for (let i = 0; i < 16; i++) {
      const y = 1 - (i + 0.5) / 16 * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; const dir = V3(Math.cos(a) * r, y, Math.sin(a) * r);
      const ph = Math.atan2(dir.z, dir.x), th = Math.acos(y);
      const g = new T.SphereGeometry(1.5, 12, 10, -ph - 0.5, 1.0, Math.max(0, th - 0.42), 0.84); caps.push(g);
      const nc = dir.clone().multiplyScalar(1.58); nucs.push(ell([nc.x, nc.y, nc.z], [0.2, 0.2, 0.2], q => { const k = q.dot(dir); q.sub(dir.clone().multiplyScalar(k * 0.6)); }, 12, 10));
    }
    add('pt_soma', merge(caps), 'sat', { op: 0.78, pri: 5, sub: 'guaina di cellule satelliti', anchor: [1.2, 1.3, 0.6] });
    add('pt_nucleus', merge(nucs), 'nucleus', { pri: 3 });
    V.cur.home = { yaw: 0.5, pitch: 0.3, dist: 9, tx: 0, ty: -0.3, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma' }, { k: 'pt_nucleus' }] }, { k: 'pt_neighbor' }];
  }

  if (t === 'opc') {
    soma([0, 0, 0], [0.36, 0.34, 0.36], null, 'pt_soma', 'opc'); nucleus([0, 0, 0], [0.24, 0.22, 0.24]);
    const ps = []; for (let k = 0; k < 12; k++) { const y = 1 - (k + 0.5) / 12 * 2, r = Math.sqrt(1 - y * y), a = k * 2.4; const dir = V3(Math.cos(a) * r, y, Math.sin(a) * r); grow({ p: dir.clone().multiplyScalar(0.3), dir, len: 1.2, r0: 0.06, depth: 2, kids: 2, spread: 0.6, taper: 0.62, wob: 0.3 }, ps); }
    add('pt_proc', segGeo(ps), 'opc', { pri: 5, anchor: [1.8, 1.0, 0] });
    const ax = new T.CatmullRomCurve3([V3(-4, 2.2, -1), V3(0, 1.9, 0.4), V3(4, 2.3, 0)]);
    add('pt_neighbor', tube(ax.getPoints(20), 0.05, null, 6, 60), 'axon', { pri: 2, sub: 'assone che forma sinapsi sulla glia NG2' });
    const tp = ps.filter(s => s.lvl === 2).map(s => s.pts[s.pts.length - 1]).filter(p => p.y > 0.8).slice(0, 4);
    dotsAt('pt_term', 'term', tp, 0.08, { sub: 'sinapsi neurone → NG2', anchor: [0.6, 2.4, 0] });
    V.cur.home = { yaw: 0.5, pitch: 0.25, dist: 10, tx: 0, ty: 0.4, tz: 0 };
    V.tree = [{ k: key, kids: [{ k: 'pt_soma', kids: [{ k: 'pt_nucleus' }] }, { k: 'pt_proc' }] }, { n: 'Contesto', id: 'ctx', kids: [{ k: 'pt_neighbor' }, { k: 'pt_term' }] }];
  }
  /* box per i tagli */
  const b = new T.Box3(); for (const s of V.st.values()) s.meshes.forEach(m => b.expandByObject(m));
  V.cur.box = b.isEmpty() ? new T.Box3(V3(-5, -5, -5), V3(5, 5, 5)) : b;
}
window.ATLAS3D_CELLS = { builder, NEU, GLI };
})();
