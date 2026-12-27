/* Schemi molecolari animati: compartimenti cellulari, molecole disegnate per tipo,
   frecce di attivazione/inibizione, racconto passo per passo, esperimento di blocco, quiz.
   Usato da Meccanismi e dall'opzione «Molecole» del connettoma. */
(function () {
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NS = 'http://www.w3.org/2000/svg';

/* tipi di nodo: colore, etichetta per la legenda */
const NT = {
  stimolo: ['#f5b700', 'Stimolo'], ligando: ['#e8590c', 'Ligando / trasmettitore'], ione: ['#0b7285', 'Ione'],
  recettore: ['#5f3dc4', 'Recettore'], canale: ['#1971c2', 'Canale ionico'], trasportatore: ['#1864ab', 'Trasportatore / pompa'],
  proteinaG: ['#c2255c', 'Proteina G'], enzima: ['#2b8a3e', 'Enzima'], chinasi: ['#5c940d', 'Chinasi'],
  messaggero: ['#d9480f', 'Secondo messaggero'], fattore: ['#862e9c', 'Fattore di trascrizione'], gene: ['#495057', 'Gene / mRNA'],
  vescicola: ['#e67700', 'Vescicola'], struttura: ['#868e96', 'Struttura / organello'], esito: ['#212529', 'Effetto finale'], farmaco: ['#c92a2a', 'Farmaco / tossina'], proteina: ['#364fc7', 'Proteina']
};
const ET = {
  attiva: ['#2f9e44', 'attiva'], inibisce: ['#e03131', 'inibisce'], produce: ['#d9480f', 'produce'], trasloca: ['#7048e8', 'si sposta'],
  lega: ['#495057', 'si lega'], fosforila: ['#5c940d', 'fosforila'], rilascia: ['#e67700', 'rilascia'], flusso: ['#0b7285', 'flusso di ioni']
};
const ACT = new Set(['attiva', 'produce', 'trasloca', 'lega', 'fosforila', 'rilascia', 'flusso']);
/* compartimenti: sfondo e decorazione */
const CT = {
  extra: ['#e7f5ff', 'Spazio extracellulare'], sinapsi: ['#fff4e6', 'Fessura sinaptica'], membrana: ['#f3d9fa', 'Membrana'],
  citoplasma: ['#f8f9fa', 'Citoplasma'], disco: ['#fff0f6', 'Disco del segmento esterno'], nucleo: ['#f3f0ff', 'Nucleo'],
  mito: ['#fff5f5', 'Mitocondrio'], er: ['#ebfbee', 'Reticolo endoplasmatico'], vescicola: ['#fff9db', 'Vescicole'], endolinfa: ['#e3fafc', 'Endolinfa'], muco: ['#f4fce3', 'Muco']
};

function layout(D) {
  const comps = (D.compartimenti || []).length ? D.compartimenti : [{ id: 'c', nome: 'Cellula', tipo: 'citoplasma' }];
  const cIdx = new Map(comps.map((c, i) => [c.id, i]));
  const nodes = (D.nodi || []).filter(n => n && n.id).map(n => ({ ...n, ci: cIdx.has(n.comp) ? cIdx.get(n.comp) : comps.length - 1 }));
  const byId = new Map(nodes.map(n => [n.id, n]));
  const edges = (D.archi || []).filter(e => e && byId.has(e.da) && byId.has(e.a)).map((e, i) => ({ ...e, i }));
  /* colonna: primo passo in cui compare il nodo, poi rango nel grafo per gli altri */
  const first = new Map();
  (D.passi || []).forEach((p, si) => (p.nodi || []).forEach(id => { if (byId.has(id) && !first.has(id)) first.set(id, si); }));
  /* colonna = cammino più lungo lungo le frecce in avanti (le frecce di ritorno, verso passi precedenti, non contano) */
  const fs = id => first.has(id) ? first.get(id) : 99;
  const rank = new Map(nodes.map(n => [n.id, 0]));
  const fwd = edges.filter(e => fs(e.da) <= fs(e.a) && e.da !== e.a);
  for (let it = 0; it < nodes.length; it++) { let ch = false; for (const e of fwd) { const r = rank.get(e.da) + 1; if (r > rank.get(e.a) && r < nodes.length) { rank.set(e.a, r); ch = true; } } if (!ch) break; }
  /* compatta le colonne vuote */
  const used = [...new Set(nodes.map(n => rank.get(n.id)))].sort((a, b) => a - b), remap = new Map(used.map((r, i) => [r, i]));
  nodes.forEach(n => { n.col = remap.get(rank.get(n.id)); });
  const colW = 150, nw = 126, nh = 46, rowH = 74, left = 22, top = 8;
  const bands = comps.map((c, i) => {
    const ns = nodes.filter(n => n.ci === i), slots = new Map();
    ns.forEach(n => { const k = n.col; const r = slots.get(k) || 0; n.row = r; slots.set(k, r + 1); });
    const rows = Math.max(1, ...[...slots.values()]);
    const memb = c.tipo === 'membrana';
    return { c, rows, memb, h: memb ? Math.max(92, rows * 84) : 34 + rows * rowH };
  });
  let y = top; bands.forEach(b => { b.y = y; y += b.h; });
  const ncol = Math.max(1, ...nodes.map(n => n.col + 1));
  const W = left * 2 + ncol * colW, Hh = y + 10;
  nodes.forEach(n => {
    const b = bands[n.ci];
    n.w = nw; n.h = b.memb && /recettore|canale|trasportatore/.test(n.tipo) ? Math.min(b.h - 12, 78) : nh;
    n.x = left + n.col * colW + (colW - nw) / 2 + nw / 2;
    n.y = b.memb ? b.y + b.h / 2 + (n.row - (b.rows - 1) / 2) * 84 : b.y + 30 + n.row * rowH + nh / 2;
  });
  return { comps, bands, nodes, edges, byId, W, H: Hh };
}

function glyph(n) {
  const t = NT[n.tipo] ? n.tipo : 'proteina', [col] = NT[t], x = n.x, y = n.y, w = n.w, h = n.h, x0 = x - w / 2, y0 = y - h / 2;
  const lab = `<text class="ml" x="${x}" y="${t === 'ione' || t === 'stimolo' || t === 'messaggero' ? y + 4 : y + 4}" text-anchor="middle">${H(n.nome)}</text>`;
  let g = '';
  switch (t) {
    case 'stimolo': { const r = 22, pts = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? r * 0.55 : r; pts.push((x + Math.cos(a) * rr).toFixed(1) + ',' + (y - 4 + Math.sin(a) * rr).toFixed(1)); } g = `<polygon points="${pts.join(' ')}" fill="${col}" opacity=".9"/><text class="ml" x="${x}" y="${y + 34}" text-anchor="middle">${H(n.nome)}</text>`; return g; }
    case 'ione': return `<circle cx="${x}" cy="${y}" r="20" fill="${col}"/><text class="ml inv" x="${x}" y="${y + 4}" text-anchor="middle">${H(n.nome)}</text>`;
    case 'ligando': return `<circle cx="${x - 12}" cy="${y - 6}" r="7" fill="${col}"/><circle cx="${x + 2}" cy="${y - 10}" r="6" fill="${col}" opacity=".8"/><circle cx="${x + 12}" cy="${y - 3}" r="7" fill="${col}"/><text class="ml" x="${x}" y="${y + 22}" text-anchor="middle">${H(n.nome)}</text>`;
    case 'messaggero': { const r = 21, pts = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; pts.push((x + Math.cos(a) * r * 1.6).toFixed(1) + ',' + (y + Math.sin(a) * r).toFixed(1)); } return `<polygon points="${pts.join(' ')}" fill="${col}"/><text class="ml inv" x="${x}" y="${y + 4}" text-anchor="middle">${H(n.nome)}</text>`; }
    case 'recettore': { let p = ''; for (let i = 0; i < 7; i++) { const xx = x0 + 18 + i * (w - 36) / 6; p += `<rect x="${xx - 5}" y="${y0 + 4}" width="10" height="${h - 8}" rx="5" fill="${col}" opacity="${0.55 + (i % 2) * 0.35}"/>`; } return p + `<rect x="${x0 + 6}" y="${y - 11}" width="${w - 12}" height="22" rx="11" fill="#fff" opacity=".92"/>` + lab; }
    case 'canale': case 'trasportatore': return `<rect x="${x0 + 8}" y="${y0}" width="${w / 2 - 18}" height="${h}" rx="12" fill="${col}"/><rect x="${x + 10}" y="${y0}" width="${w / 2 - 18}" height="${h}" rx="12" fill="${col}"/>${t === 'trasportatore' ? `<path d="M${x - 6} ${y0 + 10} L${x + 6} ${y0 + 10} M${x - 6} ${y0 + h - 10} L${x + 6} ${y0 + h - 10}" stroke="${col}" stroke-width="3"/>` : ''}<rect x="${x0 + 4}" y="${y - 11}" width="${w - 8}" height="22" rx="11" fill="#fff" opacity=".92"/>` + lab;
    case 'proteinaG': return `<circle cx="${x - 30}" cy="${y}" r="17" fill="${col}"/><circle cx="${x - 2}" cy="${y - 6}" r="13" fill="${col}" opacity=".7"/><circle cx="${x + 20}" cy="${y + 4}" r="10" fill="${col}" opacity=".5"/><text class="ml" x="${x}" y="${y + 32}" text-anchor="middle">${H(n.nome)}</text>`;
    case 'vescicola': return `<circle cx="${x}" cy="${y - 4}" r="19" fill="#fff" stroke="${col}" stroke-width="3"/><circle cx="${x - 6}" cy="${y - 8}" r="3.5" fill="${col}"/><circle cx="${x + 5}" cy="${y - 2}" r="3.5" fill="${col}"/><circle cx="${x + 3}" cy="${y - 12}" r="3.5" fill="${col}"/><text class="ml" x="${x}" y="${y + 30}" text-anchor="middle">${H(n.nome)}</text>`;
    case 'gene': return `<path d="M${x0 + 6} ${y + 10} q 10 -12 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0" fill="none" stroke="${col}" stroke-width="3"/><path d="M${x0 + 6} ${y + 16} q 10 12 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0" fill="none" stroke="${col}" stroke-width="3" opacity=".5"/><text class="ml" x="${x}" y="${y - 6}" text-anchor="middle">${H(n.nome)}</text>`;
    case 'farmaco': return `<polygon points="${x},${y0 - 2} ${x + w / 2},${y} ${x},${y0 + h + 2} ${x - w / 2},${y}" fill="#fff5f5" stroke="${col}" stroke-width="2.5"/>` + lab;
    case 'esito': return `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="${h / 2}" fill="#fff" stroke="${col}" stroke-width="3"/><text class="ml b" x="${x}" y="${y + 4}" text-anchor="middle">${H(n.nome)}</text>`;
    case 'fattore': return `<rect x="${x0}" y="${y0}" width="${w}" height="${h - 10}" rx="10" fill="${col}"/><path d="M${x0} ${y0 + h - 2} q 11 -8 22 0 t 22 0 t 22 0 t 22 0 t 22 0 t 22 0" fill="none" stroke="#495057" stroke-width="2.5"/><text class="ml inv" x="${x}" y="${y - 1}" text-anchor="middle">${H(n.nome)}</text>`;
    case 'struttura': return `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="${h / 2}" fill="#f1f3f5" stroke="${col}" stroke-width="2" stroke-dasharray="5 4"/>` + lab;
    default: return `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="12" fill="${col}"/>${t === 'chinasi' ? `<circle cx="${x0 + w - 6}" cy="${y0 + 6}" r="10" fill="#fff" stroke="${col}" stroke-width="2"/><text x="${x0 + w - 6}" y="${y0 + 10}" text-anchor="middle" class="ml b" style="font-size:11px">P</text>` : ''}<text class="ml inv" x="${x}" y="${y + 4}" text-anchor="middle">${H(n.nome)}</text>`;
  }
}
function edgePath(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const clip = (n, tx, ty) => { const hw = n.w / 2 + 6, hh = n.h / 2 + 6, ax = Math.abs(tx) || 1e-6, ay = Math.abs(ty) || 1e-6, s = Math.min(hw / ax, hh / ay); return [n.x + tx * s, n.y + ty * s]; };
  const [x1, y1] = clip(a, dx, dy), [x2, y2] = clip(b, -dx, -dy);
  if (Math.abs(dx) >= Math.abs(dy)) { const m = (x2 - x1) / 2; return `M${x1.toFixed(1)} ${y1.toFixed(1)} C${(x1 + m).toFixed(1)} ${y1.toFixed(1)} ${(x2 - m).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`; }
  const m = (y2 - y1) / 2; return `M${x1.toFixed(1)} ${y1.toFixed(1)} C${x1.toFixed(1)} ${(y1 + m).toFixed(1)} ${x2.toFixed(1)} ${(y2 - m).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}
function bandDeco(b, W) {
  const t = CT[b.c.tipo] ? b.c.tipo : 'citoplasma', [bg] = CT[t], y = b.y, h = b.h;
  let s = `<rect x="0" y="${y}" width="${W}" height="${h}" fill="${bg}"/>`;
  if (t === 'membrana') {
    let heads = ''; for (let x = 8; x < W; x += 13) heads += `<circle cx="${x}" cy="${y + 10}" r="5"/><circle cx="${x}" cy="${y + h - 10}" r="5"/>`;
    s += `<g fill="#cc5de8" opacity=".55">${heads}</g><rect x="0" y="${y + 16}" width="${W}" height="${h - 32}" fill="#f8e6fc"/>`;
  }
  if (t === 'nucleo') s += `<path d="M0 ${y + 3} H${W}" stroke="#9775fa" stroke-width="2"/><path d="M0 ${y + 8} H${W}" stroke="#9775fa" stroke-width="1" stroke-dasharray="10 6"/>`;
  if (t === 'disco') s += `<path d="M0 ${y + 4} H${W} M0 ${y + h - 4} H${W}" stroke="#f783ac" stroke-width="2"/>`;
  s += `<text class="cl" x="${W - 10}" y="${y + (t === 'membrana' ? h - 22 : 18)}" text-anchor="end">${H(b.c.nome || CT[t][1])}</text>`;
  return s;
}


/* ================= vista «Cellula»: ambiente cellulare realistico ================= */
function srand(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; }; }
function mix(hex, to, f) { const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16); const c = [16, 8, 0].map(s => Math.round(((a >> s) & 255) * (1 - f) + ((b >> s) & 255) * f)); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); }
function blob(cx, cy, rx, ry, rnd, k, n) {
  k = k == null ? 0.14 : k; n = n || 9; const p = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = 1 + (rnd() - 0.5) * 2 * k; p.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); }
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) { const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n]; d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; }
  return d + 'Z';
}
const pill = (x, y, t) => { const w = Math.max(30, String(t).length * 6.6 + 16); return `<rect class="mpl" x="${(x - w / 2).toFixed(1)}" y="${(y - 10).toFixed(1)}" width="${w.toFixed(1)}" height="20" rx="10"/><text class="ml" x="${x}" y="${y + 4}" text-anchor="middle">${H(t)}</text>`; };
function cellDefs() {
  const g = Object.entries(NT).map(([t, [c]]) => `<radialGradient id="rg-${t}" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="${mix(c, '#ffffff', 0.55)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${mix(c, '#000000', 0.35)}"/></radialGradient>
    <linearGradient id="lg-${t}" x1="0" x2="1"><stop offset="0" stop-color="${mix(c, '#000000', 0.25)}"/><stop offset=".45" stop-color="${mix(c, '#ffffff', 0.35)}"/><stop offset="1" stop-color="${mix(c, '#000000', 0.3)}"/></linearGradient>`).join('');
  return g + `<radialGradient id="cg-head" cx="35%" cy="35%" r="70%"><stop offset="0" stop-color="#fbe3ff"/><stop offset="1" stop-color="#c068d9"/></radialGradient>
    <radialGradient id="cg-dot" cx="35%" cy="35%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#adb5bd"/></radialGradient>
    <filter id="msh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000" flood-opacity=".22"/></filter>`;
}
function cellBand(b, W, bi, bands) {
  const t = CT[b.c.tipo] ? b.c.tipo : 'citoplasma', y = b.y, h = b.h, rnd = srand(t + bi), R = () => rnd();
  const dots = (n, col, r0, r1, op) => { let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${(R() * W).toFixed(0)}" cy="${(y + 4 + R() * (h - 8)).toFixed(0)}" r="${(r0 + R() * (r1 - r0)).toFixed(1)}" fill="${col}" opacity="${op}"/>`; return s; };
  const fil = (n, col, op, wd) => { let s = ''; for (let i = 0; i < n; i++) { const x0 = R() * W, y0 = y + R() * h, x1 = x0 + (R() - 0.5) * 260, y1 = y + R() * h; s += `<path d="M${x0.toFixed(0)} ${y0.toFixed(0)} Q${((x0 + x1) / 2 + (R() - 0.5) * 120).toFixed(0)} ${(y + R() * h).toFixed(0)} ${x1.toFixed(0)} ${y1.toFixed(0)}" stroke="${col}" stroke-width="${wd}" fill="none" opacity="${op}"/>`; } return s; };
  const area = W * h / 1000;
  let s = '';
  if (t === 'membrana') {
    s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#fdf3e1"/>`;
    const tl = Math.min(16, h / 2 - 12);
    let heads = '', tails = '';
    for (let x = 5; x < W; x += 10.5) {
      const w1 = Math.sin(x / 47) * 1.6, w2 = Math.sin(x / 53 + 1) * 1.6;
      heads += `<circle cx="${x.toFixed(1)}" cy="${(y + 6 + w1).toFixed(1)}" r="4.8"/><circle cx="${x.toFixed(1)}" cy="${(y + h - 6 + w2).toFixed(1)}" r="4.8"/>`;
      tails += `<path d="M${(x - 1.6).toFixed(1)} ${(y + 10 + w1).toFixed(1)} q -1.5 ${tl / 2} 0.5 ${tl}M${(x + 1.6).toFixed(1)} ${(y + 10 + w1).toFixed(1)} q 1.5 ${tl / 2} -0.5 ${tl}M${(x - 1.6).toFixed(1)} ${(y + h - 10 + w2).toFixed(1)} q -1.5 ${-tl / 2} 0.5 ${-tl}M${(x + 1.6).toFixed(1)} ${(y + h - 10 + w2).toFixed(1)} q 1.5 ${-tl / 2} -0.5 ${-tl}"/>`;
    }
    s += `<g stroke="#e0b97a" stroke-width="1.1" fill="none" opacity=".75">${tails}</g><g fill="url(#cg-head)" stroke="#a74fc0" stroke-width=".6">${heads}</g>`;
  } else if (t === 'nucleo') {
    s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#f1ecff"/>` + fil(Math.round(area / 16), '#b197fc', 0.2, 2.2) + dots(Math.round(area / 14), '#9775fa', 1.5, 3, 0.25);
    let env = `<path d="M0 ${y + 2} H${W}M0 ${y + 9} H${W}" stroke="#845ef7" stroke-width="2.4"/>`;
    for (let x = 60; x < W; x += 120) env += `<rect x="${x - 5}" y="${y}" width="10" height="12" fill="#f1ecff"/><ellipse cx="${x}" cy="${y + 5.5}" rx="6.5" ry="5" fill="none" stroke="#5f3dc4" stroke-width="1.8"/>`;
    s += env;
  } else if (t === 'mito') {
    s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#fff6f4"/>`;
    const my0 = y + 8, my1 = y + h - 8, rr = (my1 - my0) / 2;
    s += `<rect x="10" y="${my0}" width="${W - 20}" height="${my1 - my0}" rx="${rr}" fill="#ffe8e3" stroke="#f06548" stroke-width="2.6"/>`;
    let cr = `M${24} ${my0 + 8}`; for (let x = 40; x < W - 30; x += 46) cr += ` L${x} ${my0 + 8} L${x + 6} ${my1 - 20} L${x + 14} ${my1 - 20} L${x + 20} ${my0 + 8}`;
    let cr2 = `M${24} ${my1 - 8}`; for (let x = 63; x < W - 30; x += 46) cr2 += ` L${x} ${my1 - 8} L${x + 6} ${my0 + 20} L${x + 14} ${my0 + 20} L${x + 20} ${my1 - 8}`;
    s += `<path d="${cr}" stroke="#ff8f7a" stroke-width="2" fill="none" opacity=".45" stroke-linejoin="round"/><path d="${cr2}" stroke="#ff8f7a" stroke-width="2" fill="none" opacity=".45" stroke-linejoin="round"/>`;
  } else if (t === 'er') {
    s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#effbf0"/>`;
    for (let k = 0; k < 3; k++) { const yy = y + h * (0.25 + k * 0.25); let d = `M0 ${yy}`; for (let x = 0; x <= W; x += 40) d += ` Q${x + 20} ${yy + (k % 2 ? 7 : -7)} ${x + 40} ${yy}`; s += `<path d="${d}" stroke="#b2f2bb" stroke-width="11" fill="none" stroke-linecap="round" opacity=".7"/><path d="${d}" stroke="#40c057" stroke-width="1.2" fill="none" stroke-dasharray="2 9" opacity=".6" transform="translate(0,-7)"/>`; }
  } else if (t === 'sinapsi') s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#fff6ea"/>` + dots(Math.round(area / 6), '#f08c00', 1.2, 2.4, 0.28);
  else if (t === 'extra') s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#eaf5ff"/>` + dots(Math.round(area / 7), '#4dabf7', 1, 2.6, 0.22);
  else if (t === 'endolinfa') s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#e6fbfd"/>` + dots(Math.round(area / 6), '#0c8599', 1.2, 2.4, 0.3);
  else if (t === 'muco') s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#f3fbe6"/>` + fil(Math.round(area / 10), '#a9e34b', 0.4, 2.5);
  else if (t === 'disco') { s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#fff2f7"/>`; for (let yy = y + 10; yy < y + h - 4; yy += 14) s += `<rect x="6" y="${yy}" width="${W - 12}" height="8" rx="4" fill="#ffdeeb" stroke="#f783ac" stroke-width="1" opacity=".55"/>`; }
  else if (t === 'vescicola') { s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#fffbea"/>`; for (let i = 0; i < area / 18; i++) { const cx = R() * W, cy = y + 12 + R() * (h - 24); s += `<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${(7 + R() * 5).toFixed(1)}" fill="#fff3bf" stroke="#fcc419" stroke-width="1.5" opacity=".55"/>`; } }
  else {
    s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#fffaf2"/>`;
    /* citoscheletro: microtubuli lunghi e lisci, actina sottile, ribosomi */
    for (let i = 0; i < Math.max(2, Math.round(h / 90)); i++) { const y0 = y + R() * h, y1 = y + R() * h; s += `<path d="M0 ${y0.toFixed(0)} C${(W * 0.33).toFixed(0)} ${(y0 + (R() - 0.5) * 60).toFixed(0)} ${(W * 0.66).toFixed(0)} ${(y1 + (R() - 0.5) * 60).toFixed(0)} ${W} ${y1.toFixed(0)}" stroke="#cdb99a" stroke-width="4" fill="none" opacity=".16" stroke-linecap="round"/>`; }
    s += fil(Math.round(area / 40), '#d8c3a5', 0.14, 1) + dots(Math.round(area / 8), '#b8a07c', 1, 2, 0.22);
  }
  const env = bands ? envOf(b, bi, bands) : null; if (env) s += envDecor(env, b, W, R);
  s += `<text class="cl" x="${W - 10}" y="${y + (t === 'membrana' ? h - 18 : t === 'nucleo' ? 26 : 18)}" text-anchor="end">${H(b.c.nome || CT[t][1])}</text>`;
  if (env && ENVL[env]) s += `<text class="cl2" x="${W - 10}" y="${y + (t === 'membrana' ? h - 6 : t === 'nucleo' ? 39 : 31)}" text-anchor="end">${H(ENVL[env])}</text>`;
  return s;
}

/* ===== ambienti reali per compartimento (vista Cellula) ===== */
function envOf(b, i, bands) {
  const n = (b.c.nome || '').toLowerCase(), t = b.c.tipo, prev = bands[i - 1], next = bands[i + 1];
  const isCleft = x => x && x.c.tipo === 'sinapsi' && !/terminale/.test((x.c.nome || '').toLowerCase());
  if (t === 'sinapsi') return /terminale/.test(n) ? 'bouton' : /nastro/.test(n) ? 'ribbon' : 'cleft';
  if (/capillare/.test(n)) return 'capillary';
  if (/astrocita/.test(n)) return 'astro';
  if (/pelle/.test(n)) return 'skin';
  if (/tessuto/.test(n)) return 'tissue';
  if (/poro gustativo/.test(n)) return 'pore';
  if (t === 'nucleo') return 'nucleus';
  if (t === 'membrana') {
    if (/presinaptica/.test(n)) return 'azone';
    if (/postsinaptica|spina|spinoso/.test(n)) return 'psd';
    if (/assone/.test(n)) return 'ranvier';
    if (isCleft(next)) return 'azone'; if (isCleft(prev)) return 'psd';
    return null;
  }
  if (t === 'vescicola') return /vescicola/.test(n) ? 'vlumen' : 'bouton';
  if (/terminale|eccitatorio|inibitorio/.test(n)) return 'bouton';
  if (/spina|postsinaptico/.test(n)) return 'spine';
  if (/assone|fibra/.test(n)) return 'axon';
  if (/corpo cellulare|^neurone$|neurone /.test(n)) return 'soma';
  if (t === 'extra') return 'ecm';
  if (t === 'citoplasma' && isCleft(prev)) return 'spine';
  return null;
}
const ENVL = { bouton: 'bottone presinaptico · vescicole e mitocondri', azone: 'zona attiva · vescicole ancorate', cleft: 'fessura sinaptica · 20–40 nm', ribbon: 'sinapsi a nastro · vescicole legate al nastro', psd: 'densità postsinaptica (PSD-95)', spine: 'spina dendritica · citoscheletro di actina', astro: 'astrocita · granuli di glicogeno, filamenti GFAP', capillary: 'capillare · eritrociti ed endotelio', axon: 'assone · microtubuli e neurofilamenti', ranvier: 'nodo di Ranvier tra due guaine mieliniche', soma: 'corpo cellulare · corpi di Nissl e Golgi', vlumen: 'lume della vescicola · pH acido, trasmettitore concentrato', skin: 'epidermide · cheratinociti', tissue: 'tessuto · collagene, mastocita, capillare', pore: 'poro gustativo · microvilli nella saliva', nucleus: 'nucleo · nucleolo ed eterocromatina', ecm: 'matrice extracellulare · proteoglicani, processo gliale' };
function mitoSil(x, y, w, h, op) { let cr = ''; for (let k = x - w / 2 + 10; k < x + w / 2 - 8; k += 9) cr += `M${k.toFixed(0)} ${(y - h / 2 + 4).toFixed(0)} q 4 ${(h / 2).toFixed(0)} 0 ${(h - 8).toFixed(0)}`; return `<g opacity="${op}"><rect x="${(x - w / 2).toFixed(0)}" y="${(y - h / 2).toFixed(0)}" width="${w}" height="${h}" rx="${h / 2}" fill="#ffe3dc" stroke="#f06548" stroke-width="1.6"/><path d="${cr}" stroke="#ff8f7a" stroke-width="1.3" fill="none"/></g>`; }
function vesc(x, y, r, col) { return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}" fill="#fffdf4" stroke="#c590d8" stroke-width="1.5"/><circle cx="${(x - r * 0.3).toFixed(1)}" cy="${(y - r * 0.2).toFixed(1)}" r="1.4" fill="${col}"/><circle cx="${(x + r * 0.3).toFixed(1)}" cy="${(y + r * 0.1).toFixed(1)}" r="1.4" fill="${col}"/><circle cx="${x.toFixed(0)}" cy="${(y + r * 0.4).toFixed(1)}" r="1.4" fill="${col}"/>`; }
function envDecor(env, b, W, R) {
  const y = b.y, h = b.h; let s = '';
  const rx = () => 10 + R() * (W - 20), ry = (a, z) => y + a + R() * (h - a - z);
  switch (env) {
    case 'bouton': {
      s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#fff1df" opacity=".55"/>`;
      for (let i = 0; i < W / 260; i++) s += mitoSil(rx(), ry(14, 14), 58, 22, 0.4);
      let v = ''; const nv = Math.round(W * h / 4200); for (let i = 0; i < nv; i++) v += vesc(rx(), y + h * 0.35 + R() * h * 0.6, 6 + R() * 2, '#f08c00');
      s += `<g opacity=".45">${v}</g>`; break;
    }
    case 'azone': {
      let d = ''; for (let x = 50; x < W - 20; x += 95) { d += `<path d="M${x - 9} ${y + 3} L${x} ${y - 14} L${x + 9} ${y + 3} Z" fill="#495057" opacity=".45"/>`; d += vesc(x + 24, y - 6, 8, '#f08c00'); }
      s += d; break;
    }
    case 'cleft': case 'ribbon': {
      s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#e7f0ff" opacity=".7"/>`;
      for (let x = 70; x < W - 20; x += 120) { const m = y + h / 2; s += `<g opacity=".45"><path d="M${x} ${y + 2} C${x - 6} ${m - 14} ${x + 6} ${m - 8} ${x} ${m - 3}" stroke="#f08c00" stroke-width="3" fill="none"/><path d="M${x} ${y + h - 2} C${x + 6} ${m + 14} ${x - 6} ${m + 8} ${x} ${m + 3}" stroke="#7048e8" stroke-width="3" fill="none"/><circle cx="${x}" cy="${m}" r="3.5" fill="#495057"/></g>`; }
      let nt = ''; for (let i = 0; i < W * h / 1400; i++) nt += `<circle class="mdrift" cx="${rx().toFixed(0)}" cy="${ry(4, 10).toFixed(0)}" r="2.2" fill="#f76707" style="animation-delay:-${(R() * 4).toFixed(1)}s"/>`;
      s += `<g opacity=".55">${nt}</g>`;
      if (env === 'ribbon') { const x0 = W * 0.18; s += `<g opacity=".5"><rect x="${x0 - 5}" y="${y + 4}" width="10" height="${h * 0.55}" rx="5" fill="#343a40"/>${[0, 1, 2, 3].map(k => vesc(x0 + (k % 2 ? 14 : -14), y + 12 + k * 12, 6, '#f08c00')).join('')}</g>`; }
      break;
    }
    case 'psd': {
      s += `<rect x="20" y="${y + h - 16}" width="${W - 40}" height="11" rx="5" fill="#343a40" opacity=".28"/>`;
      for (let x = 40; x < W - 30; x += 36) s += `<path d="M${x} ${y + h - 16} v -9 M${x} ${y + h - 25} l -4 -6 M${x} ${y + h - 25} l 4 -6" stroke="#5c7cfa" stroke-width="1.6" opacity=".5"/>`;
      break;
    }
    case 'spine': {
      let a = ''; for (let i = 0; i < W * h / 1800; i++) { const x = rx(), yy = ry(6, 6), an = R() * Math.PI, L = 30 + R() * 30, x2 = x + Math.cos(an) * L, y2 = yy + Math.sin(an) * L * 0.5; a += `<path d="M${x.toFixed(0)} ${yy.toFixed(0)} L${x2.toFixed(0)} ${y2.toFixed(0)} M${((x + x2) / 2).toFixed(0)} ${((yy + y2) / 2).toFixed(0)} l ${(Math.cos(an + 1.2) * L * 0.4).toFixed(0)} ${(Math.sin(an + 1.2) * L * 0.25).toFixed(0)}"/>`; }
      s += `<g stroke="#cc5de8" stroke-width="1.4" opacity=".3" fill="none">${a}</g>`; break;
    }
    case 'astro': {
      s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#e9fbe9" opacity=".75"/>`;
      let g = ''; for (let i = 0; i < W * h / 1400; i++) { const x = rx(), yy = ry(6, 6); g += `<circle cx="${x.toFixed(0)}" cy="${yy.toFixed(0)}" r="3" fill="#2b8a3e"/><circle cx="${(x + 4).toFixed(0)}" cy="${(yy + 2).toFixed(0)}" r="2.2" fill="#2b8a3e"/>`; }
      let f = ''; for (let i = 0; i < 4; i++) { const yy = ry(8, 8); f += `<path d="M0 ${yy.toFixed(0)} C${W / 3} ${(yy - 20).toFixed(0)} ${2 * W / 3} ${(yy + 20).toFixed(0)} ${W} ${yy.toFixed(0)}"/>`; }
      s += `<g opacity=".3">${g}</g><g stroke="#51cf66" stroke-width="2" fill="none" opacity=".35">${f}</g>`; break;
    }
    case 'capillary': {
      s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="#fff0f0" opacity=".8"/><rect x="0" y="${y + h - 12}" width="${W}" height="10" fill="#ffc9c9" opacity=".8"/>`;
      for (let x = 60; x < W; x += 260) s += `<ellipse cx="${x}" cy="${y + h - 7}" rx="26" ry="4" fill="#e599f7" opacity=".6"/>`;
      for (let i = 0; i < W * h / 9000; i++) { const x = rx(), yy = ry(10, 18); s += `<g opacity=".45"><ellipse cx="${x.toFixed(0)}" cy="${yy.toFixed(0)}" rx="15" ry="9" fill="#e03131"/><ellipse cx="${x.toFixed(0)}" cy="${yy.toFixed(0)}" rx="7" ry="3.5" fill="#ff8787"/></g>`; }
      break;
    }
    case 'axon': {
      let m = ''; for (let k = 0; k < 5; k++) { const yy = y + h * (0.12 + k * 0.19); m += `<path d="M0 ${yy.toFixed(0)} H${W}" stroke="#74c0fc" stroke-width="5" stroke-dasharray="3 2"/>`; }
      let nf = ''; for (let k = 0; k < 6; k++) { const yy = ry(6, 6); nf += `<path d="M0 ${yy.toFixed(0)} C${W / 3} ${(yy + 8).toFixed(0)} ${2 * W / 3} ${(yy - 8).toFixed(0)} ${W} ${yy.toFixed(0)}"/>`; }
      s += `<g opacity=".3">${m}</g><g stroke="#adb5bd" stroke-width="1" fill="none" opacity=".45">${nf}</g>`; break;
    }
    case 'ranvier': {
      const my = (x0, x1) => { let r = ''; for (let k = 0; k < 6; k++) r += `<rect x="${x0 + k * 2}" y="${y + 4 + k * 3}" width="${x1 - x0 - k * 4}" height="${h - 8 - k * 6}" rx="${Math.max(2, 10 - k)}" fill="${k % 2 ? '#fff3bf' : '#ffe066'}" stroke="#e9b500" stroke-width=".6"/>`; return r; };
      s += `<g opacity=".75">${my(-14, 28)}${my(W - 28, W + 14)}</g>`; break;
    }
    case 'soma': {
      for (let i = 0; i < W / 220; i++) { const x = rx(), yy = ry(14, 24); let st = ''; for (let k = 0; k < 4; k++) st += `<path d="M${x.toFixed(0)} ${(yy + k * 6).toFixed(0)} h 50" stroke="#69db7c" stroke-width="3" stroke-dasharray="1 4" stroke-linecap="round"/><path d="M${x.toFixed(0)} ${(yy + k * 6).toFixed(0)} h 50" stroke="#b2f2bb" stroke-width="1.5"/>`; s += `<g opacity=".45">${st}</g>`; }
      const gx = W * 0.72, gy = y + h * 0.55; for (let k = 0; k < 4; k++) s += `<path d="M${gx - 30 + k * 2} ${gy + k * 6} q 30 -14 60 0" stroke="#ffa8a8" stroke-width="3.5" fill="none" opacity=".4" stroke-linecap="round"/>`;
      break;
    }
    case 'vlumen': {
      s += `<path d="M0 ${y + 10} Q${W / 2} ${y - 4} ${W} ${y + 10}" stroke="url(#cg-head)" stroke-width="6" fill="none" opacity=".6"/><path d="M0 ${y + h - 10} Q${W / 2} ${y + h + 4} ${W} ${y + h - 10}" stroke="url(#cg-head)" stroke-width="6" fill="none" opacity=".6"/>`;
      let d = ''; for (let i = 0; i < W * h / 260; i++) d += `<circle cx="${rx().toFixed(0)}" cy="${ry(14, 14).toFixed(0)}" r="1.8" fill="#f08c00"/>`;
      s += `<g opacity=".35">${d}</g>`; break;
    }
    case 'skin': {
      for (let x = 0; x < W; x += 74) for (let yy = y + 6; yy < y + h - 10; yy += 40) { const ox = ((yy - y) / 40) % 2 ? 37 : 0; s += `<path d="${blob(x + ox, yy + 18, 34, 17, R, 0.12, 6)}" fill="#fff0f6" stroke="#fcc2d7" stroke-width="1.2" opacity=".7"/>`; }
      break;
    }
    case 'tissue': {
      let c = ''; for (let k = 0; k < 6; k++) { const yy = ry(6, 6); let d = `M0 ${yy.toFixed(0)}`; for (let x = 0; x < W; x += 30) d += ` q 15 ${k % 2 ? 6 : -6} 30 0`; c += `<path d="${d}"/>`; }
      s += `<g stroke="#ffa8a8" stroke-width="2" fill="none" opacity=".35">${c}</g>`;
      const mx = W * 0.86, my2 = y + h * 0.5; let gr = ''; for (let i = 0; i < 10; i++) gr += `<circle cx="${(mx + (R() - 0.5) * 30).toFixed(0)}" cy="${(my2 + (R() - 0.5) * 22).toFixed(0)}" r="2.2" fill="#9c36b5"/>`;
      s += `<g opacity=".4"><ellipse cx="${mx}" cy="${my2}" rx="24" ry="17" fill="#f3d9fa" stroke="#be4bdb"/>${gr}</g>`; break;
    }
    case 'pore': {
      let m = ''; for (let x = 12; x < W; x += 16) { const hh = 10 + R() * 8; m += `<rect x="${x}" y="${(y + h - hh).toFixed(0)}" width="7" height="${(hh + 2).toFixed(0)}" rx="3.5"/>`; }
      s += `<g fill="#d3f9d8" stroke="#69db7c" stroke-width="1" opacity=".75">${m}</g>`; break;
    }
    case 'nucleus': {
      const x = W * (0.25 + R() * 0.5), yy = y + h * 0.6; s += `<path d="${blob(x, yy, 46, Math.min(26, h * 0.3), R, 0.15)}" fill="#7950f2" opacity=".14"/>`;
      for (let x2 = 30; x2 < W; x2 += 90) s += `<path d="${blob(x2, y + 22, 26, 8, R, 0.2)}" fill="#5f3dc4" opacity=".12"/>`;
      break;
    }
    case 'ecm': {
      let p = ''; for (let i = 0; i < W * h / 5000; i++) { const x = rx(), yy = ry(10, 10); p += `<path d="M${x.toFixed(0)} ${yy.toFixed(0)} h 40"/>`; for (let k = 4; k < 40; k += 6) p += `<path d="M${(x + k).toFixed(0)} ${yy.toFixed(0)} l -3 -6 M${(x + k).toFixed(0)} ${yy.toFixed(0)} l 3 6"/>`; }
      s += `<g stroke="#91a7ff" stroke-width="1.2" opacity=".35">${p}</g>`; break;
    }
  }
  return s;
}

function cellGlyph(n) {
  const t = NT[n.tipo] ? n.tipo : 'proteina', [col] = NT[t], x = n.x, y = n.y, w = n.w, h = n.h, R = srand(n.id), rg = `url(#rg-${t})`, lg = `url(#lg-${t})`;
  const hl = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".35"/>`;
  switch (t) {
    case 'recettore': {
      let s = '', tops = [], bots = []; const n7 = 7, span = Math.min(w * 0.82, 112), hw = span / n7 * 0.78, top = y - h / 2 + 2, ht = h - 4;
      for (let i = 0; i < n7; i++) { const cx = x - span / 2 + (i + 0.5) * span / n7, tilt = (i % 2 ? 1 : -1) * 4; s += `<rect x="${(cx - hw / 2).toFixed(1)}" y="${top}" width="${hw.toFixed(1)}" height="${ht}" rx="${(hw / 2).toFixed(1)}" fill="${lg}" transform="rotate(${tilt} ${cx.toFixed(1)} ${y})"/>`; tops.push(cx); }
      let loops = ''; for (let i = 0; i < n7 - 1; i++) { const a = tops[i], b = tops[i + 1], up = i % 2 === 1; loops += `<path d="M${a.toFixed(1)} ${up ? top + 3 : top + ht - 3} Q${((a + b) / 2).toFixed(1)} ${up ? top - 12 : top + ht + 12} ${b.toFixed(1)} ${up ? top + 3 : top + ht - 3}" stroke="${mix(col, '#000000', 0.2)}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`; }
      return `<g filter="url(#msh)">${loops}${s}</g>` + pill(x, y + h / 2 + 18, n.nome);
    }
    case 'canale': {
      const top = y - h / 2, sw = Math.min(30, w * 0.24);
      const sub = (cx, k) => `<rect x="${(cx - sw / 2).toFixed(1)}" y="${top}" width="${sw.toFixed(1)}" height="${h}" rx="${(sw / 2).toFixed(1)}" fill="${lg}" opacity="${k}"/>`;
      let ions = ''; for (let i = 0; i < 3; i++) ions += `<circle class="mion" cx="${x}" cy="${(top + h * (0.25 + i * 0.25)).toFixed(1)}" r="4" fill="url(#rg-ione)" style="animation-delay:${(i * 0.4).toFixed(1)}s"/>`;
      return `<g filter="url(#msh)">${sub(x - sw - 8, 0.75)}${sub(x + sw + 8, 0.75)}${sub(x - sw / 2 - 4, 1)}${sub(x + sw / 2 + 4, 1)}</g>${ions}` + pill(x, y + h / 2 + 18, n.nome);
    }
    case 'trasportatore': {
      const top = y - h / 2, bw = Math.min(34, w * 0.27);
      return `<g filter="url(#msh)"><path d="M${x - 4} ${top} L${x - 4 - bw} ${top + 6} L${x - 4 - bw + 6} ${top + h} L${x - 4} ${top + h - 8} Z" fill="${lg}" stroke="${mix(col, '#000000', .3)}" stroke-width="1"/><path d="M${x + 4} ${top + 8} L${x + 4 + bw - 6} ${top} L${x + 4 + bw} ${top + h - 6} L${x + 4} ${top + h} Z" fill="${lg}" stroke="${mix(col, '#000000', .3)}" stroke-width="1"/></g><circle cx="${x}" cy="${y}" r="5" fill="url(#rg-ione)"/>` + pill(x, y + h / 2 + 18, n.nome);
    }
    case 'proteinaG':
      return `<g filter="url(#msh)"><path d="${blob(x - 14, y - 2, 25, 19, R, 0.12)}" fill="${rg}"/><path d="${blob(x + 18, y - 9, 16, 15, R, 0.12)}" fill="url(#rg-proteina)" opacity=".9"/><path d="${blob(x + 30, y + 9, 9, 8, R, 0.1)}" fill="url(#rg-gene)" opacity=".85"/></g>` + hl(x - 20, y - 10, 8, 4) +
        `<text class="mgk" x="${x - 14}" y="${y + 3}" text-anchor="middle">α</text><text class="mgk" x="${x + 18}" y="${y - 5}" text-anchor="middle">β</text><text class="mgk" x="${x + 30}" y="${y + 13}" text-anchor="middle">γ</text>` + pill(x, y + 34, n.nome);
    case 'chinasi':
      return `<g filter="url(#msh)"><path d="${blob(x - 8, y - 11, w * 0.25, 13, R, 0.12)}" fill="${rg}"/><path d="${blob(x + 4, y + 6, w * 0.36, 17, R, 0.12)}" fill="${rg}"/></g>` + hl(x - 16, y - 16, 9, 4) +
        `<circle cx="${x + w * 0.34}" cy="${y - 13}" r="9" fill="#fcc419" stroke="#e67700" stroke-width="1.5"/><text x="${x + w * 0.34}" y="${y - 9}" text-anchor="middle" class="mgp">P</text>` + pill(x, y + 34, n.nome);
    case 'messaggero': {
      let s = ''; const pos = [[0, 0, 9], [-19, -7, 6], [17, -8, 6], [-12, 12, 5.5], [15, 10, 5.5], [3, -15, 5]];
      for (const [dx, dy, r] of pos) { const pts = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; pts.push((x + dx + Math.cos(a) * r).toFixed(1) + ',' + (y + dy + Math.sin(a) * r).toFixed(1)); } s += `<polygon points="${pts.join(' ')}" fill="${rg}" stroke="${mix(col, '#000000', .3)}" stroke-width=".8"/>`; }
      return `<g filter="url(#msh)">${s}</g>` + pill(x, y + 30, n.nome);
    }
    case 'ione': {
      let s = ''; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + R(), r = i ? 13 + R() * 6 : 0; s += `<circle cx="${(x + Math.cos(a) * r).toFixed(1)}" cy="${(y + Math.sin(a) * r * 0.7).toFixed(1)}" r="${i ? 5 : 6.5}" fill="${rg}"/>`; }
      return `<g filter="url(#msh)">${s}</g>` + pill(x, y + 30, n.nome);
    }
    case 'ligando': {
      const at = [[-15, -3, 7], [-2, -11, 6], [12, -4, 7.5], [3, 9, 6], [20, 8, 5]];
      let st = ''; for (let i = 1; i < at.length; i++) { const a = at[i - 1], b = at[i]; st += `<line x1="${x + a[0]}" y1="${y + a[1]}" x2="${x + b[0]}" y2="${y + b[1]}" stroke="#868e96" stroke-width="3"/>`; }
      return `<g filter="url(#msh)">${st}${at.map(([dx, dy, r], i) => `<circle cx="${x + dx}" cy="${y + dy}" r="${r}" fill="${i === 2 ? 'url(#rg-farmaco)' : rg}"/>`).join('')}</g>` + pill(x, y + 30, n.nome);
    }
    case 'gene': case 'fattore': {
      const x0 = x - w / 2 + 4, x1 = x + w / 2 - 4, yy = t === 'fattore' ? y + 12 : y; let s1 = `M${x0} ${yy}`, s2 = `M${x0} ${yy}`, rungs = '';
      for (let xx = x0; xx <= x1; xx += 2) { const ph = (xx - x0) / 9; s1 += ` L${xx} ${(yy + Math.sin(ph) * 8).toFixed(1)}`; s2 += ` L${xx} ${(yy - Math.sin(ph) * 8).toFixed(1)}`; }
      for (let xx = x0 + 3; xx < x1; xx += 7) { const ph = (xx - x0) / 9; rungs += `<line x1="${xx}" y1="${(yy + Math.sin(ph) * 8).toFixed(1)}" x2="${xx}" y2="${(yy - Math.sin(ph) * 8).toFixed(1)}" stroke="${['#ffa94d', '#74c0fc', '#8ce99a', '#ff8787'][Math.round(xx) % 4]}" stroke-width="2"/>`; }
      const dna = `${rungs}<path d="${s1}" stroke="#495057" stroke-width="3" fill="none"/><path d="${s2}" stroke="${t === 'gene' ? col : '#868e96'}" stroke-width="3" fill="none"/>`;
      if (t === 'gene') return dna + pill(x, y + 24, n.nome);
      return dna + `<g filter="url(#msh)"><path d="${blob(x, y - 6, w * 0.3, 15, R, 0.12)}" fill="${rg}"/></g>` + hl(x - 10, y - 13, 9, 4) + pill(x, y + 34, n.nome);
    }
    case 'vescicola': {
      let d = ''; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + R(); d += `<circle cx="${(x + Math.cos(a) * 8).toFixed(1)}" cy="${(y - 4 + Math.sin(a) * 8).toFixed(1)}" r="2.6" fill="${col}"/>`; }
      return `<g filter="url(#msh)"><circle cx="${x}" cy="${y - 4}" r="20" fill="#fffdf2" stroke="url(#cg-head)" stroke-width="5"/><circle cx="${x}" cy="${y - 4}" r="20" fill="none" stroke="#c068d9" stroke-width="1" stroke-dasharray="1.5 2.5"/></g>${d}` + pill(x, y + 30, n.nome);
    }
    case 'farmaco':
      return `<g filter="url(#msh)" transform="rotate(-20 ${x} ${y - 4})"><rect x="${x - 20}" y="${y - 12}" width="20" height="16" rx="8" fill="url(#rg-farmaco)"/><rect x="${x}" y="${y - 12}" width="20" height="16" rx="8" fill="#f8f9fa" stroke="#dee2e6"/><rect x="${x - 4}" y="${y - 12}" width="8" height="16" fill="#e03131" opacity=".4"/></g>` + pill(x, y + 22, n.nome);
    case 'stimolo': {
      let wv = `M${x - 34} ${y - 6}`; for (let i = 0; i < 6; i++) wv += ` q 4 -9 8 0 t 8 0`;
      return `<path d="${wv}" stroke="${col}" stroke-width="3" fill="none"/><circle cx="${x + 26}" cy="${y - 6}" r="10" fill="${rg}" filter="url(#mglow)"/>` + pill(x, y + 22, n.nome);
    }
    case 'struttura':
      return `<path d="${blob(x, y, w / 2, h / 2, R, 0.08, 10)}" fill="#f8f9fa" stroke="#868e96" stroke-width="1.6" stroke-dasharray="5 4" opacity=".9"/><text class="ml" x="${x}" y="${y + 4}" text-anchor="middle">${H(n.nome)}</text>`;
    case 'esito':
      return `<rect x="${x - w / 2}" y="${y - h / 2 + 4}" width="${w}" height="${h - 8}" rx="${(h - 8) / 2}" fill="#fff" stroke="#fab005" stroke-width="2.5" filter="url(#msh)"/><text class="ml b" x="${x}" y="${y + 4}" text-anchor="middle">${H(n.nome)}</text>`;
    default: {
      const ry = Math.min(20, h * 0.45), rx = w * 0.42;
      return `<g filter="url(#msh)"><path d="${blob(x, y - 2, rx, ry, R, 0.13)}" fill="${rg}"/></g>` + hl(x - rx * 0.35, y - ry * 0.55, rx * 0.3, ry * 0.22) +
        (t === 'enzima' ? `<path d="M${x + rx - 2} ${y - 9} q -12 9 0 16" fill="${mix(col, '#000000', 0.45)}" opacity=".55"/>` : '') + pill(x, y + ry + 12, n.nome);
    }
  }
}


