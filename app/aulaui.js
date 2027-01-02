/* «Sono a lezione» nella pagina: si registra e intanto si scrive (modulo puro web/aula.js, archivio web/auladati.js, dopo la lezione web/aulaascolta.js).
   - Il tempo va avanti anche se l'audio si interrompe: così i minuti delle righe restano giusti e il buco si vede, con inizio e fine.
   - L'audio si salva ogni cinque secondi. Se un pezzo non si scrive resta in attesa e si riprova.
   - Si vede sempre che sta registrando, anche cambiando pagina; niente notifiche e niente gioco (html.in-aula). */
(() => {
const AU = window.AULA, AD = window.AULADATI, PI = window.PIANO, LAB = window.LAB; if (!AU || !AD || !PI || !LAB) return;
const H = LAB.H, T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), R0 = document.documentElement, box = () => (ospite && ospite.isConnected ? ospite : document.getElementById('aulaBox'));
let ora = () => Date.now(), ospite = null, A = null;   // A = { id, d } la lezione aperta nella pagina
let R = null;   // quella in corso: { id, d, stato: 'registra'|'pausa'|'ferma'|'scrive', base, da, rec, flusso, seg, i, ultimo, attesa, buco, mess }
const tempo = () => (R ? R.base + (R.da ? (ora() - R.da) / 1000 : 0) : 0), cifra = s => Math.round(s * 10) / 10;
const dice = t => window.ALBERO && window.ALBERO.dice(T(t));
const RG = window.REGISTRA, micro = () => RG.c();
const avviso = () => (mobile() ? 'Tieni Memoria aperta e lo schermo acceso: se cambi app o blocchi il telefono, la registrazione si ferma.' : 'Se chiudi il coperchio o il computer va in stop, la registrazione si ferma.'), altrove = () => (!mobile() ? '' : /Android/.test(navigator.userAgent || '') ? 'Puoi anche registrare con il registratore del telefono e importare qui il file, dopo.' : 'Puoi anche registrare con Memo Vocali e importare qui il file, dopo.');
const mobile = () => /iPad|iPhone|iPod|Android/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/* ---------- partire, fermarsi ---------- */
async function inizia(id, registra) {
  if (R) { if (R.id !== id) dice('C\'è già una lezione in corso.'); return false; } const d = await AD.dati(id), fine = AU.durata(d); let base = fine;
  // ripresa dopo una chiusura: il tempo passato resta come buco, così i minuti corrispondono alla lezione vera
  if (d.ult && ora() - d.ult < 4 * 36e5 && fine) { base = cifra(fine + Math.max(0, (ora() - d.ult) / 1000)); if (d.seg.length && base - fine > 2) d.buchi.push({ da: cifra(fine), a: base, p: 'chiusa' }); }
  if (!d.t0) d.t0 = ora(); R = { id, d, stato: 'scrive', base, da: ora(), attesa: [], i: 0, mess: '' }; d.ric = 1; d.ult = ora(); delete d.fine; AD.batti(id); R0.classList.add('in-aula'); R.t = setInterval(giro, 1000); AD.salva(id); schermo(); if (registra) await avvia(); disegna(true); return true;
}
async function avvia(zitto) {
  const q = R; if (!q || q.rec || q.parte) return false; if (!micro()) { q.mess = 'Qui non si può registrare: gli appunti funzionano lo stesso.'; testa(); return false; } q.parte = true; testa(); let m;
  if (q.chiude) await q.chiude;   // il tratto di prima si sta ancora chiudendo: prima si segna il buco, poi si riparte
  try { m = await RG.apri(); } catch (e) { q.parte = false; if (R !== q) return false; if (!zitto || !q.buco) q.mess = e.detto || 'Il microfono non parte: forse lo usa un\'altra app. Intanto puoi scrivere.'; testa(); return false; }
  const { rec, flusso: f } = m; q.parte = false; if (R !== q) { RG.libera(f); return false; }
  if (q.stato === 'pausa') { q.da = ora(); } const s = { k: AU.nuovoId(), da: cifra(tempo()), dur: 0, n: 0, mime: m.mime, b: 0 }; if (q.buco) { if (s.da > q.buco.da) { q.d.buchi.push({ da: q.buco.da, a: s.da, p: q.buco.p }); q.persi = { da: q.buco.da, a: s.da, p: q.buco.p }; } q.buco = null; }
  q.d.seg.push(s); Object.assign(q, { rec, flusso: f, seg: s, i: 0, ultimo: ora(), stato: 'registra', mess: '', nascosta: false });
  rec.ondataavailable = e => { if (!e.data || !e.data.size) return; if (R === q) { q.ultimo = ora(); q.attesa.push({ s, n: q.rec === rec ? q.i++ : s.n + q.attesa.filter(x => x.s === s).length, b: e.data, fine: q.rec === rec || q.fine ? cifra(tempo()) : cifra(Math.min(tempo(), s.da + s.dur + AU.PEZZO)) }); svuota(q); } };
  rec.onerror = () => { if (R === q && q.rec === rec) interrompi('micro'); }; for (const t of f.getAudioTracks ? f.getAudioTracks() : f.getTracks()) t.onended = () => { if (R === q && q.rec === rec) interrompi('micro'); };
  rec.start(AU.PEZZO * 1000); livello(f); AD.salva(q.id); schermo(); testa(); return true;
}
// i pezzi si scrivono in fila; se uno non passa si aspetta e si riprova, senza perderlo
const svuota = q => q.scrive || (q.scrive = scriviPezzi(q).finally(() => { q.scrive = null; }));   // chi arriva mentre si scrive aspetta la stessa fila
async function scriviPezzi(q) {
  { while (q.attesa.length) { const x = q.attesa[0]; try { await AD.pezzo(q.id, x.s.k, x.n, x.b); } catch (e) { q.pieno = e && e.code === 'ENOSPC'; q.mess = q.pieno ? 'Lo spazio è finito: libera un po\' di spazio. Gli ultimi minuti sono in attesa, non chiudere l\'app.' : 'Non riesco a salvare l\'audio: riprovo fra poco. Non chiudere l\'app.'; q.guasto = true; testa(); break; }
    q.attesa.shift(); if (q.guasto) { q.guasto = q.pieno = false; q.mess = ''; testa(); } x.s.n = x.n + 1; x.s.b += x.b.size; if (x.fine) x.s.dur = cifra(Math.max(x.s.dur, x.fine - x.s.da)); q.d.ult = ora(); AD.salva(q.id); AD.tocca(q.id, q.d); } }
}
function spegni(q) { const r = q.rec, f = q.flusso; q.rec = null; q.flusso = null; if (q.zitto) { q.zitto(); q.zitto = null; } return RG.spegni(r, f); }
// l'audio si è fermato da solo: si segna da quando, e si prova subito a riprendere
async function interrompi(p) { const q = R; if (!q || !q.rec) return; const s = q.seg, n = q.d.seg.indexOf(s); q.buco = { da: cifra(s.da + s.dur), p }; q.stato = 'ferma'; q.mess = ''; testa(); await (q.chiude = (async () => { await spegni(q); await svuota(q); if (!s.n && n >= 0) q.d.seg.splice(q.d.seg.indexOf(s), 1); q.buco.da = s.n ? cifra(s.da + s.dur) : s.da; AD.salva(q.id); })()); q.chiude = null; if (R !== q) return; testa(); if (!document.hidden) await avvia(true); }
async function pausa() { const q = R; if (!q) return; if (q.stato === 'pausa') { q.da = ora(); q.stato = q.rec ? 'registra' : q.buco ? 'ferma' : 'scrive'; if (q.rec) { q.ultimo = ora(); try { q.rec.resume(); } catch (e) { interrompi('micro'); } } } else { q.base = tempo(); q.da = 0; if (q.rec) try { q.rec.requestData(); q.rec.pause(); } catch (e) { /* si vede al controllo */ } q.stato = 'pausa'; } AD.salva(q.id); testa(); }
async function fine() {
  const q = R; if (!q || q.fine) return; q.fine = true; const t = tempo(); riga(true); await spegni(q); await svuota(q); if (q.attesa.length) { q.fine = false; q.stato = 'ferma'; q.buco = null; testa(); return; }   // spazio finito: si resta qui finché l'audio non è al sicuro
  q.base = t; q.da = 0; if (q.buco && t - q.buco.da > 2) q.d.buchi.push({ da: q.buco.da, a: cifra(t), p: q.buco.p }); q.d.seg = q.d.seg.filter(s => s.n); q.d.fine = cifra(t); delete q.d.ric; clearInterval(q.t); if (q.wl) q.wl.release().catch(() => {}); R = null; AD.batti(''); R0.classList.remove('in-aula'); segnale(); await AD.salva(q.id); AD.tocca(q.id, q.d); PI.save(); if (ospite && window.FOGLIOUI) window.FOGLIOUI.congeda(); if (window.AULAASCOLTA) await window.AULAASCOLTA.finita(q.id); apri(q.id);
}
/* ---------- ogni secondo ---------- */
let giri = 0;
function giro() {
  const q = R; if (!q) return; giri++; if (giri % 5 === 0) { AD.batti(q.id); q.d.ult = ora(); if (q.attesa.length) svuota(q); if (giri % 15 === 0) AD.salva(q.id); } if (q.rec && q.stato === 'registra' && (ora() - q.ultimo > 12000 || q.rec.state === 'inactive')) interrompi(q.nascosta ? 'nascosta' : 'micro');
  if (giri % 60 === 1 && q.rec) AD.spazio().then(s => { if (R !== q || s == null) return; const min = Math.floor(s / (AU.MBORA * 1e6 / 60)); q.poco = min < 60 ? min : null; testa(); }); segnale(); const b = box(), o = b && b.querySelector('[data-auora]'); if (o) o.textContent = AU.mmss(tempo());
}
document.addEventListener('visibilitychange', () => { const q = R; if (!q) return; if (document.hidden) { q.nascosta = true; try { if (q.rec && q.rec.state === 'recording') q.rec.requestData(); } catch (e) { /* niente */ } AD.salva(q.id); } else { schermo(); giro(); if (q.stato === 'ferma' && !q.rec) avvia(true); setTimeout(() => { if (R === q && ora() - q.ultimo < 12000) q.nascosta = false; }, 14000); } });
window.addEventListener('beforeunload', e => { if (R && (R.rec || R.attesa.length)) { riga(true); AD.salva(R.id); e.preventDefault(); e.returnValue = ''; } });
async function schermo() { const q = R; if (!q || !navigator.wakeLock || document.hidden) return; try { q.wl = await navigator.wakeLock.request('screen'); } catch (e) { /* il dispositivo non lo permette */ } }
function livello(f) { const q = R; q.zitto = RG.livello(f, v => { const e = box() && box().querySelector('[data-auliv] i'); if (e) e.style.transform = `scaleX(${v})`; }, () => R === q); }
// fuori dalla pagina della lezione resta un segnale, che riporta qui
function segnale() { let e = document.getElementById('aulaSegno'); const q = R, qui = q && box() && !box().closest('[hidden]') && box().querySelector('[data-auora]'); if (!q || qui) { if (e) e.remove(); return; } if (!e) { e = document.createElement('a'); e.id = 'aulaSegno'; document.body.appendChild(e); } e.href = '#aula/' + q.id; e.className = q.stato === 'registra' ? 'on' : ''; const t = (q.stato === 'registra' ? T('Sto registrando') : q.stato === 'ferma' ? T('Registrazione ferma') : T('Lezione in corso')) + ' · ' + AU.mmss(tempo()); if (e.textContent !== t) e.textContent = t; }

/* ---------- le righe ---------- */
// la riga che si sta scrivendo prende il minuto del primo carattere
let nuova = null;   // { rid, s }
function riga(chiudi) { const b = box(), t = b && b.querySelector('[data-aunuova]'); if (t && nuova && R) { const r = R.d.righe[nuova.rid]; if (r) { r.t = t.value; r.ts = ora(); } } if (chiudi) nuova = null; }
function scriviRiga(rid, t) { const r = R.d.righe[rid] || (R.d.righe[rid] = { s: nuova && nuova.rid === rid ? nuova.s : cifra(tempo()), t: '', ts: 0 }); r.t = t; r.ts = ora(); AD.annota(R.id, rid, Object.assign({}, r)); clearTimeout(scriviRiga.t); scriviRiga.t = setTimeout(() => { if (R) AD.salva(R.id); }, 1200); }
function aCapo() { const b = box(), t = b.querySelector('[data-aunuova]'); if (!t.value.trim() && !nuova) return; riga(true); AD.salva(R.id); disegnaRighe(); const n = box().querySelector('[data-aunuova]'); n.value = ''; n.style.height = ''; n.focus({ preventScroll: true }); n.scrollIntoView && n.scrollIntoView({ block: 'nearest' }); }
function segna(k) { const r = nuova && R.d.righe[nuova.rid]; if (r) { if (r.k === k) delete r.k; else r.k = k; r.ts = ora(); AD.annota(R.id, nuova.rid, Object.assign({}, r)); } else { const id = AU.nuovoId(); R.d.righe[id] = { s: cifra(tempo()), t: '', k, ts: ora() }; } AD.salva(R.id); disegnaRighe(); const e = box().querySelector('[data-aukn]'); if (e) e.textContent = T(k === 'imp' ? 'Segnato come importante.' : 'Segnato: non ho capito.'); }
async function daFoto(f, dove) { const u = URL.createObjectURL(f), i = new Image(); try { await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = u; }); const k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); await mettiFoto(c.toDataURL('image/jpeg', 0.82), dove); } catch (e) { dice('Questa immagine non si legge.'); } finally { URL.revokeObjectURL(u); } }
let quando = null;   // il minuto in cui si è premuto «Foto», non quello in cui la foto è pronta
async function mettiFoto(url, s) { const q = R; if (!q) return; const f = await AD.mettiFoto(url); q.d.righe[AU.nuovoId()] = { s: cifra(s == null ? tempo() : s), t: '', f, ts: ora() }; await AD.salva(q.id); disegnaRighe(); }

