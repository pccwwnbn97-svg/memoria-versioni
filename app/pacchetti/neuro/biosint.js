/* Vie biosintetiche stile poster: tessere nella pagina Molecole + pannello poster */
(function () {
const B = window.BIOS; if (!B) return;
const H = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = id => document.getElementById(id);
const TY = { aa: ['#d3f9d8', '#2b8a3e', 'Aminoacido'], nt: ['#ffe8cc', '#e8590c', 'Neurotrasmettitore / prodotto attivo'], met: ['#ffffff', '#868e96', 'Intermedio'], lip: ['#fff3bf', '#d9a400', 'Lipide'], cof: ['#e5dbff', '#7048e8', 'Cofattore'], prot: ['#d0ebff', '#1c7ed6', 'Proteina / recettore'], end: ['#f1f3f5', '#adb5bd', 'Prodotto di degradazione'], tox: ['#ffe3e3', '#e03131', 'Prodotto tossico'], via: ['#ffdeeb', '#d6336c', 'Altra via (tocca per aprirla)'] };
const CW = 214, RH = 104, NW = 158, NH = 44, PAD = 30;

function parse(vv) {
  const nodes = vv.nodi.map(s => { const [id, c, r, nome, tipo, link] = s.split('|'); return { id, c: +c, r: +r, nome, tipo: TY[tipo] ? tipo : 'met', link: link || '' }; });
  const minC = Math.min(...nodes.map(n => n.c)), minR = Math.min(...nodes.map(n => n.r));
  nodes.forEach(n => { n.x = PAD + (n.c - minC) * CW + CW / 2; n.y = PAD + (n.r - minR) * RH + RH / 2 - 10; });
  const by = Object.fromEntries(nodes.map(n => [n.id, n]));
  const W = Math.max(...nodes.map(n => n.x)) + CW / 2 + PAD + 90, Hh = Math.max(...nodes.map(n => n.y)) + RH / 2 + PAD;
  const steps = vv.passi.map((p, i) => ({ i, da: p[0], a: p[1], enz: p[2] || '', gene: p[3] || '', cof: p[4] || '', nota: p[5] || '', farm: p[6] || '', flag: p[7] || '' }));
  return { nodes, by, steps, W, H: Hh };
}
function wrap(t, n, max) { const w = String(t).split(' '); const L = ['']; for (const x of w) { if ((L[L.length - 1] + ' ' + x).trim().length > n && L[L.length - 1]) L.push(x); else L[L.length - 1] = (L[L.length - 1] + ' ' + x).trim(); } return L.slice(0, max || 4); }
function clip(a, b) { const dx = b.x - a.x, dy = b.y - a.y; const hw = NW / 2 + 5, hh = NH / 2 + 5; const t = Math.min(dx ? hw / Math.abs(dx) : 1e9, dy ? hh / Math.abs(dy) : 1e9); return [a.x + dx * t, a.y + dy * t]; }

function svg(vv, uid) {
  const L = parse(vv), pair = new Set(L.steps.map(s => s.da + '>' + s.a));
  let edges = '', labels = '';
  const segs = [], todo = [];
  for (const s of L.steps) {
    const A = L.by[s.da], Bn = L.by[s.a]; if (!A || !Bn) continue;
    let [x1, y1] = clip(A, Bn), [x2, y2] = clip(Bn, A);
    const len = Math.hypot(x2 - x1, y2 - y1) || 1, nx = (y2 - y1) / len, ny = -(x2 - x1) / len;
    if (pair.has(s.a + '>' + s.da)) { x1 += nx * 7; y1 += ny * 7; x2 += nx * 7; y2 += ny * 7; }
    const lg = s.flag === 'lega', sp = s.flag === 'spont';
    edges += `<line class="bpe${lg ? ' lg' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" ${lg ? 'stroke-dasharray="5 4"' : sp ? 'stroke-dasharray="2 4"' : ''} marker-end="url(#bpa-${uid}${lg ? 'l' : ''})" ${s.flag === 'rev' ? `marker-start="url(#bpa-${uid}r)"` : ''}/>`;
    segs.push([x1, y1, x2, y2]);
    if (s.enz || s.cof || s.farm) todo.push({ s, x1, y1, x2, y2, nx, ny, len });
  }
  /* posizionamento delle etichette: prova piu' posizioni e versioni piu' corte, sceglie quella con meno sovrapposizioni */
  const boxes = L.nodes.map(n => ({ x: n.x - NW / 2 - 3, y: n.y - NH / 2 - 3, w: NW + 6, h: NH + 6 }));
  const placed = [];
  const ovl = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const segHit = (bx, sg) => { let k = 0; for (let t = 0.05; t < 0.96; t += 0.05) { const x = sg[0] + (sg[2] - sg[0]) * t, y = sg[1] + (sg[3] - sg[1]) * t; if (x > bx.x && x < bx.x + bx.w && y > bx.y && y < bx.y + bx.h) k++; } return k; };
  const CH = { bpz: 6.4, bpc: 5.5, bpf: 5.7 };
  todo.sort((a, b) => a.len - b.len);
  for (const T of todo) {
    const s = T.s, variants = [];
    const mk = (n, withCof, withFarm) => { const out = []; const wl = (c, t) => wrap(t, n).forEach(x => out.push([c, x])); if (s.enz) wl('bpz', s.enz); if (withCof && s.cof) wl('bpc', s.cof); if (withFarm && s.farm) wl('bpf', '⊣ ' + s.farm); return out; };
    variants.push([mk(26, 1, 1), 0], [mk(18, 1, 1), 8], [mk(18, 0, 1), 40], [mk(16, 0, 0), 90]);
    if (s.gene && s.enz) variants.push([[['bpz', s.gene]], 160]);
    let best = null;
    for (const [lines, cost0] of variants) {
      if (!lines.length) continue;
      const w = Math.max(...lines.map(([c, t]) => t.length * CH[c])) + 6, h = lines.length * 13 + 4;
      for (const t of [0.5, 0.38, 0.62, 0.28, 0.72]) for (const sd of [1, -1]) {
        const px = T.x1 + (T.x2 - T.x1) * t + T.nx * sd * 8, py = T.y1 + (T.y2 - T.y1) * t + T.ny * sd * 8;
        const cx = px + T.nx * sd * (w / 2 * Math.abs(T.nx) + h / 2 * Math.abs(T.ny)), cy = py + T.ny * sd * (w / 2 * Math.abs(T.nx) + h / 2 * Math.abs(T.ny));
        const bx = { x: cx - w / 2, y: cy - h / 2, w, h };
        let pen = cost0 + Math.abs(t - 0.5) * 30 + (sd < 0 ? 3 : 0);
        for (const b of boxes) pen += ovl(bx, b) * 2;
        for (const b of placed) pen += ovl(bx, b) * 2;
        for (const sg of segs) pen += segHit(bx, sg) * 25;
        if (bx.x < 2) pen += (2 - bx.x) * 20; if (bx.y < 2) pen += (2 - bx.y) * 20; if (bx.x + w > L.W - 2) pen += (bx.x + w - L.W + 2) * 20; if (bx.y + h > L.H - 2) pen += (bx.y + h - L.H + 2) * 20;
        if (!best || pen < best.pen) best = { pen, bx, lines, cx };
      }
      if (best && best.pen < cost0 + 20) break;
    }
    placed.push(best.bx);
    labels += `<g class="bpl" data-st="${s.i}" tabindex="0" role="button" aria-label="${H(s.enz || 'tappa')}">` + best.lines.map(([c, t], k) => `<text class="${c}" x="${best.cx.toFixed(1)}" y="${(best.bx.y + 12 + k * 13).toFixed(1)}" text-anchor="middle">${H(t)}</text>`).join('') + '</g>';
  }
  const nodes = L.nodes.map(n => { const [f, s] = TY[n.tipo]; const ln = wrap(n.nome, 21, 3); return `<g class="bpn${n.link ? ' lk' : ''}" data-n="${H(n.id)}" tabindex="0" role="button" aria-label="${H(n.nome)}"><rect x="${n.x - NW / 2}" y="${n.y - NH / 2}" width="${NW}" height="${NH}" rx="${n.tipo === 'prot' ? 6 : 12}" fill="${f}" stroke="${s}" stroke-width="${n.link ? 2.2 : 1.5}" ${n.tipo === 'end' ? 'stroke-dasharray="4 3"' : ''}/>` + ln.map((t, k) => `<text x="${n.x}" y="${(n.y + 4 + (k - (ln.length - 1) / 2) * 13.5).toFixed(1)}" text-anchor="middle">${H(t)}</text>`).join('') + (n.link ? `<text class="bpk" x="${n.x + NW / 2 - 8}" y="${n.y - NH / 2 + 11}" text-anchor="end">↗</text>` : '') + '</g>'; }).join('');
  const mk = (id, col, rev) => `<marker id="${id}" viewBox="0 0 10 10" refX="${rev ? 1 : 9}" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${col}"/></marker>`;
  return `<svg class="bpsvg" viewBox="0 0 ${L.W} ${L.H}" width="${L.W}" style="max-width:100%;min-width:${Math.min(L.W, 560)}px" role="img" aria-label="${H(vv.titolo)}"><defs>${mk('bpa-' + uid, '#495057')}${mk('bpa-' + uid + 'r', '#495057', 1)}${mk('bpa-' + uid + 'l', '#adb5bd')}<pattern id="bpg-${uid}" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#e9ecef" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="#fdfcf8"/><rect width="100%" height="100%" fill="url(#bpg-${uid})" opacity=".7"/>${edges}${nodes}${labels}</svg>`;
}

const PRE = () => window.MECP && window.MECP.P;
function panel(vv) {
  const L = parse(vv);
  const corsi = vv.corsi.map(c => `<span class="bpcs">${H(B.CORSI[c] || c)}</span>`).join('');
  const mec = vv.mec && PRE() && PRE()[vv.mec] ? `<button type="button" class="btn" data-bmec="${H(vv.mec)}">▶ Schema animato in Meccanismi</button>` : '';
  const rows = L.steps.filter(s => s.enz || s.nota || s.farm).map(s => `<li><b>${H((L.by[s.da] || {}).nome)} → ${H((L.by[s.a] || {}).nome)}</b>${s.enz ? ` · <span class="bpz2">${H(s.enz)}</span>` : ''}${s.gene ? ` <button type="button" class="bpgene" data-gene="${H(s.gene)}" title="Cerca il bersaglio in ChEMBL">${H(s.gene)}</button>` : ''}${s.cof ? `<br><span class="mut">Cofattori: ${H(s.cof)}</span>` : ''}${s.nota ? `<br>${H(s.nota)}` : ''}${s.farm ? `<br><span class="bpf2">⊣ ${H(s.farm)}</span>` : ''}</li>`).join('');
  return `<article class="bpan" id="bp-${H(vv.id)}"><div class="bphd"><div><h3>${H(vv.titolo)}</h3><div class="bpcrs">${corsi}</div></div><div class="row">${mec}</div></div>
    <p>${H(vv.sintesi)}</p>${vv.luogo ? `<p class="small mut">📍 ${H(vv.luogo)}</p>` : ''}
    <div class="bpw">${svg(vv, vv.id)}</div>
    <details class="bpdet"><summary>Tappe, enzimi, cofattori e farmaci (${L.steps.filter(s => s.enz).length})</summary><ol>${rows}</ol></details></article>`;
}

let ov = null;
function legend() { return `<div class="bpleg">${Object.entries(TY).map(([, [f, s, t]]) => `<span><i style="background:${f};border-color:${s}"></i>${t}</span>`).join('')}<span><b class="bpz">enzima</b></span><span><b class="bpc">cofattori</b></span><span><b class="bpf">⊣ farmaci</b></span></div>`; }
function open(cat, focus) {
  if (!ov) {
    ov = document.createElement('div'); ov.className = 'cnov bpov'; ov.hidden = true;
    ov.innerHTML = '<div class="cnbox bpbox" role="dialog" aria-modal="true" aria-labelledby="bpT"><div class="cnhd bptop"><div><h2 id="bpT"></h2><p class="mut small" id="bpS"></p></div><button type="button" class="btn" data-bx aria-label="Chiudi">✕</button></div><div class="bpcats" id="bpCats"></div><div class="bpchips" id="bpChips"></div><div id="bpLeg"></div><div id="bpBody"></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', onClick);
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') close(); if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.bpn,.bpl')) { e.preventDefault(); e.target.closest('.bpn,.bpl').dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
  }
  const list = B.V.filter(x => x.cat === cat);
  $('bpT').textContent = B.C[cat][0]; $('bpS').textContent = B.C[cat][1] + ' · ' + list.length + (list.length === 1 ? ' via' : ' vie');
  $('bpCats').innerHTML = Object.keys(B.C).map(k => `<button type="button" class="pill${k === cat ? ' on' : ''}" data-bcat="${k}">${H(B.C[k][0])}</button>`).join('');
  $('bpChips').innerHTML = list.length > 1 ? list.map(x => `<a href="#bp-${x.id}" data-bjump="${x.id}">${H(x.titolo.split(':')[0])}</a>`).join('') : '';
  $('bpLeg').innerHTML = legend();
  $('bpBody').innerHTML = list.map(panel).join('');
  if (ov.hidden) { ov.hidden = false; ov._ret = document.activeElement; window.addEventListener('hashchange', close, { once: true }); }
  const box = ov.querySelector('.bpbox');
  requestAnimationFrame(() => { const t = focus && $('bp-' + focus); if (t) { t.scrollIntoView({ block: 'start' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1600); } else ov.scrollTop = 0; box.querySelector('[data-bx]').focus({ preventScroll: true }); });
}
function close() { if (!ov || ov.hidden) return; ov.hidden = true; if (ov._ret && ov._ret.focus) ov._ret.focus(); }
function openVia(id) { const vv = B.byId[id]; if (vv) open(vv.cat, id); }
function onClick(e) {
  if (e.target === ov || e.target.closest('[data-bx]')) return close();
  const c = e.target.closest('[data-bcat]'); if (c) return open(c.dataset.bcat);
  const j = e.target.closest('[data-bjump]'); if (j) { e.preventDefault(); const t = $('bp-' + j.dataset.bjump); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  const m = e.target.closest('[data-bmec]'); if (m) { close(); return window.LAB && window.LAB.openMecPreset(m.dataset.bmec); }
  const g = e.target.closest('[data-gene]'); if (g) { close(); return window.LAB && window.LAB.openMol(g.dataset.gene, 'tgt'); }
  const n = e.target.closest('.bpn');
  if (n) {
    const art = n.closest('.bpan'), vv = B.byId[art.id.slice(3)], node = parse(vv).by[n.dataset.n];
    if (node.link && B.byId[node.link]) return openVia(node.link);
    close(); return window.LAB && window.LAB.openMol(node.nome.replace(/\(.*?\)/g, '').split(/[+→,/]/)[0].trim(), node.tipo === 'prot' ? 'tgt' : 'mol');
  }
  const l = e.target.closest('.bpl');
  if (l) { const art = l.closest('.bpan'), det = art.querySelector('.bpdet'); det.open = true; const li = det.querySelectorAll('li'); const vv = B.byId[art.id.slice(3)], st = parse(vv).steps, k = st.filter(s => s.enz || s.nota || s.farm).findIndex(s => s.i === +l.dataset.st); if (li[k]) { li[k].scrollIntoView({ behavior: 'smooth', block: 'center' }); li[k].classList.add('flash'); setTimeout(() => li[k].classList.remove('flash'), 1600); } }
}

/* ---------- tessere nella pagina Molecole ---------- */
function mount() {
  const host = document.querySelector('#v-molecole header'); if (!host || $('bsx')) return;
  const sec = document.createElement('section'); sec.className = 'band soft'; sec.id = 'bsx';
  const ICO = { mappa: '🗺️', nt: '⚡', en: '🔋', lip: '🫧', msg: '📡', red: '🛡️', pat: '🧩' };
  sec.innerHTML = `<div class="wrap"><div class="hrow"><h2>Vie biosintetiche e metaboliche</h2><span class="small mut">${B.V.length} vie, come nei poster di biochimica · dai programmi dei corsi</span></div>
    <div class="bstiles">${Object.keys(B.C).map(k => { const l = B.V.filter(x => x.cat === k); return `<button type="button" class="bstile" data-bcat="${k}"><span class="bsico" aria-hidden="true">${ICO[k] || '•'}</span><b>${H(B.C[k][0])}</b><small>${H(l.map(x => x.titolo.split(':')[0]).join(' · '))}</small></button>`; }).join('')}</div>
    <div class="bsfind"><input id="bsQ" placeholder="Cerca una molecola o un enzima in tutte le vie (es. GABA, COMT, NADPH)" aria-label="Cerca nelle vie"><div id="bsR" class="bsres"></div></div></div>`;
  host.after(sec);
  sec.addEventListener('click', e => { const t = e.target.closest('[data-bcat]'); if (t) open(t.dataset.bcat); const r = e.target.closest('[data-bvia]'); if (r) openVia(r.dataset.bvia); });
  const idx = B.V.map(vv => ({ id: vv.id, t: vv.titolo, s: (vv.titolo + ' ' + vv.nodi.map(n => n.split('|')[3]).join(' ') + ' ' + vv.passi.map(p => p.slice(2, 7).join(' ')).join(' ')).toLowerCase() }));
  $('bsQ').addEventListener('input', () => { const q = $('bsQ').value.trim().toLowerCase(); $('bsR').innerHTML = q.length < 2 ? '' : (idx.filter(x => x.s.includes(q)).map(x => `<button type="button" class="pill" data-bvia="${x.id}">${H(x.t)}</button>`).join('') || '<span class="mut small">Nessuna via contiene questo nome.</span>'); });
}
window.BIOSV = { open, openVia, svg, mount };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
