/* La parte «Dati»: l'unico posto dove si cambiano i dati di una voce del percorso (docs/STRUTTURA.md, «I Dati»).
   Nome, CFU, anno, tipo, stato, voto, data, appelli o periodo, modalità, docenti, cartella e moduli, per un esame da fare,
   uno superato o un'attività. Ogni modifica si salva da sola (server/setup.js) e la pagina si aggiorna senza ricaricarsi;
   «Annulla» rimette com'era, una modifica alla volta, dall'ultima. Togliere un voto, un modulo o la voce chiede conferma.
   I moduli hanno la forma di web/modulo.js; stato e voto le regole di web/statomoduli.js; appelli e periodo stanno nel piano.
   DATI.disegna(riquadro, codice): il codice è quello dell'esame (da fare o superato) o dell'attività. */
(() => {
const PI = window.PIANO, MO = window.MODULI, SM = window.STATOMOD, UI = window.MODULOUI, CF = window.CFU;
if (!PI || !UI) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const NSP = window.NS_PROFILE || (window.NS_PROFILE = {});
const cp = x => JSON.parse(JSON.stringify(x));
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const TIPI = [['esame', 'Esame'], ['tirocinio', 'Tirocinio'], ['attivita', 'Attività'], ['tesi', 'Tesi'], ['progetto', 'Progetto']];
const nomeTipo = t => T((TIPI.find(x => x[0] === t) || TIPI[2])[1]);
const esempio = () => !!(window.NS_INFO && window.NS_INFO.isExample);
const fermo = () => !(window.NS && window.NS.api) ? T('Sul telefono questi dati si leggono: per cambiarli usa Memoria sul computer.') : esempio() ? T('Nel profilo d\'esempio gli esami non si modificano: crea il tuo profilo dalle Impostazioni.') : '';
const chiedi = q => SM.conferma(T(q));

/* ---------- la voce ---------- */
// { k, forma: esame | sup | att, x, tipo }: dove sta e che cos'è. Un'attività senza tipo (profili di prima) si riconosce dal nome.
const tipoAtt = a => a.tipo || (/tirocin|internship|stage|practicum|praktikum|prácticas|estágio/i.test(a.n || '') ? 'tirocinio' : 'attivita');
function voce(k) {
  if (NSP.esami && NSP.esami[k]) return { k, forma: 'esame', x: NSP.esami[k], tipo: 'esame' };
  const f = (NSP.superati || []).find(s => s.k === k || (s.keys || []).includes(k)); if (f) return { k: f.k, forma: 'sup', x: f, tipo: 'esame' };
  const a = window.LAB && window.LAB.attivita ? window.LAB.attivita().find(z => z.id === k) : null;
  if (a) return { k, forma: 'att', x: a, tipo: tipoAtt(a), fuori: !(NSP.attivita || []).some(z => z.id === k) };
  return null;
}
// tutte le voci del percorso, per gli elenchi e il menu
function voci() {
  const o = (NSP.ordine || Object.keys(NSP.esami || {})).filter(k => (NSP.esami || {})[k]).map(voce);
  return o.concat((NSP.superati || []).map(f => voce(f.k)), (window.LAB && window.LAB.attivita ? window.LAB.attivita() : []).map(a => voce(a.id))).filter(Boolean);
}
const docentiDi = k => Object.entries(NSP.docenti || {}).filter(([, v]) => v === k).map(([c]) => c.replace(/(^|[\s'-])\p{L}/gu, m => m.toUpperCase())).join(', ');

/* ---------- salvare e annullare ---------- */
let coda = Promise.resolve(), storia = [], avviso = null, dove = null, K = '';
const aperti = new Set();   // moduli aperti, per nome dell'esame e numero
function com_era(v) {
  const L = v.forma === 'esame' ? (NSP.ordine || []) : v.forma === 'sup' ? NSP.superati : NSP.attivita || [];
  return { k: v.k, forma: v.forma, voce: cp(v.x), posto: Math.max(0, v.forma === 'esame' ? L.indexOf(v.k) : L.indexOf(v.x) >= 0 ? L.indexOf(v.x) : L.length), docenti: Object.fromEntries(Object.entries(NSP.docenti || {}).filter(([, c]) => c === v.k)) };
}
const pianoDi = k => { const o = {}; for (const [id, x] of Object.entries(PI.st.exams || {})) if (id === k || id.startsWith(k + '-')) o[id] = cp(x); return o; };
function rimettiPiano(k, o) { PI.applica(st => { for (const id of Object.keys(st.exams)) if (id === k || id.startsWith(k + '-')) delete st.exams[id]; Object.assign(st.exams, o); }); }
// un'operazione alla volta: chi scrive in fretta non perde niente. Restituisce il codice della voce dopo la modifica (null se non riesce).
function fai(k, testo, chiama, opz) {
  const o = opz || {};
  coda = coda.then(async () => {
    const no = fermo(); if (no) { dice(no, true); ridisegna(); return null; }
    let v = voce(k); if (!v) return null;
    if (v.fuori) v = await portaDentro(v);   // attività aggiunta a mano prima della 1.0.15: entra nel profilo con le sue ore
    const prima = com_era(v), pp = o.piano ? pianoDi(v.k) : null;
    try {
      const r = await chiama(v), k2 = r.k || v.k;
      if (o.piano) { o.piano(); PI.save(); }
      const torna = PI.nuovoProfilo(r.profilo, o.codici || null);
      const s = { prima, via: [k2], piano: pp, torna, testo };
      storia.push(s); if (storia.length > 30) storia.shift();
      if (o.dopo) o.dopo(k2, s);
      dice(testo || T('Salvato.'));
      if (k2 !== K && K === k) vai(k2); else ridisegna();
      return k2;
    } catch (e) { dice((e && e.message) || String(e), true); ridisegna(); return null; }
  });
  return coda;
}
async function portaDentro(v) {
  const r = await window.NS.api('setup/nuovo', { id: v.k, n: v.x.n, cfu: v.x.cfu || 0, anno: v.x.anno || 0, tipo: v.tipo });
  const S = window.LAB.tirStore; S.data.extra = (S.data.extra || []).filter(a => a.id !== v.k); S.save();
  PI.nuovoProfilo(r.profilo); return voce(v.k);
}
function annulla() {
  coda = coda.then(async () => {
    const s = storia.pop(); if (!s) return;
    try {
      if (s.solo) s.solo();
      else {
        const r = await window.NS.api('setup/rimetti', Object.assign({ via: s.via }, s.prima));
        PI.nuovoProfilo(r.profilo, s.torna || null);
        if (s.piano) rimettiPiano(s.prima.k, s.piano); if (s.poi) s.poi();
      }
      dice(T('Annullato.'));
      if (s.prima && s.via[0] !== s.prima.k && K === s.via[0]) vai(s.prima.k); else ridisegna();
    } catch (e) { storia.push(s); dice((e && e.message) || String(e), true); ridisegna(); }
  });
  return coda;
}
function dice(t, male) { avviso = { t, male, k: K }; const b = $('dtEsito'); if (b) b.outerHTML = esitoHtml(); }
const esitoHtml = () => `<div class="dt-esito" id="dtEsito" role="status">${avviso ? `<span class="small${avviso.male ? ' w' : ''}">${H(avviso.t)}</span>` : `<span class="small mut">${H(fermo() || T('Le modifiche si salvano da sole.'))}</span>`}${storia.length ? `<button type="button" class="btn sm" data-dt="annulla">${H(T('Annulla'))}</button>` : ''}</div>`;
const indirizzo = k => {
  const v = voce(k); if (!v) return '#dafare';
  if (v.forma !== 'att') return '#esame/' + encodeURIComponent(v.k);
  return v.x.lavoro && PI.lavori.di(v.x.lavoro) && window.LAVORI.tipoDi(v.x.lavoro) === v.tipo ? window.LAVORI.href(v.x.lavoro) : '#tirocinio/' + encodeURIComponent(v.k);
};
function vai(k) { const v = voce(k), h = indirizzo(k) + (v && v.forma !== 'att' ? '/dati' : ''); if (location.hash === h) ridisegna(); else { try { history.replaceState(null, '', h); window.dispatchEvent(new HashChangeEvent('hashchange')); } catch (e) { location.hash = h; } } }

/* ---------- operazioni ---------- */
const campi = (k, c, testo, opz) => fai(k, testo, v => window.NS.api(v.forma === 'att' ? 'setup/attivita' : 'setup/esame', v.forma === 'sup' ? { sup: v.k, campi: c } : { k: v.k, campi: c }), opz);
const moduliDi = v => cp(v.x.moduli || []);
const salvaModuli = (k, M, testo, codici) => campi(k, { moduli: M }, testo, codici ? { codici } : null);
function esito(k, stato, voto, d) {
  return fai(k, stato === 'sup' ? T('Segnato come superato.') : T('Rimesso tra gli esami da fare.'), v => window.NS.api('setup/esito', { k: v.k, stato, voto: voto || '', d: d || '' }), { piano: () => { const o = PI.st.exams[k]; if (o) { delete o.status; delete o.grade; } } });
}
function cambiaStato(k, stato) {
  const v = voce(k); if (!v) return Promise.resolve(null);
  if (v.forma === 'esame' && stato === 'sup') { const d = PI.E[k] && PI.dateOf(k); return esito(k, 'sup', '', d && d <= PI.today() ? d : ''); }
  if (v.forma === 'sup' && stato === 'prep') {
    const p = SM.perdite({ voto: v.x.voto }).concat(...(v.x.moduli || []).map(m => SM.perdite(m).map(t => m.n + ': ' + t)));
    if (p.length && !chiedi(`Rimetto «${v.x.n}» tra gli esami da fare? Si toglie: ${p.join(', ')}. Puoi tornare indietro con «Annulla».`)) { ridisegna(); return Promise.resolve(null); }
    return esito(k, 'prep');
  }
  return Promise.resolve(null);
}
// «Questo è un…»: prima dice che cosa la forma nuova non mostra. Tesi e progetto hanno la loro pagina: la prima volta si crea.
function cambiaTipo(k, tipo) {
  const v = voce(k); if (!v || v.tipo === tipo) return Promise.resolve(null);
  const nas = [];
  if (v.forma === 'att') { const d = window.LAB.attDati(k, v.x); if (tipo === 'esame' && (d.ore || []).length) nas.push('le ore segnate'); if (v.tipo === 'tesi' || v.tipo === 'progetto') nas.push('la sua pagina'); }
  else if (tipo !== 'esame') {
    if (v.forma === 'sup' && v.x.voto) nas.push('il voto'); if (v.forma === 'sup' && v.x.d) nas.push('la data');
    const id = PI.E[k] ? PI.appelliOf(k) : []; if (id.length) nas.push('gli appelli');
    const u = v.forma === 'esame' ? v.x.u : (v.x.resto && v.x.resto.esame && v.x.resto.esame.u); if (u && u.length) nas.push('gli argomenti');
    if ((v.x.moduli || []).length) nas.push('i moduli');
  }
  if (nas.length && !chiedi(`«${v.x.n}» diventa: ${nomeTipo(tipo)}. Non si perde niente, ma qui non si vedranno: ${nas.map(T).join(', ')}. Tornano se rimetti il tipo di prima. Continuo?`)) { ridisegna(); return Promise.resolve(null); }
  let lavoro = (v.x.resto && v.x.resto.att && v.x.resto.att.lavoro) || v.x.lavoro || '', nuovo = '';
  if ((tipo === 'tesi' || tipo === 'progetto') && !(lavoro && window.LAVORI.tipoDi(lavoro) === tipo && PI.lavori.di(lavoro))) lavoro = nuovo = PI.lavori.crea(tipo, { n: v.x.n });
  return fai(k, T('Adesso è: ') + nomeTipo(tipo) + '.', async z => { try { return await window.NS.api('setup/tipo', { k: z.k, tipo, lavoro: tipo === 'tesi' || tipo === 'progetto' ? lavoro : '' }); } catch (e) { if (nuovo) PI.lavori.elimina(nuovo); throw e; } }, { dopo: (k2, s) => { if (nuovo) s.poi = () => PI.lavori.elimina(nuovo); } });
}
// una tesi o un progetto nato dalla sua pagina, che non sta ancora fra le voci del percorso: entra e poi cambia tipo
async function tipoLavoro(id, tipo) {
  const l = PI.lavori.di(id); if (!l || window.LAVORI.tipoDi(id) === tipo) return null;
  const a = (NSP.attivita || []).find(z => z.lavoro === id); if (a) return cambiaTipo(a.id, tipo);
  const no = fermo(); if (no) { dice(no, true); return null; }
  if (!chiedi(`«${l.n}» diventa: ${nomeTipo(tipo)}. Non si perde niente, ma qui non si vedranno: ${T('la sua pagina')}. Tornano se rimetti il tipo di prima. Continuo?`)) return null;
  const r = await window.NS.api('setup/nuovo', { n: l.n, tipo: l.tipo, lavoro: id, cfu: (l.dati && +l.dati.cfu) || 0 });
  PI.nuovoProfilo(r.profilo);
  const r2 = await window.NS.api('setup/tipo', { k: r.k, tipo }); PI.nuovoProfilo(r2.profilo); K = r2.k; vai(r2.k); return r2.k;
}
async function togli(k) {
  const v = voce(k); if (!v) return false;
  if (!chiedi(`Togliere «${v.x.n}» dal percorso? Flashcard, note ed errori collegati restano nell'app e i file sul computer non si toccano. Puoi tornare indietro con «Annulla».`)) return false;
  let ok = false;
  await fai(k, `«${v.x.n}» non è più nel percorso.`, async z => { const r = await window.NS.api('setup/togli', { k: z.k }); ok = true; return r; });
  return ok;
}
async function nuovo(o) {
  const no = fermo(); if (no) throw new Error(no);
  const r = await window.NS.api('setup/nuovo', o); PI.nuovoProfilo(r.profilo);
  storia.push({ solo: async () => { const q = await window.NS.api('setup/togli', { k: r.k }); PI.nuovoProfilo(q.profilo); }, testo: '' });
  return r.k;
}

/* ---------- cartelle ---------- */
const radice = () => (NSP.cartelle && NSP.cartelle.radice) || '';
let disco = { k: '', ci: {}, sotto: [] };   // che cosa c'è sul disco, per la voce aperta
async function guardaDisco(k) {
  const v = voce(k); if (!v || fermo()) return;
  const lista = [v.x.cartella, ...(v.x.moduli || []).map(m => m.cartella)].filter(Boolean), chiave = k + '|' + lista.join('|') + '|' + (v.x.cartella || '');
  if (disco.k === chiave || !lista.length) return;
  disco = { k: chiave, ci: {}, sotto: [] };
  try { const r = await window.NS.api('setup/cartelle', { lista, esame: v.x.cartella || '' }); if (disco.k !== chiave) return; disco.ci = r.ci || {}; disco.sotto = r.sotto || []; ridisegna(); } catch (e) { /* senza risposta non si dice niente */ }
}
const persa = c => !!c && disco.ci[c] === false;
const unisciVia = (a, b) => String(a || '').replace(/[\\/]+$/, '') + '/' + b;
function propostaPer(v, m) {
  if (!v.x.cartella || m.cartella) return '';
  const prese = new Set((v.x.moduli || []).map(x => String(x.cartella || '').split('/').pop()));
  const d = MO.cartellaSimile(m, disco.sotto.filter(x => !prese.has(x))); return d ? unisciVia(v.x.cartella, d) : '';
}
async function cartella(k, i, az, dir) {
  const v = voce(k); if (!v) return;
  const mod = i != null ? moduliDi(v)[i] : null, attuale = mod ? mod.cartella : v.x.cartella;
  const metti = (c, testo, altro) => { if (mod) { const M = moduliDi(voce(k)); if (c) M[i].cartella = c; else delete M[i].cartella; return salvaModuli(k, M, testo); } return campi(k, Object.assign({ cartella: c }, altro), testo); };
  if (az === 'togli') return metti('', T('Cartella staccata: i file restano dove sono.'), v.forma === 'att' ? {} : { memoria: false, origine: '' });
  if (az === 'usa') return metti(dir, T('Cartella collegata.'));
  if (az === 'scegli') {
    const S = window.SCEGLICARTELLA, c = await S(S.assoluta(attuale && !persa(attuale) ? attuale : mod ? v.x.cartella : '', radice())); if (!c) return null;
    return metti(S.relativa(c, radice()), T('Cartella collegata.'), v.forma === 'att' ? {} : { memoria: false, origine: '', nomat: false });
  }
  try {
    if (mod) { const r = await window.NS.api('setup/cartellamodulo', { esame: v.x.cartella, nome: mod.n }); return metti(r.cartella, r.gia ? T('La cartella c\'era già: la uso com\'è, senza toccare i file.') : T('Cartella creata: mettici il materiale del modulo.')); }
    const S = window.SCEGLICARTELLA, base = radice() || '~/Documents/Memoria', intera = c => (radice() ? c : unisciVia(base, c));
    if (az === 'copia' && !chiedi(`Copio il materiale di «${v.x.cartella}» in una cartella di Memoria dentro ${base}: da lì in poi l'app lavora sulla copia. La tua cartella resta com'è. Continuo?`)) return null;
    dice(az === 'crea' ? T('Creo la cartella…') : T('Copio il materiale…'));
    const r = await window.NS.api('setup/cartellaesame', az === 'crea' ? { radice: base, nome: v.x.n, anno: v.x.anno || 0 } : az === 'copia' ? { radice: base, nome: v.x.n, anno: v.x.anno || 0, da: v.x.cartella } : { radice: base, cartella: v.x.cartella, da: v.x.origine });
    const testo = az === 'crea' ? T('Cartella creata: mettici il materiale dell\'esame.') : r.copiati ? `Copiati ${r.copiati} file.${r.gia ? ` ${r.gia} c'erano già e non li ho toccati.` : ''}` : T('Nessun file nuovo da copiare.');
    if (az === 'aggiorna') { dice(testo); return null; }
    return metti(intera(r.cartella), testo, v.forma === 'att' ? {} : Object.assign({ memoria: true, nomat: false }, az === 'copia' ? { origine: S.assoluta(v.x.cartella, radice()) } : {}));
  } catch (e) { dice((e && e.message) || String(e), true); return null; }
}

/* ---------- la pagina ---------- */
const campo = UI.campo;
function appelliBox(id) {
  if (!PI.E[id]) return '';
  const per = PI.periodoDi(id), ap = PI.appelliOf(id);
  return UI.appelli(ap, 'data-dta', PI.E[id].n) + (ap.some(d => d >= PI.today()) ? '' : `<label class="small mo-per">${H(T('Non sai ancora la data? Scegli il mese'))} <input type="month" data-dt="periodo" value="${H(per)}" aria-label="${H(T('Periodo indicativo'))}"></label>`);
}
function cartellaHtml(v) {
  const c = v.x.cartella || '', h = UI.cartella({ cartella: c, persa: persa(c) }, 'data-dtc', '');
  if (v.forma === 'att') return h;
  return h + (c && !persa(c) ? (v.x.memoria && v.x.origine ? `<button type="button" class="lnk small" data-dtc="aggiorna">${H(T('Copia qui i file nuovi della tua cartella'))}</button>` : !v.x.memoria ? `<button type="button" class="lnk small" data-dtc="copia">${H(T('Lavora su una copia in una cartella di Memoria'))}</button>` : '')
    : !c ? `<label class="small"><input type="checkbox" data-dt="nomat"${v.x.nomat ? ' checked' : ''}> ${H(T('Non ho materiale per questo esame'))}</label>` : '');
}
function moduliHtml(v) {
  const M = v.x.moduli || [], sup = v.forma === 'sup', sep = M.length >= 2;
  const av = SM.avvisoSomma(v.x), righe = M.map((m, i) => UI.riquadro(m, i, { tutti: M, aperto: aperti.has(v.k + '|' + i), appelli: sup ? m.appelli : PI.E[sep ? v.k + '-' + i : v.k] ? PI.appelliOf(sep ? v.k + '-' + i : v.k) : m.appelli, cart: { cartella: m.cartella, persa: persa(m.cartella), proposta: propostaPer(v, m), blocco: v.x.cartella ? '' : T('Scegli prima la cartella dell\'esame.') } })).join('');
  return `<section class="dt-mod" aria-labelledby="dtModT"><h3 id="dtModT">${H(T('Moduli'))} ${M.length ? SM.etichetta(v.x) : ''}</h3>
    <p class="small mut">${H(M.length ? T('Ogni modulo ha CFU, docente, cartella, appelli e voto suoi. Con due o più moduli il voto dell\'esame è la media, con i CFU come peso.') : T('Se l\'esame ha più docenti o parti, aggiungi un modulo per ciascuna.'))}</p>
    ${av ? `<p class="small nsob-avv" role="status">${H(T(av))}</p>` : ''}<div class="mo-lista">${righe}</div>
    <div class="row"><button type="button" class="btn" data-dt="addmod">${H(T('Aggiungi un modulo'))}</button></div></section>`;
}
function html(v) {
  const x = v.x, sup = v.forma === 'sup', att = v.forma === 'att', M = x.moduli || [], sep = M.length >= 2, no = fermo();
  const tipo = campo('Questo è un…', `<select data-dt="tipo" aria-label="${H(T('Questo è un…'))}">${TIPI.map(([t, n]) => `<option value="${t}"${t === v.tipo ? ' selected' : ''}>${H(T(n))}</option>`).join('')}</select>`);
  const anno = campo('Anno', `<select data-dt="anno" aria-label="${H(T('Anno di corso'))}"><option value="0">—</option>${[1, 2, 3, 4, 5, 6].map(a => `<option value="${a}"${a === +x.anno ? ' selected' : ''}>${a}°</option>`).join('')}</select>`);
  const b = [campo('Nome', `<input data-dt="n" value="${H(x.n)}" maxlength="120" aria-label="${H(T('Nome'))}">`, true), tipo, campo('CFU', `<select data-dt="cfu" aria-label="CFU">${CF.opzioni(x.cfu, 60)}</select>`), anno];
  if (!att) {
    b.push(campo('Stato', `<select data-dt="stato" aria-label="${H(T('Stato'))}"><option value="prep"${sup ? '' : ' selected'}>${H(T(sup || !sep || !M.some(m => MO.fatto(m)) ? 'Da fare' : 'In parte'))}</option><option value="sup"${sup ? ' selected' : ''}>${H(T('Superato'))}</option></select>`));
    if (sup) b.push(campo('Voto', `<select data-dt="voto" aria-label="${H(T('Voto'))}">${MO.opzioniVoto(x.voto)}</select>`), campo('Data', `<input type="date" data-dt="d" value="${H(x.d || '')}" aria-label="${H(T('Data'))}">`));
    else {
      if (!sep) b.push(campo('Appelli', appelliBox(v.k), true));
      b.push(campo('Modalità d\'esame', `<input data-dt="fmt" value="${H(x.fmt || '')}" maxlength="200" aria-label="${H(T('Modalità d\'esame'))}" placeholder="${H(T('per esempio: scritto e orale'))}">`));
    }
    b.push(campo('Docenti', `<input data-dt="docenti" value="${H(docentiDi(v.k))}" aria-label="${H(T('Docenti'))}" placeholder="${H(T('cognomi, separati da virgola'))}">`));
    if (!sup) b.push(campo('Nome breve', `<input data-dt="k" value="${H(x.k || '')}" maxlength="20" aria-label="${H(T('Nome breve'))}">`), campo('Colore', `<input type="color" data-dt="c" value="${H(x.c || '#3d6fe0')}" aria-label="${H(T('Colore'))}">`),
      campo('Giorni di studio', `<input type="number" min="1" max="120" data-dt="days" value="${H(x.days || '')}" placeholder="${H(T('decide il piano'))}" aria-label="${H(T('Giorni di studio'))}">`),
      campo('Materiale per il ripasso finale', `<input data-dt="rip" value="${H(x.rip || '')}" maxlength="300" placeholder="${H(T('per esempio: domande degli anni passati'))}" aria-label="${H(T('Materiale per il ripasso finale'))}">`));
  }
  b.push(campo('Cartella del materiale', cartellaHtml(v), true));
  return `<div class="dt" data-dtk="${H(v.k)}">${esitoHtml()}<fieldset class="dt-f"${no ? ' disabled' : ''}><div class="dt-g">${b.join('')}</div>${att ? '' : moduliHtml(v)}
    <div class="row dt-via">${v.forma === 'esame' && (NSP.ordine || []).length > 1 ? `<button type="button" class="btn" data-dt="su"${NSP.ordine[0] === v.k ? ' disabled' : ''}>${H(T('Prima nell\'elenco'))}</button><button type="button" class="btn" data-dt="giu"${NSP.ordine[NSP.ordine.length - 1] === v.k ? ' disabled' : ''}>${H(T('Dopo nell\'elenco'))}</button>` : ''}<button type="button" class="btn" data-dt="togli">${H(T('Togli dal percorso'))}</button></div></fieldset></div>`;
}
// ridisegna tenendo il campo in uso, quello che ci stavi scrivendo e i moduli aperti
const segno = el => { const r = el.closest('[data-moi]'), a = [...el.attributes].filter(z => /^data-(mo|dt)/.test(z.name)).map(z => `[${z.name}="${String(z.value).replace(/["\\]/g, '\\$&')}"]`).join(''); return a ? (r ? `[data-moi="${r.dataset.moi}"] ` : '') + a : el.tagName === 'SUMMARY' && r ? `[data-moi="${r.dataset.moi}"] > summary` : ''; };
function ridisegna() {
  if (!dove || !dove.isConnected) return;
  const v = voce(K); if (!v) { dove.innerHTML = `<div class="dt">${esitoHtml()}<p class="small mut">${H(T('Questa voce non è più nel percorso.'))}</p></div>`; return; }
  const el = document.activeElement, qui = el && dove.contains(el) ? segno(el) : '', scritto = qui && el.tagName === 'INPUT' && !/date|month|color|checkbox/.test(el.type) && el.value !== el.defaultValue ? el.value : null, sel = qui && el.tagName === 'INPUT' && el.type === 'text' ? [el.selectionStart, el.selectionEnd] : null;
  dove.innerHTML = html(v);
  const n = qui && dove.querySelector(qui);
  if (n) { if (scritto != null) n.value = scritto; n.focus({ preventScroll: true }); if (sel && n.setSelectionRange) try { n.setSelectionRange(sel[0], sel[1]); } catch (e) { /* campo senza selezione */ } }
}
function disegna(box, k) { if (k !== K) { avviso = null; } K = k; dove = box; ridisegna(); guardaDisco(k); }

document.addEventListener('toggle', e => { const d = e.target; if (!d.matches || !d.matches('.dt [data-moi]')) return; const c = K + '|' + d.dataset.moi; if (d.open) aperti.add(c); else aperti.delete(c); }, true);
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest || !t.closest('.dt')) return;
  const k = K, v = voce(k); if (!v) return;
  if (t.dataset.mo) {
    const i = +t.closest('[data-moi]').dataset.moi, M = moduliDi(v), m = M[i], f = t.dataset.mo; if (!m) return;
    if (f === 'stato') { const n = SM.cambiaModulo(m, t.value, SM.conferma); if (!n) { ridisegna(); return; } M[i] = n; salvaModuli(k, M); return; }
    if (f === 'unisci') {
      if (t.value === '') return; const j = +t.value, r = MO.unisciModuli(k, M, i, j);
      if (!chiedi(`Unisco «${m.n}» a «${M[j].n}»? CFU sommati, appelli, argomenti, flashcard ed errori insieme.${MO.fatto(m) !== MO.fatto(M[j]) ? ' Uno dei due è già superato: insieme tornano da preparare, senza voto.' : ''}`)) { ridisegna(); return; }
      aperti.clear(); salvaModuli(k, r.moduli, T('Moduli uniti.'), r.codici); return;
    }
    if (f === 'n' && !t.value.trim()) { ridisegna(); return; }
    if (f === 'cfu') { if (t.value === '__altro') return; m.cfu = t.value; } else if (t.value.trim()) m[f] = t.value.trim(); else delete m[f];
    salvaModuli(k, M); return;
  }
  if (t.dataset.moa === 'nuovo' || t.dataset.dta === 'nuovo') {
    if (!DATA.test(t.value)) return;
    const r = t.closest('[data-moi]'), id = r && (v.x.moduli || []).length >= 2 ? k + '-' + r.dataset.moi : k; appello(id, t.value, true); return;
  }
  const f = t.dataset.dt; if (!f) return;
  if (f === 'periodo') { const pp = pianoDi(k); PI.applica(st => { const o = st.exams[k] = Object.assign({}, st.exams[k]); if (t.value) o.periodo = t.value; else delete o.periodo; }); storia.push({ solo: () => rimettiPiano(k, pp) }); dice(T('Salvato.')); ridisegna(); return; }
  if (f === 'tipo') { cambiaTipo(k, t.value); return; }
  if (f === 'stato') { cambiaStato(k, t.value); return; }
  if (f === 'nomat') { campi(k, { nomat: t.checked }); return; }
  if (f === 'cfu' && t.value === '__altro') return;
  if (f === 'n' && !t.value.trim()) { dice(T('Il nome non può restare vuoto.'), true); ridisegna(); return; }
  if (f === 'voto' && !t.value && v.x.voto && !chiedi(`Togliere il voto di «${v.x.n}» (${v.x.voto === '30L' ? '30 e lode' : v.x.voto})?`)) { ridisegna(); return; }
  campi(k, { [f]: f === 'anno' ? +t.value : t.value.trim() });
});
function appello(id, d, si) {
  const k = K, pp = pianoDi(k);
  if (si) PI.addAppello(id, d, true); else PI.delAppello(id, d);
  storia.push({ solo: () => rimettiPiano(k, pp) }); dice(si ? T('Appello aggiunto.') : T('Appello tolto.')); ridisegna();
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('.dt button'); if (!t) return;
  const k = K, v = voce(k), r = t.closest('[data-moi]'), i = r ? +r.dataset.moi : null, D = t.dataset;
  if (D.dt === 'annulla') { annulla(); return; }
  if (!v) return;
  if (D.dt === 'togli') { togli(k); return; }
  if (D.dt === 'su' || D.dt === 'giu') { fai(k, T('Ordine cambiato.'), z => { const c = com_era(z); return window.NS.api('setup/rimetti', Object.assign(c, { via: [z.k], posto: c.posto + (D.dt === 'su' ? -1 : 1) })); }).then(() => { const b = dove && dove.querySelector(`[data-dt="${D.dt}"]`); if (b && !b.disabled) b.focus(); }); return; }
  if (D.dt === 'addmod') {
    const M = moduliDi(v), resto = SM.cfuMancanti({ cfu: v.x.cfu, moduli: [...M, {}] }, M.length), uno = M.length === 1;
    const m = { n: T('Modulo') + ' ' + (M.length + 1) }; if (resto) m.cfu = resto; if (v.forma === 'sup') m.sup = true;
    aperti.add(k + '|' + M.length);
    // con il secondo modulo gli appelli e il periodo dell'esame intero passano al primo: il piano ragiona per modulo
    M.push(m); campi(k, { moduli: M }, T('Modulo aggiunto.'), uno && v.forma === 'esame' ? { piano: () => { const X = PI.st.exams; if (X[k]) { X[k + '-0'] = X[k]; delete X[k]; } } } : null).then(() => { const n = dove && dove.querySelector(`[data-moi="${M.length - 1}"] [data-mo="n"]`); if (n) { n.focus(); n.select(); } }); return;
  }
  if (D.dtc) { cartella(k, null, D.dtc, D.dir); return; }
  if (D.moc) { cartella(k, i, D.moc, D.dir); return; }
  if (D.moa === 'togli' || D.dta === 'togli') { appello(r && (v.x.moduli || []).length >= 2 ? k + '-' + i : k, D.d, false); return; }
  if (D.mox) {
    const M = moduliDi(v);
    if (D.mox === 'togli') {
      const p = SM.perdite(M[i]); if (!chiedi(`Togliere il modulo «${M[i].n}»${p.length ? ` (${p.join(', ')})` : ''}? Argomenti, flashcard ed errori restano all'esame; la cartella e i file non si toccano.`)) return;
      const o = MO.togliModulo(k, M, i); aperti.clear(); salvaModuli(k, o.moduli, T('Modulo tolto.'), o.codici); return;
    }
    const verso = D.mox === 'su' ? -1 : 1, o = MO.spostaModulo(k, M, i, verso), a = aperti.has(k + '|' + i), b = aperti.has(k + '|' + (i + verso));
    aperti[a ? 'add' : 'delete'](k + '|' + (i + verso)); aperti[b ? 'add' : 'delete'](k + '|' + i);
    salvaModuli(k, o.moduli, T('Ordine cambiato.'), o.codici).then(() => { const n = dove && dove.querySelector(`[data-moi="${i + verso}"] [data-mox="${D.mox}"]`); if (n) (n.disabled ? dove.querySelector(`[data-moi="${i + verso}"] > summary`) : n).focus(); });
  }
});

/* ---------- «Unisci esami dello stesso insegnamento» e gli elenchi che portano ai Dati ---------- */
function unisciHtml() {
  const ks = (NSP.ordine || Object.keys(NSP.esami || {})).filter(k => (NSP.esami || {})[k]); if (ks.length < 2) return '';
  return `<details class="dt-uni" id="esUni"><summary>Unisci esami dello stesso insegnamento</summary>
    <p class="small mut">Due esami che sono un solo insegnamento (per esempio due docenti dello stesso corso) diventano un esame con un modulo per ciascuno. Argomenti, progressi e flashcard restano, ognuno nel suo modulo.</p>
    <div class="dt-ks">${ks.map(k => `<label class="small"><input type="checkbox" data-uk="${H(k)}"> <span translate="no">${H(NSP.esami[k].n)}</span></label>`).join('')}</div>
    <label class="small">Nome dell'insegnamento <input data-unome="1" maxlength="120"></label>
    <div class="row"><button type="button" class="btn" data-unisci="1">Unisci</button><span class="small" data-msg role="status"></span></div></details>`;
}
async function unisci(box) {
  const msg = box.querySelector('[data-msg]'), a = [...box.querySelectorAll('[data-uk]:checked')].map(i => i.dataset.uk), no = fermo();
  if (a.length < 2) { msg.textContent = T('Scegli almeno due esami da unire.'); return; }
  if (no) { msg.textContent = no; return; }
  if (!chiedi('Unisco gli esami scelti in un esame con moduli? Argomenti e progressi restano.')) return;
  // note, flashcard e appelli di ogni esame seguono il suo modulo
  const codici = {}; let n = 0;
  for (const k of a) { const M = (NSP.esami[k].moduli || []); if (M.length >= 2) M.forEach((m, j) => { codici[k + '-' + j] = a[0] + '-' + n++; }); else codici[k] = a[0] + '-' + n++; if (M.length >= 2 && k !== a[0]) codici[k] = a[0]; }
  try { const r = await window.NS.api('setup/unisci', { a, nome: box.querySelector('[data-unome]').value.trim() }); PI.nuovoProfilo(r.profilo, codici); location.hash = '#esame/' + encodeURIComponent(r.k) + '/dati'; }
  catch (e) { msg.textContent = (e && e.message) || String(e); }
}
function elenco() { const a = $('esMod'); if (a) { const ap = a.querySelector('details[open]'); if (!ap || !a.contains(document.activeElement)) a.innerHTML = unisciHtml(); } }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-unisci]'); if (b) unisci(b.closest('#esUni')); });
window.addEventListener('profilo', () => setTimeout(elenco, 0));
elenco();
window.DATI = { apriModulo: (k, i) => { aperti.add(k + '|' + i); }, ultimo: () => (avviso ? avviso.t : ''), voce, voci, disegna, ridisegna, annulla, cambiaTipo, cambiaStato, tipoLavoro, togli, nuovo, campi, cartella, indirizzo, docentiDi, fermo, TIPI, nomeTipo, tipoAtt, get fatto() { return coda; }, storia: () => storia.length };
})();
