/* Il pulsante «Condividi», uguale ovunque (docs/CONDIVIDERE.md): <button data-condividi="<codice>">. I formati li fa web/condividi.js.
   Si vede prima che cosa c'è dentro. Le parti private (voti, note, diario…) partono spente, una per una, ogni volta.
   Poi tre strade: Scarica, Condividi (il menu del computer o del telefono; dove non c'è, scarica) e Copia.
   Niente collegamenti pubblici e nessun server: il file lo mandi tu.
   CONDIVIDI.registra(prefisso, id → { nome, parti: [{ k, t, privato, altri, blocchi }], formati?, extra? })
     blocchi: elenco per web/condividi.js, o funzione(scelte); altri: può essere materiale di altre persone;
     extra: { formato: [nome, estensione, tipo, (scelte) → testo, byte o Blob] }; zip: (scelte) → file da mettere insieme. */
(() => {
const C = window.CONDIVIDERE, PI = window.PIANO, LAB = window.LAB; if (!C || !PI || !LAB) return;
const H = LAB.H, T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), E = PI.E, ogg = x => (x && typeof x === 'object' ? x : {});
const LV = window.LAVORI, MI = () => window.MIEIUI, padre = k => (E[k] && E[k].padre) || k, app = () => window.memoriaApp || {};
const dice = t => window.ALBERO && window.ALBERO.dice(t), g = d => (/^\d{4}-\d{2}-\d{2}/.test(d || '') ? d.slice(0, 10).split('-').reverse().join('/') : '');
const reg = {}, registra = (p, f) => { reg[p] = f; }, leggi = (c, x) => { const i = c.indexOf(':'), f = reg[i < 0 ? c : c.slice(0, i)]; return f ? f(i < 0 ? '' : c.slice(i + 1), x) : null; };
const W = 'application/vnd.openxmlformats-officedocument.';
const FORMATI = { pdf: ['PDF', 'pdf', 'application/pdf'], word: ['Word', 'docx', W + 'wordprocessingml.document'], excel: ['Excel', 'xlsx', W + 'spreadsheetml.sheet'], csv: ['Tabella (CSV)', 'csv', 'text/csv'], testo: ['Testo', 'txt', 'text/plain'], zip: ['Cartella compressa, con tutto in ordine', 'zip', 'application/zip'] };
const accese = P => new Set(P.parti.filter(p => !p.privato && !p.spento).map(p => p.k));
function documento(P, s) {
  const S = P.parti.filter(p => s.has(p.k)), piu = S.filter(p => p.blocchi).length > 1;
  return { titolo: P.nome, sotto: P.sotto || '', largo: P.largo, blocchi: S.flatMap(p => { const b = typeof p.blocchi === 'function' ? p.blocchi(s) : p.blocchi || []; return piu && b.length && p.titolo !== false ? [{ h: T(p.t) }, ...b.map(x => (x.tab && !x.nome ? Object.assign({}, x, { nome: T(p.t) }) : x))] : b; }) };
}
function formatiDi(P, s) {
  const D = documento(P, s), o = []; if (P.zip) o.push('zip'); for (const k of Object.keys(P.extra || {})) if (P.extra[k][4]) o.push(k);
  for (const k of P.formati || ['pdf', 'word', 'testo']) o.push(k); if (!P.formati && C.tabelle(D).length) o.push('excel', 'csv');
  for (const k of Object.keys(P.extra || {})) if (!o.includes(k)) o.push(k); return o;
}
// i disegni si preparano solo quando servono: un blocco { fai } diventa { img, t, w0, h0 }
const completo = async D => Object.assign({}, D, { blocchi: (await Promise.all(D.blocchi.map(b => (b.fai ? b.fai().catch(() => null) : b)))).filter(Boolean) });
const pagina = async (P, s, k) => (P.pagine && P.pagine[k] ? P.pagine[k](s) : P.html ? P.html(s) : C.html(await completo(documento(P, s)), lingua()));
const nomeF = (P, k) => T(((P.extra || {})[k] || FORMATI[k])[0]);
// il file pronto: { nome, tipo, dati }. null: il PDF, qui, si fa dalla stampa
async function prepara(P, k, s) {
  const x = (P.extra || {})[k], f = x || FORMATI[k], D = k === 'word' ? await completo(documento(P, s)) : documento(P, s), pdf = k === 'pdf' || P.pagine && P.pagine[k]; let dati;
  if (pdf) { if (!app().pdf) return null; dati = daB64(await app().pdf(await pagina(P, s, k))); }
  else if (x) dati = await x[3](s); else if (k === 'word') dati = C.docx(D); else if (k === 'excel') dati = C.xlsx(D); else if (k === 'csv') dati = C.csv(D); else if (k === 'testo') dati = C.testo(D); else if (k === 'zip') dati = C.zip(await P.zip(s));
  return { nome: C.nomeFile(P.nome, f[1]), tipo: f[2], dati };
}
const lingua = () => (window.I18N && window.I18N.lang) || 'it', daB64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const bytes = async d => (typeof d === 'string' ? new TextEncoder().encode(d) : d instanceof Blob ? new Uint8Array(await d.arrayBuffer()) : d);
const aB64 = async d => { const u = await bytes(d); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const blob = f => (f.dati instanceof Blob ? f.dati : new Blob([f.dati], { type: f.tipo }));
async function scarica(f) {
  const b = blob(f);
  if (window.showSaveFilePicker && !window.memoriaApp) try { const h = await window.showSaveFilePicker({ suggestedName: f.nome }), w = await h.createWritable(); await w.write(b); await w.close(); return true; } catch (e) { if (e && e.name === 'AbortError') return false; }
  const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = f.nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000); return true;
}
// il menu del computer o del telefono; 'no' se qui non c'è
async function manda(f) {
  const b = blob(f); if (app().condividi) return (await app().condividi({ nome: f.nome, b64: await aB64(f.dati) })) ? 'si' : 'no';
  if (!navigator.share || !navigator.canShare || typeof File === 'undefined') return 'no'; const x = new File([b], f.nome, { type: f.tipo }); if (!navigator.canShare({ files: [x] })) return 'no';
  try { await navigator.share({ files: [x], title: f.nome }); return 'si'; } catch (e) { return e && e.name === 'AbortError' ? 'annullato' : 'no'; }
}
async function copia(P, s) {
  const im = P.extra && P.extra.png, D = documento(P, s), t = C.testo(D);
  if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) { const o = im ? { 'image/png': im[3](s) } : { 'text/plain': new Blob([t], { type: 'text/plain' }), 'text/html': new Blob([`<h1>${H(D.titolo)}</h1>` + C.corpo(D)], { type: 'text/html' }) }; try { await navigator.clipboard.write([new window.ClipboardItem(o)]); return; } catch (e) { if (im) throw e; } }
  await navigator.clipboard.writeText(t);
}
function stampa(h) {
  const f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.setAttribute('sandbox', 'allow-same-origin allow-modals'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; f.srcdoc = h;
  f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { dice(T('La stampa non è disponibile qui: scegli un altro formato.')); } setTimeout(() => f.remove(), 120000); }; document.body.appendChild(f);
}

