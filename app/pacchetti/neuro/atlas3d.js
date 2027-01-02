/* Atlante 3D: motore (three.js r128), cervello, midollo e nervi spinali.
   Superfici costruite a codice come in un modello anatomico didattico:
   sfere deformate da campi di raggio, solchi e giri da rumore, materiali fisici lucidi. */
(() => {
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
let T = null, loadP = null;
function loadThree() {
  if (window.THREE) return Promise.resolve(T = window.THREE);
  return loadP || (loadP = new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = THREE_URL;
    s.onload = () => window.THREE ? ok(T = window.THREE) : ko(new Error('three'));
    s.onerror = () => { loadP = null; ko(new Error('three')); };
    document.head.appendChild(s);
  }));
}

/* ---------------- utilità geometriche ---------------- */
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
function hash3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = smooth(x - xi), yf = smooth(y - yi), zf = smooth(z - zi); let n = 0;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++)
    n += (i ? xf : 1 - xf) * (j ? yf : 1 - yf) * (k ? zf : 1 - zf) * hash3(xi + i, yi + j, zi + k);
  return n * 2 - 1;
}
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function displace(geo, f) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
  const p = new T.Vector3(), n = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i);
    const d = f(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0, p);
    pos.setXYZ(i, p.x + n.x * d, p.y + n.y * d, p.z + n.z * d);
  }
  pos.needsUpdate = true; geo.computeVertexNormals(); return geo;
}
const V3 = (x, y, z) => new T.Vector3(x, y, z);
const P = a => a.map(p => Array.isArray(p) ? V3(p[0], p[1], p[2]) : p);
/* tubo affusolato lungo una curva morbida */
function tube(pts, r0, r1, rad, seg, wob) {
  const c = new T.CatmullRomCurve3(P(pts), false, 'centripetal');
  const g = new T.TubeGeometry(c, seg || Math.max(12, Math.round(c.getLength() * 14)), r0, rad || 10, false);
  if (r1 != null && r1 !== r0 || wob) displace(g, (u, v, p) => (r1 != null ? (r1 - r0) * u : 0) + (wob ? noise3(p.x * wob[0], p.y * wob[0], p.z * wob[0]) * wob[1] : 0));
  g.userData = { curve: c }; return g;
}
/* ellissoide (con deformazione opzionale) */
function ell(c, r, f, ws, hs) {
  const g = new T.SphereGeometry(1, ws || 28, hs || 20);
  const pos = g.attributes.position, p = new T.Vector3();
  for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i); p.set(p.x * r[0], p.y * r[1], p.z * r[2]); if (f) f(p); pos.setXYZ(i, p.x + c[0], p.y + c[1], p.z + c[2]); }
  g.computeVertexNormals(); return g;
}
function merge(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of list) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3);
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[oi + i] = a[i] + ov; oi += a.length; }
    else { for (let i = 0; i < n; i++) idx[oi + i] = ov + i; oi += n; }
    ov += n; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute('position', new T.BufferAttribute(pos, 3)); m.setAttribute('normal', new T.BufferAttribute(nor, 3)); m.setIndex(new T.BufferAttribute(idx, 1));
  m.computeBoundingSphere(); return m;
}
const mirrorZ = pts => pts.map(p => [p[0], p[1], -p[2]]);

/* ---------------- viewer ---------------- */
const V = { on: false, scene: null, cur: null, st: new Map(), tree: [], sel: null, hover: null, mode: 'glass', colors: 'atl', clip: 'none', clipPos: 0, op: 0.16, labels: true, need: true, pulse: true, tick: null };
let host, R, scene, cam, root, ray, mouse, plane, lab, tip, ui = {};
const sph = { yaw: Math.PI - 0.55, pitch: 0.22, dist: 13, tx: 0, ty: 0, tz: 0, vyaw: 0, vpitch: 0 };
let anim = null, raf = 0, lastLab = 0, labTimer = 0, onPick = null, onScene = null;

function mkMat(col, o) {
  o = o || {};
  const m = new T.MeshPhysicalMaterial({ color: new T.Color(col), roughness: o.rough != null ? o.rough : 0.48, metalness: 0, clearcoat: o.cc != null ? o.cc : 0.55, clearcoatRoughness: 0.35,
    transparent: (o.op != null ? o.op : 1) < 1, opacity: o.op != null ? o.op : 1, side: T.DoubleSide, depthWrite: (o.op != null ? o.op : 1) >= 1, vertexColors: !!o.vc, emissive: new T.Color(0x000000) });
  m.userData.base = { op: m.opacity, col: m.color.clone() };
  return m;
}
/* registro delle strutture: chiave → mesh, colori, ancora per l'etichetta */
function reg(key, mesh, o) {
  o = o || {};
  let s = V.st.get(key);
  if (!s) { s = { key, meshes: [], col: o.col, nat: o.nat || o.col, anchor: null, anchors: [], vis: true, lab: o.lab !== false, pri: o.pri || 1, glassOp: o.glassOp, kind: o.kind || 'deep', name: o.name }; V.st.set(key, s); }
  mesh.userData.s = key; if (o.sub) mesh.userData.sub = o.sub;
  s.meshes.push(mesh); root.add(mesh);
  if (o.anchor) s.anchors.push(V3(o.anchor[0], o.anchor[1], o.anchor[2]));
  if (o.lab === true) s.lab = true;
  if (o.fixedOp) s.fixedOp = true;
  return mesh;
}
function addMesh(key, geo, col, o) { o = o || {}; const m = new T.Mesh(geo, mkMat(o.colNow || col, o)); m.renderOrder = o.ro || 0; return reg(key, m, Object.assign({ col }, o)); }

function anchorOf(s) {
  if (!s.anchors.length) {
    const b = new T.Box3(); s.meshes.forEach(m => b.expandByObject(m)); const c = b.getCenter(new T.Vector3());
    s.anchors.push(c);
  }
  if (s.anchors.length === 1) return s.anchors[0];
  /* più ancore (es. strutture pari): la più vicina alla camera */
  let best = s.anchors[0], bd = Infinity; for (const a of s.anchors) { const d = a.distanceToSquared(cam.position); if (d < bd) { bd = d; best = a; } } return best;
}
function nameOf(k, sub) { const S = window.ATLAS.S; const n = S[k] ? S[k][0] : (V.st.get(k) && V.st.get(k).name) || k; return sub && !String(n).includes(sub) ? `${n} · ${sub}` : n; }

function init3(el) {
  host = el;
  R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  R.outputEncoding = T.sRGBEncoding; R.localClippingEnabled = true;
  R.domElement.className = 'a3c';
  host.querySelector('.a3stage').prepend(R.domElement);
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(36, 1, 0.05, 400);
  scene.add(new T.HemisphereLight(0xfff4e8, 0x4f6a7a, 0.62));
  const key = new T.DirectionalLight(0xffffff, 0.8); key.position.set(7, 10, 12); scene.add(key);
  const fill = new T.DirectionalLight(0x9ec7d8, 0.5); fill.position.set(-9, -2, -7); scene.add(fill);
  const rim = new T.PointLight(0xffb98a, 0.55, 60); rim.position.set(-9, 1, 6); scene.add(rim);
  const head = new T.DirectionalLight(0xffffff, 0.35); cam.add(head); head.position.set(0, 0, 1); scene.add(cam);
  root = new T.Group(); scene.add(root);
  ray = new T.Raycaster(); mouse = new T.Vector2();
  plane = new T.Plane(V3(0, 0, 1), 0);
  lab = host.querySelector('.a3lab'); tip = host.querySelector('.a3tip');
  wireInput();
  new ResizeObserver(resize).observe(host.querySelector('.a3stage'));
  resize();
}
function resize() {
  const st = host.querySelector('.a3stage'), w = st.clientWidth || 800, h = st.clientHeight || 520;
  R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); V.need = true; kick();
}
function placeCam() {
  const cp = Math.cos(sph.pitch);
  cam.position.set(sph.tx + sph.dist * cp * Math.sin(sph.yaw), sph.ty + sph.dist * Math.sin(sph.pitch), sph.tz + sph.dist * cp * Math.cos(sph.yaw));
  cam.lookAt(sph.tx, sph.ty, sph.tz);
}
function kick() { if (!raf && V.on) raf = requestAnimationFrame(loop); }
function loop(now) {
  raf = 0;
  if (!host || !host.offsetParent) { V.spin = false; return; }
  let moving = false;
  if (anim) {
    const t = Math.min(1, (now - anim.t0) / anim.dur), e = 1 - Math.pow(1 - t, 3);
    for (const k of Object.keys(anim.to)) sph[k] = lerp(anim.from[k], anim.to[k], e);
    if (t >= 1) anim = null; moving = true;
  }
  if (Math.abs(sph.vyaw) > 1e-4 || Math.abs(sph.vpitch) > 1e-4) {
    sph.yaw += sph.vyaw; sph.pitch = Math.max(-1.45, Math.min(1.45, sph.pitch + sph.vpitch));
    sph.vyaw *= 0.9; sph.vpitch *= 0.9; moving = true;
  }
  if (V.spin && !drag) { sph.yaw += 0.0035; moving = true; }
  if (V.tick && V.pulse) { V.tick(now); moving = true; }
  if (moving || V.need) {
    placeCam(); R.render(scene, cam); V.need = false;
    if (now - lastLab > 50) { lastLab = now; labels(false); }
    clearTimeout(labTimer); labTimer = setTimeout(() => { if (V.on) labels(true); }, 140);
  }
  if (moving) kick();
}
function goView(to, dur) {
  anim = { t0: performance.now(), dur: dur || 650, from: { yaw: sph.yaw, pitch: sph.pitch, dist: sph.dist, tx: sph.tx, ty: sph.ty, tz: sph.tz }, to: Object.assign({ yaw: sph.yaw, pitch: sph.pitch, dist: sph.dist, tx: sph.tx, ty: sph.ty, tz: sph.tz }, to) };
  /* la rotazione prende la strada più corta */
  const d = anim.to.yaw - anim.from.yaw; anim.to.yaw = anim.from.yaw + Math.atan2(Math.sin(d), Math.cos(d));
  kick();
}

