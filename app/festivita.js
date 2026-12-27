// Festività nazionali, patrono e chiusure degli atenei: tutto calcolato, niente date salvate nel profilo.
// - Festività nazionali: legge 260/1949 e modifiche (2 giugno dalla legge 336/2000; 4 ottobre, San Francesco,
//   di nuovo festivo dal 2026 con la legge 151/2025). Pasqua col computo gregoriano; Pasquetta è il lunedì dopo.
// - Patrono: dalla città dell'ateneo (web/dati/atenei.js).
// - Chiusure: per ogni giorno la quota dei calendari ufficiali raccolti in cui l'ateneo era chiuso
//   (web/dati/chiusure.js). I giorni vicino a Pasqua si contano come distanza da Pasqua. Chiuso se quota ≥ 50%.
//   Se c'è il calendario ufficiale dell'ateneo scelto per quell'anno, vale quello.
// Il metodo e le fonti sono in docs/FESTIVITA.md.
(function (root) {
  'use strict';
  const p2 = n => String(n).padStart(2, '0');
  const iso = d => d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate());
  const utc = s => new Date(s + 'T00:00:00Z');
  const piu = (s, n) => { const d = utc(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const diff = (a, b) => Math.round((utc(a) - utc(b)) / 864e5);
  const dow = s => utc(s).getUTCDay();

  // Pasqua (algoritmo di Meeus/Jones/Butcher, calendario gregoriano)
  function pasqua(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mese = Math.floor((h + l - 7 * m + 114) / 31), giorno = ((h + l - 7 * m + 114) % 31) + 1;
    return y + '-' + p2(mese) + '-' + p2(giorno);
  }

  function nazionali(y) {
    const P = pasqua(y);
    const v = [
      ['01-01', 'Capodanno'], ['01-06', 'Epifania'], ['04-25', 'Festa della Liberazione'], ['05-01', 'Festa del lavoro'],
      ['06-02', 'Festa della Repubblica'], ['08-15', 'Assunzione (Ferragosto)'], ['11-01', 'Ognissanti'],
      ['12-08', 'Immacolata Concezione'], ['12-25', 'Natale'], ['12-26', 'Santo Stefano']
    ].map(([g, n]) => ({ data: y + '-' + g, nome: n }));
    if (y >= 2026) v.push({ data: y + '-10-04', nome: 'San Francesco d\'Assisi' });
    v.push({ data: P, nome: 'Pasqua' }, { data: piu(P, 1), nome: 'Lunedì dell\'Angelo (Pasquetta)' });
    return v.map(x => Object.assign(x, { tipo: 'festa' })).sort((a, b) => a.data < b.data ? -1 : 1);
  }

  // Chiave di un giorno per le statistiche: vicino a Pasqua (±10 giorni) conta la distanza da Pasqua
  function chiave(s) {
    const d = diff(s, pasqua(+s.slice(0, 4)));
    return Math.abs(d) <= 10 ? 'P' + (d >= 0 ? '+' : '') + d : s.slice(5);
  }
  function dataDa(k, y) {
    if (k[0] === 'P') return piu(pasqua(y), +k.slice(1));
    return y + '-' + k;
  }

  // Quote di chiusura per chiave. Si contano solo i giorni feriali (lun-ven): un calendario non elenca
  // i sabati e le domeniche, quindi l'anno in cui il giorno cade nel fine settimana non entra nel conto.
  // Festività nazionali e patrono del singolo ateneo non sono chiusure e restano fuori.
  function quote(cal, atenei) {
    // i calendari parziali (es. solo i ponti, con le chiusure estive in un altro atto) non entrano nelle quote
    const cal2 = (cal || []).filter(c => Array.isArray(c.giorni) && c.completo !== false);
    const chiuse = {}, base = {};
    for (const c of cal2) {
      const naz = new Set(nazionali(c.anno).map(x => x.data));
      const at = (atenei || []).find(a => a.id === c.ateneo), pat = at && at.patrono ? c.anno + '-' + at.patrono.giorno : '';
      const giorni = new Set(c.giorni.filter(g => g.slice(0, 4) === String(c.anno) && !naz.has(g) && g !== pat));
      // ogni chiave possibile dell'anno: per il denominatore
      for (let s = c.anno + '-01-01'; s.slice(0, 4) === String(c.anno); s = piu(s, 1)) {
        const w = dow(s); if (w === 0 || w === 6 || naz.has(s) || s === pat) continue;
        const k = chiave(s); base[k] = (base[k] || 0) + 1;
        if (giorni.has(s)) chiuse[k] = (chiuse[k] || 0) + 1;
      }
    }
    const out = {};
    for (const k of Object.keys(chiuse)) out[k] = { quota: chiuse[k] / base[k], su: base[k] };
    return out;
  }

  // Giorni di pausa calcolati per un anno, per un ateneo (oggetto di web/dati/atenei.js o null)
  function giorni(y, ateneo, dati) {
    dati = dati || {};
    const out = nazionali(y).map(x => Object.assign(x, { fonte: 'legge' }));
    if (ateneo && ateneo.patrono) {
      const d = y + '-' + ateneo.patrono.giorno;
      if (!out.some(x => x.data === d)) out.push({ data: d, nome: 'Patrono: ' + ateneo.patrono.santo, tipo: 'festa', fonte: 'patrono' });
    }
    const naz = new Set(out.map(x => x.data));
    const uff = ateneo && (dati.calendari || []).find(c => c.ateneo === ateneo.id && c.anno === y && c.completo !== false);
    if (uff) {
      for (const g of uff.giorni) if (g.slice(0, 4) === String(y) && !naz.has(g)) out.push({ data: g, nome: 'Chiusura dell\'ateneo', tipo: 'chiusura', fonte: 'ufficiale', url: uff.fonte });
    } else {
      const q = dati.quote || quote(dati.calendari, dati.atenei);
      for (const k of Object.keys(q)) {
        if (q[k].quota < 0.5) continue;
        const d = dataDa(k, y), w = dow(d);
        if (d.slice(0, 4) !== String(y) || w === 0 || w === 6 || naz.has(d)) continue;
        out.push({ data: d, nome: 'Chiusura frequente degli atenei', tipo: 'chiusura', fonte: 'media', quota: q[k].quota });
      }
    }
    return out.sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : 0);
  }

  // Tutti i giorni di pausa tra due date, con le scelte del profilo:
  // profilo.festivi = giorni miei (come prima), profilo.pausa = { studioChiusure, togli: [date] }
  function pause(profilo, da, a, dati) {
    profilo = profilo || {};
    const at = profilo.universita && (dati && dati.atenei || []).find(x => x.id === profilo.universita.id) || null;
    const pa = profilo.pausa || {}, togli = new Set(pa.togli || []);
    const out = [];
    for (let y = +da.slice(0, 4); y <= +a.slice(0, 4); y++) {
      for (const g of giorni(y, at, dati)) {
        if (g.data < da || g.data > a) continue;
        g.attivo = !togli.has(g.data) && !(g.tipo === 'chiusura' && pa.studioChiusure);
        out.push(g);
      }
    }
    for (const d of profilo.festivi || []) if (d >= da && d <= a && !out.some(x => x.data === d)) out.push({ data: d, nome: 'Giorno mio', tipo: 'mio', fonte: 'tu', attivo: true });
    return out.sort((x, y) => x.data < y.data ? -1 : x.data > y.data ? 1 : 0);
  }

  // Giorni di studio persi (feriali e sabati: la domenica è già libera)
  function persi(lista) { return lista.filter(g => g.attivo && dow(g.data) !== 0).length; }

  const api = { pasqua, nazionali, chiave, quote, giorni, pause, persi };
  root.FESTIVITA = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