/* ---------- la schermata ---------- */
const bt = (k, t, c, piu) => `<button type="button" class="btn ${c || ''}" data-au="${k}"${piu || ''}>${H(T(t))}</button>`, cresce = t => { t.style.height = 'auto'; t.style.height = Math.min(320, t.scrollHeight + 2) + 'px'; };
const buco = b => `<li class="au-b"><span class="au-m">${AU.mmss(b.da)}–${AU.mmss(b.a)}</span><span>${H(T('Qui manca l\'audio'))}: ${H(T(AU.PERCHE[b.p]))}.</span></li>`;
function testa() {
  const b = box(), e = b && b.querySelector('[data-autesta]'), q = R; if (!e || !q || !A || A.id !== q.id) return; const c = { registra: 'Sto registrando', pausa: 'In pausa', ferma: 'La registrazione si è fermata', scrive: q.parte ? 'Aspetto il microfono: se compare una domanda, scegli Consenti' : 'Solo appunti, senza audio' }[q.stato], f = document.activeElement && e.contains(document.activeElement) && document.activeElement.dataset.au;
  e.innerHTML = `<div class="au-t" data-stato="${q.stato}"><span class="au-p" aria-hidden="true"></span><b data-auora translate="no">${AU.mmss(tempo())}</b><span role="status">${H(T(c))}</span>${q.stato === 'registra' ? `<span class="au-l" data-auliv aria-hidden="true"><i></i></span>` : ''}</div>${q.stato === 'ferma' || q.mess ? `<p class="warn" role="alert">${H(T(q.mess || 'L\'audio è salvo fino a qui. Gli appunti continuano; il pezzo che manca resta segnato.'))}</p>` : ''}${q.poco != null && !q.pieno ? `<p class="warn">${H(T('Lo spazio sta per finire: minuti rimasti'))}: ${q.poco}</p>` : ''}${q.persi ? `<p class="warn" role="alert">${H(T('La registrazione è ripartita. Manca l\'audio da'))} ${AU.mmss(q.persi.da)} ${H(T('a'))} ${AU.mmss(q.persi.a)}: ${H(T(AU.PERCHE[q.persi.p]))}. ${bt('visto', 'Ho visto', 'sm')}</p>` : ''}${q.mess && !q.rec && altrove() ? `<p class="small">${H(T(altrove()))}</p>` : ''}
    <div class="row au-c">${q.stato !== 'pausa' && !q.rec ? bt('registra', q.d.seg.length ? 'Riprendi la registrazione' : 'Registra', 'pri') : ''}${bt('pausa', q.stato === 'pausa' ? 'Riprendi' : 'Pausa')}${bt('fine', 'Fine lezione')}</div>`;
  if (f) { const x = e.querySelector(`[data-au=${f}]`); if (x) x.focus({ preventScroll: true }); } segnale();
}
function disegnaRighe() {
  const b = box(), u = b && b.querySelector('[data-aurighe]'); if (!u || !R || !A || A.id !== R.id) return; const L = AU.righe(R.d).filter(r => !nuova || r.id !== nuova.rid).map(r => [r.s, `<li class="au-r${r.k ? ' ' + r.k : ''}" data-aur="${r.id}"><span class="au-m" translate="no">${AU.mmss(r.s)}</span><div>${r.k ? `<span class="au-k">${H(T(AU.SEGNO[r.k]))}</span>` : ''}${r.f ? `<img alt="${H(T('Foto al minuto'))} ${AU.mmss(r.s)}" data-auf="${r.f}" src="${H(AD.img(r.f))}">` : ''}<textarea rows="1" data-aurt="${r.id}" aria-label="${H(T('Riga al minuto'))} ${AU.mmss(r.s)}">${H(r.t)}</textarea></div></li>`]).concat(R.d.buchi.map(x => [x.da, buco(x)])).sort((a, c) => a[0] - c[0]);
  const f = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.aurt; u.innerHTML = L.map(x => x[1]).join(''); u.querySelectorAll('textarea').forEach(cresce); if (f) { const t = u.querySelector(`[data-aurt="${f}"]`); if (t) t.focus({ preventScroll: true }); } const k = b.querySelector('[data-aukn]'); if (k) { const r = nuova && R.d.righe[nuova.rid]; k.textContent = r && r.k ? T(AU.SEGNO[r.k]) : ''; }
  for (const i of u.querySelectorAll('[data-auf]')) if (!i.getAttribute('src')) AD.foto(i.dataset.auf).then(s => { if (s) i.src = s; });
}
function disegna(fuoco) {
  const b = box(), q = R; if (!b || !q || !A || A.id !== q.id) return; const x = AD.di(q.id), G = window.GUIDA; riga();
  b.innerHTML = `<div class="au${ospite ? ' au-o' : ''}"><header class="au-h"><input class="fgn" data-aun maxlength="160" value="${H(x.n)}" aria-label="${H(T('Titolo'))}"><div data-autesta></div><p class="small mut">${H(T('Chiedi il permesso al docente. La registrazione è per il tuo studio.'))} ${H(T(avviso()))}</p></header>
    <ol class="au-righe" data-aurighe></ol>
    <div class="au-giu"><span class="small au-k" data-aukn role="status"></span><textarea rows="2" data-aunuova placeholder="${H(T('Scrivi qui. Invio comincia una riga nuova.'))}" aria-label="${H(T('Riga nuova'))}"></textarea>
    <div class="au-g">${bt('imp', 'Importante', 'big')}${bt('no', 'Non ho capito', 'big')}${bt('foto', 'Foto', 'big')}</div><input type="file" accept="image/*" capture="environment" hidden data-aufile>
    <div class="row">${!ospite && G && G.fsOk && G.fsOk() && window.FOGLIOUI ? bt('slide', 'Apri le slide accanto', 'sm') : ''}${!ospite && window.MANOUI ? bt('mano', 'Scrivi a mano accanto', 'sm') : ''}</div></div></div>`;
  testa(); disegnaRighe(); const t = b.querySelector('[data-aunuova]'); if (nuova && q.d.righe[nuova.rid]) { t.value = q.d.righe[nuova.rid].t; cresce(t); } if (fuoco) t.focus({ preventScroll: true }); segnale();
}
async function apri(id) { const x = AD.di(id); if (!x) { A = null; return elenco(); } A = { id, d: await AD.dati(id) }; if (location.hash !== '#aula/' + id && !ospite) location.hash = 'aula/' + id; if (R && R.id === id) return disegna(true); if (window.AULAASCOLTA) window.AULAASCOLTA.apri(id, document.getElementById('aulaBox')); }