/* ---------- la finestra ---------- */
let chiudi = null;
function apri(cod, formato, piu) {
  // una conversazione si legge solo quando serve (web/chatdati.js)
  const CV = window.CONVERSAZIONI, ch = typeof cod === 'string' && /^ch:[a-z0-9]/i.test(cod) ? cod.slice(3) : ''; if (ch && CV && CV.voce(ch) && !CV.corpo(ch)) { CV.carica(ch).then(c => (c ? apri(cod, formato, piu) : dice(T('Questa conversazione non si apre: riprova.')))); return; }
  const P = typeof cod === 'string' ? leggi(cod, piu) : cod; if (!P) return dice(T('Prima salva: poi si può condividere.'));
  // le pagine scritte a mano si leggono solo quando servono (web/pennaesce.js)
  if (P.pronto && !P.prontoFatto) { P.pronto().then(ok => { P.prontoFatto = 1; if (ok) apri(P, formato, piu); else dice(T('Qui non c\'è ancora niente di scritto.')); }, () => dice(T('Non ha funzionato: riprova.'))); return; }
  // le formule si disegnano anche nel file: prima si carica KaTeX, una volta sola; se non arriva resta il testo
  if (!window.katex && !P.fm && window.MATEMATICA && JSON.stringify(P.parti.concat(documento(P, accese(P)))).includes('$')) { P.fm = 1; window.MATEMATICA.carica().then(() => apri(P, formato, piu)); return; } if (chiudi) chiudi();
  const prima = document.activeElement, s = accese(P), w = document.createElement('div'); let F = formato || '', lavora = false, msg = '';
  w.className = 'chd cnd'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'cndT');
  const ck = p => `<label class="chd-ck"><input type="checkbox" data-cnd="${H(p.k)}"${s.has(p.k) ? ' checked' : ''}> <span>${H(T(p.t))}${p.n != null ? ` <small class="mut">${p.n}</small>` : ''}</span></label>`;
  const disegna = () => {
    const fo = formatiDi(P, s); if (!fo.includes(F)) F = fo[0]; const pub = P.parti.filter(p => !p.privato), pri = P.parti.filter(p => p.privato), altri = P.parti.some(p => p.altri && s.has(p.k)), D = documento(P, s), vuoto = !s.size || !D.blocchi.length && !P.zip && !P.extra, corpo = C.corpo(D), f = document.activeElement && w.contains(document.activeElement) && document.activeElement.dataset.cnd, aperta = w.querySelector('details') ? w.querySelector('details').open : true;
    w.innerHTML = `<div class="chd-c"><h2 id="cndT">${H(T('Condividi'))} <span translate="no">«${H(P.nome)}»</span></h2>
      ${P.parti.length > 1 || pri.length ? `<fieldset><legend>${H(T('Che cosa c\'è dentro'))}</legend>${pub.map(ck).join('')}</fieldset>` : ''}${pri.length ? `<fieldset class="cndp"><legend>${H(T('Privato: parte spento, lo accendi tu'))}</legend>${pri.map(ck).join('')}</fieldset>` : ''}
      ${altri ? `<p class="small warn">${H(T('Dentro può esserci materiale di altre persone: mandalo solo se puoi farlo. Le fonti restano scritte.'))}</p>` : ''}
      <label>${H(T('Formato'))} <select data-cnd="formato">${fo.map(k => `<option value="${k}"${k === F ? ' selected' : ''}>${H(nomeF(P, k))}</option>`).join('')}</select></label>
      <details${aperta ? ' open' : ''}><summary>${H(T('Anteprima'))}</summary><div class="cnda" tabindex="0" translate="no">${vuoto ? `<p class="mut">${H(T('Accendi almeno una parte.'))}</p>` : P.vista && s.has('d') ? `<div class="cndv">${P.vista()}</div>${s.size > 1 ? corpo : ''}` : corpo.length > 60000 ? C.corpo(Object.assign({}, D, { blocchi: D.blocchi.slice(0, 40).map(b => (b.tab ? Object.assign({}, b, { tab: b.tab.slice(0, 40) }) : b)) })) + '<p>…</p>' : corpo}</div></details>
      <p class="small cndm" role="status">${H(msg)}</p><div class="row chd-b"><button type="button" class="btn" data-cnd="chiudi">${H(T('Chiudi'))}</button><button type="button" class="btn" data-cnd="copia"${vuoto ? ' disabled' : ''}>${H(T('Copia'))}</button><button type="button" class="btn" data-cnd="manda"${vuoto ? ' disabled' : ''}>${H(T('Condividi'))}</button><button type="button" class="btn pri" data-cnd="scarica"${vuoto ? ' disabled' : ''}>${H(T('Scarica'))}</button></div></div>`;
    const a = f && [...w.querySelectorAll('[data-cnd]')].find(x => x.dataset.cnd === f); if (a) a.focus();
  };
  const di = t => { msg = T(t); const m = w.querySelector('.cndm'); if (m) m.textContent = msg; };
  const fine = () => { document.removeEventListener('keydown', tasto, true); w.remove(); chiudi = null; if (prima && prima.isConnected) prima.focus({ preventScroll: true }); };
  const tasto = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fine(); return; } if (e.key !== 'Tab') return; const L = [...w.querySelectorAll('input,select,summary,[tabindex="0"],button:not([disabled])')], i = L.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === L.length - 1 || i < 0) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } };
  w.addEventListener('change', e => { const k = e.target.dataset.cnd; if (k === 'formato') { F = e.target.value; return; } if (e.target.checked) s.add(k); else s.delete(k); msg = ''; disegna(); });
  w.addEventListener('click', async e => {
    if (e.target === w) return fine(); const b = e.target.closest('button'), a = b && b.dataset.cnd; if (!a) return; if (a === 'chiudi') return fine(); if (lavora) return; lavora = true; di('Un momento…');
    try {
      if (a === 'copia') { await copia(P, s); di('Copiato: incollalo dove vuoi.'); }
      else { const f = await prepara(P, F, s); if (!f) { stampa(await pagina(P, s, F)); di('Si apre la stampa: scegli «Salva come PDF».'); }
        else { const r = a === 'manda' ? await manda(f) : 'no'; if (r === 'si') di('Fatto.'); else if (r === 'annullato') di(''); else { const ok = await scarica(f); di(!ok ? '' : a === 'manda' ? 'Qui il menu per condividere non c\'è: ho scaricato il file, mandalo tu.' : 'File pronto.'); } } }
    } catch (er) { console.warn(er); di(er && er.detto ? er.detto : a === 'copia' ? 'Non riesco a copiare: scarica il file.' : 'Non ha funzionato: prova un altro formato.'); }
    lavora = false;
  });
  document.addEventListener('keydown', tasto, true); document.body.appendChild(w); chiudi = fine; disegna(); w.querySelector('[data-cnd="scarica"]:not([disabled]),[data-cnd]').focus();
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-condividi]'); if (b) { e.preventDefault(); let c = b.dataset.condividi; if (c.endsWith(':?')) c = corrente(c.slice(0, -1)); apri(c, b.dataset.cndf); } });
window.addEventListener('hashchange', () => { if (chiudi) chiudi(); });
const sel = i => { const x = document.getElementById(i); return x ? x.value : ''; };
const corrente = p => p + (p === 'mi:mz:' ? padre(sel('fcEx')) : p === 'mi:nt:' ? (window.GUIDA && window.GUIDA.vw && window.GUIDA.vw.path()) || '' : p === 'pa:' ? padre(sel('pdEx')) : p === 'er:' ? sel('erFEx') : p === 'mi:fg:' ? window.FOGLIETTIUI.stato().tav : '');

