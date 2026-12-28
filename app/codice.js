/* Codice facoltativo (PLAN-8, punto 9; docs/GIOCO.md, 11): Impostazioni, apertura, richiamo gentile. Sempre caricato.
   - Spento di partenza. Cifra lettere, risposte e compagni (web/privato.js); il Rifugio non ne ha bisogno.
   - Si accende in tre passi: il codice (almeno 6 caratteri, due volte), la frase di recupero da scrivere su carta, due parole
     della frase da riscrivere. Prima di dire «fatto» l'archivio cifrato viene riletto e aperto: se qualcosa non va, resta
     tutto com'era. Salvato due volte, così anche la versione di prima del computer è cifrata.
   - Le copie in chiaro fatte prima si mostrano (dove sono), non si cancellano.
   - Aperto solo in memoria: chiudendo l'app si richiude. Dopo tre errori si aspetta un po' (sempre di più, al massimo 5
     minuti); i testi non si cancellano mai.
   - Ogni 14 giorni, se non l'hai scritto, l'app chiede il codice una volta, con «Più tardi».
   - Niente console: né il codice, né la frase, né la chiave. */
(() => {
  'use strict';
  const CC = window.CODICE_CIFRA, PV = window.PRIVATO; if (!CC || !PV) return;
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const KE = 'memoria.codice.errori', KU = 'memoria.codice.ultimo', KD = 'memoria.codice.dopo', GIORNI = 14;
  const oggi = () => (window.PIANO && window.PIANO.today ? window.PIANO.today() : new Date().toISOString().slice(0, 10));
  let K = null, meta = null, ultimo = null, bozza = null;   // chiave e ultimo archivio cifrato: solo in memoria
  const acceso = () => !!(PV.dati().cifrato || K);
  const aperto = () => !!K;
  // ogni salvataggio, cifrato: { v, mod, copia, cifrato }
  async function cifra(d) {
    const plain = Object.assign({}, d); delete plain.copia;
    ultimo = { v: 1, mod: d.mod || Date.now(), copia: d.copia || null, cifrato: await CC.chiudi(K, meta, plain) };
    return ultimo;
  }
  function attiva(chiave, m, cif) {
    K = chiave; meta = { v: m.v, iter: m.iter, c: m.c, f: m.f }; ultimo = cif || null;
    window.PRIVATO_APERTO = true; PV.cifratore(cifra);
    window.PRIVATO_PER_FILE = d => ultimo || d;
  }
  function spegni() { K = null; meta = null; bozza = null; window.PRIVATO_APERTO = false; PV.cifratore(null); window.PRIVATO_PER_FILE = null; }
  const errori = () => { try { return JSON.parse((LS && LS.getItem(KE)) || '{"n":0,"t":0}'); } catch (e) { return { n: 0, t: 0 }; } };
  const segnaErrore = () => { const e = errori(); e.n++; e.t = Date.now(); if (LS) LS.setItem(KE, JSON.stringify(e)); };
  const resta = () => { const e = errori(), s = CC.attesa(e.n); return Math.max(0, Math.ceil((e.t + s * 1000 - Date.now()) / 1000)); };
  const ridisegna = () => { for (const f of [window.GIOCO_LETTERE && window.GIOCO_LETTERE.impostazioni, window.COMPAGNI && window.COMPAGNI.impostazioni]) if (f) f(); window.dispatchEvent(new Event('memoria-lettere')); impostazioni(); };
  // apre con il codice o con la frase; i cambiamenti rimasti in attesa si applicano
  async function apri(segreto, tipo) {
    const a = PV.dati(); if (!a.cifrato) return { ok: true };
    if (resta() > 0) return { ok: false, attesa: resta() };
    const ch = await CC.apriChiave(a.cifrato, segreto, tipo);
    const plain = ch ? await CC.apri(ch, a.cifrato) : null;
    if (!plain) { segnaErrore(); return { ok: false, attesa: resta() }; }
    if (LS) { LS.removeItem(KE); if (tipo !== 'f') LS.setItem(KU, oggi()); }
    attiva(ch, a.cifrato, { v: 1, mod: a.mod, copia: a.copia, cifrato: a.cifrato });
    PV.imposta(Object.assign(plain, { mod: a.mod, copia: a.copia, chiusi: [].concat(plain.chiusi || [], a.chiusi || []) }));
    await PV.applicaAttesa();
    await apriChiusi();
    ridisegna();
    return { ok: true, frase: tipo === 'f' };
  }
  // copie chiuse arrivate da un file (stessa chiave): si aprono da sole; le altre aspettano il loro codice o la loro frase
  async function apriChiusi(segreto, tipo) {
    const d = PV.dati(), C = d.chiusi || []; if (!C.length || d.cifrato) return 0;
    let n = 0; const restano = [];
    let unito = JSON.parse(JSON.stringify(d)); delete unito.chiusi;
    for (const c of C) {
      let ch = K ? K : null, p = ch ? await CC.apri(ch, c) : null;
      if (!p && segreto) { ch = await CC.apriChiave(c, segreto, tipo); p = ch ? await CC.apri(ch, c) : null; }
      if (p) { unito = PV.unisci(unito, p); n++; } else restano.push(c);
    }
    if (!n) return 0;
    if (restano.length) unito.chiusi = restano; else delete unito.chiusi;
    unito.mod = Date.now();
    await PV.sostituisci(unito);
    return n;
  }
  // accende: cifra, salva due volte, rilegge e apre; solo allora è fatto
  async function accendi(codice, fr) {
    const { K: chiave, meta: m } = await CC.crea(codice, fr);
    const prima = JSON.parse(JSON.stringify(PV.dati()));
    attiva(chiave, m, null);
    try {
      await PV.salva(); await PV.salva(); await PV.attendi();
      const r = await PV.rileggi();
      const p = r && r.cifrato ? await CC.apri(chiave, r.cifrato) : null;
      const strip = x => { const y = JSON.parse(JSON.stringify(x)); delete y.copia; delete y.mod; delete y.chiusi; return JSON.stringify(PV.pulisci(y)); };
      if (!p || strip(p) !== strip(prima)) throw new Error('controllo');
      if (LS) { LS.setItem(KU, oggi()); LS.removeItem(KE); }
      return { ok: true };
    } catch (e) {
      spegni(); PV.imposta(prima); await PV.salva();   // tutto com'era: i testi restano in chiaro, niente si perde
      return { ok: false };
    }
  }
  async function togli() { if (!K) return false; spegni(); await PV.salva(); await PV.salva(); if (LS) { LS.removeItem(KU); LS.removeItem(KD); } return true; }
  function chiudiOra() { if (!K || !ultimo) return; const u = ultimo; spegni(); PV.imposta(u); ridisegna(); }
  async function cambiaCodice(nuovo) { if (!K) return false; meta = await CC.nuovoCodice(meta, K, nuovo); await PV.salva(); if (LS) LS.setItem(KU, oggi()); return true; }

  /* ---------- Impostazioni ---------- */
  const box = () => document.getElementById('impCodice');
  function impostazioni(msg) {
    const b = box(); if (!b) return;
    let h = `<h3>${H(T('Codice per i testi privati'))}</h3>`;
    const nota = msg ? `<p class="small" role="status">${H(T(msg))}</p>` : '';
    if (!acceso()) {
      if (bozza && bozza.passo === 2) h += `<p class="small">${H(T('La frase di recupero. Scrivila su carta e tienila in un posto sicuro: senza codice e senza frase i testi sono persi, anche per noi.'))}</p>
        <p class="cd-frase" translate="no">${bozza.frase.split(' ').map((w, i) => `<span><small>${i + 1}</small> ${H(w)}</span>`).join('')}</p>
        <div class="row"><button type="button" class="btn pri" data-cd="passo3">${H(T('L\'ho scritta'))}</button><button type="button" class="btn" data-cd="annulla">${H(T('Annulla'))}</button></div>`;
      else if (bozza && bozza.passo === 3) h += `<p class="small">${H(T('Per essere sicuri che l\'hai scritta: riscrivi due parole della frase.'))}</p>
        <label class="small">${H(T('Parola numero #').replace('#', bozza.chiedi[0] + 1))} <input data-cd-w1 autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <label class="small">${H(T('Parola numero #').replace('#', bozza.chiedi[1] + 1))} <input data-cd-w2 autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <div class="row"><button type="button" class="btn pri" data-cd="accendi">${H(T('Accendi il codice'))}</button><button type="button" class="btn" data-cd="frase-di-nuovo">${H(T('Rivedi la frase'))}</button><button type="button" class="btn" data-cd="annulla">${H(T('Annulla'))}</button></div>`;
      else if (bozza && bozza.passo === 1) h += `<label class="small">${H(T('Codice (almeno 6 caratteri)'))} <input type="password" data-cd-c1 autocomplete="new-password" minlength="6"></label>
        <label class="small">${H(T('Di nuovo'))} <input type="password" data-cd-c2 autocomplete="new-password" minlength="6"></label>
        <div class="row"><button type="button" class="btn pri" data-cd="passo2">${H(T('Avanti'))}</button><button type="button" class="btn" data-cd="annulla">${H(T('Annulla'))}</button></div>`;
      else h += `<p class="small">${H(T('Spento. Se vuoi, un codice chiude lettere, risposte e compagni: senza il codice, chi usa questo dispositivo non li legge. Il Rifugio resta sempre aperto.'))}</p>
        <div class="row"><button type="button" class="btn" data-cd="passo1">${H(T('Accendi il codice'))}</button></div>`;
    } else if (!aperto()) h += `<p class="small">${H(T('Acceso. I testi privati sono chiusi.'))}</p>${moduloApri()}`;
    else h += `<p class="small">${H(T('Acceso e aperto. Chiudendo l\'app i testi si richiudono.'))}</p>
      <div class="row"><button type="button" class="btn" data-cd="chiudi">${H(T('Chiudi adesso'))}</button><button type="button" class="btn" data-cd="cambia?">${H(T('Cambia codice'))}</button><button type="button" class="btn" data-cd="togli?">${H(T('Togli il codice'))}</button></div><div class="cd-conf" aria-live="polite"></div>`;
    b.innerHTML = h + nota + '<div data-cd-chiaro></div>';
    if (aperto() && bozza && bozza.chiaro) b.querySelector('[data-cd-chiaro]').innerHTML = bozza.chiaro;
  }
  function moduloApri(frase) {
    const r = resta();
    return `<form class="cd-apri" data-cd-form="${frase ? 'f' : 'c'}"><label class="small">${H(T(frase ? 'Frase di recupero' : 'Codice'))} ${frase ? '<textarea data-cd-segreto rows="2" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>' : '<input type="password" data-cd-segreto autocomplete="current-password">'}</label>
      <div class="row"><button type="submit" class="btn pri"${r ? ' disabled' : ''}>${H(T('Apri'))}</button>${frase ? '' : `<button type="button" class="lnk small" data-cd="con-frase">${H(T('Ho dimenticato il codice: uso la frase'))}</button>`}</div>
      <p class="small" data-cd-msg aria-live="polite">${r ? H(T('Troppi tentativi: riprova tra # secondi. I testi restano dove sono.').replace('#', r)) : ''}</p></form>`;
  }
  async function mostraChiaro() {
    if (!(PV.sulComputer && PV.sulComputer())) return '';
    let r = null; try { r = await window.NS.api('privato/in-chiaro', {}); } catch (e) { return ''; }
    const F = (r && r.file) || []; if (!F.length) return '';
    return `<p class="small">${H(T('Queste copie di prima sono ancora in chiaro. Restano dove sono: se vuoi, cancellale tu.'))}</p><ul class="small cd-chiaro">${F.map(f => `<li translate="no">${H(f)}</li>`).join('')}</ul>`;
  }
  /* ---------- la finestra che chiede il codice ---------- */
  let dlg = null;
  function chiedi(perche) {
    if (!acceso() || aperto()) return;
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'cd-d'; document.body.append(dlg); }
    dlg.setAttribute('aria-label', T('Codice'));
    dlg.innerHTML = `<h2>${H(T(perche === 'ricorda' ? 'Ti ricordi il codice?' : 'I testi privati sono chiusi'))}</h2><p class="small">${H(T(perche === 'ricorda' ? 'Scrivilo una volta, così non lo dimentichi.' : 'Scrivi il codice per aprirli. Quello che stavi facendo aspetta.'))}</p>${moduloApri()}
      <div class="row"><button type="button" class="btn" data-cd="dopo">${H(T('Più tardi'))}</button></div>`;
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  }
  window.addEventListener('memoria-privato-chiuso', () => chiedi('chiuso'));
  // richiamo gentile ogni 14 giorni
  function ricorda() {
    if (!acceso() || aperto() || !LS) return;
    const u = LS.getItem(KU) || '', d = LS.getItem(KD) || '';
    if (d === oggi()) return;
    if (u && (Date.parse(oggi()) - Date.parse(u)) / 864e5 < GIORNI) return;
    chiedi('ricorda');
  }
  document.addEventListener('submit', async e => {
    const f = e.target.closest && e.target.closest('[data-cd-form]'); if (!f) return; e.preventDefault();
    const s = f.querySelector('[data-cd-segreto]'), m = f.querySelector('[data-cd-msg]'), v = s.value; s.value = '';
    const r = await apri(v, f.dataset.cdForm);
    if (r.ok) { if (dlg && dlg.open && dlg.contains(f)) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } impostazioni(r.frase ? 'Aperto con la frase. Se vuoi, scegli un codice nuovo con «Cambia codice».' : ''); return; }
    m.textContent = r.attesa ? T('Troppi tentativi: riprova tra # secondi. I testi restano dove sono.').replace('#', r.attesa) : T('Non è giusto. Riprova.');
    const bt = f.querySelector('[type="submit"]'); if (r.attesa && bt) { bt.disabled = true; setTimeout(() => { bt.disabled = false; m.textContent = ''; }, r.attesa * 1000); }
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-cd]'); if (!b) return;
    const a = b.dataset.cd;
    if (a === 'apri') { chiedi('chiuso'); return; }
    if (a === 'dopo') { if (LS) LS.setItem(KD, oggi()); if (dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } return; }
    if (a === 'con-frase') { const f = b.closest('[data-cd-form]'); if (f) f.outerHTML = moduloApri(true); return; }
    if (a === 'passo1') { bozza = { passo: 1 }; impostazioni(); return; }
    if (a === 'annulla') { bozza = null; impostazioni(); return; }
    if (a === 'passo2') {
      const c1 = box().querySelector('[data-cd-c1]').value, c2 = box().querySelector('[data-cd-c2]').value;
      if (c1.length < CC.MIN) { impostazioni('Il codice deve avere almeno 6 caratteri.'); return; }
      if (c1 !== c2) { impostazioni('I due codici non sono uguali.'); return; }
      const r = new Uint8Array(2); crypto.getRandomValues(r); let i = r[0] % 12, j = r[1] % 12; if (j === i) j = (i + 5) % 12;
      bozza = { passo: 2, codice: c1, frase: CC.frase(), chiedi: [Math.min(i, j), Math.max(i, j)] }; impostazioni(); return;
    }
    if (a === 'passo3' || a === 'frase-di-nuovo') { bozza.passo = a === 'passo3' ? 3 : 2; impostazioni(); return; }
    if (a === 'accendi') {
      const P = bozza.frase.split(' '), w1 = CC.pulisciFrase(box().querySelector('[data-cd-w1]').value), w2 = CC.pulisciFrase(box().querySelector('[data-cd-w2]').value);
      if (w1 !== P[bozza.chiedi[0]] || w2 !== P[bozza.chiedi[1]]) { impostazioni('Le parole non corrispondono. Rivedi la frase.'); return; }
      b.disabled = true;
      const r = await accendi(bozza.codice, bozza.frase);
      bozza = r.ok ? { chiaro: await mostraChiaro() } : null;
      ridisegna(); impostazioni(r.ok ? 'Fatto: i testi privati sono cifrati.' : 'Non è andato: i testi restano come prima, in chiaro. Niente è perso.'); return;
    }
    if (a === 'chiudi') { chiudiOra(); impostazioni(); return; }
    const q = box() && box().querySelector('.cd-conf');
    if (a === 'togli?' && q) { q.innerHTML = `<p class="small">${H(T('Togliere il codice? I testi tornano in chiaro su questo dispositivo.'))}</p><button type="button" class="btn sm" data-cd="togli">${H(T('Sì, togli'))}</button> <button type="button" class="btn sm" data-cd="no">${H(T('No'))}</button>`; return; }
    if (a === 'togli') { await togli(); impostazioni('Codice tolto. I testi sono in chiaro.'); return; }
    if (a === 'cambia?' && q) { q.innerHTML = `<label class="small">${H(T('Codice nuovo (almeno 6 caratteri)'))} <input type="password" data-cd-nuovo autocomplete="new-password"></label> <button type="button" class="btn sm" data-cd="cambia">${H(T('Cambia'))}</button>`; return; }
    if (a === 'cambia') { const n = box().querySelector('[data-cd-nuovo]').value; if (n.length < CC.MIN) { impostazioni('Il codice deve avere almeno 6 caratteri.'); return; } await cambiaCodice(n); impostazioni('Codice cambiato. La frase resta la stessa.'); return; }
    if (a === 'no' && q) q.innerHTML = '';
  });
  window.addEventListener('hashchange', () => { if (/^#impostazioni/.test(location.hash || '') && !(bozza && bozza.passo)) impostazioni(); });
  window.addEventListener('memoria-privato', () => { if (K && (PV.dati().chiusi || []).length) apriChiusi(); });
  PV.inizio.then(() => { impostazioni(); setTimeout(ricorda, 1500); });
  window.CODICE = { acceso, aperto, apri, accendi, togli, chiudiOra, cambiaCodice, apriChiusi, chiedi };
})();
