/* Progetti per tutti (docs/STRUTTURA.md, «Progetti per tutti»): la logica. Sono i progetti di web/lavori.js, in forma leggera.
   Un lavoro è leggero quando ha dati.parti (le parti accese); quelli del dottorato non ce l'hanno e restano com'erano.
   dati: { parti: { domande: 1, … }, che, ex: esame a cui appartiene, note, fare: { k: { t, entro, chi, fatto, ts } },
           legami: [{ t: 'ex'|'lv'|'mi'|'ca'|'fl', id, n }] } — i legami sono collegamenti: toglierne uno non elimina niente.
   Nel Piano: scadenze con codice fisso prg-<lavoro>-fine e prg-<lavoro>-<cosa>. Modulo puro. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.PROGETTI = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), S = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n), D = v => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '');
  const CHE = { relazione: 'Relazione di laboratorio', gruppo: 'Lavoro di gruppo', presentazione: 'Presentazione', tesina: 'Tesina', raccolta: 'Raccolta di cose', altro: 'Altro' };
  // le parti che si accendono se servono: le stesse schede dei progetti di ricerca
  const PARTI = [['domande', 'Domande e prove'], ['articoli', 'Articoli e dati'], ['dubbi', 'Dubbi e risultati negativi'], ['pubblicazioni', 'Pubblicazioni'], ['persone', 'Persone e incontri'], ['diario', 'Diario']];
  const SEMPRE = [['panoramica', 'Panoramica'], ['materiale', 'Materiale'], ['foglietti', 'Foglietti'], ['miei', 'I miei lavori'], ['conversazioni', 'Conversazioni']], TIPI_LEGAMI = { ex: 'Esame', lv: 'Progetto', mi: 'Lavoro', ca: 'Cartella', fl: 'File' };
  const leggero = v => !!(v && v.dati && v.dati.parti && typeof v.dati.parti === 'object');
  const nuovo = (ex, che) => ({ parti: {}, che: CHE[che] ? che : 'altro', ex: S(ex, 40), note: '', fare: {}, legami: [] });
  function pulisci(d) {
    const o = Object.assign({}, ogg(d)), P = ogg(o.parti); o.parti = {}; for (const [k] of PARTI) if (P[k]) o.parti[k] = 1;
    o.che = CHE[o.che] ? o.che : 'altro'; o.ex = S(o.ex, 40); o.note = String(o.note == null ? '' : o.note).slice(0, 20000); const F = {};
    for (const [k, v] of Object.entries(ogg(o.fare)).slice(0, 500)) if (/^[a-z0-9]{1,20}$/i.test(k) && v && S(v.t, 200)) F[k] = { t: S(v.t, 200), entro: D(v.entro), chi: S(v.chi, 40), fatto: !!v.fatto, ts: +v.ts || 0 }; o.fare = F;
    const visti = new Set(); o.legami = (Array.isArray(o.legami) ? o.legami : []).filter(x => x && TIPI_LEGAMI[x.t] && S(x.id, 1000) && !visti.has(x.t + x.id) && visti.add(x.t + x.id)).slice(0, 500).map(x => ({ t: x.t, id: S(x.id, 1000), n: S(x.n, 200) })); return o;
  }
  const schede = v => SEMPRE.slice(0, 2).concat(PARTI.filter(([k]) => ogg(ogg(v.dati).parti)[k]), SEMPRE.slice(2));
  const vivi = L => Object.entries(ogg(L)).filter(([, v]) => v && !v.del && leggero(v));
  // i progetti di un esame: prima quelli aperti, per scadenza
  const diEsame = (L, ex) => vivi(L).filter(([id, v]) => /^pj-/.test(id) && v.dati.ex === ex).map(([id, v]) => Object.assign({ id }, v)).sort((a, b) => (a.stato === 'concluso') - (b.stato === 'concluso') || (a.data || '9').localeCompare(b.data || '9') || a.n.localeCompare(b.n));
  // da «a» si arriva a «b» seguendo i progetti raccolti?
  function porta(L, a, b) { const visti = new Set(), coda = [a]; while (coda.length) { const k = coda.pop(); if (k === b) return true; if (visti.has(k)) continue; visti.add(k); for (const x of ogg(ogg(ogg(L)[k]).dati).legami || []) if (x && x.t === 'lv') coda.push(x.id); } return false; }
  // un collegamento in più: false se c'è già o se il progetto finirebbe dentro se stesso
  function lega(L, id, x) { const v = ogg(L)[id]; if (!v || v.del || (x.t === 'lv' && porta(L, x.id, id))) return false; const d = pulisci(v.dati); if (d.legami.some(y => y.t === x.t && y.id === x.id)) return false; d.legami.push(x); v.dati = pulisci(d); return true; }
  const PRE = 'prg-', uid = (id, k) => PRE + id + '-' + k, titolo = (t, chi) => S(t + (chi ? ' · ' + chi : ''), 120);
  /* Piano e progetto dicono la stessa cosa: vince l'ultima modifica, da qualunque parte arrivi. Una scadenza tolta dal Piano toglie
     la data, non la cosa da fare. Un progetto concluso o eliminato lascia libero il Piano; riaperto, le scadenze tornano. */
  function allinea(st) {
    const L = ogg(st.lavori), tolti = ogg(st.tolti), E = Array.isArray(st.eventi) ? st.eventi : (st.eventi = []), di = new Map(E.filter(e => String(e.uid).startsWith(PRE)).map(e => [e.uid, e])), vuoi = new Set(); let n = 0;
    const uno = (id, k, x, metti) => {   // x: { t, d, fatto, ts }; metti riporta nel progetto quello che si è fatto nel Piano
      x.ts = x.ts || 1; const u = uid(id, k), e = di.get(u); if (!e && (+tolti[u] || 0) >= x.ts) { metti({ d: '', ts: +tolti[u] }); n++; return; } vuoi.add(u);
      if (e && (+e.mod || 0) > x.ts) { metti({ d: e.d, fatto: !!e.fatto, t: e.titolo === x.t ? null : e.titolo, ts: +e.mod }); n++; return; }
      const o = { uid: u, titolo: x.t, tipo: 'scadenza', d: x.d, rip: 'no', effetto: 'niente', fatto: !!x.fatto, cat: 'progetto', lav: id, mod: x.ts };
      if (!e) { E.push(o); n++; } else if (e.titolo !== o.titolo || e.d !== o.d || !!e.fatto !== o.fatto) { Object.assign(e, o); n++; }
    };
    for (const [id, v] of vivi(L)) {
      if (v.stato === 'concluso') continue; const d = v.dati; if (v.data) uno(id, 'fine', { t: titolo(v.n), d: v.data, fatto: d.consegnato, ts: +d.dataTs || 0 }, y => { v.data = y.d; if (y.fatto != null) d.consegnato = y.fatto; d.dataTs = y.ts; v.mod = Math.max(+v.mod || 0, y.ts); });
      for (const [k, x] of Object.entries(ogg(d.fare))) if (x && x.entro) uno(id, k, { t: titolo(x.t, x.chi), d: x.entro, fatto: x.fatto, ts: +x.ts || 0 }, y => { x.entro = y.d; if (y.fatto != null) x.fatto = y.fatto; if (y.t) x.t = x.chi && y.t.endsWith(' · ' + x.chi) ? y.t.slice(0, -(x.chi.length + 3)) : y.t; x.ts = y.ts; v.mod = Math.max(+v.mod || 0, y.ts); });
    }
    for (const u of di.keys()) if (!vuoi.has(u)) n++; st.eventi = E.filter(e => !String(e.uid).startsWith(PRE) || vuoi.has(e.uid)); return n;
  }
  // da progetto a tesi: stesso contenuto con il codice nuovo. Foglietti, cartelle dei lavori e collegamenti degli altri progetti seguono
  function inTesi(st, id, nuovo, ora) {
    const v = ogg(st.lavori)[id]; if (!v || v.del) return false; const d = pulisci(v.dati); d.parti = {}; st.lavori[nuovo] = Object.assign({}, v, { tipo: 'tesi', dati: d, mod: ora }); st.lavori[id] = { tipo: 'progetto', mod: ora, del: ora };
    const F = ogg(st.fogli), T = ogg(F.t); if (T[id] && !T[id].via) { T[nuovo] = Object.assign({}, T[id], { lav: nuovo, ts: ora }); T[id] = { via: ora, ts: ora }; } for (const M of [ogg(F.f), ogg(F.m)]) for (const x of Object.values(M)) if (x && x.tav === id) { x.tav = nuovo; x.ts = ora; }
    for (const [, w] of vivi(st.lavori)) for (const x of w.dati.legami || []) if (x.t === 'lv' && x.id === id) { x.id = nuovo; w.mod = ora; } const P = ogg(ogg(st.miei).posto); for (const t of ['di:', 'fg:', 'mz:']) if (P[t + id]) { P[t + nuovo] = P[t + id]; delete P[t + id]; } return true;
  }
  return { CHE, PARTI, TIPI_LEGAMI, leggero, nuovo, pulisci, schede, diEsame, porta, lega, allinea, inTesi, uid };
});