/* ---------- che cosa si può condividere ---------- */
// una cosa già scelta da mandare (un tema, una risposta, uno zaino): il suo file e l'anteprima di che cosa contiene
const dono = (nome, righe, o) => ({ nome, formati: [], parti: [{ k: 't', t: 'Contenuto', blocchi: righe.filter(Boolean).map(p => ({ li: p })) }], extra: { memoria: file(o) } });
const nomeMio = () => { try { return localStorage.getItem('memoria.lezione.soprannome') || ''; } catch (e) { return ''; } };
const file = (o, n) => ['File di Memoria', 'memoria', 'application/json', () => JSON.stringify(typeof o === 'function' ? o() : o, null, 1), n];
const righe = t => S(t).split(/\n{2,}/).map(p => ({ p })).filter(b => b.p.trim()), S = v => String(v == null ? '' : v);
const argo = u => { for (const e of Object.values(E)) for (const x of e.u) if (x[2] === u) return x[0]; return ''; };
const carte = (k, tutte) => Object.values(PI.cardsAll()).filter(c => c && c.q && (tutte || (c.ex ? padre(c.ex) : 'senza') === k));
const nomeDi = k => (E[k] && E[k].n) || ((window.DATI.voce(k) || { x: {} }).x.n) || (PI.lavori.di(k) || {}).n || '';
function mazzo(k, tutte) {
  const L = carte(k, tutte), t = [['Domanda', 'Risposta'].map(T), ...L.map(c => [c.q, c.a || ''])];
  return { nome: T('Flashcard') + (tutte ? '' : ' - ' + (nomeDi(k) || T('Senza esame'))), parti: [{ k: 'c', t: 'Flashcard', n: L.length, altri: L.some(c => c.src), blocchi: [{ tab: t }] }],
    extra: { apkg: ['Anki, con immagini e date', 'apkg', 'application/octet-stream', () => window.OCCUI.pacchetto(tutte ? null : k), 1], anki: ['Anki, solo testo', 'txt', 'text/plain', () => window.OCCUI.testoAnki(tutte ? null : k)], memoria: file(() => C.memoria('mz', T('Flashcard') + ' - ' + nomeDi(k), '', L.map(c => ({ q: c.q, a: c.a })))) } };
}
registra('pn', id => { const k = id || (window.PENNAUI && window.PENNAUI.doc() || {}).id; return k && window.PENNAESCE ? window.PENNAESCE.partiPdf(k) : null; });
registra('mi', id => {
  if (!MI()) return null; const t = id.slice(0, 2), k = id.slice(3), st = PI.st; if (t === 'mz') return mazzo(k, k === '*');
  const x = MI().trova(id) || (t === 'nt' && k ? { id, tipo: t, n: k.split(/[\\/]/).pop() } : null); if (!x) return null; const P = { nome: x.n, parti: [], extra: {} };
  if (t === 'sk') return window.SCHEMIESCE ? window.SCHEMIESCE.parti(k) : null;
  if (t === 'rl') return window.AULAESCE ? window.AULAESCE.parti(k) : null;
  if (t === 'am') return window.PENNAESCE ? window.PENNAESCE.partiMano(k) : null;
  if (t === 'tb') return window.TABELLEESCE ? window.TABELLEESCE.parti(k) : null;
  if (t === 'sc') { const s = st.miei.scritti[k]; P.parti = [{ k: 't', t: 'Testo', blocchi: [...righe(s.testo), ...(window.TABELLESTUDIO ? window.TABELLESTUDIO.blocchi(s.tb) : [])] }]; P.extra.memoria = file(() => MI().dati(x)); }
  else if (t === 'lz') { const l = window.LEZIONEUI.lezioneDi(st.lezioniMie[k]); P.sotto = [l.materia, l.da && T('Preparata da') + ' ' + l.da].filter(Boolean).join(' · '); P.parti = [{ k: 't', t: 'La spiegazione', blocchi: righe(l.testo) }, { k: 'p', t: 'Parole', blocchi: l.parole.length ? [{ tab: [['Parola', 'Spiegazione'].map(T), ...l.parole.map(z => [z.p, z.spieg])] }] : [] }, { k: 's', t: 'Schemi', blocchi: window.SCHEMIESCE ? (st.lezioniMie[k].schemi || []).map(window.SCHEMIESCE.vivo).filter(v => v && v.L.length).map(v => ({ fai: () => window.SCHEMIESCE.figura(v) })) : [] }, { k: 'd', t: 'Domande', blocchi: l.domande.map(z => ({ li: z.q })) }, { k: 'c', t: 'Flashcard', altri: (st.lezioniMie[k].carte || []).some(c => (st.cards[c] || {}).src), blocchi: l.carte.length ? [{ tab: [['Domanda', 'Risposta'].map(T), ...l.carte.map(c => [c.q, c.a])] }] : [] }].filter(p => p.blocchi.length);
    P.extra.memoria = file(() => { const o = Object.assign({}, l); return o; }, 1); P.extra.memoria[3] = s => JSON.stringify(Object.assign({}, l, s.has('p') ? {} : { parole: [] }, s.has('d') ? {} : { domande: [] }, s.has('c') ? {} : { carte: [] }, s.has('s') ? {} : { schemi: [] }, s.has('t') ? {} : { testo: '' }), null, 1); }
  else if (t === 'fg') { const M = window.FOGLIETTI.mucchi(st.fogli, k); P.parti = [{ k: 'f', t: 'Foglietti', altri: M.mucchi.flatMap(m => m.voci).concat(M.sparsi).some(z => z[1].chi), blocchi: righeFogli(MI().trova(id)) }]; P.extra.memoria = file(() => window.FOGLIETTI.esporta(st.fogli, k, nomeMio())); }
  else if (t === 'nt') { const N = Object.values(st.lettura.note).filter(n => n && n.path === k && !n.via).sort((a, b) => (a.pag || 0) - (b.pag || 0)), d = n => (n.pag ? T('Pagina') + ' ' + n.pag : ''); P.sotto = T('Fonte') + ': ' + x.n;
    const ha = n => S(n.testo || n.t).trim(), R = L => window.LETTURA.testoNote(L, '').split('\n').slice(2).filter(Boolean).map(r => ({ p: r })), ev = N.filter(n => n.a && n.a.exact);
    P.parti = [{ k: 'e', t: 'Pezzi evidenziati', altri: 1, n: ev.length, blocchi: s => R(ev.filter(n => !s.has('n') || !ha(n)).map(n => Object.assign({}, n, { testo: '' }))) }, { k: 'n', t: 'Le tue note', privato: 1, n: N.filter(ha).length, blocchi: R(N.filter(ha).map(n => Object.assign({}, n, { testo: ha(n) }))) }].filter(p => p.n); }
  else if (t === 'di') P.parti = [{ k: 'd', t: 'Diario', privato: 1, blocchi: diario(k) }];
  else if (t === 'sm') P.parti = [{ k: 's', t: 'Risultati delle simulazioni', privato: 1, blocchi: simulazioni(k) }];
  else if (t === 'nf') { const f = x.file || {}; if (!f.text) return f.path ? { nome: x.n, parti: [{ k: 't', t: 'Testo', altri: 1, blocchi: [{ p: x.n }] }], formati: [], extra: { md: ['Testo', 'md', 'text/markdown', () => window.GUIDA.desk().fs.readFile(f.path)] } } : null; P.parti = [{ k: 't', t: 'Testo', blocchi: righe(f.text) }]; }
  else { const m = MI().altro(); P.parti = [{ k: 't', t: 'Testo', blocchi: righe(window.MIEI.testo(st, x, m).split('\n').slice(2).join('\n')) }]; }
  return P;
});
const righeFogli = x => window.MIEI.testo(PI.st, x, MI().altro()).split('\n').slice(2).filter(r => r.trim()).map(r => (r.startsWith('- ') ? { li: r.slice(2) } : { h: r }));
const diario = id => Object.values(ogg(ogg((PI.st.lavori[id] || {}).dati).diario)).filter(r => r && r.testo && !r.via).sort((a, b) => S(a.d).localeCompare(S(b.d))).flatMap(r => [{ h: g(r.d) }, { p: r.testo }]);
const simulazioni = k => { const L = ((PI.st.proveEsame || {})[k] || {}).sim || []; return L.length ? [{ tab: [['Data', 'Punti', 'Massimo'].map(T), ...L.map(s => [g(s.d), s.tot, s.max])] }] : []; };
const moduli = k => (E[k] && E[k].modSep ? Object.keys(E).filter(i => E[i].padre === k) : E[k] ? [k] : []);
const padronanza = k => { const PD = window.PADRONANZA, L = PD ? moduli(k).flatMap(i => E[i].u.filter(u => u[2]).map(u => { const l = PD.livello(PI.st, u[2], PI.today()); return [u[0], T(l.nome), l.perche]; })) : []; return L.length ? [{ tab: [['Argomento', 'Livello', 'Perché'].map(T), ...L] }] : []; };
registra('pa', k => ({ nome: T('Padronanza') + ' - ' + nomeDi(k), parti: [{ k: 'p', t: 'Padronanza', blocchi: padronanza(k) }] }));
const errori = k => { const L = window.ERRORI.filtra(PI.st.weak, {}).map(x => x[1]).filter(e => !k || padre(e.ex) === k); return L.length ? [{ tab: [['Domanda', 'La tua risposta', 'La risposta giusta', 'Perché', 'Esame', 'Stato', 'Data'].map(T), ...L.map(e => [e.domanda, e.mia, e.giusta, e.perche, nomeDi(e.ex), T(e.stato === 'chiuso' ? 'Chiuso' : 'Aperto'), g(e.at)])] }] : []; };
const dubbi = k => Object.values(PI.st.dubbi || {}).filter(d => d && d.t && (!k || padre(d.ex) === k)).map(d => ({ li: d.t + (d.chiuso ? ' (' + T('chiuso') + ')' : '') }));
registra('er', k => ({ nome: T('Errori e dubbi') + (k ? ' - ' + nomeDi(k) : ''), largo: 1, parti: [{ k: 'e', t: 'Errori', blocchi: errori(k) }, { k: 'd', t: 'Dubbi', blocchi: dubbi(k) }].filter(p => p.blocchi.length) }));
// il Piano: le sessioni da oggi in poi, gli appelli e gli impegni
const sessioni = k => Object.entries((PI.P && PI.P.sess) || {}).filter(([d]) => d >= PI.today()).sort((a, b) => (a[0] < b[0] ? -1 : 1)).flatMap(([d, L]) => L.filter(s => !k || padre(s.id) === k).map(s => ({ d, s, t: E[s.id] ? PI.topic(s).t : '' })));
const pSess = k => { const L = sessioni(k); return L.length ? [{ tab: [['Data', 'Ora', 'Esame', 'Argomento', 'Minuti'].map(T), ...L.map(x => [g(x.d), x.s.ora || '', nomeDi(x.s.id), x.t, x.s.dur || ''])] }] : []; };
const appelli = k => Object.keys(E).filter(i => !k || padre(i) === k).filter(i => PI.exStatus(i) !== 'passed').flatMap(i => PI.appelliOf(i).filter(d => d >= PI.today()).map(d => ({ d, i }))).sort((a, b) => (a.d < b.d ? -1 : 1));
const pApp = k => { const L = appelli(k); return L.length ? [{ tab: [['Data', 'Esame'].map(T), ...L.map(x => [g(x.d), nomeDi(x.i)])] }] : []; };
const impegni = () => { const L = PI.st.eventi || []; return L.length ? [{ tab: [['Data', 'Ora', 'Impegno'].map(T), ...L.map(e => [g(e.d), e.ora || '', e.titolo])] }] : []; };
const senzaFine = t => t.replace(/END:VCALENDAR\r\n$/, '');
function calendario(s) {
  const a = PI.ics({ s: s.has('s'), a: s.has('a') }); return s.has('i') ? senzaFine(a) + window.EVENTI.ics(PI.st.eventi || []).replace(/^[\s\S]*?(?=BEGIN:VEVENT|END:VCALENDAR)/, '') : a;
}
registra('pl', () => ({ nome: T('Piano di studio'), largo: 1, parti: [{ k: 's', t: 'Sessioni', blocchi: pSess('') }, { k: 'a', t: 'Appelli', blocchi: pApp('') }, { k: 'i', t: 'Impegni', privato: 1, blocchi: impegni() }].filter(p => p.blocchi.length), extra: { ics: ['Calendario', 'ics', 'text/calendar', s => calendario(s), 1] } }));
registra('im', () => ({ nome: T('Impegni'), parti: [{ k: 'i', t: 'Impegni', blocchi: impegni() }], extra: { ics: ['Calendario', 'ics', 'text/calendar', () => window.EVENTI.ics(PI.st.eventi || []), 1] } }));
const conVoto = (t, r, k) => s => [{ tab: [t, ...r].map((x, i) => x.concat(s.has(k || 'v') ? [i ? x.voto || '' : T('Voto')] : [])) }];
const conV = (r, v) => { r.voto = v; return r; };
registra('st', () => { const SO = window.STORICO, L = SO.righe().map(t => conV([g(t.d), SO.nome(t.id), T(SO.esito(t))], SO.voto(t))); return { nome: T('Storico degli esami'), parti: [{ k: 's', t: 'Storico', n: L.length, titolo: false, blocchi: conVoto(['Data', 'Esame', 'Esito'].map(T), L) }, { k: 'v', t: 'Voti', privato: 1 }] }; });
const fatti = () => (window.DATI.voci() || []).filter(v => v.forma === 'sup').map(v => conV([v.x.n, v.x.cfu || '', g(v.x.d)], v.x.idoneita ? T('Idoneità') : S(v.x.voto)));
registra('su', () => ({ nome: T('Esami superati'), parti: [{ k: 's', t: 'Esami superati', titolo: false, blocchi: conVoto(['Esame', 'CFU', 'Data'].map(T), fatti()) }, { k: 'v', t: 'Voti', privato: 1 }] }));
registra('ma', () => ({ nome: T('Il tuo percorso'), formati: ['pdf'], html: async s => C.html({ titolo: T('Il tuo percorso'), largo: 1, blocchi: [{ img: 'data:image/png;base64,' + await aB64(await window.MAPPAUI.png(s.has('v'))), t: T('Mappa') }] }, lingua()), parti: [{ k: 'm', t: 'Mappa', titolo: false, blocchi: [{ p: T('La mappa, com\'è adesso sullo schermo.') }] }, { k: 'v', t: 'Voti', privato: 1 }], extra: { png: ['Immagine', 'png', 'image/png', s => window.MAPPAUI.png(s.has('v')), 1] } }));
// le statistiche come immagine: righe grandi, nei colori di adesso
function disegno(R) {
  const k = 2, w = 720, h = 90 + R.length * 46, c = document.createElement('canvas'), cs = getComputedStyle(document.body); c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.scale(k, k);
  x.fillStyle = cs.backgroundColor || '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = cs.color || '#111'; x.font = '700 24px system-ui,sans-serif'; x.fillText(T('Statistiche dello studio'), 28, 48); x.font = '17px system-ui,sans-serif';
  R.forEach((r, i) => { const y = 100 + i * 46; x.textAlign = 'left'; x.fillText(r[0], 28, y); x.textAlign = 'right'; x.fillText(S(r[1]), w - 28, y); x.globalAlpha = .2; x.fillRect(28, y + 14, w - 56, 1); x.globalAlpha = 1; });
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('immagine')))));
}
registra('sa', () => { const N = LAB.numeri(), R = N.filter(r => !r[2]).map(r => [T(r[1]), r[0]]), V = N.filter(r => r[2]); return { nome: T('Statistiche dello studio'), parti: [{ k: 's', t: 'Statistiche', titolo: false, blocchi: [{ tab: [['Che cosa', 'Quanto'].map(T), ...R] }] }, ...(V.length ? [{ k: 'v', t: 'Media dei voti', privato: 1, blocchi: V.map(r => ({ p: T(r[1]) + ': ' + r[0] })) }] : [])], extra: { png: ['Immagine', 'png', 'image/png', s => disegno(R.concat(s.has('v') ? V.map(r => [T(r[1]), r[0]]) : []))] } }; });
registra('pr', () => { const L = Object.values(PI.st.parole || {}).filter(v => v && !v.via); return { nome: T('Le mie parole'), parti: [{ k: 'p', t: 'Parole', n: L.length, blocchi: L.length ? [{ tab: [['Parola', 'Spiegazione', 'Esame'].map(T), ...L.map(v => [v.p, v.mia || v.def || '', nomeDi(v.ex)])] }] : [] }, { k: 'f', t: 'Frasi dove le hai trovate', altri: 1, blocchi: L.flatMap(v => (v.frasi || []).map(f => ({ cit: v.p + ': ' + f.t + (f.nome ? ' (' + f.nome + (f.pag ? ', p. ' + f.pag : '') + ')' : '') }))) }] }; });
const md = t => window.MATEFUORI.intorno(S(t), md0);   // le formule non si toccano
const md0 = t => S(t).replace(/```/g, '').split(/\n{2,}/).flatMap(p => (/^#{1,6}\s/.test(p) ? [{ h: p.split('\n')[0].replace(/^#+\s*/, '').replace(/[*_`]/g, '') }, ...(p.includes('\n') ? [{ p: p.slice(p.indexOf('\n') + 1) }] : [])] : [{ p }])).map(b => (b.p ? { p: b.p.replace(/\*\*([^*]+)\*\*/g, '$1') } : b)).filter(b => b.h || b.p.trim());
registra('ri', id => { const l = PI.lavori.di(id), L = PI.registroIA.voci(id); return l && { nome: T('Registro dell\'IA') + ' - ' + l.n, parti: [{ k: 'r', t: 'Registro dell\'IA', blocchi: [{ tab: [['Data', 'Capitolo', 'Tipo', 'Servizio'].map(T), ...L.map(v => [v.data, v.capitolo, T(window.TESI.TIPI_IA[v.tipo]), v.servizio])] }] }] }; });
registra('ch', id => { const c = window.GUIDA && window.GUIDA.conversazione(id); if (!c || !c.m.length) return null; const fo = c.m.flatMap(m => (m.src || []).map(x => ({ li: (x.title || x.url) + (x.title ? ': ' + x.url : '') }))); return { nome: c.t || T('Conversazione'), sotto: T('Conversazione con l\'IA: controlla sempre quello che dice.'), parti: [{ k: 'c', t: 'Conversazione', titolo: false, blocchi: c.m.flatMap(m => (m.r === 'user' ? [{ h: m.c }] : md(m.c))) }, { k: 'f', t: 'Fonti', blocchi: fo }].filter(p => p.blocchi.length) }; });