/* ---------- accanto alle slide: la lezione passa nel riquadro di destra ---------- */
async function slide() {
  const G = window.GUIDA, x = AD.di(R.id), dir = x.ex && G.exDir(x.ex); let L = []; const giro = async (d, n) => { if (L.length > 300 || n > 3) return; let F = []; try { F = await G.desk().fs.readdir(d); } catch (e) { return; } for (const f of F) { if (/^\./.test(f.name)) continue; if (f.isDirectory) await giro(d + '/' + f.name, n + 1); else if (/\.(pdf|pptx?|docx?|key|odp)$/i.test(f.name)) L.push([d + '/' + f.name, f.name]); } }; if (dir) await giro(dir, 0);
  if (!L.length) return dice('Non trovo slide: scegli la cartella di questo esame nel Materiale.'); const r = await window.CHIEDI({ titolo: 'Quali slide?', testo: 'Si aprono accanto: la registrazione continua.', campi: [{ k: 'f', t: 'File', tipo: 'scelta', voci: L }], si: 'Apri' }); if (!r || !R) return; accanto(); G.viewFile(r.f);
}
function accanto() { riga(); const el = window.FOGLIOUI.ospita(() => { riga(); ospite = null; if (R && A && A.id === R.id) { disegna(); } }); if (!el) return; document.getElementById('aulaBox').innerHTML = `<p class="mut">${H(T('La lezione è aperta qui accanto.'))}</p>`; el.innerHTML = '<div class="au-osp" data-auosp></div>'; ospite = el.firstChild; disegna(true); }

