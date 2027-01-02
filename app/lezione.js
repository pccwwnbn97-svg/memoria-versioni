/* «Spiegalo a qualcuno» (PLAN-11, punto 3): la lezione che prepari per chi parte da zero, in un file che mandi tu.
   - crea(bozza)      → il file «lezione»: { tipo: 'memoria-lezione', v: 1, id, creato, da, titolo, materia, testo, parole, domande, carte }.
                        Dentro c'è solo quello che hai scritto tu: niente voti, piano, esami, note private, «Da dove parto».
   - leggi(testo)     → { ok, lezione, avvisi } oppure { ok: false, errore }: il file che arriva è di altri. Si controlla la grandezza,
                        si accetta solo la forma nota, si tolgono codice, indirizzi non web e caratteri strani; una versione futura si rifiuta.
   - risposta(lez, …) → il file «Qui non ho capito», che torna a chi ha preparato la lezione; leggiRisposta lo controlla allo stesso modo.
   - controlla(testo, parole, CT) → senza IA: le tue parole difficili, le sigle mai spiegate e le frasi lunghe (con il controllo della tesi).
   - stampa(lez)      → pagina da stampare, con il testo ripulito.
   st.lezioni = { id: { lez, at, ts } | { via, ts } } (ricevute); st.lezioniMie = { id: bozza | { via, ts } } (le tue).
   Modulo puro: si prova con require. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./matematicafuori')); else root.LEZIONE = f(root.MATEFUORI); })(typeof self !== 'undefined' ? self : this, function (MF) {
  const TIPO = 'memoria-lezione', TIPO_RISP = 'memoria-nonhocapito', V = 1, MAX = 1500000;
  const SK = () => (typeof window !== 'undefined' && window.SCHEMIFILE) || (typeof require === 'function' ? require('./schemifile') : null);   // gli schemi dentro una lezione: solo disegno, ripulito
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : {};
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  // testo pulito: niente tag, niente script, niente caratteri di controllo; quello che resta è solo testo
  function pulito(v, n) {
    let s = String(v == null ? '' : v);
    const prima = s;
    s = s.replace(/<\s*(script|style|iframe|object|embed)[\s\S]*?<\s*\/\s*\1\s*>/gi, '').replace(/<[^>]{0,500}>/g, '')
      .replace(/\bjavascript\s*:/gi, '').replace(/\bdata\s*:\s*text\/html/gi, '').replace(/\bon[a-z]+\s*=/gi, '')
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '');
    return { t: s.trim().slice(0, n), tolto: s !== prima };
  }
  const LIM = { titolo: 160, materia: 120, da: 40, testo: 20000, p: 80, spieg: 1500, q: 600, a: 2000 };
  // la forma del file, sempre ricostruita da capo: un campo sconosciuto non passa
  function forma(o, avvisi) {
    let tolto = false;
    const t = (v, n) => { const r = pulito(v, n); if (r.tolto) tolto = true; return r.t; };
    const L = (x, max) => (Array.isArray(x) ? x : []).slice(0, max);
    const r = {
      tipo: TIPO, v: V, id: /^[a-z0-9-]{4,40}$/i.test(o.id || '') ? o.id : '', creato: /^\d{4}-\d{2}-\d{2}/.test(o.creato || '') ? String(o.creato).slice(0, 24) : '',
      da: t(o.da, LIM.da), titolo: t(o.titolo, LIM.titolo), materia: t(o.materia, LIM.materia), testo: t(o.testo, LIM.testo),
      parole: L(o.parole, 60).map(x => ({ p: t(ogg(x).p, LIM.p), spieg: t(ogg(x).spieg, LIM.spieg) })).filter(x => x.p),
      domande: L(o.domande, 40).map(x => ({ q: t(ogg(x).q, LIM.q), a: t(ogg(x).a, LIM.a) })).filter(x => x.q),
      carte: L(o.carte, 200).map(x => ({ q: t(ogg(x).q, LIM.q), a: t(ogg(x).a, LIM.a) })).filter(x => x.q && x.a)
    };
    const sk = SK() ? L(o.schemi, 12).map(x => SK().leggero(SK().dentro(x).s)).filter(x => x.L.length) : []; if (sk.length) r.schemi = sk;
    if (tolto && avvisi) avvisi.push('Nel file c\'era del codice o dei caratteri strani: li ho tolti, resta solo il testo.');
    return r;
  }
  function crea(b, ora) {
    const o = ogg(b);
    return forma({ id: o.id, creato: new Date(ora || Date.now()).toISOString(), da: o.soprannome, titolo: o.titolo, materia: o.materia, testo: o.testo,
      parole: o.parole, domande: o.domande, carte: o.carte, schemi: o.schemi });
  }
  function apri(testo, tipo) {
    const s = typeof testo === 'string' ? testo : '';
    if (!s) return { ok: false, errore: 'Il file è vuoto.' };
    if (s.length > MAX) return { ok: false, errore: 'Il file è troppo grande per essere una lezione (più di 1,5 MB).' };
    let o; try { o = JSON.parse(s); } catch (e) { return { ok: false, errore: 'Il file è rovinato o non è una lezione di Memoria.' }; }
    if (!o || typeof o !== 'object' || Array.isArray(o) || o.tipo !== tipo) return { ok: false, errore: tipo === TIPO ? 'Il file non è una lezione di Memoria.' : 'Il file non è una risposta «Qui non ho capito».' };
    if (!(+o.v >= 1)) return { ok: false, errore: 'Il file è rovinato o non è una lezione di Memoria.' };
    if (+o.v > V) return { ok: false, errore: 'Il file è stato fatto con una versione più nuova di Memoria: aggiorna l\'app per aprirlo.' };
    return { ok: true, o };
  }
  function leggi(testo) {
    const a = apri(testo, TIPO); if (!a.ok) return a;
    const avvisi = [], lez = forma(a.o, avvisi);
    if (!lez.id) return { ok: false, errore: 'Il file è rovinato o non è una lezione di Memoria.' };
    if (!lez.testo && !lez.domande.length && !lez.carte.length && !lez.schemi) return { ok: false, errore: 'La lezione è vuota.' };
    return { ok: true, lezione: lez, avvisi };
  }
  // «Qui non ho capito»: torna a chi ha preparato la lezione, con il pezzo e la domanda di chi la studia
  function risposta(lez, d, ora) {
    const o = ogg(d), t = (v, n) => pulito(v, n).t;
    return { tipo: TIPO_RISP, v: V, lezione: lez.id, titolo: t(lez.titolo, LIM.titolo), creato: new Date(ora || Date.now()).toISOString(), da: t(o.soprannome, LIM.da), passo: t(o.passo, 600), testo: t(o.testo, 1500) };
  }
  function leggiRisposta(testo) {
    const a = apri(testo, TIPO_RISP); if (!a.ok) return a;
    const o = a.o, avvisi = [], t = (v, n) => { const r = pulito(v, n); if (r.tolto && !avvisi.length) avvisi.push('Nel file c\'era del codice o dei caratteri strani: li ho tolti, resta solo il testo.'); return r.t; };
    const r = { lezione: /^[a-z0-9-]{4,40}$/i.test(o.lezione || '') ? o.lezione : '', titolo: t(o.titolo, LIM.titolo), da: t(o.da, LIM.da), passo: t(o.passo, 600), testo: t(o.testo, 1500) };
    if (!r.lezione || (!r.passo && !r.testo)) return { ok: false, errore: 'Il file è rovinato o non è una risposta «Qui non ho capito».' };
    return { ok: true, risposta: r, avvisi };
  }
  /* senza IA: parole di «Le mie parole» presenti nel testo, sigle mai spiegate e frasi lunghe (oltre 25 parole: chi parte
     da zero ha bisogno di frasi più corte della tesi). CT è web/controllotesi.js (sigle e frasi come nel controllo della tesi). */
  function controlla(testo, parole, CT, inTesto) {
    const s = String(testo || ''), out = { parole: [], sigle: [], lunghe: [], esempio: false, domanda: false };
    if (inTesto && parole) { const vis = new Set(); for (const [, , id] of inTesto(s, parole)) { const v = parole[id]; if (v && !vis.has(v.k)) { vis.add(v.k); out.parole.push(v.p); } } }
    if (CT && CT.controlla) for (const a of CT.controlla(s.split(/\n{2,}/).map((t, i) => ({ n: i + 1, testo: t }))).avvisi || []) if (a.tipo === 'sigla') { const m = /«([^»]+)»/.exec(a.perche || ''); if (m) out.sigle.push(m[1]); }
    const fr = CT && CT.frasi ? CT.frasi(s).map(f => f.t) : s.split(/(?<=[.!?])\s+/);
    for (const f of fr) { const n = (f.match(/[\p{L}\p{N}'’-]+/gu) || []).length; if (n > 25) out.lunghe.push(f.trim().slice(0, 200)); }
    out.esempio = /\b(per esempio|ad esempio|esempio|immagina|pensa a|come quando)\b/i.test(s.slice(0, 600));
    out.domanda = /\?\s*$/.test(s.trim());
    return out;
  }
  function stampa(lez) {
    const l = forma(ogg(lez)), HM = (t, br) => { const f = x => (br ? H(x).replace(/\n/g, '<br>') : H(x)); return MF ? MF.inHtml(t, f) : f(t); };   // le formule si stampano come formule
    return `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>${H(l.titolo)}</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:40em;margin:2em auto;padding:0 1em}h1{font-size:1.5em}li{margin:.3em 0}.mut{color:#555}</style></head><body>
<h1>${H(l.titolo)}</h1>${l.materia ? `<p class="mut">${H(l.materia)}</p>` : ''}${l.da ? `<p class="mut">Preparata da ${H(l.da)}</p>` : ''}
${l.testo.split(/\n{2,}/).map(p => `<p>${HM(p, 1)}</p>`).join('')}
${l.parole.length ? `<h2>Parole</h2><dl>${l.parole.map(x => `<dt><b>${H(x.p)}</b></dt><dd>${HM(x.spieg)}</dd>`).join('')}</dl>` : ''}
${l.domande.length ? `<h2>Domande</h2><ol>${l.domande.map(x => `<li>${HM(x.q)}</li>`).join('')}</ol>` : ''}
${l.carte.length ? `<h2>Flashcard</h2><ol>${l.carte.map(x => `<li>${HM(x.q)} — <span class="mut">${HM(x.a)}</span></li>`).join('')}</ol>` : ''}
</body></html>`;
  }
  // unione con il telefono e con la copia: vince la modifica più recente; una lezione tolta resta tolta
  function unisci(a, b) {
    const A = Object.assign({}, ogg(a)), c = { nuovi: 0, aggiornati: 0 };
    for (const [id, v] of Object.entries(ogg(b))) {
      if (!v || typeof v !== 'object') continue;
      if (!A[id]) { A[id] = v; c.nuovi++; } else if ((+v.ts || 0) > (+A[id].ts || 0)) { A[id] = v; c.aggiornati++; }
    }
    return { m: A, conti: c };
  }
  function pulisciRicevute(m) {
    const o = {};
    for (const [id, v] of Object.entries(ogg(m)).slice(-300)) {
      if (!/^[a-z0-9-]{4,40}$/i.test(id) || !v) continue;
      if (+v.via > 0) { o[id] = { via: +v.via, ts: +v.ts || +v.via }; continue; }
      const lez = forma(ogg(v.lez)); if (!lez.id) continue;
      o[id] = { lez, at: /^\d{4}-\d{2}-\d{2}$/.test(v.at || '') ? v.at : '', ts: +v.ts || 0, luci: !!v.luci, arg: String(v.arg == null ? '' : v.arg).slice(0, 160) };
    }
    return o;
  }
  function pulisciMie(m) {
    const o = {};
    for (const [id, v] of Object.entries(ogg(m)).slice(-300)) {
      if (!/^[a-z0-9-]{4,40}$/i.test(id) || !v) continue;
      if (+v.via > 0) { o[id] = { via: +v.via, ts: +v.ts || +v.via }; continue; }
      const t = (x, n) => String(x == null ? '' : x).slice(0, n);
      o[id] = { titolo: t(v.titolo, 160), ex: t(v.ex, 60), uid: t(v.uid, 40), testo: t(v.testo, 20000), soprannome: t(v.soprannome, 40),
        parole: (Array.isArray(v.parole) ? v.parole : []).map(x => t(x, 40)).slice(0, 60), carte: (Array.isArray(v.carte) ? v.carte : []).map(x => t(x, 40)).slice(0, 200),
        domande: (Array.isArray(v.domande) ? v.domande : []).map(x => ({ q: t(ogg(x).q, 600), a: t(ogg(x).a, 2000) })).filter(x => x.q).slice(0, 40),
        schemi: (Array.isArray(v.schemi) ? v.schemi : []).map(x => t(x, 40)).filter(Boolean).slice(0, 12), memoria: !!v.memoria, at: /^\d{4}-\d{2}-\d{2}$/.test(v.at || '') ? v.at : '', ts: +v.ts || 0 };
    }
    return o;
  }
  return { TIPO, TIPO_RISP, V, MAX, crea, leggi, risposta, leggiRisposta, controlla, stampa, unisci, pulisciRicevute, pulisciMie, pulito };
});
