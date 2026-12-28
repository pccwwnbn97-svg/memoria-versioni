/* Modalità PhD (PLAN-6, punto 6): niente più pagina unica. Il dottorato vive nei progetti e nelle pagine di tutti.
   - Tappe e scadenze: nel Piano, nello stesso calendario di studio e impegni (st.eventi, tipo «scadenza»).
   - Pubblicazioni e diario: dentro il progetto (schede Pubblicazioni e Diario); l'elenco completo delle pubblicazioni nel Profilo.
   - Formazione: nel Profilo, con il registro delle ore del tirocinio (#tirocinio/formazione-phd).
   - Relazione annuale: dal Profilo. Senza IA un documento ordinato con i dati veri dell'anno; con l'IA una bozza con [da completare].
   - I dati della pagina di prima (archivio lab/dottorato) passano al nuovo una volta, con una copia di sicurezza prima (web/phd.js).
     L'archivio non si cancella. Quello che non si riconosce finisce in «Da sistemare» nel progetto.
   - Home: la prossima scadenza. #dottorato porta a Progetti. */
(function () {
const L = window.LAB, PI = window.PIANO, PHD = window.PHD, LV = window.LAVORI, PL = window.PAGINA_LAVORO;
if (!L || L.mode !== 'phd' || !PI || !PHD || !LV) return;
const H = L.H, $ = id => document.getElementById(id);
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => ymd(new Date());
const pd = s => new Date(s + 'T12:00');
const days = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const itD = s => s ? pd(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const D = L.store('lab/dottorato', () => ({ init: false, prof: {}, tappe: {}, eventi: {}, pub: {}, form: { obiettivo: 60, items: {} }, diario: {} }));
const TIR = L.tirStore;
const STATI = PHD.STATI, statoN = s => (STATI.find(x => x[0] === s) || [, s])[1];

/* ---------- il passaggio dalla pagina di prima ---------- */
const pieno = d => !!(d && ((d.prof && d.prof.inizio) || ['tappe', 'eventi', 'pub', 'diario'].some(k => d[k] && Object.keys(d[k]).length) || (d.form && d.form.items && Object.keys(d.form.items).length)));
let fatto = false, attese = 0;
const NSD = (window.NS_PROFILE || {}).dottorato || {};
function passa() {
  if (fatto) return;
  // aspetta il piano e l'archivio salvati (un archivio vuoto non avvisa: si riprova da soli, fino a 30 secondi)
  if (!PI.pronto || !(D.ready || !D.doc)) { if (attese++ < 120) setTimeout(passa, 250); return; }
  fatto = true;
  // nuovo dottorato dalla configurazione guidata: primo progetto con il titolo già scritto e tappe nel Piano, una volta sola
  if (!pieno(D.data) && !D.data.migrato) {
    const ph = PI.st.phd || {};
    if (/^\d{4}-\d{2}-\d{2}$/.test(NSD.inizio || '') && !ph.inizio) PI.applica(st => {
      PHD.migra({ prof: NSD }, st, null);
      PHD.creaTappe(st, st.phd.inizio, st.phd.anni || 3, st.phd.progetto);
    });
    return;
  }
  if (D.data.migrato) return;
  // le date della configurazione valgono se la pagina di prima non ne aveva
  // dati della configurazione guidata più quelli scritti nella pagina di prima (questi vincono, come allora)
  D.data.prof = Object.assign({}, NSD, D.data.prof || {});
  // copia di sicurezza prima di cambiare i dati: archivio di prima, piano e registro delle ore
  try { localStorage.setItem('memoria.copia-prima-dei-progetti', JSON.stringify({ at: Date.now(), dottorato: D.data, piano: PI.st, tirocinio: TIR && TIR.data })); } catch (e) { /* la copia non entra: l'archivio di prima resta comunque */ }
  PI.applica(st => { PHD.migra(D.data, st, TIR ? TIR.data : null); });
  if (TIR) TIR.save();
  D.data.migrato = Date.now(); D.save();
}
D.on(passa);
window.addEventListener('piano-update', passa);
setTimeout(passa, 0);

/* ---------- scadenze (dal calendario comune) ---------- */
const scadenze = () => (PI.st.eventi || []).filter(e => e.tipo === 'scadenza' && !e.fatto && e.d >= today()).sort((a, b) => a.d.localeCompare(b.d));

/* ---------- schede del progetto ---------- */
const dati = id => Object.assign({ pubblicazioni: {}, diario: {}, daSistemare: {} }, PI.lavori.dati(id));
function pubblicazioni(pan, id) {
  const P = dati(id).pubblicazioni, L2 = Object.entries(P).sort((a, b) => String(b[1].at || '').localeCompare(String(a[1].at || '')));
  pan.innerHTML = `<form class="row lvnuovo" data-pubnuova="${H(id)}"><input name="t" required maxlength="300" placeholder="${H(T('Titolo provvisorio dell\'articolo'))}" aria-label="${H(T('Titolo dell\'articolo'))}" style="flex:2;min-width:200px">
      <input name="r" maxlength="200" placeholder="${H(T('Rivista (facoltativa)'))}" aria-label="${H(T('Rivista'))}" style="flex:1;min-width:140px"><button class="btn pri" type="submit">${H(T('Aggiungi'))}</button></form>
    ${L2.length ? `<ul class="lvlist">${L2.map(([k, p]) => `<li data-pub="${H(k)}"><b>${H(p.t)}</b><span class="small mut">${p.rivista ? H(p.rivista) + ' · ' : ''}${p.at ? H(itD(p.at)) : ''}</span>
      <label class="small">${H(T('Stato'))} <select data-pubstato="${H(k)}">${STATI.map(([s, n]) => `<option value="${s}"${s === p.stato ? ' selected' : ''}>${H(T(n))}</option>`).join('')}</select></label>
      ${p.stato === 'respinto' ? `<button type="button" class="btn" data-pubriparti="${H(k)}">${H(T('Riparti con un\'altra rivista'))}</button>` : ''}
      ${window.PROGETTOUI ? window.PROGETTOUI.revisori(id, k, Object.assign({ revisori: {} }, p)) : ''}
      ${(p.storia || []).length ? `<details><summary class="small">${H(T('Storia'))}</summary><ul class="small">${p.storia.map(x => `<li>${H(x.d ? itD(x.d) : '')} · ${H(x.rivista || T('rivista non indicata'))}: ${H(T(statoN(x.stato)))}</li>`).join('')}</ul></details>` : ''}</li>`).join('')}</ul>`
      : `<p class="small mut">${H(T('Ancora nessuna pubblicazione.'))}</p>`}`;
}
function diario(pan, id) {
  const X = Object.entries(dati(id).diario).sort((a, b) => String(b[1].d || '').localeCompare(String(a[1].d || '')));
  pan.innerHTML = `<p class="small mut">${H(T('Due righe al giorno: che cosa hai fatto, che cosa è andato storto, che cosa provi domani. Servono per la relazione annuale.'))}</p>
    <form data-dianuova="${H(id)}"><textarea name="t" rows="3" required maxlength="4000" aria-label="${H(T('Nota di oggi'))}"></textarea><div class="row"><button class="btn pri" type="submit">${H(T('Salva nel diario'))}</button></div></form>
    <ul class="lvlist">${X.map(([k, x]) => `<li><small class="mut">${H(x.d ? itD(x.d) : T('senza data'))}</small><span>${H(x.testo)}</span><button type="button" class="lnk small" data-diadel="${H(k)}">${H(T('Elimina'))}</button></li>`).join('')}</ul>`;
}
// «Da sistemare»: quello che il passaggio non ha riconosciuto, in Panoramica finché non lo sistemi
function daSistemare(v) {
  const S = Object.entries(dati(v.id).daSistemare); if (!S.length) return '';
  return `<div class="excard" style="grid-column:1/-1"><span class="lbl">${H(T('Da sistemare'))}</span><span class="small">${H(T('Dalla pagina Dottorato di prima: dati che non ho saputo mettere al loro posto. Non li ho buttati.'))}</span>
    <ul class="small">${S.map(([k, x]) => `<li>${H(T(x.perche))}: <code>${H(JSON.stringify(x.dati)).slice(0, 200)}</code> <button type="button" class="lnk" data-sistemato="${H(k)}">${H(T('Sistemato'))}</button></li>`).join('')}</ul></div>`;
}
if (PL) {
  PL.registra('progetto', 'pubblicazioni', pubblicazioni);
  PL.registra('progetto', 'diario', diario);
  // il riquadro in Panoramica lo registra web/progettoui.js (stato e luogo), che mostra anche «Da sistemare»
}
const cambiaDati = (id, f) => { const d = dati(id); f(d); PI.lavori.salvaDati(id, d); if (PL) PL.render(); renderProfilo(); };
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-pubnuova],[data-dianuova],[data-phdset],[data-formnuova]'); if (!f) return;
  e.preventDefault();
  const F = f.elements;
  if (f.dataset.pubnuova) cambiaDati(f.dataset.pubnuova, d => { d.pubblicazioni[L.uid()] = { t: F.t.value.trim().slice(0, 300), rivista: F.r.value.trim().slice(0, 200), stato: 'idea', at: today(), storia: [], revisori: {} }; });
  else if (f.dataset.dianuova) cambiaDati(f.dataset.dianuova, d => { d.diario[L.uid()] = { d: today(), testo: F.t.value.trim().slice(0, 4000) }; });
  else if (f.dataset.phdset != null) salvaDottorato(F);
  else if (f.dataset.formnuova != null) nuovaFormazione(F);
});
document.addEventListener('change', e => {
  const s = e.target.closest && e.target.closest('[data-pubstato]'); if (!s) return;
  const id = PL && PL.corrente(); if (!id) return;
  cambiaDati(id, d => { const p = d.pubblicazioni[s.dataset.pubstato]; if (!p) return; (p.storia = p.storia || []).push({ d: today(), rivista: p.rivista, stato: p.stato }); p.stato = s.value; });
});
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-pubriparti],[data-diadel],[data-sistemato],[data-relazione]'); if (!t) return;
  const id = PL && PL.corrente();
  if (t.dataset.pubriparti && id) {
    const r = prompt(T('Nuova rivista'), ''); if (r == null) return;
    cambiaDati(id, d => { const p = d.pubblicazioni[t.dataset.pubriparti]; (p.storia = p.storia || []).push({ d: today(), rivista: p.rivista, stato: 'respinto' }); p.rivista = r.trim().slice(0, 200); p.stato = 'bozza'; });
  } else if (t.dataset.diadel && id) { if (confirm(T('Eliminare questa nota del diario?'))) cambiaDati(id, d => { delete d.diario[t.dataset.diadel]; }); }
  else if (t.dataset.sistemato && id) cambiaDati(id, d => { delete d.daSistemare[t.dataset.sistemato]; });
  else if (t.dataset.relazione) relazione(t.dataset.relazione === 'ia');
});