/* ---------- cominciare ---------- */
async function chiedi(o) {
  if (R) return apri(R.id); const q = adesso() || {}; o = o && o.ex ? { ex: o.ex, uid: o.uid, n: o.n || (q.ex === o.ex ? q.n : '') } : Object.assign({}, q, o); const r = await modulo(o); if (!r) return ''; const id = AD.nuova({ n: r.n, ex: r.ex, uid: o.uid }); if (!AD.di(id)) return ''; A = { id, d: await AD.dati(id) }; location.hash = 'aula/' + id; await inizia(id, r.come === 'audio'); return id;
}
const SI = 'memoria.aula.permesso', giaDetto = () => { try { return !!localStorage.getItem(SI); } catch (e) { return false; } };
let modulo = async o => {
  const prima = !giaDetto(), libero = await AD.spazio(), ore = libero == null ? 99 : libero / (AU.MBORA * 1e6), poco = ore < 3 ? T('Lo spazio libero basta per circa minuti') + ' ' + Math.floor(ore * 60) + '.' : '';
  const r = await window.CHIEDI({ titolo: 'Sono a lezione', testo: [T('Chiedi il permesso al docente. La registrazione è per il tuo studio.'), T(avviso()), T('Un\'ora di audio pesa circa') + ' ' + AU.MBORA + ' MB.', poco].filter(Boolean).join(' '), campi: [{ k: 'n', t: 'Titolo', v: o.n || '', max: 160 }, { k: 'ex', t: 'Esame', tipo: 'scelta', v: o.ex || '', voci: esami() }, { k: 'come', t: 'Come', tipo: 'scelta', v: 'audio', voci: [['audio', 'Registro e scrivo'], ['testo', 'Solo appunti, senza audio']] }, ...(prima ? [{ k: 'ok', t: 'Ho letto: se registro, prima chiedo il permesso al docente', tipo: 'si' }] : [])], si: 'Comincia', controlla: x => (prima && x.come === 'audio' && !x.ok ? 'Per registrare spunta la casella. Per scrivere soltanto, scegli «Solo appunti».' : '') });
  if (r && prima && r.come === 'audio') try { localStorage.setItem(SI, PI.today()); } catch (e) { /* lo richiede la prossima volta */ } return r;
};
// la lezione del Piano in corso adesso, se c'è
const adesso = () => { const EV = window.EVENTI, t = PI.today(), q = new Date(); if (!EV || LAB.viewOff('aula')) return null; return AU.adesso(EV.agenda((PI.st.eventi || []).filter(e => e.tipo === 'lezione'), t, t).map(x => x.e), q.getHours() * 60 + q.getMinutes(), esami().filter(x => x[0])); };
function home() { const a = document.getElementById('hAula'); if (!a) return; const x = R ? { n: (AD.di(R.id) || {}).n } : adesso(); a.hidden = !x; if (x) a.innerHTML = `<span>${H(T(R ? 'Torna alla lezione in corso' : 'Sono a lezione'))}:&nbsp;</span><span class="hin" translate="no">${H(x.n)}</span>`; }
const esami = () => [['', T('Nessuno')]].concat(window.DATI.voci().map(v => [v.k, v.x.n, 1]), PI.lavori.tutti().map(x => [x.id, x.n, 1])), nomeDi = k => { const e = k && window.DATI.voce(k), l = k && PI.lavori.di(k); return l ? l.n : e ? e.x.n : ''; };
function elenco() {
  const b = document.getElementById('aulaBox'); if (!b) return; const L = Object.entries(AD.M()).filter(([, v]) => v && !v.via).sort((a, c) => c[1].ts - a[1].ts);
  const W = L.filter(x => x[1].b), tot = W.reduce((a, x) => a + x[1].b, 0);
  b.innerHTML = `<div class="row">${R ? `<a class="btn pri" href="#aula/${R.id}">${H(T('Torna alla lezione in corso'))}</a>` : bt('nuova', 'Sono a lezione', 'pri')}<label class="btn">${H(T('Apri una lezione da un altro dispositivo'))}<input type="file" class="au-nas" accept=".memoria,.zip,application/zip" data-cndapri="1"></label></div>${L.length ? `<ul class="ama-l">${L.map(([id, v]) => `<li><a class="ama-v" href="#aula/${id}"><b translate="no">${H(v.n)}</b><span class="small mut">${[nomeDi(v.ex) && `<span translate="no">${H(nomeDi(v.ex))}</span>`, (v.at || '').split('-').reverse().join('/'), v.dur ? AU.mmss(v.dur) : '', v.b ? window.AULAASCOLTA.peso(v.b) : ''].filter(Boolean).join(' · ')}</span></a></li>`).join('')}</ul>${tot ? `<p class="small mut">${H(T('Spazio dell\'audio'))}: ${window.AULAASCOLTA.peso(tot)}. ${H(T('L\'app non cancella niente da sola: l\'audio si elimina dalla pagina di ogni lezione.'))}</p>` : ''}` : `<p class="mut">${H(T('Registra la lezione e intanto scrivi: dopo tocchi una riga e risenti quel momento.'))}</p>`}`;
}
LAB.show_aula = () => { const id = location.hash.split('/')[1]; if (ospite) return segnale(); if (id) apri(id); else { A = null; elenco(); } segnale(); };