/* ---------------- input: trascina, zoom, sposta, tocca ---------------- */
let drag = null, pinch = null;
function sposta(dx, dy) { const k = sph.dist / (R.domElement.clientHeight || 500) * 0.8; sph.tx -= Math.cos(sph.yaw) * dx * k; sph.tz += Math.sin(sph.yaw) * dx * k; sph.ty += dy * k; }
const avvicina = f => { sph.dist = clampD(sph.dist * f); anim = null; V.need = true; kick(); };
function wireInput() {
  const c = R.domElement;
  c.style.touchAction = 'none';
  const pts = new Map();
  c.addEventListener('pointerdown', e => {
    c.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: sph.dist, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; drag = null; return; }
    drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, pan: e.button === 2 || e.shiftKey, moved: false, t: performance.now() };
    anim = null; V.spin = false; sph.vyaw = sph.vpitch = 0;
  });
  c.addEventListener('pointermove', e => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); sph.dist = clampD(pinch.dist * pinch.d / Math.max(10, d)); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; sposta(mx - pinch.x, my - pinch.y); pinch.x = mx; pinch.y = my; V.need = true; kick(); return; }
    if (!drag) { hoverAt(e); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 4) drag.moved = true;
    if (drag.pan) {
      sposta(dx, dy);
    } else {
      sph.vyaw = -dx * 0.0062; sph.vpitch = dy * 0.0052;
      sph.yaw += sph.vyaw; sph.pitch = Math.max(-1.45, Math.min(1.45, sph.pitch + sph.vpitch));
    }
    tip.hidden = true; V.need = true; kick();
  });
  const up = e => {
    pts.delete(e.pointerId);
    if (pinch) { if (pts.size < 2) pinch = null; return; }
    if (drag && !drag.moved && performance.now() - drag.t < 600) { sph.vyaw = sph.vpitch = 0; clickAt(e); }
    if (drag && (drag.pan || !drag.moved)) { sph.vyaw = sph.vpitch = 0; }
    drag = null; kick();
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('pointerleave', () => { if (!drag) { setHover(null); tip.hidden = true; } });
  c.addEventListener('contextmenu', e => e.preventDefault());
  // pizzico (arriva con Ctrl) e rotella avvicinano; due dita che scorrono sul trackpad spostano
  c.addEventListener('wheel', e => {
    e.preventDefault(); e.stopPropagation(); if (e.ctrlKey || e.metaKey) return avvicina(Math.exp(Math.max(-40, Math.min(40, e.deltaY)) * 0.01));
    if (!e.deltaMode && e.wheelDeltaY === -3 * e.deltaY && (e.deltaX || e.deltaY)) { sposta(-e.deltaX, -e.deltaY); anim = null; V.need = true; return kick(); }
    avvicina(Math.exp(e.deltaY * 0.0012));
  }, { passive: false });
  // Cmd + − 0 quando il puntatore o il fuoco sono sul modello; la parte scelta resta scelta
  if (window.ZOOM) window.ZOOM.su(c, { scala: () => {}, sposta: () => {}, doppio: false, fermo: () => true, tasto: n => { if (n) avvicina(n > 0 ? 0.88 : 1.13); else if (V.cur) goView(Object.assign({}, V.cur.home)); } });
  c.addEventListener('dblclick', e => { const h = hit(e); if (h) focus(h.object.userData.s); });
  c.tabIndex = 0;
  c.addEventListener('keydown', e => {
    const k = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
    if (k) { e.preventDefault(); sph.yaw += k[0]; sph.pitch = Math.max(-1.45, Math.min(1.45, sph.pitch + k[1])); V.need = true; kick(); }
    if (e.key === '+' || e.key === '=') { sph.dist = clampD(sph.dist * 0.88); V.need = true; kick(); }
    if (e.key === '-') { sph.dist = clampD(sph.dist * 1.13); V.need = true; kick(); }
  });
}
const clampD = d => Math.max(V.cur ? V.cur.minD : 2, Math.min(V.cur ? V.cur.maxD : 60, d));
function pickables() { const a = []; for (const s of V.st.values()) if (s.vis && !s.noPick) for (const m of s.meshes) if (m.visible) a.push(m); return a; }
function hit(e) {
  const r = R.domElement.getBoundingClientRect();
  mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mouse, cam);
  const hs = ray.intersectObjects(pickables(), false).filter(h => V.clip === 'none' || plane.distanceToPoint(h.point) >= -0.002);
  if (!hs.length) return null;
  /* nel vetro le strutture profonde vincono sulla corteccia trasparente */
  const first = hs[0], fs = V.st.get(first.object.userData.s);
  if (fs && fs.kind === 'shell' && first.object.material.opacity < 0.6) { const deep = hs.find(h => { const s = V.st.get(h.object.userData.s); return s && s.kind !== 'shell'; }); if (deep) return deep; }
  return first;
}
let hovRaf = 0, lastEv = null;
function hoverAt(e) {
  lastEv = e; if (hovRaf) return;
  hovRaf = requestAnimationFrame(() => {
    hovRaf = 0; const ev = lastEv; const h = hit(ev);
    const k = h ? h.object.userData.s : null;
    setHover(k);
    if (h && !host.classList.contains('quiz')) {
      const r = host.querySelector('.a3stage').getBoundingClientRect();
      tip.textContent = nameOf(k, h.object.userData.sub || (h.instanceId != null && h.object.userData.subs ? h.object.userData.subs[h.instanceId] : ''));
      tip.style.left = (ev.clientX - r.left + 14) + 'px'; tip.style.top = (ev.clientY - r.top + 10) + 'px'; tip.hidden = false;
      R.domElement.style.cursor = 'pointer';
    } else { tip.hidden = true; R.domElement.style.cursor = h ? 'pointer' : 'grab'; }
  });
}
function clickAt(e) {
  const h = hit(e);
  if (!h) return;
  const k = h.object.userData.s;
  if (onPick) onPick(k, h.object.userData.sub);
}
function setHover(k) { if (V.hover === k) return; V.hover = k; paint(); }

/* ---------------- stato visivo ---------------- */
function paint() {
  for (const s of V.st.values()) {
    const grp = V.cur && V.cur.groups && V.cur.groups[V.sel];
    const sel = V.sel === s.key || (grp && grp.includes(s.key)) || (V.flash && V.flash.k === s.key), hov = V.hover === s.key;
    for (const m of s.meshes) {
      const mat = m.material; if (!mat || !mat.userData.base) continue;
      const col = new T.Color(V.colors === 'nat' ? s.nat : s.col);
      if (!mat.vertexColors) mat.color.copy(col);
      let op = mat.userData.base.op;
      if (s.kind === 'shell' && !s.fixedOp) op = V.mode === 'surface' ? 1 : (s.glassOp != null ? Math.min(0.95, s.glassOp * (V.op / 0.16)) : V.op);
      if (s.kind === 'shell' && (sel || hov) && op < 0.6) op = Math.min(0.75, op + 0.35);
      if (sel && op < 1 && s.kind !== 'shell') op = Math.min(1, op + 0.3);
      mat.opacity = Math.min(1, op); mat.transparent = mat.opacity < 0.999; mat.depthWrite = !mat.transparent;
      const fl = V.flash && V.flash.k === s.key ? (V.flash.ok ? 0x2fbf71 : 0xe0534d) : null;
      mat.emissive.set(fl != null ? fl : sel ? 0xffffff : hov ? 0xffffff : 0x000000);
      mat.emissiveIntensity = fl != null ? 0.55 : sel ? 0.28 : hov ? 0.12 : 0;
      mat.needsUpdate = true;
    }
  }
  V.need = true; kick();
}
function applyVis() {
  for (const s of V.st.values()) {
    const hideShell = s.kind === 'shell' && V.mode === 'deep';
    s.meshes.forEach(m => { m.visible = s.vis && !hideShell; });
  }
  V.need = true; kick();
}
function applyClip() {
  const B = V.cur.box;
  const ax = { sag: ['z', V3(0, 0, 1)], cor: ['x', V3(-1, 0, 0)], hor: ['y', V3(0, -1, 0)] }[V.clip];
  if (ax) {
    const [a, n] = ax, lo = B.min[a], hi = B.max[a], v = lerp(lo, hi, (V.clipPos + 1) / 2);
    plane.normal.copy(n); plane.constant = a === 'z' ? -v : v;
  }
  const planes = V.clip === 'none' ? [] : [plane];
  for (const s of V.st.values()) for (const m of s.meshes) { if (m.material) { m.material.clippingPlanes = planes; m.material.needsUpdate = true; } }
  V.need = true; kick();
}

/* ---------------- etichette agganciate ---------------- */
function labels(occl) {
  if (!lab) return;
  if (!V.labels || !V.cur) { lab.innerHTML = ''; return; }
  const w = R.domElement.clientWidth, h = R.domElement.clientHeight, out = [], boxes = [], cands = [];
  for (const s of V.st.values()) {
    const mo = V.molOn && V.cur.mol && V.cur.mol[s.key];
    if (!s.vis || !(s.lab || mo) || !s.meshes.some(m => m.visible)) continue;
    const a = anchorOf(s), p = a.clone().project(cam);
    if (p.z > 1 || p.x < -1.05 || p.x > 1.05 || p.y < -1.05 || p.y > 1.05) continue;
    if (V.clip !== 'none' && plane.distanceToPoint(a) < 0) continue;
    cands.push({ s, a, x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, pri: (V.sel === s.key ? 100 : 0) + s.pri });
  }
  cands.sort((a, b) => b.pri - a.pri);
  const occ = occl ? pickables().filter(m => m.material && m.material.opacity > 0.6) : null;
  for (const c of cands) {
    if (occ) {
      const dir = c.a.clone().sub(cam.position), dist = dir.length(); dir.normalize();
      ray.set(cam.position, dir); ray.far = Math.max(0.01, dist - 0.08);
      const hs = ray.intersectObjects(occ, false).filter(hh => hh.object.userData.s !== c.s.key && (V.clip === 'none' || plane.distanceToPoint(hh.point) >= 0));
      ray.far = Infinity; ray.near = 0;
      c.s._occ = hs.length > 0;
    }
    if (c.s._occ && V.sel !== c.s.key) continue;
    const mo = V.molOn && V.cur.mol && V.cur.mol[c.s.key], txt = mo ? nameOf(c.s.key) + ' · ' + mo : nameOf(c.s.key), wd = txt.length * 6.4 + 18, bx = { x0: c.x - wd / 2, x1: c.x + wd / 2, y0: c.y - 26, y1: c.y - 3 };
    if (boxes.some(b => !(bx.x1 < b.x0 || bx.x0 > b.x1 || bx.y1 < b.y0 || bx.y0 > b.y1))) continue;
    boxes.push(bx);
    out.push(`<span class="a3l${V.sel === c.s.key ? ' on' : ''}" style="left:${c.x.toFixed(0)}px;top:${c.y.toFixed(0)}px">${H(txt)}</span>`);
  }
  lab.innerHTML = out.join('');
}

