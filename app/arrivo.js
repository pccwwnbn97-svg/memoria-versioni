/* Trascina qui (docs/STRUTTURA.md): un file, una foto o uno screenshot, trascinato o incollato ovunque nell'app, o preso dal telefono.
   L'app chiede dove metterlo: copia nella cartella di una materia, usa solo adesso, aggiungi a un lavoro. L'originale non si tocca mai.
   Trascinando su una voce del menu la destinazione è già quella. Dove non ci sono cartelle (telefono) il file resta nella memoria
   dell'app, su quel dispositivo. Si legge il contenuto solo per copiarlo: nessun file viene eseguito. */
(() => {
const PI = window.PIANO, LAB = window.LAB, LV = window.LAVORI, PJ = window.PROGETTI; if (!PI || !LAB || !LV) return;
const H = LAB.H, T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), ceCartelle = () => !!(window.CARTELLE && window.CARTELLE.attive() && !(window.NS_INFO && window.NS_INFO.isExample)), api = (n, b) => window.NS.api(n, b);
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10), dice = t => window.ALBERO && window.ALBERO.dice(T(t));
const peso = n => (n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : (n / 1e6).toFixed(1).replace('.', ',') + ' MB'), foto = n => /\.(png|jpe?g|gif|webp|avif|bmp)$/i.test(n);