/* ---------- chiusa a metà: si recupera tutto fino a lì e lo si dice ---------- */
async function recupera() { let detto = null; for (const [id, v] of Object.entries(AD.M())) { if (!v || v.via || R && R.id === id || AD.viva(id)) continue; if (!v.ric && !(Date.now() - v.ts < 3 * 864e5)) continue; const d = await AD.dati(id); if (!d.ric) continue; const P = await AD.pezzi(id).catch(() => null), n = P ? Object.fromEntries(d.seg.map(s => [s.k, P[s.k] ? (P[s.k].f ? s.n : P[s.k].n) : 0])) : null, ult = d.ult, k = AU.recupera(d, n); k.ult = ult; await AD.sostituisci(id, k); AD.tocca(id, k); detto = { id, n: v.n, s: AU.durata(k) }; } if (detto) { persa = detto; dice(T('La lezione si era interrotta: c\'è tutto fino a') + ' ' + AU.mmss(detto.s) + '.'); if (/^#aula/.test(location.hash) && !R) LAB.show_aula(); window.dispatchEvent(new Event('aula-recuperata')); } return detto; }
let persa = null; setTimeout(recupera, 900);

/* ---------- ascolti ---------- */
document.addEventListener('input', e => { const t = e.target, d = t.dataset || {}; if (!R || !box() || !box().contains(t)) return; if (d.aunuova != null) { if (!nuova) { if (!t.value.trim()) return; nuova = { rid: AU.nuovoId(), s: cifra(tempo()) }; } scriviRiga(nuova.rid, t.value); cresce(t); } else if (d.aurt) { scriviRiga(d.aurt, t.value); cresce(t); } else if (d.aun != null) { const x = AD.di(R.id); x.n = t.value.trim() || T('Lezione'); AD.tocca(R.id, R.d); } });
document.addEventListener('keydown', e => { const t = e.target; if (!R || !t.dataset || t.dataset.aunuova == null || e.key !== 'Enter' || e.shiftKey || e.isComposing || !box().contains(t)) return; e.preventDefault(); aCapo(); });
document.addEventListener('change', e => { const t = e.target; if (!t.matches || !t.matches('[data-aufile]') || !R) return; const f = t.files[0], s = quando; quando = null; t.value = ''; if (f) daFoto(f, s); });
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-au]'); if (!b) return; const k = b.dataset.au; if (k === 'nuova') { e.preventDefault(); } if (k === 'nuova') return void chiedi(b.dataset.auex ? { ex: b.dataset.auex } : {}); if (!R || !box() || !box().contains(b)) return;
  if (k === 'registra') avvia(); else if (k === 'visto') { R.persi = null; testa(); } else if (k === 'pausa') pausa(); else if (k === 'imp' || k === 'no') { segna(k); const t = box().querySelector('[data-aunuova]'); if (nuova) t.focus({ preventScroll: true }); } else if (k === 'foto') { quando = cifra(tempo()); box().querySelector('[data-aufile]').click(); } else if (k === 'slide') slide();
  else if (k === 'mano') { const x = AD.di(R.id); if (!x.mano || !window.MANOUI.di(x.mano)) { x.mano = window.MANOUI.nuovo({ n: x.n, ex: x.ex, uid: x.uid }); AD.tocca(R.id, R.d); } window.MANOUI.apri(x.mano); }
  else if (k === 'fine') { if (await window.CHIEDI({ titolo: 'La lezione è finita?', testo: 'Dopo la puoi riascoltare, correggere e ripassare.', campi: [], si: 'Fine lezione' })) fine(); }
});
window.addEventListener('hashchange', () => setTimeout(() => { segnale(); home(); }, 50)); setInterval(home, 60000); setTimeout(home, 400);
if (window.COMANDI && window.COMANDI.registra) window.COMANDI.registra(() => [{ id: 'aula:apri', t: 'Sono a lezione', altri: 'registra la lezione|microfono|appunti della lezione|registrazione', fai: () => chiedi() }]);
window.AULAUI = { home, adesso, apri, chiedi, inizia, avvia, pausa, fine, giro, recupera, interrompi, segna, mettiFoto, elenco, buco, nomeDi, esami, avviso, altrove, mobile, micro, corso: () => R, tempo, persa: () => persa, modulo: f => { modulo = f; }, orologio: f => { ora = f; } };
if (/^#aula(\/|$)/.test(location.hash)) setTimeout(() => LAB.show_aula(), 0);
})();