/* progetto, percorso, tesi, concorso: solo le parti conosciute, con i loro nomi */
const V = o => Object.values(ogg(o)).filter(x => x && !x.via), tab = (t, L) => (L.length ? [{ tab: [t.map(T), ...L] }] : []);
function partiLavoro(id) {
  const l = PI.lavori.di(id), d = ogg(l.dati), P = [], m = (k, t, b, x) => { if (b.length) P.push(Object.assign({ k, t, blocchi: b }, x)); }, PG = window.PROGETTO || {};
  m('s', 'Scheda', [{ p: [T({ progetto: 'Progetto', percorso: 'Percorso', tesi: 'Tesi', concorso: 'Concorso' }[l.tipo]), l.data && g(l.data)].filter(Boolean).join(' · ') }]); m('u', 'Argomenti', (l.u || []).map(u => ({ li: u[0] + (PI.argStato && PI.argStato(u[2]) ? ' ✓' : '') })));
  if (l.tipo === 'tesi' && d.riga && d.riga.testo) m('r', 'La tesi in una riga', [{ p: d.riga.testo }]);
  m('cap', 'Capitoli', (Array.isArray(d.capitoli) ? d.capitoli : []).flatMap(c => [{ li: c.t + (c.nota ? ': ' + c.nota : '') }, ...(window.SCHEMIESCE ? (c.sk || []).map(window.SCHEMIESCE.vivo).filter(v => v && v.L.length).map(v => ({ fai: () => window.SCHEMIESCE.figura(v) })) : []), ...(window.TABELLESTUDIO ? window.TABELLESTUDIO.blocchi(c.tb) : [])]));
  if (d.fonti && window.TESI) m('fon', 'Fonti', Object.values(window.TESI.pulisciFonti(d.fonti)).map(f => ({ li: window.TESI.testoBib(window.TESI.bibliografia(f, d.stile || 'apa')) })));
  m('dom', 'Domande e prove', V(d.domande).flatMap(x => [{ h: x.domanda }, ...[['Che cosa mi aspetto', x.attesa], ['Che cosa ho fatto', x.fatto], ['Che cosa ho trovato', x.trovato], ['Che cosa cambia', x.cambia]].filter(r => r[1]).map(r => ({ p: T(r[0]) + ': ' + r[1] }))]));
  m('art', 'Articoli', tab(['Titolo', 'Autori', 'Indirizzo', 'Nota'], V(d.letture).map(x => [x.titolo, x.autori, x.link, x.nota]))); m('dat', 'Dove stanno i dati', tab(['Nome', 'Dove', 'Versione', 'Note'], V(d.datiRicerca).map(x => [x.nome, x.dove, x.versione, x.note])), { privato: 1 });
  m('dub', 'Dubbi', V(d.dubbi).map(x => ({ li: x.testo + (x.risposta ? ' → ' + x.risposta : '') }))); m('pub', 'Pubblicazioni', V(d.pubblicazioni).map(x => ({ li: [x.titolo || x.t || x.n, x.rivista, x.stato && S(x.stato).replace(/_/g, ' ')].filter(Boolean).join(' · ') })).filter(x => x.li));
  m('per', 'Persone e contatti', tab(['Nome', 'Ruolo', 'Contatto'], V(d.persone).map(x => [x.nome, x.ruolo, x.contatto])), { privato: 1 }); m('inc', 'Incontri', V(d.incontri).flatMap(x => [{ h: [g(x.d), x.chi].filter(Boolean).join(' · ') }, ...[['Da chiedere', x.chiedere], ['Deciso', x.deciso]].filter(r => r[1]).map(r => ({ p: T(r[0]) + ': ' + r[1] })), ...(x.fare || []).map(f => ({ li: f.t + (f.entro ? ' (' + g(f.entro) + ')' : '') }))]), { privato: 1 });
  m('fare', 'Cose da fare', V(d.fare).map(x => ({ li: (x.fatto ? '✓ ' : '') + x.t + (x.entro ? ' (' + g(x.entro) + ')' : '') })));
  m('chi', 'Chi fa che cosa', tab(['Chi', 'Che cosa'], V(d.fare).filter(x => x.chi).map(x => [x.chi, x.t])), { privato: 1 }); if (typeof d.note === 'string' && d.note.trim()) m('not', 'Note', [{ p: d.note }], { privato: 1 });
  m('leg', 'Cose raccolte', (Array.isArray(d.legami) ? d.legami : []).filter(x => x && x.n).map(x => ({ li: T(window.PROGETTI.TIPI_LEGAMI[x.t] || 'File') + ': ' + x.n })));
  m('tap', 'Tappe', (Array.isArray(d.tappe) ? d.tappe : []).flatMap(x => [{ h: x.t + (x.fatto ? ' ✓' : '') }, ...[x.testo, x.curiosita, x.url].filter(Boolean).map(p => ({ p }))])); m('tno', 'Note delle tappe', (Array.isArray(d.tappe) ? d.tappe : []).filter(x => x.nota).map(x => ({ p: x.t + ': ' + x.nota })), { privato: 1 });
  if (l.tipo === 'concorso' && window.CONC_BANDO) { const BA = window.CONC_BANDO, B = BA.pulisci(d.bando); m('ban', 'Bando', tab(['Dato', 'Valore'], BA.CAMPI.map(([k, n]) => [T(n), BA.valore(B, k)]).filter(r => r[1] != null && typeof r[1] !== 'object').map(r => [r[0], g(r[1]) || S(r[1])])));
    const Q = Array.isArray(d.scritti) ? d.scritti : []; m('tem', 'Prove scritte', Q.flatMap(p => [{ h: g(p.d) || T('Prova scritta') }, { cit: p.traccia }, { p: p.risposta || '' }])); m('tev', 'Valutazioni delle prove', Q.flatMap(p => [...(p.voci || []).map((v, i) => ({ li: v + ': ' + ((p.voti || [])[i] || '–') + '/4' })), ...(p.note ? [{ p: p.note }] : [])]), { privato: 1 }); }
  m('dia', 'Diario', diario(id), { privato: 1 }); return P;
}
const lavoriDi = k => (MI() ? MI().tutti(k) : []).filter(x => x.tipo !== 'sm' && x.tipo !== 'di');
// un esame o un lavoro intero: ogni parte un file, in ordine; più la versione in un documento solo
function intero(k, letti) {
  const lav = LV.valido(k), v = lav ? PI.lavori.di(k) : window.DATI.voce(k); if (!v) return null; const nome = lav ? v.n : v.x.n, P = [], m = (c, t, b, x) => { if (b.length) P.push(Object.assign({ k: c, t, blocchi: b }, x)); };
  if (lav) P.push(...partiLavoro(k)); else {
    m('s', 'Scheda', tab(['Dato', 'Valore'], [['CFU', v.x.cfu], ['Modalità d\'esame', v.x.fmt], ['Anno', v.x.anno], ...(v.x.moduli || []).map(y => [T('Modulo') + ' ' + y.n, y.cfu ? y.cfu + ' CFU' : ''])].filter(r => r[1]).map(r => [T(r[0]), r[1]])));
    m('a', 'Appelli', pApp(k)); m('u', 'Argomenti', moduli(k).flatMap(i => [...(E[i].padre ? [{ h: E[i].n }] : []), ...E[i].u.map(u => ({ li: u[0] + (u[1] ? ' (' + u[1] + ')' : '') }))]));
    m('p', 'Padronanza', padronanza(k)); m('e', 'Errori', errori(k)); m('d', 'Dubbi', dubbi(k)); m('se', 'Sessioni', pSess(k)); m('sm', 'Risultati delle simulazioni', simulazioni(k), { privato: 1 }); if (v.forma === 'sup' && v.x.voto) m('vo', 'Voto', [{ p: S(v.x.voto) }], { privato: 1 });
    const TT = window.STORICO ? (PI.st.tentativi || []).filter(t => padre(t.id) === k).map(t => [g(t.d), T(window.STORICO.ESITI[t.esito] || t.esito), t.voto || '']) : []; m('te', 'Tentativi', tab(['Data', 'Esito', 'Voto'], TT), { privato: 1 }); }
  // le lezioni stanno in un archivio a parte: si leggono prima di aprire la finestra
  const daLeggere = window.AULAESCE ? lavoriDi(k).filter(x => x.tipo === 'rl' && !window.AULADATI.letta(x.id.slice(3))) : []; if (daLeggere.length && !letti) { const X = { nome, parti: P, pronto: async () => { for (const x of daLeggere) await window.AULAESCE.carica(x.id.slice(3)); Object.assign(X, intero(k, 1)); return true; } }; return X; }
  const B = lavoriDi(k).map(x => ({ x, P: reg.mi(x.id) })).filter(y => y.P && y.P.parti.length);
  for (const y of B) for (const p of y.P.parti) P.push({ k: 'w:' + y.x.id + ':' + p.k, t: y.x.tipo === 'nt' || y.P.parti.length > 1 ? y.P.nome + ' - ' + T(p.t) : y.P.nome, n: p.n, privato: p.privato, spento: p.spento, altri: p.altri, blocchi: typeof p.blocchi === 'function' ? s => p.blocchi(new Set([...s].filter(z => z.startsWith('w:' + y.x.id + ':')).map(z => z.slice(y.x.id.length + 3)))) : p.blocchi, di: y });
  return { nome, parti: P, zip: async s => {
    const o = [], n2 = n => S(n).padStart(2, '0'); let i = 0;
    for (const p of P) if (!p.di && s.has(p.k)) { const D = { titolo: nome + ' - ' + T(p.t), blocchi: p.blocchi }, a = n2(++i) + ' ' + T(p.t); o.push({ nome: a + '.docx', dati: C.docx(D) }); if (C.tabelle(D).length) o.push({ nome: a + '.xlsx', dati: C.xlsx(D) }); }
    for (const y of B) { const S1 = new Set(y.P.parti.filter(p => s.has('w:' + y.x.id + ':' + p.k)).map(p => p.k)); if (!S1.size) continue; const dir = [n2(i + 1) + ' ' + T('I miei lavori'), T(window.MIEI.GRUPPI[y.x.tipo] || window.MIEI.TIPI[y.x.tipo])]; for (const f of [(y.P.formati || ['word']).includes('word') ? 'word' : '', ...(y.P.insieme || Object.keys(y.P.extra || {}))].filter(Boolean)) { const r = await prepara(y.P, f, S1); if (r) o.push({ dir, nome: r.nome, dati: await bytes(r.dati) }); } }
    return o; } };
}
registra('ex', intero);