/* ---------- mandare un file al programma, a pezzi ---------- */
const PEZZO = 6e6, leggi = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(new Error('Non riesco a leggere il file.')); r.readAsDataURL(b); });
async function manda(f, dove) { const id = nid().replace(/[^a-z0-9]/g, ''); let i = 0, r; do { const p = f.slice(i * PEZZO, (i + 1) * PEZZO), fine = (i + 1) * PEZZO >= f.size; r = await api('fs/carica', { id, i, b64: p.size ? await leggi(p) : '', fine, dove, nome: nomeDi(f) }); i++; if (fine) return r; } while (i < 1000); }
// uno screenshot incollato si chiama «image.png»: meglio il giorno e l'ora
const pad = n => String(n).padStart(2, '0'), nomeDi = f => { if (f.name && !/^image\.\w+$/.test(f.name)) return f.name; const d = new Date(); return `${T('Schermata')} ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}.${pad(d.getMinutes())}.${pad(d.getSeconds())}.${((f.type || '').split('/')[1] || 'png').replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '')}`; };
/* ---------- senza cartelle: la memoria dell'app ---------- */
let dbp = null; const base = () => dbp || (dbp = new Promise(ok => { if (!window.indexedDB) return ok(null); const r = window.indexedDB.open('memoria-allegati', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }));
async function tieni(f) { const b = await base(); if (!b) throw new Error('Qui non riesco a conservare file.'); const k = nid(); await new Promise((ok, no) => { const t = b.transaction('f', 'readwrite'); t.objectStore('f').put({ n: nomeDi(f), b: f }, k); t.oncomplete = ok; t.onerror = () => no(new Error('Lo spazio dell\'app è finito: il file non è stato aggiunto.')); }); return 'qui:' + k; }
async function prendi(p) { const b = await base(); return b && new Promise(ok => { const q = b.transaction('f').objectStore('f').get(p.slice(4)); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); }
async function apri(p) {
  if (!/^qui:/.test(p)) { if (!ceCartelle() || !window.GUIDA) return dice('I file si aprono dal computer.'); window.GUIDA.viewFile(p); return; }
  const x = await prendi(p); if (!x) return dice('Questo file sta su un altro dispositivo.'); const u = URL.createObjectURL(x.b); if (foto(x.n) && window.ZOOM) { mostra(u, x.n); return; } const a = document.createElement('a'); a.href = u; a.download = x.n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4);
}
const mostra = (u, n) => window.ZOOM.figura(u, n);

/* ---------- le destinazioni ---------- */
const cartellaDi = k => { const C = ceCartelle() ? window.CARTELLE.cartelleDi(k) : []; return C.length ? C[0].dir : ''; };
// la materia o il progetto aperto adesso
function aperto() { const p = location.hash.slice(1).split('/')[0], k = ['esame', 'progetto', 'percorso', 'tesi', 'concorso'].includes(p) && window.PAGINA_LAVORO ? window.PAGINA_LAVORO.corrente() : ''; if (k) return k; const f = window.GUIDA && window.GUIDA.vw && window.GUIDA.vw.aperto && window.GUIDA.vw.aperto() ? window.GUIDA.vw.path() : ''; return f ? (voci().find(([x]) => { const d = cartellaDi(x); return d && f.startsWith(d + '/'); }) || [''])[0] : ''; }
const voci = () => (window.DATI ? window.DATI.voci() : []).map(v => [v.k, v.x.n]).concat(PI.lavori.tutti().map(v => [v.id, v.n]));
const progetti = () => PI.lavori.tutti().filter(v => PJ && PJ.leggero(v)), appunti = () => (window.MIEIUI ? window.MIEIUI.tutti() : []).filter(x => x.tipo === 'sc');
// un allegato in più in un progetto o in un appunto
function allega(dest, x) {
  const [t, id] = [dest.slice(0, 2), dest.slice(3)]; if (t === 'lv') return window.PROGETTIUI.lega(id, { t: 'fl', id: x.p, n: x.n });
  const s = PI.st.miei.scritti[id]; if (!s || s.via) return false; s.all = (s.all || []).concat({ n: x.n, p: x.p }); s.ts = Date.now(); PI.save(); if (window.MIEIUI) { document.querySelectorAll(`[data-mle="${id}"]`).forEach(f => { const q = f.querySelector('[data-arrall]'); if (q) q.outerHTML = allegati(dest, s.all); }); } return true;
}
async function inLavoro(F, dest) {
  if (dest === 'lv:') dest = 'lv:' + window.PROGETTIUI.crea(nomeDi(F[0]).replace(/\.\w+$/, ''), LV.tipoDi(aperto()) === 'esame' ? aperto() : '', 'altro'); if (dest === 'sc:') dest = 'sc:' + window.MIEIUI.nuovo({ n: nomeDi(F[0]).replace(/\.\w+$/, ''), ex: aperto() });
  const dir = ceCartelle() && dest.startsWith('lv') ? cartellaDi(dest.slice(3)) : ''; for (const f of F) { const r = ceCartelle() ? await manda(f, dir) : { path: await tieni(f), nome: nomeDi(f) }; allega(dest, { n: r.nome, p: r.path }); }
  if (window.MIEIUI) window.MIEIUI.ridisegna(); return dest;
}
async function inCartella(F, dir) { const N = []; for (const f of F) N.push((await manda(f, dir)).nome); await window.CARTELLE.leggi(dir).catch(() => {}); if (window.ALBERO) window.ALBERO.disegna(); window.dispatchEvent(new Event('cartelle')); dice(T(N.length === 1 ? 'Copiato:' : 'Copiati:') + ' ' + N.join(', ')); }
async function soloAdesso(F) { const f = F[0]; if (!ceCartelle()) { const u = URL.createObjectURL(f); if (foto(nomeDi(f))) mostra(u, nomeDi(f)); else dice('I file si aprono dal computer.'); return; } for (const x of F.slice(1)) await manda(x, 'adesso'); const r = await manda(f, 'adesso'); window.GUIDA.viewFile(r.path); }

/* ---------- la domanda ---------- */
let W = null;
function chiudi() { if (!W) return; const p = W._prima; W.remove(); W = null; document.removeEventListener('keydown', tasti, true); if (p && p.isConnected && p.focus) p.focus({ preventScroll: true }); }
const tasti = e => { if (!W) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudi(); } else if (e.key === 'Tab') { const L = [...W.querySelectorAll('input:not(:disabled),select,button:not(:disabled)')], i = L.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === L.length - 1 || i < 0) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } } };
const opz = (L, v) => L.map(([k, n]) => `<option value="${H(k)}"${k === v ? ' selected' : ''}>${H(n)}</option>`).join('');
function chiedi(F) {
  chiudi(); const k = aperto(), C = ceCartelle() ? voci().map(([x, n]) => [x, n, cartellaDi(x)]).filter(x => x[2]) : [], P = progetti(), A = appunti().slice(0, 300), propC = C.find(x => x[0] === k), eP = P.find(v => v.id === k), come = !ceCartelle() ? 'lav' : propC ? 'cart' : eP ? 'lav' : C.length ? 'cart' : 'lav';
  W = document.createElement('div'); W.className = 'chd arrd'; W._prima = document.activeElement; W.setAttribute('role', 'dialog'); W.setAttribute('aria-modal', 'true'); W.setAttribute('aria-labelledby', 'arrT');
  const riga = (v, t, resto) => `<div class="arrs"><label><input type="radio" name="come" value="${v}"${come === v ? ' checked' : ''}> <b>${H(T(t))}</b></label>${resto}</div>`;
  W.innerHTML = `<form class="chd-c"><h2 id="arrT">${H(T(F.length === 1 ? 'Dove metto questo file?' : 'Dove metto questi file?'))}</h2><ul class="arrl" translate="no">${F.slice(0, 6).map(f => `<li>${H(nomeDi(f))} <span class="small mut">${peso(f.size)}</span></li>`).join('')}${F.length > 6 ? `<li>+ ${F.length - 6}</li>` : ''}</ul>
    ${ceCartelle() ? riga('cart', 'Copia nella cartella', `<select name="cart" aria-label="${H(T('Cartella'))}">${opz(C, k)}<option value="?">${H(T('Un\'altra cartella…'))}</option></select>`) : ''}
    ${F.length === 1 && window.TABELLEESCE && window.TABELLEESCE.adatto(nomeDi(F[0])) ? riga('tab', 'Apri come tabella', `<span class="small mut">${H(T('Ci lavori su una copia.'))}</span>`) : ''}
    ${riga('ora', 'Usa solo adesso', `<span class="small mut">${H(T(ceCartelle() ? 'Si apre e non resta in nessuna cartella.' : 'Si apre e basta.'))}</span>`)}
    ${riga('lav', 'Aggiungi a un lavoro', `<select name="lav" aria-label="${H(T('Lavoro'))}">${P.length ? `<optgroup label="${H(T('Progetti'))}">${opz(P.map(v => ['lv:' + v.id, v.n]), 'lv:' + k)}</optgroup>` : ''}${A.length ? `<optgroup label="${H(T('Appunti'))}">${opz(A.map(x => [x.id, x.n]))}</optgroup>` : ''}<option value="sc:">${H(T('Un appunto nuovo'))}</option><option value="lv:">${H(T('Un progetto nuovo'))}</option></select>`)}
    <p class="small mut">${H(T(ceCartelle() ? 'È una copia: l\'originale resta dov\'è.' : 'Resta su questo dispositivo: nel file per l\'altro dispositivo viaggia solo il nome.'))}</p><p class="small chd-m" role="alert" hidden></p>
    <div class="row chd-b"><button type="button" class="btn" data-arrno="1">${H(T('Annulla'))}</button><button type="submit" class="btn pri">${H(T('Continua'))}</button></div></form>`;
  document.body.appendChild(W); document.addEventListener('keydown', tasti, true); W.querySelector('input:checked').focus();
  W.addEventListener('click', e => { if (e.target === W || e.target.closest('[data-arrno]')) chiudi(); }); W.addEventListener('change', e => { const s = e.target.closest('select'); if (s) s.closest('.arrs').querySelector('input').checked = true; });
  W.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target.elements, c = f.come.value, b = W.querySelector('[type=submit]'); b.disabled = true;
    await prova(async () => { if (c === 'cart') { let d = f.cart.value; if (d === '?') { chiudi(); d = await window.SCEGLICARTELLA('~'); if (!d) return; } else d = cartellaDi(d); await inCartella(F, d); } else if (c === 'tab') { chiudi(); await window.TABELLEESCE.daFile(F[0], aperto()); } else if (c === 'ora') { chiudi(); await soloAdesso(F); } else { const d = await inLavoro(F, f.lav.value); dice('Aggiunto al lavoro.'); if (!aperto() || d !== 'lv:' + aperto()) { if (d.startsWith('lv')) location.hash = LV.href(d.slice(3), 'materiale').slice(1); else window.MIEIUI.apri(window.MIEIUI.trova(d)); } } chiudi(); }, t => { if (!W) return dice(t); const m = W.querySelector('.chd-m'); m.textContent = T(t); m.hidden = false; b.disabled = false; });
  });
}
async function prova(f, male) { try { return await f(); } catch (e) { (male || dice)(e.message || String(e)); } }
const entra = (F, dest) => { F = [...F].filter(Boolean).slice(0, 100); if (!F.length) return; if (F.length === 1 && /\.memoria$/i.test(F[0].name || '') && window.CONDIVIDI) return window.CONDIVIDI.arriva(F[0]);   // un file di Memoria ha già la sua domanda
  if (!dest && F.length === 1 && location.hash === '#tabelle' && window.TABELLEESCE && window.TABELLEESCE.adatto(nomeDi(F[0]))) return window.TABELLEESCE.daFile(F[0]);
  if (!dest) return chiedi(F); return prova(async () => { if (dest.dir) await inCartella(F, dest.dir); else { await inLavoro(F, dest.lav); dice('Aggiunto al lavoro.'); } }); };