/* ---------------- albero delle strutture (come l'Allen Brain Explorer) ---------------- */
function keysUnder(n) { const out = []; (function w(x) { if (x.k && V.st.has(x.k)) out.push(x.k); (x.kids || []).forEach(w); })(n); return out; }
function nodeVis(n) { const ks = keysUnder(n); if (!ks.length) return 'none'; const v = ks.filter(k => V.st.get(k).vis).length; return v === 0 ? 'off' : v === ks.length ? 'on' : 'mix'; }
const openNodes = new Set();
function renderTree() {
  const S = window.ATLAS.S;
  const pk = V.cur && V.cur.picker;
  const pickH = pk ? `<div class="a3pick"><label for="a3Cell">${pk.isN ? 'Tipo di neurone' : 'Tipo di cellula di supporto'}</label><select id="a3Cell">${(pk.isN ? pk.neu : pk.gli).map(([id, n]) => `<option value="${id}"${id === pk.cur ? ' selected' : ''}>${H(n)}</option>`).join('')}</select></div>` : '';
  let id = 0;
  (function w(x) { x._i = -1; (x.kids || []).forEach(w); })({ kids: V.tree });
  const row = (n, d) => {
    const ks = keysUnder(n); if (!ks.length) return '';
    const i = id++, kids = (n.kids || []).filter(x => keysUnder(x).length), vis = nodeVis(n);
    const s = n.k && V.st.get(n.k), col = s ? (V.colors === 'nat' ? s.nat : s.col) : n.col || '';
    const nm = n.n || (n.k && S[n.k] ? S[n.k][0] : n.k);
    const op = openNodes.has(n.id || nm) || (d < 1 && !openNodes.has('closed:' + (n.id || nm)));
    n._i = i;
    return `<li role="treeitem" aria-expanded="${kids.length ? op : ''}" data-i="${i}">
      <div class="a3r${n.k && V.sel === n.k ? ' sel' : ''}" style="--d:${d}">
        ${kids.length ? `<button type="button" class="tw" data-tw="${i}" aria-label="${op ? 'Chiudi' : 'Apri'} ${H(nm)}">${op ? '▾' : '▸'}</button>` : '<span class="tw"></span>'}
        <input type="checkbox" data-cb="${i}" aria-label="Mostra ${H(nm)}" ${vis === 'on' ? 'checked' : ''} ${vis === 'mix' ? 'data-mix="1"' : ''}>
        ${col ? `<i class="sw" style="background:${col}"></i>` : '<i class="sw g"></i>'}
        <button type="button" class="nm" data-nm="${i}">${H(nm)}</button>
      </div>
      ${kids.length && op ? `<ul role="group">${kids.map(x => row(x, d + 1)).join('')}</ul>` : ''}
    </li>`;
  };
  const all = []; (function w(x) { all.push(x); (x.kids || []).forEach(w); })({ kids: V.tree });
  ui.tree.innerHTML = pickH + `<p class="a3th">Strutture</p><ul role="tree" aria-label="Strutture">${V.tree.map(n => row(n, 0)).join('')}</ul>`;
  ui.tree.querySelectorAll('input[data-mix]').forEach(c => { c.indeterminate = true; });
  ui.nodes = all;
}
function treeNode(i) { return ui.nodes.find(n => n._i === +i); }
function wireTree() {
  ui.tree.addEventListener('change', e => { if (e.target.id === 'a3Cell') { setScene('cell:' + e.target.value); } });
  ui.tree.addEventListener('click', e => {
    const tw = e.target.closest('[data-tw]'), nm = e.target.closest('[data-nm]');
    if (tw) { const n = treeNode(tw.dataset.tw), key = n.id || n.n || n.k, open = tw.textContent === '▾'; if (open) { openNodes.delete(key); openNodes.add('closed:' + key); } else { openNodes.add(key); openNodes.delete('closed:' + key); } renderTree(); return; }
    if (nm) { const n = treeNode(nm.dataset.nm); const k = n.k || keysUnder(n)[0]; if (!n.k) { const ks = keysUnder(n); ks.forEach(x => V.st.get(x).vis = true); applyVis(); focusKeys(ks); renderTree(); return; } if (onPick) onPick(k); return; }
  });
  ui.tree.addEventListener('change', e => {
    const cb = e.target.closest('[data-cb]'); if (!cb) return;
    const n = treeNode(cb.dataset.cb); keysUnder(n).forEach(k => V.st.get(k).vis = cb.checked);
    applyVis(); renderTree();
  });
}
function focusKeys(ks) {
  const b = new T.Box3(); ks.forEach(k => V.st.get(k).meshes.forEach(m => m.visible && b.expandByObject(m)));
  if (b.isEmpty()) return;
  const c = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() / 2;
  goView({ tx: c.x, ty: c.y, tz: c.z, dist: clampD(Math.max(r / Math.sin(cam.fov * Math.PI / 360) * 2.1, V.cur.minD * 1.6)) });
}
function focus(k) { if (V.st.has(k)) { V.st.get(k).vis = true; applyVis(); focusKeys([k]); } }

/* ================================================================
   CERVELLO
   ================================================================ */