/* ---------- aprire un File di Memoria: prima si guarda, poi si aggiunge ---------- */
async function arriva(f) {
  if (!f) return; if (window.AULAESCE && f.slice && new TextDecoder().decode(await f.slice(0, 2).arrayBuffer()) === 'PK') return window.AULAESCE.arriva(f);   // una lezione intera è uno zip
  if (f.size > C.MAX) return dice(T('Il file è troppo grande (più di 5 MB).')); const t = await f.text(), r = C.leggiMemoria(t);
  if (!r.ok) { if (/^memoria-(lezione|nonhocapito|zaino)$/.test(r.altro || '') && window.LEZIONEUI) { location.hash = 'spiega'; setTimeout(() => window.LEZIONEUI.arriva(f), 80); return; } if (r.altro === 'memoria-foglietti' && window.FOGLIETTIUI) return fogli(t); return dice(T(r.errore)); }
  const l = r.lavoro; if (l.lezione) { location.hash = 'spiega'; setTimeout(() => window.LEZIONEUI.anteprima({ ok: true, lezione: l.lezione, avvisi: r.avvisi }), 80); return; }
  if (l.schema && window.SCHEMIESCE) return window.SCHEMIESCE.arriva(l.nome, l.schema, r.avvisi);
  if (l.penna && window.PENNAESCE) return window.PENNAESCE.chiedi(l.che, l.nome, l.penna, r.avvisi);
  if (l.tabella && window.TABELLEESCE) return window.TABELLEESCE.arriva(l.nome, l.tabella, r.avvisi);
  if (l.fogli) { const u = JSON.parse(t); return fogli(JSON.stringify(u.dati)); }
  const L = window.DATI.voci().filter(v => l.che !== 'mz' || E[v.k]).map(v => [v.k, v.x.n, 1]).concat(l.che === 'mz' ? [] : PI.lavori.tutti().map(x => [x.id, x.n, 1])), n = l.carte.length;
  const s = await window.CHIEDI({ titolo: 'Aggiungere questo file ai tuoi lavori?', testo: [...r.avvisi.map(T), T('È di un\'altra persona? Controllalo. Finché non accetti, non cambia niente.')].join(' '), percorsi: [[window.MIEI.TIPI[l.che] || 'Appunto', l.nome + (n ? ' · ' + n + ' ' + T('flashcard') : '')], ['Anteprima', n ? l.carte.slice(0, 3).map(c => c.q + ' → ' + c.a).join('\n').slice(0, 400) : l.testo.slice(0, 400)]], campi: [{ k: 'ex', t: 'Per', tipo: 'scelta', voci: [['', 'Nessuno'], ...L] }], si: 'Aggiungi' });
  if (!s) return; if (n) { const k = PI.addCards(l.carte.map(c => ({ q: c.q, a: c.a, ex: moduli(s.ex)[0] || s.ex, u: null }))); dice(k.length + ' ' + T('flashcard aggiunte.')); return; }
  const id = MI().nuovo({ n: l.nome, testo: l.testo, ex: s.ex }); MI().apri('sc:' + id);
}
async function fogli(t) { const FG = window.FOGLIETTI, r = FG.leggi(t); if (!r.ok) return dice(T(r.errore)); location.hash = 'foglietti'; setTimeout(() => window.FOGLIETTIUI.arriva(t), 80); }
window.CONDIVIDI = { apri, corrente, registra, leggi, prepara, documento, accese, formatiDi, arriva, scarica, manda, stampa, file, dono };
document.addEventListener('change', e => { const i = e.target; if (i && i.dataset && i.dataset.cndapri) { const f = i.files[0]; i.value = ''; arriva(f); } });
})();