/* ---------- Profilo: dottorato, pubblicazioni, formazione, relazione annuale ---------- */
const FORM = PHD.FORM;
const formDati = () => (TIR && TIR.data.a && TIR.data.a[FORM]) || { ore: [], obiettivo: 60 };
function salvaDottorato(F) {
  const inizio = F.inizio.value, anni = +F.anni.value === 4 ? 4 : 3, scuola = F.scuola.value.trim().slice(0, 120);
  if (!inizio) return;
  PI.applica(st => {
    st.phd = Object.assign({}, st.phd, { inizio, anni, scuola });
    if (!st.phd.progetto || !st.lavori[st.phd.progetto] || st.lavori[st.phd.progetto].del) st.phd.progetto = LV.crea(st.lavori, 'progetto', { n: (F.progetto && F.progetto.value.trim()) || 'Il mio progetto di dottorato', stato: 'attivo' });
    PHD.creaTappe(st, inizio, anni, st.phd.progetto);
  });
  const m = $('phdMsg'); if (m) m.textContent = T('Salvato: le tappe sono nel Piano.');
}
function nuovaFormazione(F) {
  if (!TIR) return;
  const ore = +F.ore.value; if (!(ore > 0)) return;
  TIR.data.extra = TIR.data.extra || [];
  if (!TIR.data.extra.some(a => a && a.id === FORM)) TIR.data.extra.push({ id: FORM, n: 'Formazione del dottorato', cfu: 0, anno: 0 });
  const r = TIR.data.a[FORM] = Object.assign({ ore: [], hpc: 25, fatto: false, obiettivo: 60 }, TIR.data.a[FORM]);
  r.ore.push({ d: F.d.value || today(), h: Math.min(200, ore), nota: F.t.value.trim().slice(0, 200) });
  TIR.save(); renderProfilo();
}
function renderProfilo() {
  const box = $('pf-phd'); if (!box) return;
  const ph = PI.st.phd || {}, pub = PHD.pubblicazioni(PI.st.lavori), F = formDati(), ore = (F.ore || []).reduce((n, o) => n + (+o.h || 0), 0), ob = +F.obiettivo || 60;
  box.querySelector('.wrap').innerHTML = `<h2>${H(T('Il tuo dottorato'))}</h2>
    <div class="two">
      <form class="card" data-phdset><h3>${H(T('Dati del dottorato'))}</h3>
        <label class="small">${H(T('Corso di dottorato'))} <input name="scuola" maxlength="120" value="${H(ph.scuola || '')}"></label>
        ${ph.progetto ? '' : `<label class="small">${H(T('Titolo del primo progetto'))} <input name="progetto" maxlength="120"></label>`}
        <div class="row"><label class="small">${H(T('Inizio'))} <input type="date" name="inizio" required value="${H(ph.inizio || '')}"></label>
        <label class="small">${H(T('Durata'))} <select name="anni">${[3, 4].map(n => `<option value="${n}"${(ph.anni || 3) === n ? ' selected' : ''}>${n} ${H(T('anni'))}</option>`).join('')}</select></label></div>
        <p class="small mut">${H(T('Dalle date creo le tappe tipiche nel Piano. Sono indicative: vale il regolamento del tuo dottorato.'))}</p>
        <div class="row"><button class="btn pri" type="submit">${H(T(ph.inizio ? 'Salva e ricalcola le tappe' : 'Crea le tappe'))}</button></div><p class="small" id="phdMsg" role="status"></p></form>
      <div class="card"><h3>${H(T('Formazione'))}</h3>
        <div class="phd-bar" role="img" aria-label="${ore} ${H(T('ore su'))} ${ob}"><i style="width:${Math.min(100, ore / ob * 100)}%"></i></div>
        <p class="small"><b>${ore}</b> ${H(T('ore su'))} ${ob} · <a href="#tirocinio/${FORM}">${H(T('Registro delle ore'))}</a></p>
        <form class="row" data-formnuova><input name="t" required maxlength="200" placeholder="${H(T('Corso o seminario'))}" aria-label="${H(T('Corso o seminario'))}" style="flex:2;min-width:150px">
          <input name="ore" type="number" min="0.5" max="200" step="0.5" required aria-label="${H(T('Ore'))}" style="width:80px"><input name="d" type="date" aria-label="${H(T('Data'))}"><button class="btn" type="submit">${H(T('Aggiungi'))}</button></form></div>
    </div>
    <div class="card"><h3>${H(T('Pubblicazioni'))}</h3>${pub.length ? `<ul class="lvlist">${pub.map(p => `<li><a href="${H(LV.href(p.progetto, 'pubblicazioni'))}"><b>${H(p.t)}</b></a><span class="small mut">${H(T(statoN(p.stato)))}${p.rivista ? ' · ' + H(p.rivista) : ''} · ${H(p.nomeProgetto)}</span></li>`).join('')}</ul>` : `<p class="small mut">${H(T('Le pubblicazioni si aggiungono dentro ogni progetto.'))}</p>`}</div>
    <div class="card"><h3>${H(T('Relazione annuale'))}</h3>
      <p class="small mut">${H(T('Dalle tappe fatte, dalle pubblicazioni, dalla formazione e dal diario degli ultimi 12 mesi.'))}</p>
      <div class="row"><button class="btn pri" type="button" data-relazione="doc">${H(T('Prepara il documento'))}</button><button class="btn" type="button" data-relazione="ia">${H(T('Bozza con l\'IA'))}</button></div>
      <p class="small mut">${H(T('La bozza con l\'IA manda all\'IA collegata i titoli delle tappe, delle pubblicazioni e dei corsi e le note del diario.'))}</p>
      <p class="small" id="phRelMsg" role="status"></p><div id="phRelOut"></div></div>`;
}
function relazione(conIA) {
  const out = $('phRelOut'), msg = $('phRelMsg'), t = today(), da = ymd(new Date(pd(t).getFullYear() - 1, pd(t).getMonth(), pd(t).getDate() + 1));
  const sez = PHD.relazione(PI.st, TIR ? TIR.data : null, da, t);
  const mostra = S => { out.innerHTML = `<div class="card phd-rel">${S.map(s => `<h4>${H(T(s.titolo))}</h4><p style="white-space:pre-line">${H(s.testo)}</p>`).join('')}<div class="row"><button class="btn" type="button" id="phCopy">${H(T('Copia il testo'))}</button></div></div>`;
    $('phCopy').onclick = () => { const txt = S.map(s => s.titolo + '\n' + s.testo).join('\n\n'); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { msg.textContent = T('Copiato.'); }, () => { msg.textContent = T('Copia non riuscita: seleziona il testo e copialo.'); }); }; };
  if (!conIA) { mostra(sez); msg.textContent = T('Documento pronto: i dati sono quelli veri dell\'anno, [da completare] dove manca qualcosa.'); return; }
  const ph = PI.st.phd || {};
  L.busy(document.querySelector('[data-relazione="ia"]'), msg, async () => {
    msg.textContent = T('Sto scrivendo la bozza…');
    const r = await L.askJson(`Sei un dottorando che scrive la relazione annuale per il collegio dei docenti, in italiano, tono sobrio e accademico. Corso: «${ph.scuola || 'non indicato'}».
Dati veri dell'anno, divisi per sezione:
${sez.map(s => '## ' + s.titolo + '\n' + s.testo).join('\n\n').slice(0, 9000)}

Non inventare risultati, numeri, titoli o riviste che non sono qui sopra: dove manca un'informazione scrivi [da completare].
Rispondi solo con JSON: {"sezioni":[{"titolo":"…","testo":"…"}]}`, 1800);
    if (!r || !Array.isArray(r.sezioni)) throw { code: 'invalid_json' };
    mostra(r.sezioni.map(s => ({ titolo: String(s.titolo || ''), testo: String(s.testo || '') })));
    msg.textContent = T('Bozza dell\'IA: controllala con il supervisore.');
  });
}
// la sezione del Profilo (scheda Riepilogo, sotto la mappa)
{
  const pm = $('pf-mappa');
  if (pm && !$('pf-phd')) { const s = document.createElement('section'); s.className = 'band'; s.id = 'pf-phd'; s.innerHTML = '<div class="wrap"></div>'; pm.after(s); }
}
const sp = L.show_profilo;
L.show_profilo = () => { if (sp) sp(); renderProfilo(); };
window.addEventListener('piano-update', () => { if ($('v-profilo') && !$('v-profilo').hidden) renderProfilo(); });

