/* Testi privati (PLAN-8, punto 2; docs/GIOCO.md, 11): lettere, risposte e compagni in un archivio solo.
   - Sul computer: un file suo nella cartella dati, tramite il server locale (server/privato.js), con scrittura sicura
     e la versione di prima. Entra anche nella copia che l'app fa prima di ogni aggiornamento.
   - Sul telefono: nell'app (localStorage «memoria.privato»).
   - Le lettere di prima (localStorage «memoria.lettere») passano qui: si tolgono solo dopo averle rilette dal nuovo archivio.
     Interrotto a metà, si ripete senza doppioni.
   - Mai nel piano, nella ricerca, nella chat, nel tutor, nella Galleria, nelle immagini, nei log, negli errori o nell'IA.
   - Ogni voce ha id e mod (millisecondi). Unendo vince la più recente; le cancellate (via) non tornano.
   Puro dove si può: vuoto, pulisci, unisci, verifica si provano con require. */
(function (root, f) { const P = f(); if (typeof module === 'object' && module.exports) module.exports = P; else root.PRIVATO = P; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const K = 'memoria.privato', VECCHIE = 'memoria.lettere', ATTESA = 'memoria.privato.attesa';
  const RACCOLTE = ['lettere', 'risposte', 'compagni', 'campo', 'isole'];   // campo: il posto vuoto del campo; isole: le note dell'isola (PLAN-12, punti 7 e 5)
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const pulitori = {};   // raccolta → funzione che pulisce una voce (la registrano lettere.js, compagni, …)
  const registra = (raccolta, fn) => { pulitori[raccolta] = fn; };
  // la nota dell'isola: { testo, scritta, coppia 'esameA|esameB', parola }
  pulitori.isole = x => { const testo = String(x.testo == null ? '' : x.testo).slice(0, 4000).trim(), c = String(x.coppia || '').slice(0, 250); if (!testo || !/^\d{4}-\d{2}-\d{2}$/.test(x.scritta || '') || !/^[^|]{1,120}\|[^|]{1,120}$/.test(c)) return null; return { testo, scritta: x.scritta, coppia: c, parola: String(x.parola || '').slice(0, 80) }; };
  // il posto vuoto del campo: una riga, un nome o una foto (stesse regole delle lettere)
  pulitori.campo = x => { const tipo = ['riga', 'nome', 'foto'].includes(x.tipo) ? x.tipo : 'riga', t = String(x.t == null ? '' : x.t).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, tipo === 'nome' ? 60 : 200), foto = typeof x.foto === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.foto) && x.foto.length <= 480000 ? x.foto : ''; if (!t && !foto) return null; const o = { tipo, t }; if (foto) o.foto = foto; return o; };
  const vuoto = () => ({ v: 1, mod: 0, lettere: [], risposte: [], compagni: [], campo: [], isole: [], via: {}, copia: null, opz: {} });
  function pulisciVoce(r, x) {
    if (!x || typeof x !== 'object' || !/^[\w-]{4,40}$/.test(x.id || '')) return null;
    const y = pulitori[r] ? pulitori[r](x) : Object.assign({}, x);
    if (!y) return null;
    y.id = x.id; y.mod = +x.mod > 0 ? +x.mod : 0;
    return y;
  }
  // copie chiuse con un codice che non si sono ancora potute aprire: restano qui, intere, finché non si aprono (web/codice.js)
  const chiusiDi = a => (Array.isArray(a && a.chiusi) ? a.chiusi : []).filter(c => c && typeof c === 'object' && typeof c.ct === 'string' && c.ct.length < 4e7).slice(-5);
  function pulisci(a) {
    const o = vuoto(); if (!a || typeof a !== 'object') return o;
    const ch = chiusiDi(a); if (ch.length) o.chiusi = ch;
    if (a.cifrato && typeof a.cifrato === 'object') return Object.assign(o, { cifrato: a.cifrato, mod: +a.mod || 0, copia: a.copia || null, opz: a.opz && typeof a.opz === 'object' ? a.opz : {} });
    o.mod = +a.mod > 0 ? +a.mod : 0;
    for (const r of RACCOLTE) { const visti = new Set(); o[r] = (Array.isArray(a[r]) ? a[r] : []).map(x => pulisciVoce(r, x)).filter(x => x && !visti.has(x.id) && visti.add(x.id)).slice(0, 500); }
    const via = a.via && typeof a.via === 'object' && !Array.isArray(a.via) ? a.via : {};
    for (const [id, t] of Object.entries(via).slice(-2000)) if (/^[\w-]{4,40}$/.test(id)) o.via[id] = +t || 1;
    for (const r of RACCOLTE) o[r] = o[r].filter(x => !o.via[x.id]);
    if (a.copia && D.test(a.copia.d || '')) o.copia = { d: a.copia.d, mod: +a.copia.mod || 0 };
    if (a.opz && typeof a.opz === 'object') o.opz = JSON.parse(JSON.stringify(a.opz));
    return o;
  }
  // due archivi (questo e un file): nessun doppione, vince la voce più recente, le cancellate non tornano
  function unisci(a, b) {
    const A = pulisci(a), B = pulisci(b);
    // cifrati: si uniscono dopo averli aperti (web/codice.js). Niente si perde: quello che non si può aprire aspetta in «chiusi»
    if (A.cifrato || B.cifrato) {
      const pieno = x => RACCOLTE.some(r => x[r].length), metti = (x, c) => { if (c && !(x.chiusi || []).some(y => y.ct === c.ct)) x.chiusi = (x.chiusi || []).concat([c]).slice(-5); };
      if (A.cifrato && B.cifrato) { if (A.cifrato.ct === B.cifrato.ct) return A; const [N, V] = B.mod > A.mod ? [B, A] : [A, B]; metti(N, V.cifrato); for (const c of V.chiusi || []) metti(N, c); return N; }
      const Cf = A.cifrato ? A : B, P = A.cifrato ? B : A;
      if (!pieno(P) && !(P.chiusi || []).length) { for (const c of P.chiusi || []) metti(Cf, c); return Cf; }
      metti(P, Cf.cifrato); for (const c of Cf.chiusi || []) metti(P, c); return P;
    }
    for (const [id, t] of Object.entries(B.via)) A.via[id] = Math.max(A.via[id] || 0, t);
    for (const r of RACCOLTE) {
      const m = new Map(A[r].map(x => [x.id, x]));
      for (const x of B[r]) { const y = m.get(x.id); if (!y || x.mod > y.mod) m.set(x.id, x); }
      A[r] = [...m.values()].filter(x => !A.via[x.id]);
    }
    for (const c of B.chiusi || []) if (!(A.chiusi || []).some(y => y.ct === c.ct)) A.chiusi = (A.chiusi || []).concat([c]).slice(-5);
    A.mod = Math.max(A.mod, B.mod);
    if (B.copia && (!A.copia || B.copia.d > A.copia.d)) A.copia = B.copia;
    return A;
  }
  // le lettere di prima (formato del prompt B: { L: [...], via: [id] }) come archivio
  function daVecchie(v) {
    const o = vuoto(); if (!v || typeof v !== 'object') return o;
    o.lettere = (Array.isArray(v.L) ? v.L : []).map(x => Object.assign({}, x, { mod: +x.mod || 1 }));
    for (const id of Array.isArray(v.via) ? v.via : []) if (typeof id === 'string') o.via[id] = 1;
    return pulisci(o);
  }
  // ogni lettera di prima c'è (o è stata cancellata) nell'archivio riletto
  const verifica = (vecchie, riletto) => { const A = pulisci(riletto), ids = new Set(A.lettere.map(x => x.id)); return daVecchie(vecchie).lettere.every(x => ids.has(x.id) || A.via[x.id]); };
  // promemoria gentile: ultima copia (o primo testo) di più di 90 giorni fa e testi cambiati dopo
  const GIORNI = 90;
  function serveCopia(a, oggi) {
    const A = pulisci(a), n = RACCOLTE.reduce((s, r) => s + A[r].length, 0);
    if (!n && !A.cifrato) return false;
    if (A.copia && A.mod <= A.copia.mod) return false;
    const primo = A.copia ? A.copia.d : (A.lettere.map(x => x.scritta).filter(Boolean).sort()[0] || '');
    if (!D.test(primo || '') || !D.test(oggi || '')) return false;
    return (Date.parse(oggi) - Date.parse(primo)) / 864e5 >= GIORNI;
  }
  const api = { K, VECCHIE, RACCOLTE, GIORNI, registra, vuoto, pulisci, unisci, daVecchie, verifica, serveCopia };
  if (typeof window === 'undefined' || !window.document) return api;

  /* ---------- nel browser ---------- */
  const LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const sulComputer = () => !!(window.NS && window.NS.api && !window.PRIVATO_SOLO_APP);
  const leggiLS = k => { try { return JSON.parse((LS && LS.getItem(k)) || 'null'); } catch (e) { return null; } };
  let dati = vuoto(), pronto = false, letto = false, coda = Promise.resolve();
  const avvisa = () => window.dispatchEvent(new Event('memoria-privato'));
  async function leggiArchivio() {
    if (sulComputer()) { const r = await window.NS.api('privato/leggi', {}); return r && r.data; }
    return leggiLS(K);
  }
  async function scriviArchivio(a) {
    // se all'avvio il computer non ha risposto, prima si rilegge e si unisce: mai sovrascrivere un archivio non letto
    if (!letto) { const r = await leggiArchivio(); a = unisci(r, a); dati = unisci(dati, a); letto = true; }
    if (sulComputer()) { await window.NS.api('privato/scrivi', { data: a }); return; }
    if (!LS) throw new Error('spazio');
    LS.setItem(K, JSON.stringify(a));
  }
  // salvataggi in fila; se il computer non risponde, il salvataggio resta in attesa nel browser e riparte al prossimo avvio
  // il codice (web/codice.js), quando è aperto, cifra ogni salvataggio: nel computer e nel browser non va mai il testo in chiaro
  let cifratore = null;
  function salva() {
    const da = JSON.parse(JSON.stringify(dati));
    coda = coda.then(async () => {
      let copia = da;
      if (cifratore) { try { copia = await cifratore(da); } catch (e) { return; } }   // se non cifra, non si scrive (il testo resta in memoria)
      try { await scriviArchivio(copia); if (LS && sulComputer()) LS.removeItem(ATTESA); }
      catch (e) { if (sulComputer() && LS) { try { LS.setItem(ATTESA, JSON.stringify(copia)); } catch (e2) { /* spazio finito */ } } }
    });
    return coda;
  }
  async function carica() {
    let a = null;
    try { a = await leggiArchivio(); letto = true; } catch (e) { a = null; }
    dati = pulisci(a);
    let cambiato = false;
    // un salvataggio rimasto in attesa (computer non raggiungibile l'ultima volta)
    const att = sulComputer() ? leggiLS(ATTESA) : null;
    if (att) { dati = unisci(dati, att); cambiato = true; }
    // le lettere di prima passano qui
    const vecchie = leggiLS(VECCHIE);
    if (vecchie && !dati.cifrato) { dati = unisci(dati, daVecchie(vecchie)); cambiato = true; }
    if (cambiato) {
      await salva();
      // rilette dal nuovo archivio: solo se ci sono tutte si tolgono le vecchie
      let riletto = null; try { riletto = await leggiArchivio(); } catch (e) { riletto = null; }
      if (vecchie && riletto && verifica(vecchie, riletto) && LS) LS.removeItem(VECCHIE);
      if (att && riletto && LS) LS.removeItem(ATTESA);
    }
    pronto = true; avvisa();
    return dati;
  }
  const inizio = carica();
  // chiuso con il codice: il cambiamento aspetta che si apra (niente si perde), e si chiede il codice
  let inAttesa = [];
  function cambia(fn) {
    if (dati.cifrato && !window.PRIVATO_APERTO) { inAttesa.push(fn); window.dispatchEvent(new Event('memoria-privato-chiuso')); return new Promise(r => { fn.__fatto = r; }); }
    const prima = JSON.stringify(dati);
    fn(dati);
    dati = pulisci(dati);
    if (JSON.stringify(dati) === prima) return Promise.resolve(false);
    dati.mod = Date.now();
    avvisa();
    return salva().then(() => true);
  }
  // copia e telefono (web/scelte.js): nella copia sempre; nel file del telefono solo se lo scegli ogni volta
  function nelFile(o, copia) {
    const n = RACCOLTE.reduce((s, r) => s + dati[r].length, 0);
    if (!n && !dati.cifrato) return;
    const casella = document.querySelector('[data-gl-tel]');
    if (copia || (casella && casella.checked)) o.privato = JSON.parse(JSON.stringify(window.PRIVATO_PER_FILE ? window.PRIVATO_PER_FILE(dati) : dati));
    if (casella) casella.checked = false;
  }
  function dalFile(f) {
    if (!f) return;
    if (dati.cifrato && !window.PRIVATO_APERTO && (f.privato || Array.isArray(f.lettere))) { inAttesa.push(d => { const u = unisci(d, f.privato || { lettere: f.lettere.map(x => Object.assign({ mod: 1 }, x)) }); Object.keys(d).forEach(k => delete d[k]); Object.assign(d, u); }); window.dispatchEvent(new Event('memoria-privato-chiuso')); return; }
    const da = f.privato ? f.privato : (Array.isArray(f.lettere) ? { lettere: f.lettere.map(x => Object.assign({ mod: 1 }, x)) } : null);
    if (!da) return;
    const unito = unisci(dati, da);
    if (JSON.stringify(unito) === JSON.stringify(dati)) return;
    dati = unito; dati.mod = Math.max(dati.mod, Date.now()); avvisa(); return salva();
  }
  // copia controllata (computer): scritta nella cartella dati, riaperta e confrontata; poi si segna la data
  async function copiaControllata(oggi) {
    let r = null;
    await coda;
    const data = window.PRIVATO_PER_FILE ? window.PRIVATO_PER_FILE(dati) : dati;   // con il codice: la copia cifrata
    if (sulComputer()) { try { r = await window.NS.api('privato/copia', { data, oggi }); } catch (e) { r = { ok: false }; } }
    if (!sulComputer() || (r && r.ok)) { dati.copia = { d: oggi, mod: dati.mod }; await salva(); avvisa(); }
    return r;
  }
  // una riga gentile in Impostazioni › Dati, mai una notifica
  function riga() {
    const box = document.querySelector('[data-porta-box]'); if (!box) return;
    let el = box.querySelector('.pv-copia');
    const oggi = window.PIANO && window.PIANO.today ? window.PIANO.today() : new Date().toISOString().slice(0, 10);
    if (!pronto || !serveCopia(dati, oggi)) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('p'); el.className = 'small pv-copia'; const r = box.querySelector('.row'); if (r) r.before(el); else box.append(el); }
    el.textContent = 'Le lettere non hanno una copia recente. Quando vuoi, scaricane una.';
  }
  window.addEventListener('memoria-privato', riga);
  window.addEventListener('hashchange', () => setTimeout(() => { if (document.defaultView) riga(); }, 0));
  return Object.assign(api, {
    pronto: () => pronto, inizio, dati: () => dati, cambia, salva, nelFile, dalFile, copiaControllata, sulComputer,
    sostituisci: d => { dati = pulisci(d); avvisa(); return salva(); }, ricarica: carica,
    // per il codice: i testi aperti in memoria (senza salvare), chi cifra, i cambiamenti rimasti in attesa
    imposta: d => { dati = pulisci(d); avvisa(); },
    rileggi: () => leggiArchivio(), attendi: () => coda,
    cifratore: f => { cifratore = typeof f === 'function' ? f : null; },
    inAttesa: () => inAttesa.length,
    applicaAttesa: () => { const L = inAttesa; inAttesa = []; if (!L.length) return Promise.resolve(false); for (const fn of L) { fn(dati); dati = pulisci(dati); } dati.mod = Date.now(); avvisa(); return salva().then(() => { for (const fn of L) if (fn.__fatto) fn.__fatto(true); return true; }); }
  });
});
