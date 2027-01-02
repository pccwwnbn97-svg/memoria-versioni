/* La scheda dell'aspetto (Impostazioni › Aspetto e lingua): temi pronti, colori liberi, forma, temi con un nome, file.
   Le modifiche si vedono subito su tutta l'app; la logica e i controlli sono in web/aspetto.js. */
(() => {
const A = window.ASPETTO, box = document.getElementById('aspBox'); if (!A || !box) return;
const PI = window.PIANO, H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const NSP = window.NS_PROFILE || {}, desk = () => !!(window.NS && window.NS.api);
let msg = '', coloriPrima = null; const aperti = new Set();
const PAL = { vivaci: ['Vivaci', ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263', '#0b7285', '#b8731a']], tenui: ['Tenui', ['#7d9cc0', '#c79a7b', '#82ab95', '#b8a76c', '#b98aa3', '#8f8fc0', '#a58f7d', '#6f9fa8']], terra: ['Terra', ['#8a5a2b', '#5f7a3a', '#a4441c', '#3f6b63', '#7a4a63', '#946b10', '#4f5b75', '#6b4a2e']], distinti: ['Facili da distinguere', ['#0072b2', '#d55e00', '#009e73', '#cc79a7', '#a67c00', '#3a8fc7', '#5b5b5b']] };
const pct = v => Math.round(+v * 100) + '%';
const forma = k => { const d = A.FORMA[k], v = A.stato.forma[k] || d.d; return `<label class="small">${H(T(d.t))} <select data-asf="${k}">${d.v.map((x, i) => `<option value="${x}"${x === v ? ' selected' : ''}>${H(k === 'ft' || k === 'fc' ? T(A.CARATTERI[x][0]) : d.nomi ? T(d.nomi[i]) : pct(x))}</option>`).join('')}</select></label>`; };
const pezza = (t, m) => { const c = Object.assign({}, A.ORIG[m], t.c); return `<span class="asp-p" aria-hidden="true" style="background:${c.bg};border-color:${A.mescola(c.bg, c.ink, .3)}"><i style="background:${c.he}"></i><i style="background:${c.menu || c.card}"></i><i style="background:${c.eo}"></i><b style="color:${c.ink}">Aa</b></span>`; };
const uguale = (a, b) => JSON.stringify(A.pulisciTema(a)) === JSON.stringify(A.pulisciTema(b));

function pronti() {
  const S = A.stato, m = A.modo();
  return ['chiaro', 'scuro'].map(q => `<div class="asp-g">${Object.entries(A.PRONTI).filter(([, p]) => p.m === q).map(([k, p]) => `<button type="button" class="asp-t" data-asp-pronto="${k}" aria-pressed="${m === q && uguale(S[q], p.t)}">${pezza(p.t, q)}<span>${H(T(p.n))}</span></button>`).join('')}</div>`).join('');
}
function colori() {
  const S = A.stato, m = A.modo(), t = S[m], V = getComputedStyle(document.documentElement), f = t.fondo || {};
  const ora = k => { const v = t.c[k] || (k in A.ORIG[m] ? A.ORIG[m][k] : A.hex(V.getPropertyValue({ link: '--link', menu: '--menu', ico: '--menu-ink', hl: '--hl' }[k]))); return A.hex(v) || A.ORIG[m].bg; };
  return `<div class="asp-c">${A.COLORI.map(([k, n]) => `<div class="asp-r"><span id="aspn-${k}">${H(T(n))}</span><input type="color" data-asc="${k}" value="${ora(k)}" aria-labelledby="aspn-${k}"><input type="text" data-ash="${k}" value="${ora(k)}" maxlength="7" spellcheck="false" autocomplete="off" aria-label="${H(T(n) + ', ' + T('codice'))}">${t.c[k] ? `<button type="button" class="lnk" data-asx="${k}" aria-label="${H(T('Togli questo colore') + ': ' + T(n))}">${H(T('Togli'))}</button>` : ''}</div>`).join('')}</div>
    <div class="row asp-f"><label class="small">${H(T('Sfondo'))} <select data-asb>${[['', 'Pieno'], ['sfumato', 'Sfumato'], ['immagine', 'Con una mia immagine']].map(([v, n]) => `<option value="${v}"${(f.tipo || '') === v ? ' selected' : ''}>${H(T(n))}</option>`).join('')}</select></label>
      ${f.tipo === 'sfumato' ? `<label class="small">${H(T('Secondo colore'))} <input type="color" data-asb2 value="${f.b}"></label><label class="small">${H(T('Direzione'))} <input type="range" data-asbg min="0" max="360" step="5" value="${f.gradi}"></label>` : ''}
      ${f.tipo === 'immagine' ? `<label class="btn sm">${H(T(S.img ? 'Cambia immagine' : 'Scegli un\'immagine'))} <input type="file" accept="image/*" data-asi hidden></label><label class="small">${H(T('Quanto si copre'))} <input type="range" data-asv min="50" max="95" value="${f.velo}"></label>` : ''}
      <label class="small">${H(T('Riquadri'))}: ${H(T('trasparenza'))} <input type="range" data-ast min="0" max="60" value="${100 - (t.tr || 100)}"></label></div>`;
}
function avvisi() {
  const m = A.modo(), L = A.avvisi(A.stato[m], m); if (!L.length) return '';
  return L.map(a => `<p class="asp-a small"><span>${H(T(a.testo))} ${H(T('Contrasto'))}: ${String(a.ora).replace('.', ',')}:1.</span> ${a.basta ? `<button type="button" class="btn sm" data-asn="${a.k}" data-v="${a.proposto}"><i class="asp-q" style="background:${a.proposto}"></i>${H(T('Usa il colore più vicino che si legge'))}</button>` : `<span>${H(T('Cambia lo sfondo o i riquadri: nessun colore si legge su tutti e due.'))}</span>`}</p>`).join('');
}
function salvati() {
  const L = Object.entries(A.stato.salvati).filter(([, s]) => !s.via);
  return `<div class="row"><label class="small asp-n">${H(T('Nome del tema'))} <input id="aspNome" maxlength="40" autocomplete="off"></label><button type="button" class="btn sm" data-as="salva">${H(T('Salva questo aspetto'))}</button><label class="btn sm">${H(T('Apri un file ricevuto'))} <input type="file" accept=".json,application/json" data-aso hidden></label></div>
    ${L.length ? `<ul class="asp-l">${L.map(([k, s]) => `<li>${pezza(s.t, s.m)}<b translate="no">${H(s.n)}</b><span class="row"><button type="button" class="btn sm" data-asu="${k}">${H(T('Usa'))}</button><button type="button" class="btn sm" data-asm="${k}">${H(T('Scarica il file'))}</button><button type="button" class="btn sm" data-ase="${k}">${H(T('Togli'))}</button></span></li>`).join('')}</ul>` : ''}
    <p class="small mut">${H(T('Il file contiene solo i colori e la forma. La tua immagine non parte.'))}</p>`;
}
const piega = (k, t, h) => `<details class="asp-d" data-aspd="${k}"${aperti.has(k) ? ' open' : ''}><summary>${H(T(t))}</summary>${h}</details>`;
function disegna() {
  if (box.contains(document.activeElement) && /^(color|range|text)$/.test(document.activeElement.type)) { parziale(); return; }
  const at = document.activeElement, chi = at && box.contains(at) ? [...at.attributes].filter(a => a.name.startsWith('data-as')).map(a => `[${a.name}="${a.value}"]`).join('') : '';
  const S = A.stato, sc = A.scelta(), m = A.modo();
  box.innerHTML = `<div class="row asp-su"><label class="small">${H(T('Colori'))} <select id="impTema"><option value="">${H(T('Come il sistema'))}</option><option value="light">${H(T('Chiari'))}</option><option value="dark">${H(T('Scuri'))}</option><option value="ora">${H(T('Scuri a un\'ora'))}</option></select></label>
      ${sc === 'ora' ? `<label class="small">${H(T('Scuri dalle'))} <input type="time" data-aso1 value="${S.dalle}"></label><label class="small">${H(T('alle'))} <input type="time" data-aso2 value="${S.alle}"></label>` : ''}
      <span class="sp"></span><button type="button" class="btn sm" data-as="annulla"${A.passi() ? '' : ' disabled'}>${H(T('Annulla'))}</button><button type="button" class="btn sm aspfisso" data-as="originale">${H(T('Torna all\'originale'))} <kbd>${/Mac|iP/.test(navigator.platform || '') ? '⌘⇧0' : 'Ctrl+⇧0'}</kbd></button></div>
    <p class="small" role="status" id="aspMsg">${H(msg)}</p>
    ${pronti()}
    <div id="aspAvv">${avvisi()}</div>
    ${piega('colori', m === 'scuro' ? 'Cambia i colori scuri' : 'Cambia i colori chiari', `<p class="small mut">${H(T('Chiari e scuri si cambiano ognuno per conto suo: adesso tocchi quelli che vedi.'))}</p><div id="aspCol">${colori()}</div>`)}
    ${piega('forma', 'Caratteri, forme e menu', `<div class="asp-fo">${Object.keys(A.FORMA).map(forma).join('')}</div>`)}
    ${desk() && Object.keys(NSP.esami || {}).length ? piega('esami', 'Colori degli esami', `<div class="asp-g">${Object.entries(PAL).map(([k, p]) => `<button type="button" class="asp-t" data-asesami="${k}"><span class="asp-p asp-pe" aria-hidden="true">${p[1].slice(0, 6).map(c => `<i style="background:${c}"></i>`).join('')}</span><span>${H(T(p[0]))}</span></button>`).join('')}</div>${coloriPrima ? `<p><button type="button" class="btn sm" data-asesami="">${H(T('Rimetti i colori di prima'))}</button></p>` : ''}<p class="small mut">${H(T('Il colore di un esame solo si cambia nei suoi Dati.'))}</p>`) : ''}
    ${piega('salvati', 'I miei temi', salvati())}`;
  document.getElementById('impTema').value = sc;
  const r = chi && box.querySelector(chi); if (r) r.focus({ preventScroll: true });
}
// mentre si muove un cursore o si scrive un codice, il campo non si ridisegna sotto le dita
function parziale() {
  const m = A.modo(), t = A.stato[m];
  document.getElementById('aspAvv').innerHTML = avvisi(); for (const i of box.querySelectorAll('[data-asc],[data-ash]')) { const k = i.dataset.asc || i.dataset.ash; if (i !== document.activeElement && t.c[k]) i.value = t.c[k]; }
  const n = box.querySelector('[data-as="annulla"]'); if (n) n.disabled = !A.passi();
}
const dice = t => { msg = t; disegna(); const e = document.getElementById('aspMsg'); if (e) e.textContent = t; };
const tema = (f, u) => { msg = ''; A.cambia(S => f(S[A.modo()], S), u); };

box.addEventListener('input', e => {
  const D = e.target.dataset, v = e.target.value;
  if (D.asc) tema(t => { t.c[D.asc] = v; }, 'c' + D.asc);
  else if (D.ash) { const h = A.hex(v); e.target.setAttribute('aria-invalid', String(!h)); if (h) tema(t => { t.c[D.ash] = h; }, 'c' + D.ash); }
  else if ('asb2' in D) tema(t => { t.fondo.b = v; }, 'b2'); else if ('asbg' in D) tema(t => { t.fondo.gradi = +v; }, 'bg');
  else if ('asv' in D) tema(t => { t.fondo.velo = +v; }, 'velo'); else if ('ast' in D) tema(t => { t.tr = 100 - v; }, 'tr');
});
box.addEventListener('change', async e => {
  const D = e.target.dataset, v = e.target.value;
  if (e.target.id === 'impTema') { msg = ''; A.scegli(v); return; }
  if (D.asf) { msg = ''; A.cambia(S => { S.forma[D.asf] = v; }); return; }
  if ('asb' in D) { tema(t => { if (!v) delete t.fondo; else t.fondo = v === 'sfumato' ? { tipo: v, b: A.mescola(t.c.bg || A.ORIG[A.modo()].bg, t.c.eo || A.ORIG[A.modo()].eo, .18), gradi: 160 } : { tipo: v, velo: 80 }; }); return; }
  if ('aso1' in D || 'aso2' in D) { A.cambia(S => { S['aso1' in D ? 'dalle' : 'alle'] = v; }); return; }
  if (D.ash && !A.hex(v)) { dice(T('Il codice di un colore è fatto così: #3d6fe0.')); return; }
  if ('asi' in D && e.target.files[0]) { try { const src = await riduci(e.target.files[0]); A.cambia(S => { S.img = src; }); dice(T('Immagine messa. Resta nei tuoi dati.')); } catch (er) { dice(T('Questa immagine non si apre. Provane un\'altra.')); } return; }
  if ('aso' in D && e.target.files[0]) { try { const r = A.leggi(await e.target.files[0].text()); A.usa(r); mettiVia(r); dice(T('Tema aperto e tenuto fra i tuoi. Con «Annulla» torna quello di prima.')); } catch (er) { dice(T(er.message)); } }
});
// un'immagine grande si rimpicciolisce qui: nei dati entra una copia leggera, senza i dati della foto (luogo, data)
async function riduci(file) {
  const u = URL.createObjectURL(file); try {
    const i = new Image(); i.src = u; await i.decode();
    for (const [L, q] of [[1600, .7], [1400, .6], [1200, .5], [900, .45], [600, .4]]) { const r = Math.min(1, L / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * r)); c.height = Math.max(1, Math.round(i.naturalHeight * r)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const s = c.toDataURL('image/jpeg', q); if (s.length <= A.MAXIMG) return s; }
    throw new Error('grande');
  } finally { URL.revokeObjectURL(u); }
}
const nuovo = () => 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const mettiVia = r => A.cambia(S => { S.salvati[nuovo()] = { n: r.n, m: r.m, t: r.t, forma: r.forma, ts: Date.now() }; });
const manda = s => window.CONDIVIDI.apri(window.CONDIVIDI.dono(T('Tema') + ' - ' + s.n, [T('Colori, caratteri e forme di Memoria. Dentro non ci sono altri dati tuoi.')], () => JSON.parse(A.esporta(s))));
async function esami(k) {
  const L = NSP.ordine && NSP.ordine.length ? NSP.ordine : Object.keys(NSP.esami || {}), c = {};
  if (k) { if (!confirm(T('Cambio il colore di tutti gli esami da fare? Puoi rimettere quelli di prima.'))) return; if (!coloriPrima) coloriPrima = Object.fromEntries(L.filter(x => NSP.esami[x]).map(x => [x, NSP.esami[x].c])); L.forEach((x, i) => { c[x] = PAL[k][1][i % PAL[k][1].length]; }); } else { Object.assign(c, coloriPrima); coloriPrima = null; }
  try { const r = await window.NS.api('setup/colori', { colori: c }); PI.nuovoProfilo(r.profilo); dice(T(k ? 'Colori degli esami cambiati.' : 'Colori di prima rimessi.')); } catch (e) { dice(e.message || String(e)); }
}
box.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const D = b.dataset, S = A.stato;
  if (D.aspPronto) { const p = A.PRONTI[D.aspPronto]; msg = ''; A.usa({ m: p.m, t: p.t }); }
  else if (D.asx) { tema(t => { delete t.c[D.asx]; }); }
  else if (D.asn) { tema(t => { t.c[D.asn] = D.v; }); }
  else if (D.as === 'annulla') { msg = ''; A.annulla(); }
  else if (D.as === 'originale') { if (!A.originale()) msg = T('Sono già i colori di partenza.'); else msg = T('Colori e forme di partenza. Con «Annulla» torna il tuo aspetto.'); disegna(); }
  else if (D.as === 'salva') { const i = document.getElementById('aspNome'), n = i.value.trim(); if (!n) { i.focus(); return; } const m = A.modo(); mettiVia({ n, m, t: S[m], forma: S.forma }); dice(T('Tema salvato.')); }
  else if (D.asu) { msg = ''; A.usa(S.salvati[D.asu]); }
  else if (D.asm) manda(S.salvati[D.asm]);
  else if (D.ase) { A.cambia(x => { x.salvati[D.ase] = { via: 1, ts: Date.now() }; }); dice(T('Tema tolto. Con «Annulla» torna.')); }
  else if ('asesami' in D) esami(D.asesami);
});
box.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.aspd; if (k) aperti[e.target.open ? 'add' : 'delete'](k); }, true);
window.addEventListener('memoria-aspetto', disegna);