/* ---------- Home: la prossima scadenza ---------- */
function home() {
  const nx = scadenze()[0], t = today();
  const ht = $('hToday'); if (ht && !((PI.sessioniOggi && PI.sessioniOggi()) || []).length) ht.textContent = nx ? `${T('Prossima scadenza')}: ${nx.titolo}, ${days(t, nx.d) === 0 ? T('oggi') : T('tra # giorni').replace('#', days(t, nx.d))}.` : T('Nessuna scadenza in arrivo.');
  const hn = $('hNext'); if (hn) hn.innerHTML = `<span class="lbl">${H(T('Prossima scadenza'))}</span><b>${nx ? H(nx.titolo) : '—'}</b>${nx ? `<span class="small">${H(itD(nx.d))}</span>` : ''}<a class="exlink small" href="#piano">${H(T('Apri il Piano'))}</a>`;
  // la settimana dei progetti e l'ultima riga del diario (web/progettodati.js)
  if (window.PROGETTO) {
    const S = window.PROGETTO.settimana(PI.st.eventi, PI.st.lavori, t);
    let box = $('hPhdSett');
    const host = hn && hn.parentElement;
    if (!box && host) { box = document.createElement('div'); box.id = 'hPhdSett'; box.className = 'excard'; host.appendChild(box); }
    if (box) box.innerHTML = `<span class="lbl">${H(T('Questa settimana'))}</span>${S.settimana.length ? `<ul class="small">${S.settimana.slice(0, 5).map(e => `<li>${H(itD(e.d))} · ${H(e.titolo)}</li>`).join('')}</ul>` : `<span class="small">${H(T('Nessuna scadenza nei prossimi 7 giorni.'))}</span>`}`
      + (S.diario ? `<span class="lbl">${H(T('Ultima riga del diario'))}</span><span class="small">${H(itD(S.diario.d))} · ${H(String(S.diario.testo).split('\n')[0].slice(0, 160))}</span> <a class="exlink small" href="${H(LV.href(S.diario.lav, 'diario'))}">${H(T('Diario'))}</a>` : '');
  }
}
const sh = L.show_home;
L.show_home = () => { if (sh) sh(); home(); };
window.addEventListener('piano-update', () => { if (!location.hash || location.hash === '#home') home(); });
window.DOTTORATO = { passa, renderProfilo, home, daSistemare };
// questo file arriva dopo la prima Home: se la Home è già aperta, la si completa subito
if (!location.hash || location.hash === '#home') setTimeout(home, 0);
})();
