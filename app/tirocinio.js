/* Tirocini e altre attività (seminari, laboratori): la logica senza pagina. La parte visibile è in web/lab.js.
   Ogni attività ha un codice fisso (id), salvato nel profilo: rinominarla non stacca le ore segnate.
   Il registro delle ore (archivio lab/tirocinio) è { a: { id: { ore: [{ d, h, nota }], hpc, fatto } }, extra: [attività aggiunte a mano] }.
   Prima dei codici fissi il codice si ricavava dal nome e dall'anno («tirocinio-in-laboratorio-1»): per non perdere
   niente, un'attività senza codice riceve proprio quello (vecchioId), e le ore rimaste sotto un nome che non c'è più
   si mostrano con «Ricollega a…» (orfani, ricollega). Prove in test/tirocinio.test.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./turni'));
  else root.TIROCINIO = factory(root.TURNI);
})(typeof self !== 'undefined' ? self : this, function (TU) {
  'use strict';
  const ID = /^[a-z0-9][a-z0-9-]{0,59}$/;
  const idOk = v => ID.test(String(v || ''));
  // il codice di prima, dal nome e dall'anno
  const vecchioId = a => (String((a && a.n) || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'att') + '-' + ((a && +a.anno) || 0);
  const nuovoId = () => 't' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  // ogni attività con il suo codice: quello che ha, altrimenti quello di prima (senza doppioni)
  function conId(L) {
    const visti = new Set();
    return (Array.isArray(L) ? L : []).filter(a => a && typeof a === 'object').map(a => {
      let id = idOk(a.id) ? a.id : vecchioId(a);
      if (visti.has(id)) { let k = 2; while (visti.has(id + '-' + k)) k++; id = id + '-' + k; }
      visti.add(id);
      return Object.assign({}, a, { id });
    });
  }
  const oreDi = d => ((d && d.ore) || []).reduce((s, o) => s + (+o.h || 0), 0);
  // «tirocinio-in-laboratorio-1» → «Tirocinio in laboratorio (1° anno)»
  function nomeDa(id, d) {
    if (d && d.n) return String(d.n);
    const m = /^(.*?)-(\d)$/.exec(String(id || '')), s = (m ? m[1] : String(id || '')).replace(/-/g, ' ').trim();
    const t = s ? s[0].toUpperCase() + s.slice(1) : 'Attività';
    return m && +m[2] ? `${t} (${m[2]}° anno)` : t;
  }
  // ore segnate sotto un codice che nessuna attività usa più
  function orfani(reg, ids) {
    const tieni = new Set(ids || []);
    return Object.entries((reg && reg.a) || {}).filter(([id, d]) => !tieni.has(id) && d && ((d.ore || []).length || Object.values(d.turni || {}).some(t => t && !t.via)))
      .map(([id, d]) => ({ id, nome: nomeDa(id, d), ore: oreDi(d), giorni: (d.ore || []).length }));
  }
  // sposta le ore di «da» nell'attività «a» (senza doppioni: stesso giorno, stesse ore, stessa nota); il resto di «a» resta
  function ricollega(reg, da, a) {
    const r = JSON.parse(JSON.stringify(reg || { a: {} })); r.a = r.a || {};
    const x = r.a[da]; if (!x || da === a) return r;
    const y = r.a[a] = r.a[a] || { ore: [], hpc: x.hpc || 25, fatto: false };
    y.ore = y.ore || [];
    const chiave = o => [o.d, +o.h, o.nota || '', o.parte || ''].join('|'), c = new Set(y.ore.map(chiave));
    for (const o of x.ore || []) if (!c.has(chiave(o))) { y.ore.push(o); c.add(chiave(o)); }
    y.ore.sort((p, q) => String(p.d).localeCompare(String(q.d)));
    TU.sistema(x); TU.sistema(y); for (const k of ['turni', 'tolte']) y[k] = Object.assign({}, x[k], y[k]);
    delete r.a[da];
    return r;
  }
  /* ---------- la pagina del tirocinio (web/tiropag.js) ---------- */
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const pad = n => String(n).padStart(2, '0');
  const pd = x => { const [y, m, g] = x.split('-').map(Number); return new Date(y, m - 1, g, 12); };
  const ds = x => x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
  const piu = (x, n) => { const t = pd(x); t.setDate(t.getDate() + n); return ds(t); };
  const tonda = x => Math.round(x * 100) / 100;
  // ore di un turno da inizio, fine e pausa in minuti («08:30», «14:00», 30 → 5; anche di notte); null se non tornano
  const oreDa = (inizio, fine, pausa, d) => TU.ore({ inizio, fine, pausa, d });
  // a che punto è: ore fatte, richieste (CFU × ore per CFU), testo «80 di 150 ore», «Completato» o «Idoneità»
  function stato(a, d) {
    d = d || {}; const hpc = +d.hpc || 25, cfu = +String((a && a.cfu) || 0).replace(',', '.') || 0;
    const fatte = tonda(oreDi(d)), req = tonda(cfu * hpc), fine = !!d.fatto || (req > 0 && fatte >= req);
    const nf = x => String(tonda(x)).replace('.', ',');
    return { fatte, req, mancano: req > fatte ? tonda(req - fatte) : 0, completato: fine, pc: req ? Math.min(100, fatte / req * 100) : fine ? 100 : 0,
      testo: fine ? (d.esito === 'idoneita' ? 'Idoneità' : 'Completato') : req ? `${nf(fatte)} di ${nf(req)} ore` : `${nf(fatte)} ore` };
  }
  // stima della fine: solo con almeno 5 giorni segnati; al ritmo di quei giorni (ore al giorno e giorni a settimana)
  function stimaFine(d, req, oggi) {
    const G = [...new Set(((d && d.ore) || []).filter(o => D.test(o.d || '') && +o.h > 0).map(o => o.d))].sort();
    if (G.length < 5 || !(req > 0)) return null;
    const fatte = oreDi(d); if (fatte >= req) return null;
    const span = Math.max(7, Math.round((pd(G[G.length - 1]) - pd(G[0])) / 864e5) + 1);
    const oreAlGiorno = fatte / G.length, giorniOgni = G.length / span;
    const resto = Math.ceil((req - fatte) / oreAlGiorno / giorniOgni);
    const da = oggi && oggi > G[G.length - 1] ? oggi : G[G.length - 1];
    return { d: piu(da, resto), giorni: G.length, oreAlGiorno: tonda(oreAlGiorno) };
  }
  // per il telefono: ore e testo, niente allegati (restano sul computer)
  function perTelefono(reg) {
    const r = JSON.parse(JSON.stringify(reg || { a: {}, extra: [] }));
    for (const d of Object.values(r.a || {})) { for (const o of d.ore || []) delete o.allegati; delete d.allegati; }
    return r;
  }
  // unione con il telefono senza perdere niente: le ore si sommano senza doppioni, i campi scritti qui restano
  function unisci(qui, la) {
    const a = JSON.parse(JSON.stringify(qui || { a: {}, extra: [] })), b = la || {}, conti = { nuovi: 0 };
    a.a = a.a || {}; a.extra = a.extra || [];
    for (const [id, x] of Object.entries(b.a || {})) {
      if (!x || typeof x !== 'object') continue;
      const y = a.a[id] = a.a[id] || Object.assign({}, x, { ore: [], turni: {}, tolte: {} });
      for (const [k, v] of Object.entries(x)) if (!['ore', 'turni', 'tolte'].includes(k) && (y[k] == null || y[k] === '')) y[k] = v;
      conti.nuovi += TU.unisci(y, x);
    }
    a.pronti = TU.unisciPronti(a.pronti, b.pronti); if (!Object.keys(a.pronti).length) delete a.pronti;
    const ids = new Set(conId(a.extra).map(x => x.id));
    for (const x of conId(b.extra || [])) if (!ids.has(x.id)) { a.extra.push(x); conti.nuovi++; }
    return { reg: JSON.parse(JSON.stringify(a)), conti };
  }
  // nome di file sicuro per gli allegati (private/tirocinio/<codice>/): niente cartelle, niente punti all'inizio
  const nomeFile = n => String(n || '').split(/[\\/]/).pop().normalize('NFC').replace(/[^\p{L}\p{N}._ -]+/gu, '_').replace(/^[.\s]+/, '').slice(-120) || 'allegato';

  return { idOk, vecchioId, nuovoId, conId, oreDi, nomeDa, orfani, ricollega, oreDa, stato, stimaFine, perTelefono, unisci, nomeFile };
});