const BC = { // colori atlante (stile ontologia Allen) e naturali
  frontal: ['#9db8f5', '#c79a8c'], parietal: ['#f6cd7f', '#c4978a'], temporal: ['#97d8ad', '#c29589'], occipital: ['#f2a6bb', '#c19488'],
  precentral: ['#6f94ea', '#c4978a'], postcentral: ['#f0ac4c', '#c49789'], broca: ['#5b7fe0', '#c4978b'], wernicke: ['#4fb37a', '#c29589'],
  cerebellum: ['#e8e070', '#c49a8b'], midbrain: ['#f07cf0', '#e2c6b4'], tectum: ['#f6a0f6', '#e4c8b6'], pons: ['#ff9b88', '#e2c7b5'], medulla: ['#ff9bcd', '#e3c9b7'], cord: ['#f2c6dc', '#eadac8'],
  peduncle: ['#e990e9', '#e6cfbd'], pyramid: ['#ffb7da', '#ead6c4'], olive: ['#ffa6c8', '#e0c0ad'],
  thalamus: ['#ff7080', '#c99c90'], hypothal: ['#e64438', '#c89488'], mammillary: ['#f06a5e', '#c48d80'], pineal: ['#c9a3ef', '#c8a090'], pituitary: ['#e9a0c8', '#cf9183'],
  caudate: ['#98d6f9', '#c3a196'], putamen: ['#7cc3f0', '#c09c92'], gp: ['#8599cc', '#d8c7bc'],
  hippo: ['#7ed04b', '#c8a194'], p_amy: ['#b48ce6', '#c49d91'], olfbulb: ['#9ad2bd', '#dcc0b0'],
  cc: ['#cfcfcf', '#f1ebe3'], fornix: ['#bdbdbd', '#efe7dd'], ac: ['#d9d9d9', '#efe7dd'],
  latvent: ['#7cc6ea', '#9fd3e8'], v3: ['#62b6e2', '#9fd3e8'], aqueduct: ['#62b6e2', '#9fd3e8'], v4: ['#56aedd', '#9fd3e8'],
  chiasm: ['#f2cf63', '#efe2b5'], nerve: ['#f2cf63', '#efe2b5'], artery: ['#e0473c', '#b8322b']
};
function buildBrain() {
  V.cur = { id: 'brain', minD: 2.2, maxD: 34, box: new T.Box3(V3(-3.4, -4.4, -2.5), V3(3.3, 2.2, 2.5)),
    views: [['Laterale sinistra', { yaw: Math.PI, pitch: 0.08 }], ['Laterale destra', { yaw: 0, pitch: 0.08 }], ['Dall\'alto', { yaw: Math.PI / 2, pitch: 1.4 }], ['Dal basso', { yaw: Math.PI / 2, pitch: -1.35 }], ['Anteriore', { yaw: Math.PI / 2, pitch: 0.12 }], ['Posteriore', { yaw: -Math.PI / 2, pitch: 0.12 }]],
    home: { yaw: Math.PI - 0.55, pitch: 0.22, dist: 10.5, tx: 0, ty: -0.7, tz: 0 }, modes: true };
  const C = (k, i) => BC[k][i];

  /* ---- corteccia: sfera deformata in emisferi, poi solchi e giri ---- */
  const SX = 3.05, SY = 1.95, SZ = 2.25;
  const geo = new T.SphereGeometry(1, 230, 170);
  const pos = geo.attributes.position, n = pos.count;
  const d = V3(0, 0, 0), p = V3(0, 0, 0);
  const tw = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    d.fromBufferAttribute(pos, i).normalize();
    p.set(d.x * SX, d.y * SY, d.z * SZ);
    const fr = Math.max(0, d.x); p.x -= fr * fr * 0.42; p.y *= 1 - fr * fr * 0.1; p.z *= 1 - fr * fr * 0.22;
    const oc = Math.max(0, -d.x); p.x -= oc * oc * 0.18; p.z *= 1 - oc * oc * 0.18; p.y += oc * oc * 0.12;
    if (p.y < -0.35) { const k = (-0.35 - p.y) / SY; p.y = -0.35 - (-0.35 - p.y) * 0.72; p.z *= 1 - k * 0.3; p.x *= 1 - k * 0.1; }
    if (p.y > 1.1) p.y -= (p.y - 1.1) * 0.22;
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(pos, i);
    const lat = Math.min(1, Math.abs(p.z) / 1.1);
    const w = Math.exp(-Math.pow((p.x - 0.55) / 1.55, 2)) * Math.exp(-Math.pow((p.y + 0.5) / 0.85, 2)) * lat;
    tw[i] = w;
    p.y -= w * 0.92; p.x += w * 0.22; p.z *= 1 + w * 0.1;
    /* fossa interpeduncolare e base del diencefalo: la base mediana sale tra i lobi temporali */
    const w2 = Math.exp(-Math.pow(p.z / 0.78, 2)) * Math.exp(-Math.pow((p.x + 0.25) / 1.15, 2));
    if (p.y < -0.78) p.y += w2 * (-0.78 - p.y) * 0.92;
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  /* regioni (lobi e aree) su posizione prima dei giri */
  const reg_ = new Uint8Array(n), RK = ['frontal', 'parietal', 'temporal', 'occipital', 'precentral', 'postcentral', 'broca', 'wernicke'];
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(pos, i);
    const syY = -0.42 + (1.3 - p.x) * 0.17, xc = -0.25 - 0.55 * p.y, az = Math.abs(p.z);
    let r;
    const temporal = (tw[i] > 0.16 && p.y < syY + 0.02 && p.x < 1.85) || (p.y < -0.55 && p.x < 0.4 && p.x > -2.25 && az > 0.55);
    if (p.x < -2.12 + 0.12 * p.y && !(temporal && p.x > -2.3)) r = 3;
    else if (temporal) r = 2;
    else if (p.x > xc) r = 0; else r = 1;
    if (r === 0 && p.x - xc < 0.42 && p.y > syY + 0.08) r = 4;
    else if (r === 1 && xc - p.x < 0.42 && p.y > syY + 0.08 && az > 0.12) r = 5;
    if (p.z < 0 && r === 0 && p.x > 0.62 && p.x < 1.45 && p.y > syY + 0.03 && p.y < syY + 0.62 && az > 1.25) r = 6;
    if (p.z < 0 && r === 2 && p.x > -1.55 && p.x < -0.5 && p.y > syY - 0.5 && az > 1.15) r = 7;
    reg_[i] = r;
  }
  /* giri e solchi: rumore "ridged" (solchi stretti, giri tondi) + scissure maggiori */
  const sul = new Float32Array(n);
  const pos2 = geo.attributes.position, nor = geo.attributes.normal;
  const nn = V3(0, 0, 0);
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(pos2, i); nn.fromBufferAttribute(nor, i);
    const lat = Math.min(1, Math.max(0, (Math.abs(p.z) - 0.25) / 0.9));
    const syY = -0.42 + (1.3 - p.x) * 0.17;
    const syl = -Math.exp(-Math.pow((p.y - syY) / 0.17, 2)) * lat * 0.5 * Math.exp(-Math.pow((p.x - 0.35) / 1.9, 2));
    const cs = -Math.exp(-Math.pow((p.x + 0.25 + p.y * 0.55) / 0.11, 2)) * Math.max(0, p.y + 0.25) * 0.2 * lat;
    const fis = -Math.exp(-Math.pow(p.z / 0.2, 2)) * Math.max(0, (p.y + 0.4) / SY) * 0.5;
    const q = 1.55;
    const n1 = noise3(p.x * q + 3.1, p.y * q * 1.15, p.z * q) + 0.5 * noise3(p.x * q * 2.1, p.y * q * 2.1 + 7, p.z * q * 2.1);
    const s1 = Math.exp(-Math.pow(n1 / 0.1, 2));
    const n2 = noise3(p.x * 3.4 + 11, p.y * 3.4, p.z * 3.4 - 5);
    const s2 = Math.exp(-Math.pow(n2 / 0.08, 2)) * 0.55;
    const s = Math.min(1, s1 + s2);
    sul[i] = Math.min(1, s + Math.max(0, -syl - cs) * 2.2);
    const dd = syl + cs + fis - 0.105 * s + 0.018 * noise3(p.x * 6, p.y * 6, p.z * 6);
    pos2.setXYZ(i, p.x + nn.x * dd, p.y + nn.y * dd, p.z + nn.z * dd);
  }
  geo.computeVertexNormals();
  /* colori per vertice: colore della regione scurito nei solchi (occlusione) */
  const colA = new Float32Array(n * 3); geo.setAttribute('color', new T.BufferAttribute(colA, 3));
  V.cortexColor = () => {
    const cc = new T.Color();
    for (let i = 0; i < n; i++) {
      cc.set(BC[RK[reg_[i]]][V.colors === 'nat' ? 1 : 0]);
      const ao = 1 - (V.colors === 'nat' ? 0.62 : 0.5) * sul[i], vv = V.colors === 'nat' ? 1 + noise3(i * 0.01, 0, 0) * 0.02 : 1;
      colA[i * 3] = cc.r * ao * vv; colA[i * 3 + 1] = cc.g * ao * vv; colA[i * 3 + 2] = cc.b * ao * vv;
    }
    geo.attributes.color.needsUpdate = true;
  };
  V.cortexColor();
  /* una mesh per regione: stessi vertici, indici separati */
  const idx = geo.index.array, per = RK.map(() => []);
  for (let f = 0; f < idx.length; f += 3) { const r = reg_[idx[f]]; per[r].push(idx[f], idx[f + 1], idx[f + 2]); }
  RK.forEach((k, r) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal); g.setAttribute('color', geo.attributes.color);
    g.setIndex(per[r]); g.computeBoundingSphere();
    const m = new T.Mesh(g, mkMat('#ffffff', { vc: true, op: 0.16, cc: 0.45, rough: 0.55 }));
    m.material.userData.base.op = 1; m.renderOrder = 10;
    const an = { frontal: [[1.9, 0.75, -1.45], [1.9, 0.75, 1.45]], parietal: [[-1.35, 1.25, -1.2], [-1.35, 1.25, 1.2]], temporal: [[0.2, -1.35, -2.05], [0.2, -1.35, 2.05]], occipital: [[-2.85, 0.25, -0.9], [-2.85, 0.25, 0.9]],
      precentral: [[-0.55, 1.45, -1.05], [-0.55, 1.45, 1.05]], postcentral: [[-1.0, 1.35, -1.25], [-1.0, 1.35, 1.25]], broca: [[1.05, -0.15, -2.0]], wernicke: [[-1.0, -0.6, -2.12]] }[k];
    reg(k, m, { col: C(k, 0), nat: C(k, 1), kind: 'shell', pri: k.length > 8 ? 3 : 6 });
    an.forEach(a => V.st.get(k).anchors.push(V3(a[0], a[1], a[2])));
  });

  /* ---- cervelletto con folia ---- */
  const cbG = ell([-2.25, -1.42, 0], [1.05, 0.76, 1.24], q => { if (q.y > -1.0) q.y -= (q.y + 1.0) * 0.45; }, 90, 64);
  displace(cbG, (u, v, q) => {
    const a = Math.atan2(q.y + 1.42, -(q.x + 2.25));
    return Math.sin(a * 26 + noise3(q.x * 2, q.y * 2, q.z * 2) * 1.2) * 0.032 - Math.exp(-Math.pow(q.z / 0.16, 2)) * 0.12 + noise3(q.x * 5, q.y * 5, q.z * 5) * 0.012;
  });
  addMesh('cerebellum', cbG, C('cerebellum', 0), { nat: C('cerebellum', 1), op: 1, glassOp: 0.3, kind: 'shell', pri: 6, anchor: [-2.55, -1.55, -1.15] });
  V.st.get('cerebellum').anchors.push(V3(-2.55, -1.55, 1.15));

  /* ---- tronco encefalico: mesencefalo, ponte, bulbo, midollo ---- */
  const stemC = new T.CatmullRomCurve3(P([[-0.5, -0.45, 0], [-0.78, -1.3, 0], [-1.0, -2.15, 0], [-1.12, -3.05, 0]]));
  V.stemC = stemC;
  const part = (u0, u1, r, bulge) => {
    const pts = []; for (let i = 0; i <= 12; i++) pts.push(stemC.getPointAt(lerp(u0, u1, i / 12)));
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, r, 26, false);
    return displace(g, (u, v, q) => { const U = lerp(u0, u1, u); return (bulge ? bulge(U, v) : 0) - U * 0.06 + noise3(q.x * 5, q.y * 5, q.z * 5) * 0.012; });
  };
  const ant = v => Math.max(0, Math.cos(v * Math.PI * 2));
  addMesh('midbrain', part(0.0, 0.27, 0.36, (U, v) => Math.exp(-Math.pow((U - 0.1) / 0.1, 2)) * 0.05), C('midbrain', 0), { nat: C('midbrain', 1), pri: 5, anchor: [-0.75, -0.85, -0.42] });
  addMesh('pons', part(0.25, 0.55, 0.37, (U, v) => Math.exp(-Math.pow((U - 0.41) / 0.09, 2)) * 0.3 * ant(v) + Math.exp(-Math.pow((U - 0.41) / 0.1, 2)) * 0.06), C('pons', 0), { nat: C('pons', 1), pri: 5, anchor: [-0.5, -1.6, -0.45] });
  addMesh('medulla', part(0.53, 1.0, 0.31, (U, v) => -Math.max(0, U - 0.55) * 0.12), C('medulla', 0), { nat: C('medulla', 1), pri: 5, anchor: [-0.85, -2.55, -0.4] });
  const cs0 = stemC.getPointAt(1);
  addMesh('cord', tube([[cs0.x, cs0.y, 0], [-1.16, -3.6, 0], [-1.2, -4.3, 0]], 0.25, 0.22, 22), C('cord', 0), { nat: C('cord', 1), pri: 3, anchor: [-1.17, -3.9, -0.3] });
  /* piramidi, olive, peduncoli, collicoli */
  for (const s of [-1, 1]) {
    const a = stemC.getPointAt(0.62), b = stemC.getPointAt(0.92);
    addMesh('pyramid', tube([[a.x + 0.27, a.y, s * 0.1], [b.x + 0.2, b.y, s * 0.08]], 0.075, 0.05, 10), C('pyramid', 0), { nat: C('pyramid', 1), pri: 2, lab: s < 0 });
    const o = stemC.getPointAt(0.68);
    addMesh('olive', ell([o.x + 0.12, o.y, s * 0.25], [0.09, 0.2, 0.08]), C('olive', 0), { nat: C('olive', 1), pri: 2 });
    addMesh('peduncle', tube([[-0.42, -0.95, s * 0.18], [-0.25, -0.65, s * 0.3], [0.0, -0.32, s * 0.48]], 0.15, 0.12, 14), C('peduncle', 0), { nat: C('peduncle', 1), pri: 2 });
    addMesh('tectum', ell([-0.98, -0.43, s * 0.13], [0.09, 0.09, 0.1]), C('tectum', 0), { nat: C('tectum', 1), pri: 2 });
    addMesh('tectum', ell([-1.06, -0.65, s * 0.12], [0.08, 0.08, 0.09]), C('tectum', 0), { nat: C('tectum', 1), pri: 2 });
  }
  /* ---- diencefalo ---- */
  for (const s of [-1, 1]) addMesh('thalamus', ell([-0.38, 0.03, s * 0.33], [0.56, 0.31, 0.27], q => { q.x += q.y * 0.15; }), C('thalamus', 0), { nat: C('thalamus', 1), pri: 6 });
  addMesh('hypothal', ell([0.28, -0.55, 0], [0.33, 0.2, 0.22]), C('hypothal', 0), { nat: C('hypothal', 1), pri: 5 });
  for (const s of [-1, 1]) addMesh('mammillary', ell([0.02, -0.8, s * 0.08], [0.075, 0.07, 0.07]), C('mammillary', 0), { nat: C('mammillary', 1), pri: 2 });
  addMesh('pineal', ell([-0.98, -0.08, 0], [0.11, 0.07, 0.07]), C('pineal', 0), { nat: C('pineal', 1), pri: 3 });
  addMesh('pituitary', merge([tube([[0.38, -0.74, 0], [0.45, -0.95, 0], [0.49, -1.1, 0]], 0.04, 0.035, 8), ell([0.52, -1.24, 0], [0.16, 0.12, 0.19])]), C('pituitary', 0), { nat: C('pituitary', 1), pri: 4 });
  /* ---- nuclei della base ---- */
  for (const s of [-1, 1]) {
    addMesh('caudate', tube([[1.08, 0.12, s * 0.5], [0.55, 0.45, s * 0.55], [-0.35, 0.52, s * 0.62], [-1.0, 0.3, s * 0.8], [-1.15, -0.18, s * 0.98], [-0.6, -0.66, s * 1.1]], 0.27, 0.04, 18, 200), C('caudate', 0), { nat: C('caudate', 1), pri: 5, lab: true });
    addMesh('putamen', ell([0.35, -0.1, s * 1.05], [0.62, 0.36, 0.17], q => { q.y += q.x * -0.08; }), C('putamen', 0), { nat: C('putamen', 1), pri: 5 });
    addMesh('gp', ell([0.13, -0.15, s * 0.8], [0.36, 0.26, 0.11]), C('gp', 0), { nat: C('gp', 1), pri: 4 });
  }
  /* ---- sistema limbico ---- */
  for (const s of [-1, 1]) {
    const hp = [[0.62, -1.2, s * 0.95], [0.15, -1.16, s * 1.0], [-0.4, -1.02, s * 0.95], [-0.86, -0.72, s * 0.8], [-1.06, -0.3, s * 0.63]];
    const hg = tube(hp, 0.21, 0.07, 18, 160);
    displace(hg, (u, v, q) => Math.sin(u * Math.PI * 2 * 7) * 0.02 * (1 - u));
    addMesh('hippo', merge([hg, tube(hp.map(q => [q[0], q[1] - 0.09, q[2] - s * 0.16]), 0.08, 0.04, 10, 120)]), C('hippo', 0), { nat: C('hippo', 1), pri: 6 });
    addMesh('p_amy', ell([0.98, -1.08, s * 0.96], [0.24, 0.2, 0.22]), C('p_amy', 0), { nat: C('p_amy', 1), pri: 5 });
    addMesh('fornix', tube([[-1.06, -0.3, s * 0.63], [-0.86, 0.26, s * 0.3], [-0.2, 0.5, s * 0.11], [0.55, 0.36, s * 0.06], [0.72, -0.08, s * 0.06], [0.36, -0.56, s * 0.07], [0.04, -0.78, s * 0.08]], 0.06, 0.05, 10, 140), C('fornix', 0), { nat: C('fornix', 1), pri: 4, lab: s < 0 });
    addMesh('olfbulb', merge([ell([2.05, -0.9, s * 0.3], [0.26, 0.08, 0.1]), tube([[1.85, -0.88, s * 0.3], [1.5, -0.84, s * 0.33], [1.05, -0.8, s * 0.45]], 0.045, 0.03, 8)]), C('olfbulb', 0), { nat: C('olfbulb', 1), pri: 4 });
  }
  /* ---- commessure ---- */
  const ccG = tube([[0.95, -0.18, 0], [1.38, 0.1, 0], [1.3, 0.52, 0], [0.6, 0.8, 0], [-0.5, 0.83, 0], [-1.25, 0.62, 0], [-1.42, 0.36, 0]], 0.1, null, 16, 160);
  const ccM = addMesh('cc', ccG, C('cc', 0), { nat: C('cc', 1), pri: 6, anchor: [0.1, 1.0, 0] }); ccM.scale.set(1, 0.95, 4.6);
  addMesh('ac', tube([[0.66, -0.28, -0.85], [0.7, -0.2, -0.3], [0.72, -0.18, 0], [0.7, -0.2, 0.3], [0.66, -0.28, 0.85]], 0.045, null, 8), C('ac', 0), { nat: C('ac', 1), pri: 2 });
  /* ---- ventricoli ---- */
  for (const s of [-1, 1]) {
    addMesh('latvent', merge([
      tube([[1.25, 0.25, s * 0.26], [0.62, 0.43, s * 0.29], [-0.3, 0.5, s * 0.34], [-1.08, 0.42, s * 0.55], [-1.18, 0.0, s * 0.82], [-0.62, -0.6, s * 0.98], [0.28, -0.86, s * 0.95]], 0.12, 0.05, 12, 200),
      tube([[-1.08, 0.42, s * 0.55], [-1.6, 0.36, s * 0.52], [-2.0, 0.3, s * 0.45]], 0.1, 0.02, 10, 60)]), C('latvent', 0), { nat: C('latvent', 1), pri: 5, ro: 3 });
  }
  addMesh('v3', ell([-0.15, -0.25, 0], [0.56, 0.36, 0.045]), C('v3', 0), { nat: C('v3', 1), pri: 3 });
  addMesh('aqueduct', tube([[-0.6, -0.42, 0], [-0.86, -0.86, 0], [-1.08, -1.28, 0]], 0.035, null, 8), C('aqueduct', 0), { nat: C('aqueduct', 1), pri: 2 });
  { const a = stemC.getPointAt(0.45); addMesh('v4', ell([a.x - 0.36, a.y - 0.05, 0], [0.1, 0.38, 0.26], q => { q.x += q.y * 0.25; }), C('v4', 0), { nat: C('v4', 1), pri: 3 }); }
  /* ---- nervi cranici ---- */
  const NV = (k, pts, r, o) => { for (const s of [-1, 1]) addMesh(k, tube(pts.map(q => [q[0], q[1], s * q[2]]), r || 0.045, (r || 0.045) * 0.8, 8), C('nerve', 0), Object.assign({ nat: C('nerve', 1), pri: 2, kind: 'nerve', lab: s < 0 }, o)); };
  addMesh('chiasm', merge([tube([[0.85, -0.92, -0.32], [0.56, -0.92, 0], [0.25, -0.86, 0.38]], 0.06, null, 10), tube([[0.85, -0.92, 0.32], [0.56, -0.92, 0], [0.25, -0.86, -0.38]], 0.06, null, 10)]), C('chiasm', 0), { nat: C('chiasm', 1), pri: 4 });
  NV('n2', [[0.82, -0.92, 0.3], [1.35, -0.98, 0.45], [1.95, -1.02, 0.62]], 0.065);
  NV('n2', [[0.27, -0.86, 0.36], [-0.05, -0.78, 0.55], [-0.4, -0.62, 0.62]], 0.055, { lab: false });
  NV('n1', [[2.35, -0.98, 0.26], [2.38, -1.2, 0.24]], 0.02, { lab: false });
  NV('n3', [[-0.3, -0.92, 0.1], [0.15, -1.0, 0.3], [0.8, -1.02, 0.48], [1.6, -1.0, 0.62]], 0.045);
  NV('n4', [[-1.05, -0.8, 0.12], [-0.85, -0.98, 0.42], [-0.2, -1.04, 0.55], [0.8, -1.0, 0.6], [1.55, -0.95, 0.7]], 0.025);
  { const a = stemC.getPointAt(0.42);
    for (const s of [-1, 1]) addMesh('n5', merge([tube([[a.x + 0.1, a.y + 0.05, s * 0.5], [a.x + 0.55, a.y + 0.05, s * 0.78], [0.0, -1.5, s * 0.92]], 0.09, 0.08, 10), ell([0.08, -1.52, s * 0.95], [0.16, 0.08, 0.12]),
      tube([[0.15, -1.48, s * 0.95], [0.9, -1.1, s * 0.85], [1.6, -0.9, s * 0.8]], 0.035, 0.025, 8), tube([[0.18, -1.55, s * 0.97], [0.9, -1.45, s * 0.92], [1.55, -1.45, s * 0.9]], 0.035, 0.025, 8), tube([[0.12, -1.6, s * 0.98], [0.5, -2.1, s * 0.98], [0.85, -2.5, s * 0.9]], 0.04, 0.03, 8)]),
      C('nerve', 0), { nat: C('nerve', 1), pri: 3, kind: 'nerve', lab: s < 0 }); }
  NV('n6', [[-0.6, -2.0, 0.1], [-0.2, -1.6, 0.3], [0.4, -1.2, 0.45], [1.5, -1.0, 0.68]], 0.03);
  NV('n7', [[-1.0, -1.95, 0.42], [-0.8, -1.95, 0.85], [-0.55, -1.97, 1.25]], 0.04);
  NV('n8', [[-1.06, -2.0, 0.45], [-0.9, -2.05, 0.85], [-0.66, -2.06, 1.25]], 0.05, { pri: 2 });
  NV('n9', [[-1.12, -2.35, 0.33], [-0.9, -2.55, 0.75], [-0.6, -2.75, 1.05]], 0.035);
  NV('n10', [[-1.15, -2.5, 0.33], [-0.95, -2.85, 0.78], [-0.82, -3.4, 0.9], [-0.75, -4.3, 0.85]], 0.045);
  NV('n11', [[-1.22, -3.9, 0.27], [-1.2, -3.2, 0.38], [-1.1, -2.78, 0.5], [-0.9, -3.2, 1.05], [-0.95, -4.2, 1.3]], 0.035);
  NV('n12', [[-0.85, -2.52, 0.18], [-0.45, -2.8, 0.4], [0.2, -3.0, 0.48], [0.75, -3.05, 0.4]], 0.04);
  /* ---- arterie (poligono di Willis e rami) ---- */
  const A = (k, pts, r, o) => addMesh(k, tube(pts, r, r * 0.85, 10), C('artery', 0), Object.assign({ nat: C('artery', 1), pri: 2, kind: 'vessel' }, o));
  const ant0 = u => { const q = stemC.getPointAt(u); return [q.x + 0.47 + (u > 0.3 && u < 0.55 ? 0.2 : 0), q.y, 0]; };
  A('basilar', [ant0(0.62), ant0(0.45), ant0(0.3), ant0(0.16)], 0.065, { anchor: ant0(0.4) });
  for (const s of [-1, 1]) {
    const L = s < 0;
    A('vert', [[-1.0, -3.6, s * 0.4], [-0.9, -3.0, s * 0.32], ant0(0.62).map((v, i) => i === 2 ? s * 0.06 : v)], 0.055, { lab: L });
    A('ica', [[0.52, -2.3, s * 0.52], [0.5, -1.6, s * 0.46], [0.62, -1.25, s * 0.44], [0.42, -1.05, s * 0.42]], 0.075, { lab: L });
    A('mca', [[0.42, -1.05, s * 0.42], [0.55, -0.98, s * 1.0], [0.42, -0.62, s * 1.62], [-0.1, -0.15, s * 2.08], [-0.9, 0.35, s * 2.12], [-1.6, 0.7, s * 1.95]], 0.05, { lab: L, anchor: [0.48, -0.75, s * 1.55] });
    A('mca', [[0.42, -0.62, s * 1.62], [0.75, -0.05, s * 2.02], [0.9, 0.7, s * 1.85]], 0.035, { lab: false });
    A('aca', [[0.42, -1.05, s * 0.42], [0.72, -0.98, s * 0.08], [1.45, -0.42, s * 0.08], [1.55, 0.42, s * 0.08], [0.6, 1.02, s * 0.08], [-0.9, 1.05, s * 0.08], [-1.6, 0.8, s * 0.08]], 0.045, { lab: L, anchor: [1.5, 0.0, s * 0.08] });
    A('pcoa', [[0.42, -1.05, s * 0.42], [0.0, -1.03, s * 0.38], [-0.32, -0.98, s * 0.28]], 0.03, { lab: L });
    const top = ant0(0.16);
    A('pca', [[top[0], top[1], s * 0.04], [-0.32, -0.98, s * 0.28], [-0.72, -0.98, s * 0.6], [-1.5, -0.98, s * 0.85], [-2.4, -0.72, s * 0.62]], 0.045, { lab: L });
    A('sca', [ant0(0.22).map((v, i) => i === 2 ? s * 0.05 : v), [-0.7, -1.15, s * 0.45], [-1.3, -1.0, s * 0.75], [-1.95, -0.85, s * 0.7]], 0.03, { lab: L });
    A('aica', [ant0(0.5).map((v, i) => i === 2 ? s * 0.05 : v), [-0.7, -1.95, s * 0.6], [-1.4, -1.95, s * 0.95]], 0.028, { lab: L });
    A('pica', [[-0.9, -3.0, s * 0.32], [-1.1, -2.9, s * 0.42], [-1.35, -2.55, s * 0.4], [-1.85, -2.2, s * 0.55], [-2.4, -2.0, s * 0.45]], 0.028, { lab: L });
  }
  A('acoa', [[0.72, -0.98, -0.1], [0.74, -0.98, 0], [0.72, -0.98, 0.1]], 0.03);

  V.tree = [
    { n: 'Encefalo', id: 'enc', kids: [
      { n: 'Telencefalo', id: 'tel', kids: [
        { n: 'Corteccia cerebrale', id: 'ctx', kids: [{ k: 'frontal', kids: [{ k: 'precentral' }, { k: 'broca' }] }, { k: 'parietal', kids: [{ k: 'postcentral' }] }, { k: 'temporal', kids: [{ k: 'wernicke' }] }, { k: 'occipital' }] },
        { n: 'Nuclei della base', id: 'nb', kids: [{ k: 'caudate' }, { k: 'putamen' }, { k: 'gp' }] },
        { n: 'Sistema limbico', id: 'lim', kids: [{ k: 'hippo' }, { k: 'p_amy' }, { k: 'fornix' }] },
        { k: 'olfbulb' }] },
      { n: 'Diencefalo', id: 'die', kids: [{ k: 'thalamus' }, { k: 'hypothal' }, { k: 'mammillary' }, { k: 'pineal' }, { k: 'pituitary' }] },
      { n: 'Tronco encefalico', id: 'tro', kids: [{ k: 'midbrain', kids: [{ k: 'tectum' }, { k: 'peduncle' }] }, { k: 'pons' }, { k: 'medulla', kids: [{ k: 'pyramid' }, { k: 'olive' }] }] },
      { k: 'cerebellum' },
      { k: 'cord' }] },
    { n: 'Sostanza bianca (commessure)', id: 'wm', kids: [{ k: 'cc' }, { k: 'ac' }] },
    { n: 'Sistema ventricolare', id: 'ven', kids: [{ k: 'latvent' }, { k: 'v3' }, { k: 'aqueduct' }, { k: 'v4' }] },
    { n: 'Nervi cranici', id: 'nc', kids: [{ k: 'n1' }, { k: 'n2' }, { k: 'chiasm' }, { k: 'n3' }, { k: 'n4' }, { k: 'n5' }, { k: 'n6' }, { k: 'n7' }, { k: 'n8' }, { k: 'n9' }, { k: 'n10' }, { k: 'n11' }, { k: 'n12' }] },
    { n: 'Arterie', id: 'art', kids: [{ k: 'ica' }, { k: 'aca' }, { k: 'acoa' }, { k: 'mca' }, { k: 'pcoa' }, { k: 'pca' }, { k: 'vert' }, { k: 'basilar' }, { k: 'sca' }, { k: 'aica' }, { k: 'pica' }] }
  ];
  /* all'apertura: nervi e arterie spenti per non affollare */
  for (const k of ['n1', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10', 'n11', 'n12', 'ica', 'aca', 'acoa', 'mca', 'pcoa', 'pca', 'vert', 'basilar', 'sca', 'aica', 'pica', 'pyramid', 'olive', 'ac', 'aqueduct']) if (V.st.has(k)) V.st.get(k).vis = false;
}

/* ================================================================
   MIDOLLO SPINALE E NERVI SPINALI
   ================================================================ */
const SC = { cord: ['#f2c6dc', '#efe4d2'], cervenl: ['#f6b3d3', '#efe4d2'], lumbenl: ['#f6b3d3', '#efe4d2'], conus: ['#ee9fc5', '#ecdccb'], filum: ['#d8c5d0', '#e8dccd'],
  root: ['#f2cf63', '#efe2b5'], drg: ['#e8a94a', '#e3c48a'], cauda: ['#f4dc8a', '#efe2b5'],
  nC: ['#f6b26b', '#efe2b5'], nT: ['#f2cf63', '#efe2b5'], nL: ['#8fd16e', '#efe2b5'], nS: ['#6fc6d8', '#efe2b5'], nCo: ['#b9a6e8', '#efe2b5'],
  plex: ['#f5a742', '#e8cf95'], named: ['#f2c14e', '#ecd9a2'], phrenic: ['#ff9f7a', '#efe0b2'], symchain: ['#c9a0e8', '#d9c7b0'], bone: ['#e9e1cf', '#eee6d6'], body: ['#9fb3c8', '#c9b6a6'] };
function buildSpine() {
  V.cur = { id: 'spine', minD: 2, maxD: 70, box: new T.Box3(V3(-4.6, -20, -2.6), V3(4.6, 7, 3)),
    views: [['Anteriore', { yaw: 0, pitch: 0.05, tx: 0, ty: -6.5, tz: 0, dist: 44 }], ['Posteriore', { yaw: Math.PI, pitch: 0.05, tx: 0, ty: -6.5, tz: 0, dist: 44 }], ['Laterale', { yaw: -Math.PI / 2, pitch: 0.05, tx: 0, ty: -6.5, tz: 0, dist: 44 }],
      ['Collo e braccio', { yaw: 0.35, pitch: 0.12, tx: 1.8, ty: 1.2, tz: 0, dist: 15 }], ['Torace', { yaw: 0.6, pitch: 0.15, tx: 0, ty: -0.8, tz: 0.6, dist: 14 }], ['Lombosacrale', { yaw: -0.6, pitch: 0.1, tx: 0, ty: -8.2, tz: 0, dist: 14 }]],
    home: { yaw: 0.45, pitch: 0.12, dist: 40, tx: 0, ty: -6.5, tz: 0 }, modes: false };
  const C = (k, i) => SC[k][i];
  /* livelli vertebrali */
  const VL = []; let y = 6.0;
  const push = (nm, h) => { VL.push({ nm, top: y, bot: y - h, c: y - h / 2 }); y -= h; };
  for (let i = 1; i <= 7; i++) push('C' + i, 0.46);
  for (let i = 1; i <= 12; i++) push('T' + i, 0.6);
  for (let i = 1; i <= 5; i++) push('L' + i, 0.72);
  const sacTop = y; push('S', 2.0); push('Co', 0.5);
  const vb = nm => VL.find(v => v.nm === nm);
  /* vertebre (vetro osseo) */
  const bones = [];
  for (const v of VL) {
    const h = (v.top - v.bot), body = v.nm === 'S' ? ell([0, v.c, 0.6], [0.75, h / 2, 0.5], q => { const t = (q.y - v.c) / (h / 2); q.x *= 0.65 + 0.35 * (t + 1) / 2; q.z -= (1 - t) * 0.2; }) : v.nm === 'Co' ? ell([0, v.c, 0.35], [0.22, h / 2, 0.2]) :
      ell([0, v.c, 0.62], [0.42 + (v.nm[0] === 'L' ? 0.18 : v.nm[0] === 'T' ? 0.06 : 0), h * 0.4, 0.4 + (v.nm[0] === 'L' ? 0.1 : 0)], null, 18, 10);
    bones.push(body);
    if (v.nm !== 'S' && v.nm !== 'Co') {
      bones.push(tube([[0.32, v.c, 0.3], [0.38, v.c, -0.2], [0.0, v.c, -0.42], [-0.38, v.c, -0.2], [-0.32, v.c, 0.3]], 0.07, null, 6, 30));
      bones.push(tube([[0, v.c, -0.42], [0, v.c - (v.nm[0] === 'T' ? 0.35 : 0.12), -0.95]], 0.07, 0.05, 6));
      bones.push(tube([[-0.75 - (v.nm[0] === 'L' ? 0.2 : 0), v.c, -0.15], [0.75 + (v.nm[0] === 'L' ? 0.2 : 0), v.c, -0.15]], 0.05, null, 6));
    }
  }
  addMesh('vertebra', merge(bones), C('bone', 0), { nat: C('bone', 1), op: 0.2, kind: 'shell', glassOp: 0.2, pri: 1, anchor: [0, vb('T6').c, 1.1] });
  V.st.get('vertebra').fixedOp = true;
  /* midollo: segmenti spinali più corti delle vertebre */
  const segs = [];
  const cy0 = 6.3, cyCon = vb('L1').bot - 0.15;
  const addSeg = (nm, yy) => segs.push({ nm, y: yy });
  const C8bot = vb('C7').bot - 0.2;
  for (let i = 1; i <= 8; i++) addSeg('C' + i, lerp(5.9, C8bot, (i - 1) / 7));
  const T12y = vb('T9').bot;
  for (let i = 1; i <= 12; i++) addSeg('T' + i, lerp(C8bot - 0.45, T12y, (i - 1) / 11));
  for (let i = 1; i <= 5; i++) addSeg('L' + i, lerp(T12y - 0.35, vb('T12').bot - 0.05, (i - 1) / 4));
  for (let i = 1; i <= 5; i++) addSeg('S' + i, lerp(vb('T12').bot - 0.25, cyCon + 0.25, (i - 1) / 4));
  addSeg('Co1', cyCon + 0.08);
  const segY = nm => segs.find(s => s.nm === nm).y;
  const rCord = yy => { let r = 0.17; r += 0.09 * Math.exp(-Math.pow((yy - lerp(segY('C5'), segY('T1'), 0.5)) / 0.75, 2)); r += 0.08 * Math.exp(-Math.pow((yy - lerp(segY('L2'), segY('S2'), 0.5)) / 0.45, 2)); if (yy < segY('S2')) r *= Math.max(0.12, (yy - cyCon) / (segY('S2') - cyCon)); return r; };
  const cordPiece = (k, y0, y1, o) => {
    const g = tube([[0, y0, 0], [0, (y0 + y1) / 2, 0], [0, y1, 0]], 0.2, null, 22, Math.max(8, Math.round((y0 - y1) * 16)));
    displace(g, (u, v, q) => rCord(q.y) - 0.2);
    return addMesh(k, g, C(k, 0), Object.assign({ nat: C(k, 1), pri: 4 }, o));
  };
  const yCe0 = segY('C4') + 0.15, yCe1 = segY('T1') - 0.1, yLe0 = segY('L1') + 0.1, yLe1 = segY('S3');
  cordPiece('cord', cy0, yCe0, { anchor: [0.3, 5.5, 0] }); cordPiece('cervenl', yCe0, yCe1, { pri: 5 }); cordPiece('cord', yCe1, yLe0); cordPiece('lumbenl', yLe0, yLe1, { pri: 5 }); cordPiece('conus', yLe1, cyCon, { pri: 5 });
  addMesh('filum', tube([[0, cyCon, 0], [0, vb('S').c, -0.05], [0, vb('Co').c, 0.1]], 0.018, null, 6), C('filum', 0), { nat: C('filum', 1), pri: 3 });
  /* forami di uscita */
  const exitY = nm => {
    const r = nm.replace(/\d+/, ''), i = +nm.replace(/\D+/g, '');
    if (r === 'C') return i <= 7 ? vb('C' + i).top - 0.03 : vb('C7').bot;
    if (r === 'T' || r === 'L') return vb(nm).bot;
    if (r === 'S') return lerp(sacTop - 0.25, sacTop - 1.75, (i - 1) / 4);
    return vb('Co').c;
  };
  const grp = nm => nm.startsWith('Co') ? 'nCo' : 'n' + nm[0];
  const nerveEnd = {};
  for (const sg of segs) {
    const nm = sg.nm, ey = exitY(nm), r = nm.replace(/\d+/, '');
    for (const s of [-1, 1]) {
      const below = sg.y < cyCon + 0.6 || (ey < cyCon);
      const rx = rCord(sg.y) + 0.02, sac = r === 'S' || r === 'Co';
      const fx = sac ? 0.42 : 0.62, fz = sac ? 0.35 : 0.05;
      /* radice: dal midollo al forame; sotto il cono diventa cauda equina */
      const midY = Math.min(sg.y - 0.05, lerp(sg.y, ey, 0.85));
      const rootPts = [[s * rx, sg.y, 0], [s * Math.min(fx - 0.1, rx + 0.12), midY, sac ? 0.1 : 0], [s * fx, ey, fz]];
      const cauda = ey < cyCon - 0.3 && (r === 'L' || r === 'S' || r === 'Co');
      if (cauda) {
        const off = 0.06 + ({ L: 0.11, S: 0.06, C: 0.04 }[r] || 0.04) * (r === 'L' ? (6 - +nm.slice(1)) / 5 + 0.3 : 0.6);
        addMesh('cauda', tube([[s * rx, sg.y, 0], [s * off, cyCon - 0.4, -0.02], [s * (off + 0.03), ey + 0.5, 0.02], [s * fx, ey, fz]], 0.022, 0.026, 6, 60), C('cauda', 0), { nat: C('cauda', 1), sub: nm, pri: 3, lab: s < 0 && nm === 'L3', anchor: [s * 0.15, cyCon - 1.3, 0] });
      } else {
        addMesh('sn_' + nm, tube(rootPts, 0.028, 0.034, 6, 24), C(grp(nm), 0), { nat: C(grp(nm), 1), sub: nm, pri: 1, lab: false });
      }
      /* ganglio della radice dorsale */
      addMesh('droot', ell([s * (fx + 0.13), ey, fz - 0.06], [0.12, 0.075, 0.08]), C('drg', 0), { nat: C('drg', 1), sub: nm, pri: 2, lab: s < 0 && nm === 'T6' });
      /* nervo spinale fuori dal forame */
      const end = [s * (fx + 0.62), ey - (sac ? 0.25 : 0.08), fz + (sac ? 0.45 : 0.12)];
      addMesh('sn_' + nm, tube([[s * (fx + 0.12), ey, fz], [s * (fx + 0.35), ey - 0.03, fz + 0.06], end], 0.05, 0.05, 8), C(grp(nm), 0), { nat: C(grp(nm), 1), sub: nm, pri: 1, lab: s < 0 && ['C5', 'T6', 'L3', 'S1'].includes(nm) ? true : false, anchor: [s * (fx + 0.5), ey, fz + 0.1] });
      nerveEnd[nm + s] = end;
    }
  }
  /* ---- plessi e nervi periferici ---- */
  const N = (k, pts, r, o) => addMesh(k, tube(pts, r, (o && o.r1) || r * 0.75, 8), C(o && o.c || 'named', 0), Object.assign({ nat: C(o && o.c || 'named', 1), pri: 3 }, o));
  const E = (nm, s) => nerveEnd[nm + s];
  for (const s of [-1, 1]) {
    const L = s > 0;
    /* plesso cervicale C1–C4 */
    for (const nm of ['C1', 'C2', 'C3', 'C4']) { const e = E(nm, s); N('pl_cerv', [e, [s * 1.6, e[1] - 0.15, 0.55], [s * 1.95, e[1] - 0.35, 0.95]], 0.03, { c: 'plex', lab: L && nm === 'C2', anchor: [s * 1.7, e[1] - 0.2, 0.7], sub: nm }); }
    /* frenico C3–C5 */
    const ph0 = [s * 1.45, E('C4', s)[1] - 0.1, 0.55];
    N('phrenic', [ph0, [s * 1.2, vb('C7').c, 1.0], [s * 1.0, vb('T2').c, 1.35], [s * 1.25, vb('T5').c, 1.85], [s * 1.55, vb('T8').c, 1.7], [s * 1.8, vb('T10').c, 1.3]], 0.035, { c: 'phrenic', lab: L, anchor: [s * 1.15, vb('T3').c, 1.55] });
    for (const nm of ['C3', 'C5']) { const e = E(nm, s); N('phrenic', [e, [s * 1.35, (e[1] + ph0[1]) / 2, 0.4], ph0], 0.025, { c: 'phrenic', lab: false }); }
    /* plesso brachiale: radici C5–T1 → tronchi → corde → arto */
    const tS = [s * 1.95, vb('C6').c - 0.05, 0.35], tM = [s * 1.95, vb('C7').c - 0.1, 0.3], tI = [s * 1.95, vb('T1').c + 0.05, 0.25], cord0 = [s * 2.75, vb('T1').top, 0.25];
    for (const [nm, t] of [['C5', tS], ['C6', tS], ['C7', tM], ['C8', tI], ['T1', tI]]) N('pl_brach', [E(nm, s), [lerp(E(nm, s)[0], t[0], 0.5), lerp(E(nm, s)[1], t[1], 0.5), 0.25], t], 0.05, { c: 'plex', sub: nm, lab: false });
    for (const t of [tS, tM, tI]) N('pl_brach', [t, [s * 2.4, lerp(t[1], cord0[1], 0.6), 0.3], cord0], 0.065, { c: 'plex', lab: L && t === tM, anchor: [s * 2.3, vb('C7').c, 0.4] });
    /* braccio: spalla → gomito → polso → mano */
    const sh = [s * 3.25, vb('T1').top - 0.2, 0.1], el = [s * 3.7, vb('T12').c, 0.05], wr = [s * 3.85, vb('L5').bot - 0.6, 0.35], ha = [s * 3.9, vb('Co').c - 0.6, 0.45];
    const off = (p, dx, dz) => [p[0] + s * dx, p[1], p[2] + dz];
    N('axillary', [cord0, [s * 3.0, sh[1] - 0.2, -0.25], [s * 3.45, sh[1] - 0.5, -0.45], [s * 3.6, sh[1] - 0.9, -0.2]], 0.04, { lab: L });
    N('musculocut', [cord0, off(sh, 0.1, 0.35), off([lerp(sh[0], el[0], 0.5), lerp(sh[1], el[1], 0.5), 0.1], 0.1, 0.4), off(el, 0.25, 0.3), off(wr, 0.3, 0.25)], 0.035, { lab: L, anchor: off([lerp(sh[0], el[0], 0.45), lerp(sh[1], el[1], 0.45), 0], 0.12, 0.42) });
    N('radial', [cord0, off(sh, 0, -0.25), off([lerp(sh[0], el[0], 0.35), lerp(sh[1], el[1], 0.35), 0], 0.15, -0.35), off([lerp(sh[0], el[0], 0.7), lerp(sh[1], el[1], 0.7), 0], 0.3, -0.05), off(el, 0.25, 0.15), off(wr, 0.25, -0.1), off(ha, 0.15, -0.1)], 0.05, { lab: L, anchor: off([lerp(sh[0], el[0], 0.4), lerp(sh[1], el[1], 0.4), 0], 0.2, -0.38) });
    N('median', [cord0, off(sh, -0.05, 0.25), off(el, -0.05, 0.25), off(wr, 0, 0.3), off(ha, 0, 0.25)], 0.05, { lab: L, anchor: off([lerp(el[0], wr[0], 0.4), lerp(el[1], wr[1], 0.4), 0.3], -0.02, 0.32) });
    N('ulnar', [cord0, off(sh, -0.25, 0.1), off(el, -0.32, -0.15), off(wr, -0.3, 0.15), off(ha, -0.3, 0.1)], 0.045, { lab: L, anchor: off(el, -0.35, -0.15) });
    /* intercostali T1–T11 e sottocostale T12 */
    for (let i = 1; i <= 12; i++) {
      const e = E('T' + i, s), yy = e[1];
      N('intercostal', [e, [s * 1.9, yy - 0.12, 0.25], [s * 2.55, yy - 0.35, 1.0], [s * 2.35, yy - 0.7, 1.95], [s * 1.4, yy - 1.0, 2.45], [s * 0.35, yy - 1.12, 2.55]], 0.03, { lab: L && i === 6, sub: 'T' + i, anchor: [s * 2.55, vb('T6').bot - 0.5, 1.2], r1: 0.018 });
    }
    /* plesso lombare L1–L4 */
    const lp = [s * 1.15, vb('L4').c, 0.65];
    for (const nm of ['L1', 'L2', 'L3', 'L4']) N('pl_lumb', [E(nm, s), [s * 1.2, lerp(E(nm, s)[1], lp[1], 0.5), 0.45], lp], 0.045, { c: 'plex', sub: nm, lab: L && nm === 'L2', anchor: [s * 1.3, vb('L3').c, 0.5] });
    N('pl_lumb', [E('L1', s), [s * 1.9, vb('L2').c, 1.0], [s * 1.6, vb('S').c, 1.85], [s * 0.6, vb('Co').c, 2.0]], 0.025, { c: 'plex', sub: 'ileoipogastrico e ilioinguinale', lab: false });
    const hip = [s * 1.65, vb('S').bot - 0.2, 0.6], knee = [s * 1.75, -14.2, 0.35], ank = [s * 1.75, -19.0, 0.1], toe = [s * 1.8, -19.7, 1.6];
    N('femoral', [lp, [s * 1.35, vb('S').top, 1.1], [s * 1.5, vb('S').bot + 0.1, 1.35], [s * 1.65, -11.0, 1.15], [s * 1.6, -13.4, 0.8], [s * 1.45, -16.5, 0.6], [s * 1.5, -18.8, 0.55]], 0.06, { lab: L, anchor: [s * 1.65, -10.8, 1.2] });
    N('obturator', [lp, [s * 0.9, vb('S').c, 0.55], [s * 1.05, vb('S').bot - 0.3, 0.9], [s * 1.25, -11.5, 0.6], [s * 1.35, -13.0, 0.3]], 0.04, { lab: L });
    /* plesso sacrale L4–S4 */
    const sp = [s * 1.05, vb('S').c - 0.2, -0.05];
    for (const nm of ['L4', 'L5', 'S1', 'S2', 'S3', 'S4']) N('pl_sacr', [E(nm, s), [lerp(E(nm, s)[0], sp[0], 0.5), lerp(E(nm, s)[1], sp[1], 0.6), 0.25], sp], 0.05, { c: 'plex', sub: nm, lab: L && nm === 'S1', anchor: [s * 1.05, vb('S').c, 0.2] });
    const pop = [s * 1.75, -13.6, -0.55];
    N('sciatic', [sp, [s * 1.35, vb('S').bot, -0.75], [s * 1.6, vb('Co').c - 0.7, -0.85], [s * 1.7, -11.0, -0.8], pop], 0.09, { lab: L, anchor: [s * 1.7, -11.2, -0.85] });
    N('tibial', [pop, [s * 1.72, -15.0, -0.62], [s * 1.68, -17.5, -0.5], [s * 1.5, -18.9, -0.15], [s * 1.62, -19.5, 0.7], [s * 1.75, -19.65, 1.5]], 0.06, { lab: L, anchor: [s * 1.7, -16.4, -0.6] });
    N('fibular', [pop, [s * 2.0, -14.2, -0.35], [s * 2.12, -14.9, 0.15], [s * 1.98, -15.6, 0.55], [s * 1.88, -18.4, 0.6], [s * 1.82, -19.3, 1.3], toe], 0.05, { lab: L, anchor: [s * 2.15, -14.9, 0.15] });
    N('pudendal', [[s * 0.95, vb('S').c - 0.6, -0.1], [s * 0.85, vb('S').bot - 0.2, -0.55], [s * 0.6, vb('Co').c - 0.3, -0.25], [s * 0.25, vb('Co').bot - 0.55, 0.35]], 0.035, { lab: L });
    /* catena simpatica */
    const chain = [], gang = [];
    for (const v of VL) { if (v.nm === 'C1') continue; const gx = s * (v.nm === 'S' || v.nm === 'Co' ? 0.32 : 0.58), gz = v.nm === 'S' ? 1.05 : v.nm === 'Co' ? 0.55 : 0.95; chain.push([gx, v.c, gz]); if (['C2', 'C6', 'C7'].includes(v.nm) || v.nm[0] === 'T' || v.nm[0] === 'L' || v.nm === 'S') gang.push(ell([gx, v.c, gz], [0.07, v.nm === 'C2' ? 0.3 : 0.09, 0.06], null, 10, 8)); }
    addMesh('symchain', merge([tube(chain, 0.025, 0.02, 6, 200), ...gang]), C('symchain', 0), { nat: C('symchain', 1), pri: 3, lab: L, anchor: [s * 0.58, vb('T4').c, 0.95] });
  }
  /* sagoma del corpo, solo riferimento */
  const bodyG = [];
  const torso = new T.LatheGeometry([[0.01, 7.3], [0.55, 7.2], [0.7, 6.4], [1.5, 5.6], [2.9, 5.0], [3.0, 3.6], [2.7, 0.5], [2.4, -2.5], [2.6, -5.5], [2.75, -7.5], [2.3, -9.3], [0.01, -9.8]].map(q => new T.Vector2(q[0], q[1])), 40);
  torso.scale(1, 1, 0.68); torso.translate(0, 0, 0.75); bodyG.push(torso);
  for (const s of [-1, 1]) {
    bodyG.push(tube([[s * 3.2, 4.1, 0.1], [s * 3.6, 0.5, 0.05], [s * 3.75, -2.5, 0.1], [s * 3.85, -5.2, 0.3], [s * 3.9, -6.8, 0.4]], 0.62, 0.32, 18, 80));
    bodyG.push(tube([[s * 1.5, -8.6, 0.4], [s * 1.7, -12.0, 0.35], [s * 1.75, -15.5, 0.15], [s * 1.75, -18.9, 0.05]], 1.05, 0.45, 18, 80));
    bodyG.push(ell([s * 1.78, -19.4, 0.75], [0.42, 0.28, 1.05]));
  }
  bodyG.push(ell([0, 8.6, 0.45], [1.2, 1.45, 1.25]));
  const bm = addMesh('body', merge(bodyG), C('body', 0), { nat: C('body', 1), op: 0.06, lab: false, kind: 'shell', glassOp: 0.06 });
  V.st.get('body').noPick = true; V.st.get('body').fixedOp = true; bm.renderOrder = 20;

  const lv = r => { const out = []; for (const s of segs) if (s.nm.replace(/\d+/, '') === r) out.push({ k: 'sn_' + s.nm }); return out; };
  V.tree = [
    { n: 'Midollo spinale', id: 'ms', kids: [{ k: 'cord' }, { k: 'cervenl' }, { k: 'lumbenl' }, { k: 'conus' }, { k: 'filum' }] },
    { n: 'Nervi spinali (31 paia)', id: 'ns', kids: [
      { n: 'Cervicali C1–C8', id: 'nsc', col: SC.nC[0], kids: lv('C') }, { n: 'Toracici T1–T12', id: 'nst', col: SC.nT[0], kids: lv('T') },
      { n: 'Lombari L1–L5', id: 'nsl', col: SC.nL[0], kids: lv('L') }, { n: 'Sacrali S1–S5', id: 'nss', col: SC.nS[0], kids: lv('S') }, { n: 'Coccigeo', id: 'nsco', col: SC.nCo[0], kids: lv('Co') },
      { k: 'droot' }, { k: 'cauda' }] },
    { n: 'Plessi e nervi periferici', id: 'pp', kids: [
      { k: 'pl_cerv', kids: [{ k: 'phrenic' }] },
      { k: 'pl_brach', kids: [{ k: 'musculocut' }, { k: 'axillary' }, { k: 'radial' }, { k: 'median' }, { k: 'ulnar' }] },
      { k: 'intercostal' },
      { k: 'pl_lumb', kids: [{ k: 'femoral' }, { k: 'obturator' }] },
      { k: 'pl_sacr', kids: [{ k: 'sciatic' }, { k: 'tibial' }, { k: 'fibular' }, { k: 'pudendal' }] }] },
    { k: 'symchain' },
    { n: 'Riferimenti', id: 'rif', kids: [{ k: 'vertebra' }, { k: 'body' }] }
  ];
}

/* ================================================================
   GESTIONE SCENE
   ================================================================ */
function clear() {
  for (const s of V.st.values()) for (const m of s.meshes) { root.remove(m); m.geometry && m.geometry.dispose(); if (m.material) m.material.dispose(); }
  V.st.clear(); V.sel = null; V.hover = null; V.tree = []; V.cortexColor = null; V.clip = 'none'; V.tick = null; openNodes.clear();
}
const BUILD = { brain: buildBrain, spine: buildSpine };
let curId = null;
function setScene(id) {
  if (curId === id) return;
  clear(); curId = id;
  const b = BUILD[id] || (/^conn(:|$)/.test(id) && window.ATLAS3D_CONN ? window.ATLAS3D_CONN.build : null) || (window.ATLAS3D_CELLS && window.ATLAS3D_CELLS.builder(id));
  if (!b) return;
  try { b({ T, V, V3, P, tube, ell, merge, displace, noise3, rng, lerp, addMesh, reg, mkMat, buildBrain, scene: id }); }
  catch (e) { console.warn(e); clear(); curId = null; tipMsg('Questo modello non si è caricato: prova un altro tipo o ricarica la pagina.'); return; }
  Object.assign(sph, V.cur.home, { vyaw: 0, vpitch: 0 }); anim = null;
  V.mode = V.cur.modes ? (V.mode === 'deep' ? 'glass' : V.mode) : 'glass';
  syncUi(); applyVis(); paint(); applyClip(); renderTree();
  if (onScene) onScene(curId, V.cur.mainKey);
}
function syncUi() {
  ui.views.innerHTML = V.cur.views.map((v, i) => `<button type="button" class="chip" data-v="${i}">${H(v[0])}</button>`).join('') + '<button type="button" class="chip" data-v="home" title="Torna alla vista iniziale">↺</button><button type="button" class="chip" id="a3Spin" aria-pressed="false" title="Rotazione automatica">⟳ Ruota</button>' + (V.tick ? `<button type="button" class="chip" id="a3Pulse" aria-pressed="${V.pulse}" title="Impulsi lungo le vie">◉ Impulsi</button>` : '') + (V.cur.mol ? `<button type="button" class="chip" id="a3Mol" aria-pressed="${!!V.molOn}" title="Mostra recettori, canali e neurotrasmettitori accanto ai nomi">🧪 Molecole</button>` : '');
  ui.modes.hidden = !V.cur.modes;
  ui.modes.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === V.mode)));
  ui.cols.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === V.colors)));
  ui.clip.value = 'none'; ui.clipPos.disabled = true;
  ui.op.value = String(V.op);
  ui.opw.hidden = !V.cur.modes;
}
function buildUi() {
  host.innerHTML = `
  <div class="a3tree" id="a3Tree" aria-label="Albero delle strutture"></div>
  <div class="a3main">
    <div class="a3bar a3top"><div class="a3views" id="a3Views"></div></div>
    <div class="a3stage"><div class="a3lab" aria-hidden="true"></div><div class="a3tip" hidden></div><div class="a3load" id="a3Load">Carico il modello 3D…</div>
      <div class="a3hint">Trascina per ruotare · rotella o pizzico per lo zoom · tasto destro o Maiusc per spostare · doppio clic per avvicinarti</div></div>
    <div class="a3bar a3bot">
      <div class="seg" id="a3Modes" role="group" aria-label="Corteccia"><button type="button" data-m="surface">Superficie</button><button type="button" data-m="glass">Vetro</button><button type="button" data-m="deep">Solo profonde</button></div>
      <label class="a3op" id="a3OpW">Trasparenza <input type="range" id="a3Op" min="0.04" max="0.6" step="0.02" value="0.16"></label>
      <div class="seg" id="a3Cols" role="group" aria-label="Colori"><button type="button" data-c="atl">Colori atlante</button><button type="button" data-c="nat">Naturali</button></div>
      <label class="a3clip">Taglio <select id="a3Clip"><option value="none">Nessuno</option><option value="sag">Sagittale</option><option value="cor">Coronale</option><option value="hor">Orizzontale</option></select>
        <input type="range" id="a3ClipPos" min="-1" max="1" step="0.01" value="0" disabled aria-label="Posizione del taglio"></label>
      <button type="button" class="chip" id="a3All">Mostra tutto</button><button type="button" class="chip" id="a3Only">Solo la selezionata</button><button type="button" class="chip" id="a3Max" aria-pressed="false">Espandi</button>
    </div>
  </div>`;
  ui = { tree: $('a3Tree'), views: $('a3Views'), modes: $('a3Modes'), cols: $('a3Cols'), clip: $('a3Clip'), clipPos: $('a3ClipPos'), op: $('a3Op'), opw: $('a3OpW') };
  wireTree();
  ui.views.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'a3Spin') { V.spin = !V.spin; b.setAttribute('aria-pressed', String(V.spin)); kick(); return; }
    if (b.id === 'a3Mol') { V.molOn = !V.molOn; b.setAttribute('aria-pressed', String(V.molOn)); labels(true); return; }
    if (b.id === 'a3Pulse') { V.pulse = !V.pulse; b.setAttribute('aria-pressed', String(V.pulse)); kick(); return; }
    if (b.dataset.v === 'home') { goView(Object.assign({}, V.cur.home)); return; }
    const v = V.cur.views[+b.dataset.v][1]; goView(Object.assign({ dist: V.cur.home.dist, tx: V.cur.home.tx, ty: V.cur.home.ty, tz: V.cur.home.tz }, v));
  });
  ui.modes.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; V.mode = b.dataset.m; syncModes(); applyVis(); paint(); renderTree(); });
  ui.cols.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; V.colors = b.dataset.c; ui.cols.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); if (V.cortexColor) V.cortexColor(); paint(); renderTree(); });
  ui.op.addEventListener('input', () => { V.op = +ui.op.value; if (V.mode === 'surface') { V.mode = 'glass'; syncModes(); applyVis(); } paint(); });
  ui.clip.addEventListener('change', () => { V.clip = ui.clip.value; ui.clipPos.disabled = V.clip === 'none'; applyClip(); labels(true); });
  ui.clipPos.addEventListener('input', () => { V.clipPos = +ui.clipPos.value; applyClip(); });
  $('a3All').onclick = () => { for (const s of V.st.values()) s.vis = true; applyVis(); renderTree(); };
  $('a3Only').onclick = () => { if (!V.sel) { tipMsg('Prima scegli una struttura.'); return; } const g = (V.cur.groups && V.cur.groups[V.sel]) || []; for (const s of V.st.values()) s.vis = s.key === V.sel || s.key === 'body' || g.includes(s.key) || (!!s.ctx && s.vis); applyVis(); renderTree(); if (g.length) focusKeys(g); else focus(V.sel); };
  $('a3Max').onclick = () => { const on = !host.classList.contains('max'); host.classList.toggle('max', on); document.documentElement.classList.toggle('a3-max', on); $('a3Max').setAttribute('aria-pressed', String(on)); $('a3Max').textContent = on ? 'Riduci' : 'Espandi'; setTimeout(resize, 30); };
}
function syncModes() { ui.modes.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === V.mode))); }
function tipMsg(t) { const m = $('aMsg'); if (m) m.textContent = t; }

