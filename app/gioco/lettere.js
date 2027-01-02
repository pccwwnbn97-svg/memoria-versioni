/* Le lettere sigillate (PLAN-7, punto 12; PLAN-8, punto 5; docs/GIOCO.md, 7).
   - Si scrive, si piega, si sigilla. Anche vuota va bene. Prima di sigillare: «Non potrai rileggerla…». Data vera, sempre.
   - I cinque momenti (inizio, sera del primo esame, dopo un esame andato male, metà dei CFU, prima dell'ultimo esame)
     propongono un foglio nello zaino, solo da fatti veri. Chi arriva a metà trova le buste vuote dei momenti passati:
     si scrivono oggi, con la data di oggi, e in vetta si legge «scritta voltandosi indietro».
   - Le lettere libere scelgono quando si aprono: alla laurea, prima di un esame, fra un anno, «quando avrò voglia di
     mollare» (questa non si illumina mai: si apre solo se la scegli tu). Quando arriva il momento la busta si illumina
     nello zaino; aprirla resta una scelta.
   - Ogni lettera porta i dettagli di quel giorno presi dai dati veri (giorno della settimana, flashcard, esami in vista).
   - Foto (rifatta da capo: posizione e altri dati nascosti non passano; grandezza limitata) e vocale fino a un minuto
     (il microfono si chiede solo al clic).
   - «L'ho scritta in un momento difficile»: prima di aprirla, la frase del documento. Chi si ferma o cambia strada le apre
     quando vuole, con la sua frase.
   - Lettere degli altri: spente. Accese, si prepara un invito (una pagina da mandare tu); la risposta torna come file:
     l'app dice di chi è senza mostrarne il testo, e decidi tu se metterla nello zaino.
   - Stanno nell'archivio dei testi privati (web/privato.js): mai nel piano, nella ricerca, nella chat, nel tutor, nella
     Galleria, nelle immagini, nei log, negli errori o nell'IA.
   Sempre caricato (è piccolo): la copia deve contenere le lettere anche con il gioco spento.
   Puro dove si può: pulisci, unisci, nuova, momenti, pronta, dettagli, togliMetadati, leggiRisposta, invito si provano con require. */