/* mini-mappa «dove siamo»: un neurone con la zona ingrandita */
function where(D) {
  const ts = new Set((D.compartimenti || []).map(c => c.tipo)), nm = (D.compartimenti || []).map(c => c.nome || '').join(' ').toLowerCase();
  if (ts.has('disco')) return ['retina', 'Segmento esterno di un bastoncello (retina)'];
  if (ts.has('endolinfa')) return ['ciliata', 'Stereociglia di una cellula ciliata (coclea)'];
  if (ts.has('muco')) return ['olf', 'Ciglia di un neurone olfattivo (epitelio nasale)'];
  if (/poro gustativo/.test(nm)) return ['gusto', 'Cellula di un bottone gustativo'];
  if (/pelle|tessuto|terminazione|corpuscol|meccanocett/.test(nm) || D.senso) return ['pelle', 'Terminazione sensitiva nella pelle'];
  if (/assone/.test(nm)) return ['assone', 'Lungo l\'assone'];
  if (/astrocita/.test(nm)) return ['tripartita', 'Sinapsi tripartita: neurone e astrocita'];
  if (ts.has('sinapsi')) return ['sinapsi', 'Sinapsi'];
  if (ts.has('mito')) return ['soma', 'Corpo cellulare: citoplasma e mitocondri'];
  return ['soma', 'Membrana e corpo cellulare'];
}
function miniMap(D) {
  const [k, label] = where(D);
  const Z = { sinapsi: [148, 40], tripartita: [148, 40], assone: [100, 40], soma: [40, 40], retina: [40, 40], ciliata: [40, 40], olf: [40, 40], gusto: [40, 40], pelle: [148, 40] }[k] || [40, 40];
  let cell;
  if (k === 'retina') cell = '<rect x="30" y="8" width="18" height="30" rx="6" fill="#ffd8a8" stroke="#e8590c"/>' + [12, 17, 22, 27, 32].map(y => `<line x1="33" x2="45" y1="${y}" y2="${y}" stroke="#e8590c"/>`).join('') + '<ellipse cx="39" cy="50" rx="8" ry="9" fill="#ffe8cc" stroke="#e8590c"/><line x1="39" y1="59" x2="39" y2="70" stroke="#e8590c" stroke-width="3"/>';
  else if (k === 'ciliata') cell = '<rect x="26" y="30" width="28" height="34" rx="10" fill="#d0ebff" stroke="#1971c2"/>' + [0, 1, 2, 3].map(i => `<line x1="${32 + i * 5}" y1="30" x2="${32 + i * 5}" y2="${12 + i * 4}" stroke="#1971c2" stroke-width="2"/>`).join('');
  else if (k === 'olf' || k === 'gusto') cell = '<ellipse cx="40" cy="46" rx="11" ry="16" fill="#d3f9d8" stroke="#2f9e44"/><line x1="40" y1="30" x2="40" y2="16" stroke="#2f9e44" stroke-width="2"/>' + [-8, 0, 8].map(d => `<line x1="40" y1="16" x2="${40 + d}" y2="6" stroke="#2f9e44"/>`).join('') + '<line x1="40" y1="62" x2="40" y2="76" stroke="#2f9e44" stroke-width="2"/>';
  else cell = '<path d="M40 40 L14 18 M40 40 L12 52 M40 40 L26 70 M14 18 L6 10 M14 18 L10 26" stroke="#7048e8" stroke-width="2" fill="none"/><circle cx="40" cy="40" r="11" fill="#e5dbff" stroke="#7048e8" stroke-width="1.5"/><circle cx="40" cy="40" r="4" fill="#9775fa"/><path d="M51 40 H140" stroke="#7048e8" stroke-width="2.5"/>' + [62, 82, 102, 122].map(x => `<rect x="${x}" y="36.5" width="14" height="7" rx="3.5" fill="#fff" stroke="#adb5bd"/>`).join('') + '<circle cx="146" cy="40" r="6" fill="#ffd8a8" stroke="#e8590c"/>' + (k === 'tripartita' ? '<path d="M150 28 q 10 -10 20 0 q 6 8 -2 14" fill="#d3f9d8" stroke="#2f9e44"/>' : '') + (k === 'pelle' ? '<path d="M120 60 H176" stroke="#f08c00" stroke-dasharray="3 3"/>' : '') + '<path d="M152 40 L170 34 M152 40 L170 46" stroke="#7048e8" stroke-width="1.5"/>';
  return `<div class="mdmap" title="${H(label)}"><svg viewBox="0 0 180 80" width="150" height="66" aria-hidden="true">${cell}<circle cx="${Z[0]}" cy="${Z[1]}" r="15" fill="none" stroke="#e64980" stroke-width="2.5"/><line x1="${Z[0] + 11}" y1="${Z[1] + 11}" x2="${Z[0] + 19}" y2="${Z[1] + 19}" stroke="#e64980" stroke-width="3" stroke-linecap="round"/></svg><span><b>Dove siamo</b>${H(label)}</span></div>`;
}