/* ---------- nel piano: copia dei dati e telefono ---------- */
if (PI && PI.st) {
  let t = 0; A.salva = s => { PI.st.aspetto = JSON.parse(JSON.stringify(s)); clearTimeout(t); t = setTimeout(() => PI.save(), 400); };
  const guarda = () => { if (PI.st.aspetto) A.ricevi(PI.st.aspetto); }; guarda(); window.addEventListener('piano-update', guarda);
  if (A.stato.ts > ((PI.st.aspetto && PI.st.aspetto.ts) || 0)) A.salva(A.stato);
}
disegna();
if (window.COMANDI) {
  const R = window.COMANDI.registra;
  R({ id: 'originale', t: 'Torna all\'aspetto originale', altri: 'colori originali|ripristina i colori', tasti: /Mac|iP/.test(navigator.platform || '') ? '⌘⇧0' : 'Ctrl+⇧0', fai: () => A.originale() });
  R({ id: 'aspettoannulla', t: 'Annulla l\'ultima modifica all\'aspetto', altri: 'annulla tema', quando: () => A.passi() > 0, fai: () => A.annulla() });
  R(() => Object.entries(A.PRONTI).filter(([k]) => !/^originale/.test(k)).map(([k, p]) => ({ id: 'aspetto:' + k, t: 'Usa il tema', nome: T(p.n), altri: 'tema|aspetto', fai: () => A.usa({ m: p.m, t: p.t }) })));
  R(() => Object.entries(A.stato.salvati).filter(([, s]) => !s.via).map(([k, s]) => ({ id: 'aspetto:' + k, t: 'Usa il tema', nome: s.n, altri: 'tema|aspetto', fai: () => A.usa(s) })));
}
})();