(function (root, f) { const L = f(); if (typeof module === 'object' && module.exports) module.exports = L; else root.GIOCO_LETTERE = L; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const K = 'memoria.lettere';
  const MAX = 20000;            // caratteri di una lettera
  const FOTO_MAX = 480000;      // caratteri della foto (data URL), circa 350 KB
  const VOCE_MAX = 1300000;     // caratteri del vocale (data URL), un minuto a voce bassa
  const VOCE_SEC = 60;
  // i cinque momenti: domanda di quel giorno e, per le buste vuote, la domanda di chi si volta indietro
  const MOMENTI = {
    inizio: { d: 'Perché hai iniziato?', indietro: 'Ti ricordi perché hai iniziato?' },
    primo: { d: 'Che cosa vorresti ricordarti di stasera?', indietro: 'Ti ricordi la sera del primo esame?' },
    male: { d: 'Che cosa diresti a chi fosse al tuo posto?' },
    meta: { d: 'Chi eri quando hai iniziato?', indietro: 'Chi eri quando hai iniziato?' },
    ultimo: { d: 'Che cosa ti mancherà?' },
  };
  // gli altri mondi (web/gioco/mondi/): quando proporle lo decide il mondo; qui le domande, perché la copia le tenga anche a gioco spento
  const ALTROVE = {
    'deserto:inizio': { d: 'Perché vuoi quella porta?' },
    'deserto:prima': { d: 'Che cosa vuoi ricordarti, comunque vada?' },
    'deserto:chiusa': { d: 'Che cosa diresti a chi fosse al tuo posto?' },
  };
  const diMomento = k => (typeof k === 'string' && (MOMENTI[k] || ALTROVE[k])) || null;
  const DOMANDE = ['Perché hai iniziato?', 'Hai già fatto tutta questa strada. Che cosa ti fa continuare?', 'Che cosa ti mancherà?', '',
    ...Object.values(MOMENTI).concat(Object.values(ALTROVE)).flatMap(m => [m.d, m.indietro]).filter(Boolean)].filter((x, i, a) => a.indexOf(x) === i);
  const APRE = ['laurea', 'esame', 'anno', 'mollare', 'subito', 'porta'];
  const giorni = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const piu = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const testo = (v, n) => String(v == null ? '' : v).slice(0, n);
  const datoUrl = (v, tipo, n) => typeof v === 'string' && v.length <= n && new RegExp('^data:' + tipo + '/[\\w.+-]+(;[\\w=.-]+)*;base64,[A-Za-z0-9+/=]+$').test(v) ? v : '';

  function pulisciUna(x) {
    if (!x || typeof x !== 'object' || !/^[\w-]{4,40}$/.test(x.id || '') || !D.test(x.scritta || '')) return null;
    const v = { id: x.id, scritta: x.scritta, domanda: DOMANDE.includes(x.domanda) ? x.domanda : '', testo: testo(x.testo, MAX), stato: x.stato === 'aperta' ? 'aperta' : 'sigillata' };
    if (v.stato === 'aperta') v.aperta = D.test(x.aperta || '') ? x.aperta : v.scritta;
    if (diMomento(x.momento)) v.momento = x.momento;
    else if (v.domanda === MOMENTI.inizio.d || v.domanda === DOMANDE[1]) v.momento = 'inizio';   // la prima lettera di B
    if (x.rif && typeof x.rif === 'string' && /^[\w:.-]{1,80}$/.test(x.rif)) v.rif = x.rif;
    const a = x.apre && typeof x.apre === 'object' ? x.apre : null;
    v.apre = { t: a && APRE.includes(a.t) ? a.t : 'laurea' };
    if (v.apre.t === 'esame') { if (a.ex && /^[\w.-]{1,60}$/.test(a.ex)) v.apre.ex = a.ex; else v.apre = { t: 'laurea' }; }
    if (v.apre.t === 'porta') { if (/^cn-[a-z0-9]{4,16}$/.test(a.ex || '')) v.apre.ex = a.ex; else v.apre = { t: 'anno' }; }   // di quale concorso
    if (x.indietro === true) v.indietro = true;
    if (x.difficile === true) v.difficile = true;
    const g = x.dettagli;
    if (g && typeof g === 'object' && Number.isInteger(g.g) && g.g >= 0 && g.g <= 6) v.dettagli = { g: g.g, c: Math.max(0, Math.min(99999, +g.c | 0)), e: Math.max(0, Math.min(99, +g.e | 0)) };
    const foto = datoUrl(x.foto, 'image', FOTO_MAX); if (foto) v.foto = foto;
    const voce = datoUrl(x.voce, 'audio', VOCE_MAX); if (voce) v.voce = voce;
    if (x.da != null && String(x.da).trim()) v.da = testo(String(x.da).replace(/[\u0000-\u001f]/g, ' ').trim(), 40);
    return v;
  }
  const pulisci = L => (Array.isArray(L) ? L : []).map(pulisciUna).filter(Boolean).slice(0, 200);
  // dal file: nessun doppione (stesso id); aperta vince su sigillata; le cancellate qui non tornano (cancellate: id)
  function unisci(qui, file, cancellate) {
    const A = pulisci(qui), via = new Set(Array.isArray(cancellate) ? cancellate : []);
    for (const x of pulisci(file)) {
      if (via.has(x.id)) continue;
      const i = A.findIndex(y => y.id === x.id);
      if (i < 0) A.push(x); else if (x.stato === 'aperta' && A[i].stato !== 'aperta') A[i] = x;
    }
    return A.sort((a, b) => a.scritta.localeCompare(b.scritta));
  }
  const nuova = (testo, domanda, oggi, id, extra) => pulisciUna(Object.assign({ id, scritta: oggi, testo, domanda }, extra || {}));

  /* I momenti: da fatti veri (web/gioco/fatti.js) → che cosa proporre oggi.
     F: { superati:[{k,d,cfu}], tentativi:[{id,d,esito}], esami:[k da dare], cfuTotali, laurea }
     ctx: { oggi, ora (0-23), inizio (giorno in cui è iniziato il gioco), lettere, saltati: { chiave: giorno } }
     → [{ k, chiave, domanda, tipo: 'ora' | 'indietro', rif? }] */
  const ANDATO_MALE = new Set(['non_superato', 'ritirato']);
  function momenti(F, ctx) {
    const oggi = ctx.oggi, inizio = D.test(ctx.inizio || '') ? ctx.inizio : oggi, L = pulisci(ctx.lettere), salt = ctx.saltati || {};
    const scritto = (k, rif) => L.some(x => x.momento === k && (!rif || x.rif === rif));
    const out = [], sup = (F.superati || []).filter(s => D.test(s.d || '') && s.d <= oggi).sort((a, b) => a.d.localeCompare(b.d));
    const metti = (k, tipo, rif) => {
      const chiave = k + (rif ? ':' + rif : '');
      if (salt[chiave] || scritto(k, k === 'male' ? rif : '')) return;
      const m = MOMENTI[k]; out.push({ k, chiave, tipo, domanda: tipo === 'indietro' ? m.indietro : m.d, rif });
    };
    if (F.laurea) return out;
    // inizio: chi è arrivato con esami già superati scrive voltandosi indietro
    metti('inizio', sup.some(s => s.d < inizio) ? 'indietro' : 'ora');
    // sera del primo esame: quella sera (dalle 17) e i due giorni dopo; poi, o se era prima del gioco, busta vuota
    if (sup.length) {
      const d1 = sup[0].d, g = giorni(d1, oggi);
      if (d1 >= inizio && ((g === 0 && ctx.ora >= 17) || (g >= 1 && g <= 2))) metti('primo', 'ora', d1);
      else if (g > 2 || d1 < inizio) metti('primo', 'indietro', d1);
    }
    // dopo un esame andato male: dal giorno dopo (quel giorno niente altro), per due settimane; solo l'ultimo, mai indietro
    const male = (F.tentativi || []).filter(t => t && ANDATO_MALE.has(t.esito) && D.test(t.d || '') && t.d >= inizio).sort((a, b) => a.d.localeCompare(b.d)).pop();
    if (male) { const g = giorni(male.d, oggi); if (g >= 1 && g <= 14) metti('male', 'ora', male.id + ':' + male.d); }
    // metà dei CFU: il giorno in cui si passa la metà e le due settimane dopo; poi, o se era prima del gioco, busta vuota
    const tot = +F.cfuTotali || 0;
    if (tot > 0) {
      let c = 0, dm = '';
      for (const s of sup) { c += +s.cfu || 0; if (c * 2 >= tot) { dm = s.d; break; } }
      if (dm) { const g = giorni(dm, oggi); metti('meta', dm >= inizio && g <= 14 ? 'ora' : 'indietro'); }
    }
    // prima dell'ultimo esame: quando ne resta uno solo
    if (sup.length && (F.esami || []).length === 1) metti('ultimo', 'ora');
    return out;
  }
  /* Una lettera è pronta quando arriva il suo momento: la busta si illumina, ma aprirla resta una scelta.
     ctx: { oggi, laurea, date: { esame: giorno dell'appello }, superati: Set di esami superati } */
  function pronta(x, ctx) {
    const v = pulisciUna(x); if (!v || v.stato === 'aperta') return false;
    const t = v.apre.t;
    if (t === 'mollare') return false;               // l'app non indovina mai come stai
    if (t === 'subito') return true;
    if (t === 'laurea') return !!ctx.laurea;
    if (t === 'porta') return !!(ctx.porte && ctx.porte.has(v.apre.ex));   // quel concorso è andato: la porta si è aperta
    if (t === 'anno') return giorni(v.scritta, ctx.oggi) >= 365;
    if (t === 'esame') { const d = (ctx.date || {})[v.apre.ex]; return !!((d && giorni(ctx.oggi, d) <= 1) || (ctx.superati && ctx.superati.has(v.apre.ex))); }
    return false;
  }
  // i dettagli di quel giorno, dai dati veri: giorno della settimana, flashcard da ripassare, esami con l'appello nei prossimi 30 giorni
  function dettagli(oggi, carte, date) {
    const g = new Date(oggi + 'T12:00:00Z').getUTCDay();
    const e = Object.values(date || {}).filter(d => D.test(d || '') && d >= oggi && giorni(oggi, d) <= 30).length;
    return { g, c: Math.max(0, carte | 0), e };
  }
  const GIORNI = ['Era una domenica.', 'Era un lunedì.', 'Era un martedì.', 'Era un mercoledì.', 'Era un giovedì.', 'Era un venerdì.', 'Era un sabato.'];
  function frase(g, T) {
    T = T || (s => s);
    if (!g) return '';
    const c = g.c === 0 ? T('Non avevi flashcard da ripassare') : g.c === 1 ? T('Avevi una flashcard da ripassare') : T('Avevi # flashcard da ripassare').replace('#', g.c);
    const e = g.e === 0 ? T('e nessun esame in vista.') : g.e === 1 ? T('e un esame in vista.') : T('e # esami in vista.').replace('#', g.e);
    return T(GIORNI[g.g]) + ' ' + c + ' ' + e;
  }

  /* Foto: i dati nascosti di un JPEG (EXIF con la posizione, XMP, commenti) stanno nei segmenti APP1-APP15 e COM.
     togliMetadati li toglie tutti e lascia l'immagine com'è. La foto viene comunque ridisegnata da capo prima (nel browser). */
  function togliMetadati(u8) {
    if (!u8 || u8.length < 4 || u8[0] !== 0xFF || u8[1] !== 0xD8) return null;
    const out = [u8.subarray(0, 2)]; let i = 2;
    while (i + 4 <= u8.length) {
      if (u8[i] !== 0xFF) return null;
      const m = u8[i + 1];
      if (m === 0xDA) { out.push(u8.subarray(i)); break; }                 // inizio dell'immagine: da qui tutto com'è
      if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { out.push(u8.subarray(i, i + 2)); i += 2; continue; }
      const n = (u8[i + 2] << 8) | u8[i + 3]; if (n < 2 || i + 2 + n > u8.length) return null;
      if (!((m >= 0xE1 && m <= 0xEF) || m === 0xFE)) out.push(u8.subarray(i, i + 2 + n));
      i += 2 + n;
    }
    const tot = out.reduce((s, p) => s + p.length, 0), r = new Uint8Array(tot); let o = 0;
    for (const p of out) { r.set(p, o); o += p.length; }
    return r;
  }
  function haMetadati(u8) {
    if (!u8 || u8[0] !== 0xFF || u8[1] !== 0xD8) return false;
    let i = 2;
    while (i + 4 <= u8.length && u8[i] === 0xFF) {
      const m = u8[i + 1]; if (m === 0xDA) return false;
      if ((m >= 0xE1 && m <= 0xEF) || m === 0xFE) return true;
      i += 2 + ((u8[i + 2] << 8) | u8[i + 3]);
    }
    return false;
  }

  /* Lettere degli altri. L'invito è una pagina sola, senza rete: chi la apre scrive e salva un file.
     Il file della risposta: { tipo: 'memoria-lettera', v: 1, invito, da, scritta, testo }. */
  const TIPO_R = 'memoria-lettera';
  function leggiRisposta(o, oggi) {
    if (!o || typeof o !== 'object' || o.tipo !== TIPO_R) return null;
    const da = testo(String(o.da == null ? '' : o.da).replace(/[\u0000-\u001f]/g, ' ').trim(), 40);
    if (!da) return null;
    const scritta = D.test(o.scritta || '') && o.scritta <= oggi ? o.scritta : oggi;
    const invito = typeof o.invito === 'string' && /^[\w-]{4,40}$/.test(o.invito) ? o.invito : '';
    return { da, scritta, invito, testo: testo(o.testo, MAX) };
  }
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  // la pagina dell'invito: parole già tradotte (P), nessun collegamento esterno, il testo resta sul dispositivo di chi scrive
  function invito(id, per, P, lang) {
    const js = s => JSON.stringify(String(s)).replace(/</g, '\\u003c');
    return `<!DOCTYPE html>
<html lang="${esc(lang || 'it')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>${esc(P.titolo)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:640px;margin:24px auto;padding:0 16px;color:#1d1b2e;background:#fbf8f2}
textarea,input{width:100%;box-sizing:border-box;font:inherit;padding:10px;border:1px solid #c9c2d6;border-radius:10px;background:#fff}
textarea{min-height:240px}button{font:inherit;padding:10px 16px;border-radius:999px;border:0;background:#6a3fb5;color:#fff;cursor:pointer}
.n{font-size:.9em;color:#5b5670}</style></head><body>
<h1>${esc(per ? P.titoloPer.replace('#', per) : P.titolo)}</h1>
<p>${esc(P.spiega)}</p>
<label>${esc(P.nome)}<br><input id="da" maxlength="40" autocomplete="off"></label>
<p><label>${esc(P.lettera)}<br><textarea id="t" maxlength="${MAX}"></textarea></label></p>
<p><button type="button" id="s">${esc(P.salva)}</button></p>
<p class="n">${esc(P.avviso)}</p>
<script>
document.getElementById('s').onclick = function () {
  var da = document.getElementById('da').value.trim();
  if (!da) { alert(${js(P.manca)}); return; }
  var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; };
  var o = { tipo: ${js(TIPO_R)}, v: 1, invito: ${js(id)}, da: da, scritta: d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()), testo: document.getElementById('t').value };
  var a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' }));
  a.download = 'lettera-memoria.json'; document.body.appendChild(a); a.click(); a.remove();
};
</script></body></html>`;
  }

  const api = { GIORNI, K, MAX, FOTO_MAX, VOCE_MAX, VOCE_SEC, MOMENTI, DOMANDE, APRE, pulisci, unisci, nuova, momenti, pronta, dettagli, frase, togliMetadati, haMetadati, leggiRisposta, invito };
  if (typeof window === 'undefined' || !window.document) return api;

  /* ---------- nel browser ---------- */
  const H = esc;
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const PV = window.PRIVATO;
  if (PV) PV.registra('lettere', pulisciUna);
  const oggi = () => (window.PIANO && window.PIANO.today ? window.PIANO.today() : new Date().toISOString().slice(0, 10));
  const tutte = () => PV ? PV.pulisci(PV.dati()).lettere.slice().sort((a, b) => a.scritta.localeCompare(b.scritta)) : [];
  const opz = () => (PV && PV.dati().opz && PV.dati().opz.lettere) || {};
  const cambiaOpz = fn => PV && PV.cambia(d => { d.opz = d.opz || {}; d.opz.lettere = Object.assign({}, d.opz.lettere); fn(d.opz.lettere); });
  // una lettera cambiata o nuova: mod adesso; cancellata: nell'elenco delle cancellate, così una copia non la riporta
  const metti = x => PV && PV.cambia(d => { x.mod = Date.now(); d.lettere = d.lettere.filter(y => y.id !== x.id).concat([x]); });
  const togli = id => PV && PV.cambia(d => { d.lettere = d.lettere.filter(y => y.id !== id); d.via[id] = Date.now(); });
  const quando = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString(window.I18N && window.I18N.lang ? window.I18N.lang : 'it', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } };
  const fermo = () => { try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return true; } };
  const nuovoId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // il mondo di adesso, se ha le sue lettere (il deserto: web/gioco/mondi/deserto.js)
  const mondo = () => { const M = window.GIOCO_MONDI, w = M && M.attivo && M.attivo(); return w && window.LAB && w.modo === window.LAB.mode && w.lettere || null; };
  const concorsi = () => { const PI = window.PIANO; try { return PI && PI.lavori ? PI.lavori.tutti('concorso') : []; } catch (e) { return []; } };
  const porte = () => { const E = window.CONC_ESITI; return new Set(E ? concorsi().filter(c => E.porta(window.PIANO.lavori.dati(c.id)) === 'aperta').map(c => c.id) : []); };
  const nomeConcorso = id => (concorsi().find(c => c.id === id) || {}).n || '';
  // dai dati veri: esami da dare con l'appello, superati, carte di oggi, fatti per i momenti
  function dateEsami() {
    const PI = window.PIANO, o = {};
    try { for (const k of Object.keys((PI && PI.E) || {})) { if (/^cn-/.test(k)) continue; const d = PI.dateOf ? PI.dateOf(k) : ''; if (D.test(d || '')) o[k] = d; } } catch (e) { /* piano non pronto */ }
    const m = mondo(); if (m && m.date) try { Object.assign(o, m.date()); } catch (e) { /* niente */ }   // le prove con la data confermata
    return o;
  }
  const nomeEsame = k => { const PI = window.PIANO, E = (PI && PI.E) || {}; if (E[k]) return E[k].n || k; const s = ((window.NS_PROFILE || {}).superati || []).find(x => x && x.k === k); return s ? s.n || k : k; };
  function fatti() { try { return window.GIOCO_FATTI ? window.GIOCO_FATTI.fatti(oggi()) : null; } catch (e) { return null; } }
  function contesto() {
    const F = fatti() || { superati: [], laurea: false };
    return { oggi: oggi(), laurea: !!F.laurea, porte: porte(), date: dateEsami(), superati: new Set((F.superati || []).map(s => s.k)) };
  }
  function daScrivere() {
    const F = fatti(); if (!F) return [];
    if (window.GIOCO_SCENE && window.GIOCO_SCENE.quieto && window.GIOCO_SCENE.quieto()) return [];   // il giorno della scena 14 o 16: nessun invito
    const G = window.GIOCO, s = G && G.stato ? G.stato() : {};
    const ctx = { oggi: oggi(), inizio: s.inizio, lettere: tutte(), saltati: opz().saltati || {} }, m = mondo();
    if (m) return m.momenti(ctx).map(x => Object.assign({ tipo: 'ora', domanda: diMomento(x.k).d, chiave: x.k + (x.rif ? ':' + x.rif : '') }, x)).filter(x => !ctx.saltati[x.chiave] && !ctx.lettere.some(y => y.momento === x.k && (x.una || y.rif === x.rif)));
    return momenti(F, { oggi: oggi(), ora: new Date().getHours(), inizio: s.inizio, lettere: tutte(), saltati: opz().saltati || {} });
  }

  /* ---------- scrivere ---------- */
  // un foglio in un <dialog>; il testo, la foto e il vocale non passano da nessun'altra parte e non restano come bozza
  let dlg = null, bozza = { foto: '', voce: '' }, reg = null;
  const vuotaBozza = () => { bozza = { foto: '', voce: '' }; fermaRegistrazione(true); };
  function opzioniApre() {
    if (mondo()) { const L = concorsi(); return `<fieldset class="gl-apre"><legend class="small">${H(T('Quando si apre'))}</legend>
      ${L.length ? `<label><input type="radio" name="gl-apre" value="porta" checked> ${H(T('Quando si apre la porta'))}</label> <select data-gl-porta aria-label="${H(T('Concorso'))}">${L.map(c => `<option value="${H(c.id)}">${H(c.n)}</option>`).join('')}</select>` : ''}
      <label><input type="radio" name="gl-apre" value="anno"${L.length ? '' : ' checked'}> ${H(T('Fra un anno'))}</label>
      <label><input type="radio" name="gl-apre" value="mollare"> ${H(T('Quando avrò voglia di mollare'))}</label>
      <p class="small mut">${H(T('Quando arriva il momento la busta si illumina nello zaino: decidi tu se aprirla. Quella per quando avrai voglia di mollare non si illumina mai.'))}</p></fieldset>`; }
    const E = dateEsami(), PI = window.PIANO, sup = contesto().superati, ex = Object.keys((PI && PI.E) || {}).filter(k => !sup.has(k));
    return `<fieldset class="gl-apre"><legend class="small">${H(T('Quando si apre'))}</legend>
      <label><input type="radio" name="gl-apre" value="laurea" checked> ${H(T('Alla laurea'))}</label>
      ${ex.length ? `<label><input type="radio" name="gl-apre" value="esame"> ${H(T('Prima di un esame'))}</label> <select data-gl-esame aria-label="${H(T('Esame'))}">${ex.map(k => `<option value="${H(k)}">${H(nomeEsame(k))}${E[k] ? ' · ' + H(quando(E[k])) : ''}</option>`).join('')}</select>` : ''}
      <label><input type="radio" name="gl-apre" value="anno"> ${H(T('Fra un anno'))}</label>
      <label><input type="radio" name="gl-apre" value="mollare"> ${H(T('Quando avrò voglia di mollare'))}</label>
      <p class="small mut">${H(T('Quando arriva il momento la busta si illumina nello zaino: decidi tu se aprirla. Quella per quando avrai voglia di mollare non si illumina mai.'))}</p></fieldset>`;
  }
  const allegati = () => `<details class="gl-alleg"><summary class="small">${H(T('Aggiungi una foto o un vocale'))}</summary>
      <div class="row"><label class="btn sm">${H(T('Scegli una foto'))}<input type="file" accept="image/*" data-gl-foto hidden></label>
      <button type="button" class="btn sm" data-gl="registra">${H(T('Registra un vocale'))}</button></div>
      <div data-gl-media aria-live="polite"></div>
      <p class="small mut">${H(T('La foto viene rifatta da capo: la posizione e gli altri dati nascosti non restano. Il vocale dura al massimo un minuto; il microfono si chiede solo adesso, quando tocchi il pulsante.'))}</p></details>`;
  function media() {
    const m = dlg && dlg.querySelector('[data-gl-media]'); if (!m) return;
    m.innerHTML = (bozza.foto ? `<figure class="gl-foto"><img src="${H(bozza.foto)}" alt="${H(T('La foto della lettera'))}"><button type="button" class="lnk small" data-gl="via-foto">${H(T('Togli la foto'))}</button></figure>` : '')
      + (reg ? `<p class="small gl-reg"><span class="gl-punto" aria-hidden="true"></span> <span data-gl-sec>${reg.sec}</span>/${VOCE_SEC} s <button type="button" class="btn sm" data-gl="ferma">${H(T('Ferma'))}</button></p>` : '')
      + (bozza.voce ? `<p class="gl-voce"><audio controls src="${H(bozza.voce)}"></audio> <button type="button" class="lnk small" data-gl="via-voce">${H(T('Togli il vocale'))}</button></p>` : '');
  }
  function scrivi(domanda, cosa) {
    cosa = cosa || {};
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'gi gi-lettera'; document.body.append(dlg); dlg.addEventListener('close', vuotaBozza); }
    vuotaBozza();
    const libera = !cosa.momento && !domanda;
    dlg.setAttribute('aria-label', T('Lettera'));
    dlg.innerHTML = `<div class="gl-foglio">${domanda ? `<p class="gl-dom">${H(T(domanda))}</p>` : ''}${cosa.indietro ? `<p class="small mut">${H(T('Porta la data di oggi: la scrivi voltandoti indietro.'))}</p>` : ''}
      <textarea translate="no" data-gl-testo rows="9" maxlength="${MAX}" aria-label="${H(T('La tua lettera'))}" autocomplete="off" spellcheck="false"></textarea>
      ${allegati()}
      ${libera ? opzioniApre() : ''}
      <label class="small gl-diff"><input type="checkbox" data-gl-diff> ${H(T('L\'ho scritta in un momento difficile'))}</label>
      <p class="small mut">${H(T('Resta su questo dispositivo. Nessuno la legge: né noi, né un\'IA.'))}</p></div>
      <div class="gl-passo" data-gl-passo="scrivi"><div class="row"><button type="button" class="btn pri" data-gl="piega">${H(T('Piega e sigilla'))}</button><button type="button" class="btn" data-gl="chiudi">${H(T('Più tardi'))}</button></div></div>`;
    dlg.dataset.domanda = domanda || '';
    dlg.dataset.momento = cosa.momento || '';
    dlg.dataset.rif = cosa.rif || '';
    dlg.dataset.indietro = cosa.indietro ? '1' : '';
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  }
  function carteOggi() { try { return window.PIANO && window.PIANO.due ? window.PIANO.due().length : 0; } catch (e) { return 0; } }
  function sigilla() {
    const ta = dlg.querySelector('[data-gl-testo]'), t = ta ? ta.value : '';
    const extra = { dettagli: dettagli(oggi(), carteOggi(), dateEsami()) };
    if (dlg.dataset.momento) extra.momento = dlg.dataset.momento;
    if (dlg.dataset.rif) extra.rif = dlg.dataset.rif;
    if (dlg.dataset.indietro) extra.indietro = true;
    const r = dlg.querySelector('input[name="gl-apre"]:checked');
    if (r) { extra.apre = { t: r.value }; if (r.value === 'esame') { const s = dlg.querySelector('[data-gl-esame]'); extra.apre.ex = s ? s.value : ''; } if (r.value === 'porta') { const s = dlg.querySelector('[data-gl-porta]'); extra.apre.ex = s ? s.value : ''; } }
    if (/^deserto:/.test(extra.momento || '')) extra.apre = { t: 'porta', ex: String(extra.rif || '').split(':')[0] };
    const c = dlg.querySelector('[data-gl-diff]'); if (c && c.checked) extra.difficile = true;
    if (bozza.foto) extra.foto = bozza.foto;
    if (bozza.voce) extra.voce = bozza.voce;
    const x = nuova(t, dlg.dataset.domanda || '', oggi(), nuovoId('l'), extra); if (!x) return;
    metti(x);
    if (ta) ta.value = '';
    vuotaBozza();
    const f = dlg.querySelector('.gl-foglio');
    dlg.querySelector('[data-gl-passo]').innerHTML = `<p class="gl-fatto" aria-live="polite">${H(T('Sigillata il #.').replace('#', quando(x.scritta)))}</p><div class="row"><button type="button" class="btn" data-gl="chiudi">${H(T('Chiudi'))}</button></div>`;
    if (f) { f.innerHTML = `<svg viewBox="0 0 120 80" width="160" height="106" class="gl-busta${fermo() ? '' : ' gl-anim'}" aria-hidden="true"><rect x="4" y="10" width="112" height="64" rx="4" class="gl-carta"/><path d="M4 12 L60 48 L116 12" class="gl-piega"/><circle cx="60" cy="48" r="9" class="gl-sigillo"/></svg>`; }
    window.dispatchEvent(new Event('memoria-lettere'));
  }

  /* foto: si ridisegna su una tela (niente EXIF, niente posizione), si rimpicciolisce finché sta nel limite */
  const MAX_FILE = 25e6;
  function bytesDi(url) { const b = atob(url.split(',')[1] || ''); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function urlDi(u8, tipo) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return 'data:' + tipo + ';base64,' + btoa(s); }
  async function fotoPulita(file) {
    if (!file || !/^image\//.test(file.type || '')) throw new Error(T('Questo file non è una foto.'));
    if (file.size > MAX_FILE) throw new Error(T('La foto è troppo grande.'));
    const img = await new Promise((ok, ko) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); ko(new Error(T('Non riesco a leggere questa foto.'))); }; i.src = u; });
    for (const [lato, q] of [[1280, 0.8], [1024, 0.7], [800, 0.6], [640, 0.5]]) {
      const w0 = img.naturalWidth || img.width || lato, h0 = img.naturalHeight || img.height || lato, s = Math.min(1, lato / Math.max(w0, h0));
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w0 * s)); cv.height = Math.max(1, Math.round(h0 * s));
      const cx = cv.getContext && cv.getContext('2d'); if (!cx) throw new Error(T('Non riesco a leggere questa foto.'));
      cx.drawImage(img, 0, 0, cv.width, cv.height);
      let url = cv.toDataURL('image/jpeg', q);
      if (!/^data:image\/jpeg;base64,/.test(url)) continue;
      const pulita = togliMetadati(bytesDi(url)); if (!pulita) continue;
      url = urlDi(pulita, 'image/jpeg');
      if (url.length <= FOTO_MAX) return url;
    }
    throw new Error(T('La foto è troppo grande.'));
  }
  /* vocale: il microfono si chiede solo qui, al clic; si ferma da solo a un minuto */
  async function registra() {
    const md = navigator.mediaDevices;
    if (!md || !md.getUserMedia || typeof window.MediaRecorder === 'undefined') { avviso(T('Su questo dispositivo non si può registrare.')); return; }
    let flusso;
    try { flusso = await md.getUserMedia({ audio: true }); } catch (e) { avviso(T('Il microfono non è disponibile: puoi sceglierlo nelle impostazioni del dispositivo.')); return; }
    const pezzi = [];
    let rec; try { rec = new window.MediaRecorder(flusso, { audioBitsPerSecond: 32000 }); } catch (e) { rec = new window.MediaRecorder(flusso); }
    reg = { rec, flusso, sec: 0, t: setInterval(() => { if (!reg) return; reg.sec++; const s = dlg && dlg.querySelector('[data-gl-sec]'); if (s) s.textContent = reg.sec; if (reg.sec >= VOCE_SEC) fermaRegistrazione(); }, 1000) };
    rec.ondataavailable = e => { if (e.data && e.data.size) pezzi.push(e.data); };
    rec.onstop = () => {
      const b = new Blob(pezzi, { type: (rec.mimeType || 'audio/webm').split(';')[0] });
      const fr = new FileReader();
      fr.onload = () => { const u = String(fr.result || '').replace(/^data:audio\/([\w.+-]+);[^,]*?base64,/, 'data:audio/$1;base64,'); if (u.length <= VOCE_MAX && /^data:audio\//.test(u)) bozza.voce = u; else avviso(T('Il vocale è troppo lungo.')); media(); };
      fr.readAsDataURL(b);
    };
    rec.start(1000);
    media();
  }
  function fermaRegistrazione(butta) {
    if (!reg) return;
    const r = reg; reg = null; clearInterval(r.t);
    if (butta) r.rec.onstop = null;
    try { if (r.rec.state !== 'inactive') r.rec.stop(); } catch (e) { /* già ferma */ }
    try { r.flusso.getTracks().forEach(t => t.stop()); } catch (e) { /* niente */ }
    media();
  }
  function avviso(t) { const m = dlg && dlg.querySelector('[data-gl-media]'); if (m) { const p = document.createElement('p'); p.className = 'small warn'; p.textContent = t; m.prepend(p); } }

  document.addEventListener('change', async e => {
    const t = e.target;
    if (t.matches && t.matches('[data-gl-foto]')) {
      const f = t.files && t.files[0]; t.value = '';
      try { bozza.foto = await fotoPulita(f); media(); } catch (er) { media(); avviso(er.message); }
    }
    if (t.matches && t.matches('[data-gl-risposta]')) {
      const f = t.files && t.files[0]; const box = t.closest('.gl-box'); t.value = ''; if (!f) return;
      let o = null; try { o = JSON.parse(await new Promise((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result || '')); fr.onerror = ko; fr.readAsText(f); })); } catch (er) { o = null; }
      riceviRisposta(o, box);
    }
    if (t.matches && t.matches('[data-gl-altri]')) { cambiaOpz(o => { o.altri = t.checked; }); ridisegna(t, true); }
  });

  /* ---------- lettere degli altri ---------- */
  let inArrivo = null;
  function riceviRisposta(o, box) {
    const r = leggiRisposta(o, oggi()), q = box && box.querySelector('[data-gl-arrivo]');
    if (!q) return;
    if (!r) { inArrivo = null; q.innerHTML = `<p class="small warn">${H(T('Questo file non è una lettera di Memoria.'))}</p>`; return; }
    inArrivo = r;
    const mio = (opz().inviti || []).includes(r.invito);
    q.innerHTML = `<p class="small">${H(T('Una lettera da «#», scritta il @.').replace('#', r.da).replace('@', quando(r.scritta)))}${mio ? '' : ' <span class="mut">' + H(T('Non viene da un tuo invito.')) + '</span>'}</p>
      <p class="small mut">${H(T('Il testo resta chiuso. Mettila nello zaino?'))}</p>
      <div class="row"><button type="button" class="btn sm pri" data-gl="accetta">${H(T('Sì, mettila nello zaino'))}</button><button type="button" class="btn sm" data-gl="rifiuta">${H(T('No'))}</button></div>
      <p class="small mut">${H(T('Il file che hai ricevuto, fuori dall\'app, si può leggere: quando l\'hai messa nello zaino puoi cancellarlo.'))}</p>`;
  }
  function scaricaInvito(per) {
    const id = nuovoId('i');
    const P = { titolo: T('Una lettera da sigillare'), titoloPer: T('Una lettera per #'), spiega: T('Scrivi quello che vuoi. Quando salvi, la lettera diventa un file: mandalo tu a chi ti ha invitato. Lo leggerà solo quando deciderà di aprirla.'),
      nome: T('Il tuo nome, come ti conosce'), lettera: T('La lettera'), salva: T('Salva la lettera'), manca: T('Scrivi il tuo nome: serve a sapere di chi è.'),
      avviso: T('La lettera resta su questo dispositivo finché non mandi il file. Fuori da Memoria quel file si può leggere.') };
    const html = invito(id, String(per || '').trim().slice(0, 40), P, (window.I18N && window.I18N.lang) || 'it');
    cambiaOpz(o => { o.inviti = (o.inviti || []).concat([id]).slice(-50); });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'invito-lettera.html';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => { try { URL.revokeObjectURL(a.href); } catch (e) { /* niente */ } }, 4000);
  }

  /* ---------- aprire ---------- */
  // prima di aprire: la frase giusta (chi si ferma, momento difficile, o la domanda di sempre)
  function chiediApri(x) {
    if (opz().fermo) return `<p class="small">${H(T('Anche questa era la tua strada.'))}</p><button type="button" class="btn sm pri" data-gl="apri">${H(T('Aprila'))}</button> <button type="button" class="btn sm" data-gl="no">${H(T('Non ora'))}</button>`;
    if (x.difficile) return `<p class="small">${H(T('Questa l\'hai scritta in una sera pesante. Adesso, o più tardi?'))}</p><button type="button" class="btn sm pri" data-gl="apri">${H(T('Adesso'))}</button> <button type="button" class="btn sm" data-gl="no">${H(T('Più tardi'))}</button>`;
    return `<p class="small">${H(T('Aprirla adesso, per sempre?'))}</p><button type="button" class="btn sm pri" data-gl="apri">${H(T('Sì, aprila'))}</button> <button type="button" class="btn sm" data-gl="no">${H(T('No'))}</button>`;
  }
  function ridisegna(el, altri) {
    const box = el && el.closest && el.closest('.gl-box'); if (!box) return;
    const t = document.createElement('div'); t.innerHTML = zainoHtml(box.dataset.glDove || ''); const n = t.firstElementChild;
    if (altri) { const d = n.querySelector('.gl-altri'); if (d) d.open = true; }
    box.replaceWith(n);
  }

  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-gl]'); if (!b) return;
    const a = b.dataset.gl, passo = dlg && dlg.querySelector('[data-gl-passo]');
    if (a === 'chiudi') { if (dlg) { const ta = dlg.querySelector('[data-gl-testo]'); if (ta) ta.value = ''; vuotaBozza(); if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } return; }
    if (a === 'piega' && passo) { fermaRegistrazione(); passo.innerHTML = `<p class="gl-avviso">${H(T('Non potrai rileggerla. Potrai solo aprirla per sempre o cancellarla'))}</p><div class="row"><button type="button" class="btn pri" data-gl="sigilla">${H(T('Sigilla'))}</button><button type="button" class="btn" data-gl="torna">${H(T('Torna a scrivere'))}</button></div>`; return; }
    if (a === 'torna' && passo) { passo.innerHTML = `<div class="row"><button type="button" class="btn pri" data-gl="piega">${H(T('Piega e sigilla'))}</button><button type="button" class="btn" data-gl="chiudi">${H(T('Più tardi'))}</button></div>`; return; }
    if (a === 'sigilla') { sigilla(); return; }
    if (a === 'registra') { if (!reg) registra(); return; }
    if (a === 'ferma') { fermaRegistrazione(); return; }
    if (a === 'via-foto') { bozza.foto = ''; media(); return; }
    if (a === 'via-voce') { bozza.voce = ''; media(); return; }
    if (a === 'scrivi') { scrivi(b.dataset.glDomanda || '', { momento: b.dataset.glMomento || '', rif: b.dataset.glRif || '', indietro: b.dataset.glIndietro === '1' }); return; }
    if (a === 'salta') { const k = b.dataset.glChiave; cambiaOpz(o => { o.saltati = Object.assign({}, o.saltati, { [k]: oggi() }); }); ridisegna(b); return; }
    if (a === 'fermo') { cambiaOpz(o => { o.fermo = !o.fermo; }); ridisegna(b); return; }
    if (a === 'invito') { const box = b.closest('.gl-box'), p = box && box.querySelector('[data-gl-per]'); scaricaInvito(p ? p.value : ''); const q = box && box.querySelector('[data-gl-arrivo]'); if (q) q.innerHTML = `<p class="small">${H(T('Invito pronto: mandalo tu. Chi lo apre scrive la lettera e ti manda un file.'))}</p>`; return; }
    if (a === 'accetta') {
      if (inArrivo) { const r = inArrivo; inArrivo = null; const x = nuova(r.testo, '', r.scritta, nuovoId('a'), { da: r.da, apre: { t: 'subito' } }); if (x) metti(x); }
      ridisegna(b, true); window.dispatchEvent(new Event('memoria-lettere')); return;
    }
    if (a === 'rifiuta') { inArrivo = null; const q = b.closest('[data-gl-arrivo]'); if (q) q.innerHTML = ''; return; }
    // dallo zaino: apri per sempre / cancella, con conferma
    const li = b.closest('[data-gl-id]'), id = li && li.dataset.glId; if (!id) return;
    const q = li.querySelector('.gl-conf');
    if (a === 'apri?') { const x = tutte().find(y => y.id === id); if (x && q) q.innerHTML = chiediApri(x); return; }
    if (a === 'cancella?') { q.innerHTML = `<p class="small">${H(T('Cancellarla? Non si potrà recuperare.'))}</p><button type="button" class="btn sm" data-gl="cancella">${H(T('Sì, cancellala'))}</button> <button type="button" class="btn sm" data-gl="no">${H(T('No'))}</button>`; return; }
    if (a === 'no') { q.innerHTML = ''; return; }
    if (a === 'apri') { const x = tutte().find(y => y.id === id); if (x) metti(Object.assign(x, { stato: 'aperta', aperta: oggi() })); }
    if (a === 'cancella') togli(id);
    ridisegna(li);
    window.dispatchEvent(new Event('memoria-lettere'));
  });

  /* ---------- nello zaino (e in Impostazioni, a gioco spento: dove = 'impostazioni') ---------- */
  const BUSTA = (cl, w) => `<svg viewBox="0 0 120 80" width="${w || 54}" height="${Math.round((w || 54) * 2 / 3)}" aria-hidden="true" class="${cl || ''}"><rect x="4" y="10" width="112" height="64" rx="4" class="gl-carta"/><path d="M4 12 L60 48 L116 12" class="gl-piega"/><circle cx="60" cy="48" r="9" class="gl-sigillo"/></svg>`;
  function quandoApre(x) {
    const t = x.apre.t;
    if (t === 'esame') return T('Si apre prima di #').replace('#', nomeEsame(x.apre.ex));
    if (t === 'anno') return T('Si apre dal #').replace('#', quando(piu(x.scritta, 365)));
    if (t === 'mollare') return T('Si apre quando lo scegli tu.');
    if (t === 'subito') return T('Si apre quando vuoi.');
    if (t === 'porta') { const n = nomeConcorso(x.apre.ex); return T('Si apre quando si apre la porta.') + (n ? ' ' + n : ''); }
    return T('Si apre alla laurea.');
  }
  function voceAperta(x) {
    return `<li data-gl-id="${H(x.id)}" class="gl-aperta"><p class="small mut">${H(T('Scritta il #.').replace('#', quando(x.scritta)))}${x.indietro ? ' ' + H(T('Scritta voltandosi indietro.')) : ''}${x.da ? ' ' + H(T('Da «#».').replace('#', x.da)) : ''}${x.domanda ? ' ' + H(T(x.domanda)) : ''}</p>
      <p class="gl-testo" translate="no">${x.testo.trim() ? H(x.testo) : `<i>${H(T('Il foglio è bianco.'))}</i>`}</p>
      ${x.foto ? `<img class="gl-foto-a" src="${H(x.foto)}" alt="${H(T('La foto della lettera'))}">` : ''}${x.voce ? `<audio controls src="${H(x.voce)}"></audio>` : ''}
      ${x.dettagli ? `<p class="small mut gl-det">${H(frase(x.dettagli, T))}</p>` : ''}
      <button type="button" class="lnk small" data-gl="cancella?">${H(T('Cancella'))}</button><div class="gl-conf" aria-live="polite"></div></li>`;
  }
  function voceChiusa(x, ctx) {
    const p = pronta(x, ctx);
    return `<li data-gl-id="${H(x.id)}"${p ? ' class="gl-pronta"' : ''}>${BUSTA(p ? 'gl-luce' : '')}<div><p class="small">${H(T('Sigillata il #.').replace('#', quando(x.scritta)))}${x.da ? ' ' + H(T('Da «#».').replace('#', x.da)) : ''}</p>
      <p class="small mut">${p && x.apre.t !== 'subito' ? H(T('È il suo momento. Aprila quando vuoi.')) : H(quandoApre(x))}</p>
      <button type="button" class="btn sm" data-gl="apri?">${H(T('Apri per sempre'))}</button> <button type="button" class="btn sm" data-gl="cancella?">${H(T('Cancella'))}</button><div class="gl-conf" aria-live="polite"></div></div></li>`;
  }
  function zainoHtml(dove) {
    const L = tutte(), ctx = contesto(), o = opz(), studente = !window.LAB || !window.LAB.mode || window.LAB.mode === 'studente';
    const M = dove === 'impostazioni' || !(studente || mondo()) ? [] : daScrivere();
    const fogli = M.map(m => `<li class="gl-invito${m.tipo === 'indietro' ? ' gl-vuota' : ''}">${BUSTA(m.tipo === 'indietro' ? 'gl-vuota-b' : 'gl-luce')}<div>
      <p class="small">${H(T(m.tipo === 'indietro' ? 'Una busta vuota' : 'Un foglio ti aspetta'))}</p><p class="gl-dom">${H(T(m.domanda))}</p>
      <button type="button" class="btn sm pri" data-gl="scrivi" data-gl-domanda="${H(m.domanda)}" data-gl-momento="${H(m.k)}" data-gl-rif="${H(m.rif || '')}" data-gl-indietro="${m.tipo === 'indietro' ? '1' : ''}">${H(T('Scrivi'))}</button>
      <button type="button" class="btn sm" data-gl="salta" data-gl-chiave="${H(m.chiave)}">${H(T('Non ora'))}</button></div></li>`).join('');
    const chiuse = L.filter(x => x.stato !== 'aperta'), aperte = L.filter(x => x.stato === 'aperta');
    if (PV && PV.dati().cifrato && !window.PRIVATO_APERTO) return `<div class="gl-box" data-gl-dove="${H(dove || '')}"><h3>${H(T('Lettere'))}</h3><p class="small">${H(T('Chiuse con il codice.'))}</p><button type="button" class="btn sm" data-cd="apri">${H(T('Apri con il codice'))}</button></div>`;
    return `<div class="gl-box" data-gl-dove="${H(dove || '')}"><h3>${H(T('Lettere'))}</h3>
      ${fogli ? `<ul class="gl-lista gl-fogli">${fogli}</ul>` : ''}
      ${chiuse.length ? `<ul class="gl-lista">${chiuse.map(x => voceChiusa(x, ctx)).join('')}</ul>` : ''}
      ${aperte.length ? `<details class="gl-lette"${chiuse.length ? '' : ' open'}><summary class="small">${H(T('Lettere aperte'))} (${aperte.length})</summary><ul class="gl-lista">${aperte.map(voceAperta).join('')}</ul></details>` : ''}
      <div class="row"><button type="button" class="btn sm" data-gl="scrivi">${H(T('Scrivi una lettera'))}</button></div>
      <details class="gl-altri"><summary class="small">${H(T('Lettere degli altri'))}</summary>
        <label class="small"><input type="checkbox" data-gl-altri${o.altri ? ' checked' : ''}> ${H(T('Accetta lettere da altre persone'))}</label>
        ${o.altri ? `<p class="small mut">${H(T('Prepari un invito e lo mandi tu. Chi lo apre scrive la lettera, che torna a te come file: vedi di chi è senza leggerla, e decidi tu se metterla nello zaino. Fuori dall\'app quel file si può leggere.'))}</p>
        <label class="small">${H(T('Come ti chiama chi scrive (facoltativo)'))} <input data-gl-per maxlength="40" autocomplete="off"></label>
        <div class="row"><button type="button" class="btn sm" data-gl="invito">${H(T('Prepara un invito'))}</button><label class="btn sm">${H(T('Ho ricevuto una lettera'))}<input type="file" accept=".json,application/json" data-gl-risposta hidden></label></div>
        <div data-gl-arrivo aria-live="polite"></div>` : ''}
      </details>
      ${L.length ? `<p class="small gl-fermo"><button type="button" class="lnk small" data-gl="fermo">${H(T(o.fermo ? 'Riprendo la strada' : 'Mi fermo o cambio strada'))}</button>${o.fermo ? ' <span class="mut">' + H(T('Puoi aprire le lettere quando vuoi.')) + '</span>' : ''}</p>` : ''}
    </div>`;
  }
  // per il segno sul personaggio: c'è una busta pronta o un foglio da scrivere
  const novita = () => { try { const ctx = contesto(); return tutte().some(x => pronta(x, ctx)) || daScrivere().some(m => m.tipo === 'ora'); } catch (e) { return false; } };

  // copia e telefono: web/privato.js (nelFile, dalFile) per tutti i testi privati
  // nei riquadri della copia e del telefono: la copia lo dice; il telefono chiede ogni volta
  function riquadri() {
    const n = PV ? PV.RACCOLTE.reduce((s, r) => s + PV.dati()[r].length, 0) : 0;
    for (const b of document.querySelectorAll('[data-porta="scarica"]')) {
      const box = b.closest('.card') || b.parentNode, copia = !!b.closest('[data-porta-box]');
      let el = box.querySelector('.gl-porta');
      if (!n) { if (el) el.remove(); continue; }
      if (!el) { el = document.createElement('p'); el.className = 'small gl-porta'; b.closest('.row').after(el); }
      el.innerHTML = copia ? H(T('Nella copia ci sono anche le lettere sigillate.'))
        : `<label><input type="checkbox" data-gl-tel> ${H(T('Porta anche le lettere sigillate'))}</label> <span class="mut">${H(T('Chi apre il file può leggerle.'))}</span>`;
    }
  }
  window.addEventListener('memoria-lettere', riquadri);
  window.addEventListener('memoria-privato', () => { riquadri(); window.dispatchEvent(new Event('memoria-lettere')); });
  window.addEventListener('hashchange', () => setTimeout(() => { if (document.defaultView) riquadri(); }, 0));
  setTimeout(() => { if (document.defaultView) riquadri(); }, 0);
  // Impostazioni (PLAN-8, punto 10): le lettere si leggono, si aprono e si cancellano anche con il gioco spento
  function impostazioni() {
    const box = document.getElementById('impLettere'); if (!box || !/^#impostazioni/.test(location.hash || '')) return;
    if (box.contains(document.activeElement) && box.querySelector('.gl-conf:not(:empty)')) return;   // non ridisegnare durante una conferma
    box.innerHTML = zainoHtml('impostazioni');
  }
  window.addEventListener('hashchange', impostazioni);
  window.addEventListener('memoria-lettere', impostazioni);
  setTimeout(impostazioni, 0);
  return Object.assign(api, { impostazioni, tutte, scrivi, zainoHtml, riquadri, metti, togli, novita, fotoPulita, daScrivere, contesto });
});