const tts = { p: (window.claude && window.claude.use ? window.claude.use('tts') : Promise.resolve(null)).catch(() => null) };

function render(el, D, opt) {
  opt = Object.assign({ uid: 'u' + Math.random().toString(36).slice(2, 7) + '-' }, opt || {});
  if (el._md) el._md.stop();
  const L = layout(D);
  let sty = opt.style || (() => { try { return localStorage.getItem('mec-style'); } catch (e) { return null; } })() || 'cell';
  const cell = sty === 'cell', G = cell ? cellGlyph : glyph;
  if (cell) L.nodes.forEach(n => { if (/recettore|canale|trasportatore/.test(n.tipo) && L.bands[n.ci].memb) n.h = L.bands[n.ci].h - 6; });
  const st = { mode: 'story', step: opt.step != null ? opt.step : -1, play: false, ko: new Set(), hid: null, sel: null, timer: 0, quizOk: 0 };
  const defs = `<defs>${Object.entries(ET).map(([k, [c]]) => k === 'inibisce'
    ? `<marker id="mk-${k}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M5 0 V10" stroke="${c}" stroke-width="3"/></marker>`
    : k === 'lega' ? `<marker id="mk-${k}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6"><circle cx="5" cy="5" r="4" fill="${c}"/></marker>`
      : `<marker id="mk-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${c}"/></marker>`).join('')}
    <filter id="mglow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>${cell ? cellDefs() : ''}</defs>`;
  const svgEdges = L.edges.map(e => { const k = ET[e.tipo] ? e.tipo : 'attiva', d = edgePath(L.byId.get(e.da), L.byId.get(e.a)); return `<g class="me" data-e="${e.i}"><path class="mep" id="mep-${opt.uid || ''}${e.i}" d="${d}" stroke="${ET[k][0]}" marker-end="url(#mk-${k})" ${k === 'trasloca' || k === 'rilascia' ? 'stroke-dasharray="7 5"' : ''}/>${e.etichetta ? `<text class="mel" x="${(L.byId.get(e.da).x + L.byId.get(e.a).x) / 2}" y="${(L.byId.get(e.da).y + L.byId.get(e.a).y) / 2 - 6}" text-anchor="middle">${H(e.etichetta)}</text>` : ''}</g>`; }).join('');
  const svgNodes = L.nodes.map(n => `<g class="mn" data-n="${H(n.id)}" tabindex="0" role="button" aria-label="${H(n.nome)}">${G(n)}<g class="mko" hidden><line x1="${n.x - 18}" y1="${n.y - 18}" x2="${n.x + 18}" y2="${n.y + 18}"/><line x1="${n.x + 18}" y1="${n.y - 18}" x2="${n.x - 18}" y2="${n.y + 18}"/></g><text class="mq" x="${n.x}" y="${n.y + 5}" text-anchor="middle" hidden>?</text></g>`).join('');
  const usedT = [...new Set(L.nodes.map(n => NT[n.tipo] ? n.tipo : 'proteina'))], usedE = [...new Set(L.edges.map(e => ET[e.tipo] ? e.tipo : 'attiva'))];
  el.innerHTML = `<div class="md">
    <div class="mdtabs" role="tablist"><button type="button" class="on" data-md="story">▶ Racconto</button><button type="button" data-md="ko">⊘ Esperimento: blocca una molecola</button><button type="button" data-md="quiz">? Mettiti alla prova</button><span class="mdzoom" role="group" aria-label="Zoom"><button type="button" data-z="-" aria-label="Rimpicciolisci">−</button><button type="button" data-z="fit" title="Adatta alla finestra">Adatta</button><button type="button" data-z="+" aria-label="Ingrandisci">+</button></span><span class="mdsty" role="group" aria-label="Stile del disegno"><button type="button" data-sty="cell" aria-pressed="${cell}">Cellula</button><button type="button" data-sty="schema" aria-pressed="${!cell}">Schema</button></span></div>
    <div class="mdsvgw"><svg class="mdsvg${cell ? ' cell' : ''}" viewBox="0 0 ${L.W} ${L.H}" style="width:${L.W}px;max-width:100%;min-width:${Math.round(Math.min(L.W, Math.max(640, L.W * 0.82)))}px;margin:0 auto" role="img" aria-label="${H(D.titolo || 'Schema del meccanismo')}">${defs}${L.bands.map((b, i) => cell ? cellBand(b, L.W, i, L.bands) : bandDeco(b, L.W)).join('')}<g class="mes">${svgEdges}</g><g class="mps"></g><g class="mns">${svgNodes}</g></svg></div>
    <div class="mdleg">${miniMap(D)}${usedT.map(t => `<span><i style="background:${NT[t][0]}"></i>${NT[t][1]}</span>`).join('')}${usedE.map(t => `<span><b style="color:${ET[t][0]}">${t === 'inibisce' ? '⊣' : t === 'lega' ? '•' : '→'}</b>${ET[t][1]}</span>`).join('')}</div>
    <div class="mdpanel"></div></div>`;
  const svg = el.querySelector('svg'), panel = el.querySelector('.mdpanel'), passi = D.passi || [];
  const $n = id => svg.querySelector(`.mn[data-n="${CSS.escape(id)}"]`);

  function highlight(nodes, edges) {
    const nn = new Set(nodes || []), ee = new Set(edges || []);
    const all = !nodes;
    svg.querySelectorAll('.mn').forEach(g => { const on = nn.has(g.dataset.n); g.classList.toggle('on', on); g.classList.toggle('dim', !all && !on); });
    svg.querySelectorAll('.me').forEach(g => { const i = +g.dataset.e, on = ee.has(i); g.classList.toggle('on', on); g.classList.toggle('dim', !all && !on); });
    const ps = svg.querySelector('.mps'); ps.innerHTML = '';
    for (const i of ee) {
      const e = L.edges[i]; if (!e) continue; const c = ET[e.tipo] ? ET[e.tipo][0] : '#2f9e44';
      if (e.tipo === 'inibisce') continue;
      for (let k = 0; k < 3; k++) { const p = document.createElementNS(NS, 'circle'); p.setAttribute('r', e.tipo === 'flusso' ? 4.5 : 5); p.setAttribute('fill', c); const am = document.createElementNS(NS, 'animateMotion'); am.setAttribute('dur', '1.6s'); am.setAttribute('repeatCount', 'indefinite'); am.setAttribute('begin', (k * 0.53).toFixed(2) + 's'); const mp = document.createElementNS(NS, 'mpath'); mp.setAttributeNS('http://www.w3.org/1999/xlink', 'href', '#mep-' + (opt.uid || '') + i); mp.setAttribute('href', '#mep-' + (opt.uid || '') + i); am.appendChild(mp); p.appendChild(am); ps.appendChild(p); }
    }
  }
  const edgesOf = p => { const ids = new Set(p.nodi || []); const ex = (p.archi || []).map(Number).filter(i => L.edges[i]); return ex.length ? ex : L.edges.filter(e => ids.has(e.da) && ids.has(e.a)).map(e => e.i); };
  function story() {
    const n = passi.length, i = st.step;
    if (i < 0) {
      highlight(null, []);
      panel.innerHTML = `<div class="mdnav"><button type="button" class="btn pri" data-a="play">▶ Guarda il meccanismo</button><button type="button" class="btn" data-a="next">Passo per passo</button><span class="small mut">${n} passi · tocca una molecola per la sua scheda</span></div>${D.sintesi ? `<p class="mdtxt">${H(D.sintesi)}</p>` : ''}${st.sel ? info(st.sel) : ''}`;
      return;
    }
    const p = passi[i]; highlight(p.nodi || [], edgesOf(p));
    const wr = el.querySelector('.mdsvgw'), xs = (p.nodi || []).map(id => L.byId.get(id)).filter(Boolean).map(n => n.x);
    if (xs.length && wr.scrollWidth > wr.clientWidth + 4) { const k = svg.getBoundingClientRect().width / L.W, cx = (Math.min(...xs) + Math.max(...xs)) / 2 * k; wr.scrollTo({ left: Math.max(0, cx - wr.clientWidth / 2), behavior: 'smooth' }); }
    panel.innerHTML = `<div class="mdnav"><button type="button" class="btn" data-a="prev" ${i <= 0 ? 'disabled' : ''} aria-label="Passo precedente">◀</button><button type="button" class="btn pri" data-a="${st.play ? 'pause' : 'play'}">${st.play ? '❚❚ Pausa' : '▶ Avanti da solo'}</button><button type="button" class="btn" data-a="next" ${i >= n - 1 ? 'disabled' : ''} aria-label="Passo successivo">▶</button><button type="button" class="btn sm" data-a="speak" title="Leggi ad alta voce">🔊</button><button type="button" class="btn sm" data-a="all">Vedi tutto</button>
      <div class="mdprog" aria-hidden="true">${passi.map((_, k) => `<i class="${k <= i ? 'on' : ''}" data-a="go" data-i="${k}"></i>`).join('')}</div><span class="small mut">Passo ${i + 1} di ${n}</span></div>
      <p class="mdtxt"><b>${i + 1}.</b> ${H(p.testo)}</p>${p.analogia ? `<p class="mdana">💡 <b>In parole semplici:</b> ${H(p.analogia)}</p>` : ''}${st.sel ? info(st.sel) : ''}`;
  }
  function info(id) {
    const n = L.byId.get(id); if (!n) return '';
    return `<div class="mdinfo"><b>${H(n.nome)}</b> <span class="small mut">${H((NT[n.tipo] || NT.proteina)[1])}${n.comp ? ' · ' + H((L.comps.find(c => c.id === n.comp) || {}).nome || '') : ''}</span>${n.info ? `<p>${H(n.info)}</p>` : ''}${opt.onMol && !/stimolo|esito|struttura|ione/.test(n.tipo) ? `<button type="button" class="btn sm" data-a="mol" data-id="${H(id)}">Apri in Molecole e farmaci</button>` : ''}</div>`;
  }
  /* esperimento: OR logico sulle frecce attivanti a partire dalle sorgenti */
  function koRun() {
    const inc = new Map(L.nodes.map(n => [n.id, []]));
    L.edges.forEach(e => inc.get(e.a).push(e));
    const src = L.nodes.filter(n => !inc.get(n.id).some(e => ACT.has(e.tipo))).map(n => n.id);
    const act = new Set(src.filter(id => !st.ko.has(id)));
    let ch = true; while (ch) { ch = false; for (const e of L.edges) if (ACT.has(e.tipo) && act.has(e.da) && !st.ko.has(e.a) && !act.has(e.a)) { act.add(e.a); ch = true; } }
    const off = L.nodes.filter(n => !act.has(n.id) && !st.ko.has(n.id)).map(n => n.id);
    const disin = L.edges.filter(e => e.tipo === 'inibisce' && (st.ko.has(e.da) || !act.has(e.da)) && act.has(e.a) && !st.ko.has(e.a)).map(e => e.a);
    svg.querySelectorAll('.mn').forEach(g => { const id = g.dataset.n; g.classList.toggle('ko', st.ko.has(id)); g.classList.toggle('off', off.includes(id)); g.classList.toggle('up', disin.includes(id)); g.classList.remove('dim', 'on'); g.querySelector('.mko').hidden = !st.ko.has(id); });
    svg.querySelectorAll('.me').forEach(g => { const e = L.edges[+g.dataset.e]; g.classList.toggle('off', st.ko.has(e.da) || off.includes(e.da)); g.classList.remove('dim', 'on'); });
    svg.querySelector('.mps').innerHTML = '';
    const nm = id => L.byId.get(id).nome;
    panel.innerHTML = `<p class="mdtxt">Tocca una molecola per <b>bloccarla</b> (come un knockout o un farmaco). Lo schema mostra cosa si spegne a valle e cosa viene liberato dall'inibizione.</p>
      ${st.ko.size ? `<div class="mdinfo"><p><b>Bloccato:</b> ${[...st.ko].map(nm).map(H).join(', ')}</p><p><b>Si spegne:</b> ${off.length ? off.map(nm).map(H).join(', ') : 'nulla, ci sono vie alternative'}</p>${disin.length ? `<p><b>Liberato dall'inibizione:</b> ${[...new Set(disin)].map(nm).map(H).join(', ')}</p>` : ''}
      <div class="mdnav">${opt.ask ? '<button type="button" class="btn sm" data-a="koask">Cosa succede davvero? Chiedi a Claude</button>' : ''}<button type="button" class="btn sm" data-a="koreset">Togli i blocchi</button></div><div class="mdko"></div></div>` : ''}`;
  }
  function quiz() {
    if (!st.hid) {
      const pool = L.nodes.filter(n => !/stimolo|esito|struttura/.test(n.tipo)).sort(() => Math.random() - 0.5).slice(0, Math.min(5, L.nodes.length));
      st.hid = new Map(pool.map(n => [n.id, false])); st.quizOk = 0; st.qsel = null;
    }
    highlight(null, []);
    svg.querySelectorAll('.mn').forEach(g => { const h = st.hid.has(g.dataset.n) && !st.hid.get(g.dataset.n); g.classList.toggle('hid', h); g.querySelector('.mq').hidden = !h; g.classList.toggle('qsel', st.qsel === g.dataset.n); });
    const left = [...st.hid.entries()].filter(([, ok]) => !ok).map(([id]) => id);
    if (!left.length) { panel.innerHTML = `<p class="mdtxt">✓ Tutte giuste (${st.hid.size}/${st.hid.size}). Ottimo: ora prova a raccontare il meccanismo a voce, senza guardare.</p><div class="mdnav"><button type="button" class="btn pri" data-a="qnew">Un altro giro</button></div>`; return; }
    const opts = left.map(id => L.byId.get(id).nome).sort();
    panel.innerHTML = `<p class="mdtxt">${st.qsel ? 'Che molecola è quella evidenziata?' : 'Tocca una delle molecole con il <b>?</b>, poi scegli il nome giusto.'}</p>${st.qsel ? `<div class="mdopts">${opts.map(o => `<button type="button" class="btn" data-a="qans" data-o="${H(o)}">${H(o)}</button>`).join('')}</div>` : ''}<p class="small mut">${st.hid.size - left.length}/${st.hid.size} indovinate</p><p class="msg mdq"></p>`;
  }
  function draw() { el.querySelectorAll('.mdtabs button').forEach(b => b.classList.toggle('on', b.dataset.md === st.mode)); svg.classList.toggle('kom', st.mode === 'ko'); svg.querySelectorAll('.mn').forEach(g => { g.classList.remove('ko', 'off', 'up', 'hid', 'qsel'); g.querySelector('.mko').hidden = true; g.querySelector('.mq').hidden = true; }); svg.querySelectorAll('.me').forEach(g => g.classList.remove('off')); if (st.mode === 'story') story(); else if (st.mode === 'ko') koRun(); else quiz(); }
  function stop() { st.play = false; clearTimeout(st.timer); }
  function tick() { if (!st.play) return; if (st.step >= passi.length - 1) { stop(); story(); return; } st.step++; story(); st.timer = setTimeout(tick, Math.max(3800, (passi[st.step].testo || '').length * 55)); }
  async function speak() { const t = await tts.p; const p = passi[st.step]; if (!t || !p) return; try { if (t.active()) await t.stop(); else await t.speak(p.testo + (p.analogia ? '. In parole semplici: ' + p.analogia : ''), { language: 'it' }); } catch (e) {} }

  el.onclick = async e => {
    const zb = e.target.closest('[data-z]');
    if (zb) { const base = Math.min(L.W, Math.max(640, L.W * 0.82)); let z = st.zoom || 1; z = zb.dataset.z === '+' ? Math.min(1.8, z * 1.25) : zb.dataset.z === '-' ? Math.max(0.3, z / 1.25) : 0; st.zoom = z || null;
      if (!z) { svg.style.minWidth = '0'; svg.style.width = '100%'; svg.style.maxWidth = '100%'; } else { svg.style.minWidth = '0'; svg.style.maxWidth = 'none'; svg.style.width = Math.round(base * z) + 'px'; } return; }
    const sb = e.target.closest('[data-sty]'); if (sb) { if (sb.dataset.sty === sty) return; try { localStorage.setItem('mec-style', sb.dataset.sty); } catch (er) {} stop(); render(el, D, Object.assign({}, opt, { style: sb.dataset.sty, step: st.step })); return; }
    const tb = e.target.closest('.mdtabs button[data-md]'); if (tb) { stop(); st.mode = tb.dataset.md; if (st.mode === 'quiz') st.hid = null; draw(); return; }
    const a = e.target.closest('[data-a]');
    if (a) {
      const k = a.dataset.a;
      if (k === 'play') { if (st.step >= passi.length - 1) st.step = -1; st.play = true; tick(); }
      else if (k === 'pause') { stop(); story(); }
      else if (k === 'next') { stop(); st.step = Math.min(passi.length - 1, st.step + 1); story(); }
      else if (k === 'prev') { stop(); st.step = Math.max(0, st.step - 1); story(); }
      else if (k === 'go') { stop(); st.step = +a.dataset.i; story(); }
      else if (k === 'all') { stop(); st.step = -1; story(); }
      else if (k === 'speak') speak();
      else if (k === 'mol' && opt.onMol) { const n = L.byId.get(a.dataset.id); opt.onMol(n.nome, n.tipo); }
      else if (k === 'koreset') { st.ko.clear(); koRun(); }
      else if (k === 'koask' && opt.ask) { const box = el.querySelector('.mdko'); a.disabled = true; box.innerHTML = '<p class="mut">Claude ci pensa…</p>'; try { const r = await opt.ask([...st.ko].map(id => L.byId.get(id).nome), D); box.innerHTML = `<p>${H(r)}</p>`; } catch (er) { box.innerHTML = `<p class="mut">${H(er && er.msg || 'Non riesco a chiederlo ora.')}</p>`; } a.disabled = false; }
      else if (k === 'qnew') { st.hid = null; quiz(); }
      else if (k === 'qans') { const ok = st.qsel && L.byId.get(st.qsel).nome === a.dataset.o; if (ok) { st.hid.set(st.qsel, true); st.qsel = null; quiz(); } else { const m = el.querySelector('.mdq'); if (m) m.textContent = 'No, riprova: pensa a cosa arriva prima e cosa dopo.'; } }
      return;
    }
    const g = e.target.closest('.mn'); if (!g) return;
    const id = g.dataset.n;
    if (st.mode === 'ko') { if (st.ko.has(id)) st.ko.delete(id); else st.ko.add(id); koRun(); }
    else if (st.mode === 'quiz') { if (st.hid.has(id) && !st.hid.get(id)) { st.qsel = id; quiz(); } }
    else { st.sel = st.sel === id ? null : id; story(); }
  };
  el.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.mn')) { e.preventDefault(); e.target.closest('.mn').dispatchEvent(new MouseEvent('click', { bubbles: true })); } };
  draw();
  el._md = { stop };
  return el._md;
}
window.MECD = { render, NT, ET, CT };
})();