/* ---------------- API per atlas.js ---------------- */
let ready = null;
window.ATLAS3D = {
  async show(el, id) {
    V.on = true;
    if (!ready) {
      host = el; buildUi();
      ready = loadThree().then(() => { init3(host); $('a3Load').hidden = true; }).catch(e => { $('a3Load').textContent = /WebGL/i.test(String(e && e.message)) ? 'Questo dispositivo non riesce ad attivare la grafica 3D (WebGL). Le tavole 2D funzionano comunque.' : 'Non riesco a caricare il motore 3D (serve la connessione la prima volta). Le tavole 2D funzionano comunque.'; ready = null; throw e; });
    }
    await ready;
    setScene(id); resize(); kick();
  },
  hide() { V.on = false; V.spin = false; if (raf) cancelAnimationFrame(raf); raf = 0; if (host) { host.classList.remove('max'); document.documentElement.classList.remove('a3-max'); } },
  has: k => V.st.has(k),
  ids: () => [...V.st.keys()].filter(k => { const s = V.st.get(k); return s.vis && !s.noPick && window.ATLAS.S[k] && k !== 'vertebra'; }),
  select(k, doFocus) { if (!V.st.has(k)) return; V.sel = k; const s = V.st.get(k); if (!s.vis) { s.vis = true; applyVis(); } paint(); renderTree(); if (doFocus) { const g = V.cur.groups && V.cur.groups[k]; if (g) { g.forEach(x => { V.st.get(x).vis = true; }); applyVis(); renderTree(); focusKeys(g); } else focus(k); } labels(true); },
  flash(k, ok) { V.flash = { k, ok }; paint(); setTimeout(() => { V.flash = null; paint(); }, 900); },
  labels(on) { V.labels = on; labels(true); },
  onPick(f) { onPick = f; },
  onScene(f) { onScene = f; },
  scene: () => curId
};
})();