// una voce del menu come destinazione: una cartella, una materia con la sua cartella, un progetto
function daAlbero(t) { const r = t && t.closest && t.closest('[data-alb] [data-id]'); if (!r || !window.ALBERO.nodo) return null; const n = window.ALBERO.nodo(r.dataset.id); if (!n) return null; if (n.dir) return { dir: n.fs, r }; const k = n.k || (/^v:([^/]+)/.exec(n.id) || [])[1]; if (!k) return null; const d = cartellaDi(k); return d ? { dir: d, r } : progetti().some(v => v.id === k) ? { lav: 'lv:' + k, r } : null; }

/* ---------- trascinare e incollare ---------- */
const conFile = e => !!e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files'), luce = r => { for (const x of document.querySelectorAll('.arrqui')) if (x !== r) x.classList.remove('arrqui'); if (r) r.classList.add('arrqui'); document.body.classList.toggle('arrivo', !!r); };
const suo = e => e.target.closest && e.target.closest('[data-arrsuo]');   // un foglio che tiene da sé le immagini (web/schemiui.js)
document.addEventListener('dragover', e => { if (!conFile(e) || suo(e) || e.target.closest && e.target.closest('input[type=file]')) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; const a = daAlbero(e.target); luce(a ? a.r : document.body); }, true);
document.addEventListener('dragleave', e => { if (!e.relatedTarget) luce(null); }, true); window.addEventListener('dragend', () => luce(null));
document.addEventListener('drop', e => {
  if (!conFile(e) || suo(e) || e.target.closest && e.target.closest('input[type=file]')) return; e.preventDefault(); e.stopPropagation(); luce(null);
  const I = [...(e.dataTransfer.items || [])], cart = I.some(x => x.webkitGetAsEntry && (x.webkitGetAsEntry() || {}).isDirectory); const F = [...e.dataTransfer.files].filter((f, i) => !(I[i] && I[i].webkitGetAsEntry && (I[i].webkitGetAsEntry() || {}).isDirectory)); if (cart) dice('Le cartelle intere non si trascinano: scegli la cartella dal Materiale.'); entra(F, daAlbero(e.target));
}, true);
// si incolla un'immagine solo quando negli appunti non c'è anche del testo: quello va dove stai scrivendo
document.addEventListener('paste', e => { const d = e.clipboardData; if (!d || !d.files || !d.files.length || [...d.types].includes('text/plain')) return; e.preventDefault(); entra(d.files); });
/* ---------- dal telefono (e da chi non trascina): un pulsante, con la fotocamera ---------- */
const pulsante = dest => `<label class="btn">${H(T('Aggiungi una foto o un file'))} <input type="file" multiple hidden data-arrfile="${H(dest || '')}"></label>`;
document.addEventListener('change', e => { const t = e.target; if (!t.dataset || t.dataset.arrfile == null || !t.files.length) return; const F = [...t.files], d = t.dataset.arrfile; t.value = ''; entra(F, d ? { lav: d } : null); });
function allegati(dest, L) { return `<div data-arrall="1"><p class="small"><b>${H(T('Allegati'))}</b></p>${(L || []).length ? `<ul class="pjf">${L.map((x, i) => `<li><button type="button" class="lnk" data-arrapri="${H(x.p)}" translate="no">${H(x.n)}</button> <button type="button" class="lnk small" data-arrvia="${H(dest)}|${i}" aria-label="${H(T('Togli') + ' ' + x.n)}">${H(T('Togli'))}</button></li>`).join('')}</ul>` : ''}${pulsante(dest)}</div>`; }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-arrapri],[data-arrvia]'); if (!b) return; e.preventDefault(); if (b.dataset.arrapri) return apri(b.dataset.arrapri); const [d, i] = b.dataset.arrvia.split('|'), s = PI.st.miei.scritti[d.slice(3)]; if (!s) return; s.all.splice(+i, 1); s.ts = Date.now(); PI.save(); b.closest('[data-arrall]').outerHTML = allegati(d, s.all); });
// un file da tenere con un lavoro, senza domande: { n, p }; e l'indirizzo per mostrarlo, se è un'immagine
async function conserva(f) { if (ceCartelle()) { const r = await manda(f, ''); return { n: r.nome, p: r.path }; } return { n: nomeDi(f), p: await tieni(f) }; }
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp' };
async function immagine(p) { if (/^tb:/.test(p)) return window.TABELLESTUDIO ? window.TABELLESTUDIO.immagine(p.slice(3)) : ''; if (!foto(p) && !/^qui:/.test(p)) return ''; let b; if (/^qui:/.test(p)) { const x = await prendi(p); b = x && x.b; } else if (ceCartelle() && window.GUIDA && window.GUIDA.fsOk()) { try { b = new Blob([await window.GUIDA.desk().fs.readFile(p)], { type: MIME[p.split('.').pop().toLowerCase()] }); } catch (e) { return ''; } } if (!b) return ''; return 'data:' + (b.type || 'image/png') + ';base64,' + await leggi(b); }
window.ARRIVO = { entra, chiedi, apri, pulsante, allegati, aperto, conserva, immagine };
})();
