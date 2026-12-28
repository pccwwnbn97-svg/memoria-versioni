/* Il piano di chi ha poco tempo (PLAN-10, punto 5). Modulo puro (test/concorsi.test.js).
   - tempo: { settimana: { 0..6: minuti } (0 = domenica), eccezioni: { 'AAAA-MM-GG' (lunedì): { 0..6: minuti } }, minArg }.
     La settimana scelta vale sempre; un'eccezione vale solo per la sua settimana.
   - proposta(concorsi, tempo, oggi): i concorsi in ordine di priorità (decisa dalla persona). Per ciascuno: quanti argomenti
     restano (un argomento in comune si conta una volta sola, nel concorso che viene prima), quanti minuti servono
     (argomenti × minuti per argomento, una stima), e i giorni presi a ritroso dalla prova, senza sovrapporsi a quelli dei
     concorsi che vengono prima. Il primo giorno preso è l'inizio proposto, con la spiegazione.
   - Se il tempo non basta lo dice con calma e propone da dove partire: gli argomenti che servono a più prove e pesano
     di più (domande per materia nelle regole delle simulazioni). */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.CONC_TEMPO = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const minuti = v => { const x = Math.round(+v); return isFinite(x) && x >= 0 && x <= 960 ? x : 0; };
  const iso = d => d.toISOString().slice(0, 10);
  const giorno = s => new Date(s + 'T12:00:00Z');
  const add = (s, n) => { const d = giorno(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const lunedi = s => { const d = giorno(s), g = (d.getUTCDay() + 6) % 7; return add(s, -g); };
  const settimana7 = o => { const s = {}; for (let g = 0; g < 7; g++) s[g] = minuti(o && o[g]); return s; };
  function pulisci(o) {
    const t = o || {}, ecc = {};
    for (const [k, v] of Object.entries(t.eccezioni || {})) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && lunedi(k) === k && v) ecc[k] = settimana7(v);
    const m = Math.round(+t.minArg);
    return { settimana: settimana7(t.settimana), eccezioni: ecc, minArg: isFinite(m) && m >= 10 && m <= 600 ? m : 60, scelto: !!t.scelto };
  }
  const minutiDi = (T, d) => { const e = T.eccezioni[lunedi(d)]; return (e || T.settimana)[giorno(d).getUTCDay()] || 0; };
  const ore = m => { const h = Math.floor(m / 60), r = Math.round(m % 60); return h && r ? h + ' h ' + r + ' min' : h ? h + ' h' : r + ' min'; };
  const tr = (t, s, ...a) => a.reduce((x, v) => x.replace('#', v), (t || (z => z))(s));
  const itD = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';

  /* concorsi: [{ id, n, priorita, prova: { d, titolo } | null, argomenti: [{ uid, t, fatto }], materie: [{ m, n }] }] */
  function proposta(concorsi, tempo, oggi, t, simili) {
    const T = pulisci(tempo), L = (concorsi || []).slice().sort((a, b) => (a.priorita || 99) - (b.priorita || 99) || String(a.prova && a.prova.d || '9').localeCompare(String(b.prova && b.prova.d || '9')));
    const presi = new Map(), contati = new Set(), righe = [];
    let manca = 0;
    for (const c of L) {
      const resta = (c.argomenti || []).filter(a => !a.fatto && !contati.has(a.uid));
      resta.forEach(a => contati.add(a.uid));
      const serve = resta.length * T.minArg;
      const r = { id: c.id, n: c.n, prova: c.prova, argomenti: resta.length, serve, preso: 0, da: '', basta: true, perche: [] };
      if (!c.prova || !c.prova.d || c.prova.d <= oggi) {
        r.basta = null;
        r.perche.push(tr(t, c.prova && c.prova.d ? 'La data della prova è passata: aggiorna gli esiti.' : 'Nessuna data di prova confermata: quando la confermi nel bando, qui compare l\'inizio proposto.'));
        righe.push(r); continue;
      }
      // giorni a ritroso dalla prova, senza quelli già presi da chi viene prima
      for (let d = add(c.prova.d, -1); d >= oggi && r.preso < serve; d = add(d, -1)) {
        const libero = minutiDi(T, d) - (presi.get(d) || 0);
        if (libero <= 0) continue;
        const usa = Math.min(libero, serve - r.preso);
        presi.set(d, (presi.get(d) || 0) + usa); r.preso += usa; r.da = d;
      }
      r.basta = r.preso >= serve;
      if (!r.basta) manca += serve - r.preso;
      r.perche.push(tr(t, 'Restano # argomenti × # min (stima) = #.', resta.length, T.minArg, ore(serve)));
      if (!serve) r.perche.push(tr(t, 'Niente da recuperare: ripasso e simulazioni.'));
      else if (r.basta) r.perche.push(tr(t, 'Con il tempo che hai indicato, partendo il # arrivi alla prova del #.', itD(r.da), itD(c.prova.d)));
      else r.perche.push(tr(t, 'Fino alla prova del # il tempo libero è #: ne mancano #.', itD(c.prova.d), ore(r.preso), ore(serve - r.preso)));
      righe.push(r);
    }
    const out = { tempo: T, righe, manca, basta: manca === 0, messaggio: '', daDove: [] };
    if (!Object.values(T.settimana).some(Boolean)) out.messaggio = tr(t, 'Scrivi quanto tempo hai nei giorni della settimana: senza, l\'app non può proporre un inizio.');
    else if (manca) {
      out.messaggio = tr(t, 'Con il tempo che hai indicato non si arriva a tutto: mancano circa #. Succede spesso a chi lavora. Conviene partire da quello che serve a più prove e pesa di più:', ore(manca));
      // da dove partire: un argomento vale di più se serve a più concorsi e se la sua materia ha più domande
      const voti = new Map();
      for (const c of L) {
        const tot = (c.materie || []).reduce((a, x) => a + x.n, 0);
        for (const a of c.argomenti || []) {
          if (a.fatto) continue;
          const v = voti.get(a.uid) || { uid: a.uid, t: a.t, serve: [], peso: 0 };
          if (!v.serve.includes(c.n)) v.serve.push(c.n);
          const m = (c.materie || []).find(x => simili && simili(x.m, a.t) >= 0.5);
          v.peso += 1 + (m && tot ? m.n / tot * 2 : 0);
          voti.set(a.uid, v);
        }
      }
      out.daDove = [...voti.values()].sort((a, b) => b.peso - a.peso || b.serve.length - a.serve.length || a.t.localeCompare(b.t)).slice(0, 5)
        .map(v => Object.assign(v, { perche: v.serve.length > 1 ? tr(t, 'serve a #', v.serve.join(', ')) : tr(t, 'per #', v.serve[0]) }));
    }
    return out;
  }
  return { GIORNI, pulisci, minutiDi, lunedi, add, ore, proposta };
});
