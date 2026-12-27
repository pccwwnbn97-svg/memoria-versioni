/* Sessioni di studio: tipi, durate, fasi adattate al tempo, più sessioni al giorno, più esami insieme.
   Solo calcoli, niente pagina: lo usano il planner (web/index.html), la guida e i test.

   Un giorno del piano ha un elenco di sessioni. Ogni sessione: esame, argomento (fase del piano), durata, ora facoltativa.
   Il piano conta i minuti: un giorno «pieno» del piano vale RIF minuti (la sessione completa, 2 ore e 40). Con sessioni
   più corte ne servono di più: nel tempo di studio del giorno ci stanno più sessioni, oppure servono più giorni. */
(function () {
  const RIF = 160;   // minuti di un giorno del piano di prima (sessione completa): i «giorni» del profilo valgono questo
  const TIPI = {
    breve: { n: 'Breve', dur: 25 },
    media: { n: 'Media', dur: 50 },
    lunga: { n: 'Lunga', dur: 90 },
    completa: { n: 'Completa', dur: 160 },
    pomodoro: { n: 'Pomodoro', dur: 0 },
    libera: { n: 'Libera', dur: 50 },
  };
  const ORDINE = ['breve', 'media', 'lunga', 'completa', 'pomodoro', 'libera'];
  const cinque = x => Math.max(5, Math.round(x / 5) * 5);
  const intero = (v, a, b, d) => { const x = Math.round(+v); return isFinite(x) && x >= a && x <= b ? x : d; };

  // impostazioni delle sessioni, sempre complete (st.sessioni nel planner)
  function pulisci(o) {
    const s = Object.assign({}, o || {});
    const tipoOk = t => typeof t === 'string' && (TIPI[t] || (t.startsWith('mio:') && s.personali && s.personali[t.slice(4)]));
    s.personali = {};
    for (const [k, v] of Object.entries((o && o.personali) || {}).slice(0, 20)) {
      const n = String(k).trim().slice(0, 40); if (!n || !v) continue;
      s.personali[n] = { dur: intero(v.dur, 10, 300, 60), blocchi: intero(v.blocchi, 1, 8, 2), pausa: intero(v.pausa, 0, 30, 5), richiamo: v.richiamo !== false, chiusura: v.chiusura !== false };
    }
    s.pomodoro = { blocco: intero(s.pomodoro && s.pomodoro.blocco, 10, 90, 25), pausa: intero(s.pomodoro && s.pomodoro.pausa, 1, 30, 5), n: intero(s.pomodoro && s.pomodoro.n, 1, 8, 4) };
    s.libera = intero(s.libera, 10, 300, 50);
    s.tipo = tipoOk(s.tipo) ? s.tipo : 'completa';
    s.minGiorno = intero(s.minGiorno, 20, 720, 0);   // 0: quanto la sessione scelta (una al giorno)
    for (const k of ['perEsame', 'perGiorno', 'perData']) { const x = s[k] && typeof s[k] === 'object' ? s[k] : {}; s[k] = {}; for (const [a, b] of Object.entries(x)) if (tipoOk(b)) s[k][a] = b; }
    return s;
  }
  // durata in minuti di un tipo
  function durata(tipo, cfg) {
    const c = cfg || {};
    if (typeof tipo === 'string' && tipo.startsWith('mio:')) { const p = (c.personali || {})[tipo.slice(4)]; return p ? p.dur : 60; }
    if (tipo === 'pomodoro') { const p = c.pomodoro || { blocco: 25, pausa: 5, n: 4 }; return p.n * p.blocco + (p.n - 1) * p.pausa; }
    if (tipo === 'libera') return c.libera || 50;
    return (TIPI[tipo] || TIPI.completa).dur;
  }
  const nome = (tipo, cfg) => typeof tipo === 'string' && tipo.startsWith('mio:') ? tipo.slice(4) : (TIPI[tipo] || TIPI.completa).n;
  // il tipo di una sessione: scelto per quel giorno, per l'esame, per il giorno della settimana, poi quello di tutta l'app
  function tipoDi(cfg, id, d) {
    const c = cfg || {}, dow = d ? new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).getDay() : -1;
    return (d && c.perData && c.perData[d]) || (c.perEsame && c.perEsame[id]) || (dow >= 0 && c.perGiorno && c.perGiorno[dow]) || c.tipo || 'completa';
  }

  /* Fasi della sessione. k: 0 inizio (richiamo), 1 blocco di studio, -1 pausa, 2 fine.
     tab: la scheda della guida (0 inizio, 1 primo blocco, 2 pausa, 3 secondo blocco, 4 fine).
     I passi si adattano al tempo: in 25 minuti un richiamo e un solo blocco, non la sessione lunga compressa. */
  const F = (n, min, k, tab) => ({ n, min, k, tab });
  function fasi(tipo, cfg, dur) {
    const c = cfg || {};
    if (tipo === 'libera') return [F('Studio libero', dur || durata('libera', c), 1, 1)];
    if (tipo === 'pomodoro') {
      const p = c.pomodoro || { blocco: 25, pausa: 5, n: 4 }, o = [];
      for (let i = 0; i < p.n; i++) { o.push(F('Blocco ' + (i + 1), p.blocco, 1, i === 0 ? 1 : 3)); if (i < p.n - 1) o.push(F('Pausa', p.pausa, -1, 2)); }
      return o;
    }
    if (typeof tipo === 'string' && tipo.startsWith('mio:')) {
      const p = (c.personali || {})[tipo.slice(4)];
      if (p) {
        const ini = p.richiamo ? cinque(p.dur * 0.1) : 0, fin = p.chiusura ? cinque(p.dur * 0.12) : 0, pause = (p.blocchi - 1) * p.pausa;
        const resto = Math.max(5 * p.blocchi, p.dur - ini - fin - pause), b = Math.floor(resto / p.blocchi), o = [];
        if (ini) o.push(F('Inizio', ini, 0, 0));
        for (let i = 0; i < p.blocchi; i++) { o.push(F(p.blocchi > 1 ? 'Blocco ' + (i + 1) : 'Blocco', i === p.blocchi - 1 ? resto - b * (p.blocchi - 1) : b, 1, i === 0 ? 1 : 3)); if (i < p.blocchi - 1 && p.pausa) o.push(F('Pausa', p.pausa, -1, 2)); }
        if (fin) o.push(F('Fine', fin, 2, 4));
        return o;
      }
    }
    const D = dur || durata(tipo, c);
    if (D === 160) return [F('Inizio', 15, 0, 0), F('Blocco 1', 50, 1, 1), F('Pausa', 10, -1, 2), F('Blocco 2', 50, 1, 3), F('Fine', 35, 2, 4)];
    if (D <= 30) return [F('Richiamo', 5, 0, 0), F('Blocco', D - 5, 1, 1)];
    if (D <= 60) { const a = 5, z = D >= 45 ? 10 : 5; return [F('Inizio', a, 0, 0), F('Blocco', D - a - z, 1, 1), F('Fine', z, 2, 4)]; }
    if (D <= 120) { const a = 10, z = 10, p = 5, r = D - a - z - p, b1 = Math.floor(r / 2 / 5) * 5; return [F('Inizio', a, 0, 0), F('Blocco 1', b1, 1, 1), F('Pausa', p, -1, 2), F('Blocco 2', r - b1, 1, 3), F('Fine', z, 2, 4)]; }
    const a = cinque(D * 0.09), z = cinque(D * 0.2), p = 10, r = D - a - z - p, b1 = Math.floor(r / 2 / 5) * 5;
    return [F('Inizio', a, 0, 0), F('Blocco 1', b1, 1, 1), F('Pausa', p, -1, 2), F('Blocco 2', r - b1, 1, 3), F('Fine', z, 2, 4)];
  }

  // tempo di studio del giorno: quello scelto, altrimenti una sessione del tipo scelto
  const minGiorno = (cfg, tipo) => (cfg && cfg.minGiorno) || durata(tipo || (cfg && cfg.tipo) || 'completa', cfg);
  // quante sessioni ci stanno in un giorno e quanti minuti fanno
  function alGiorno(cfg, tipo) {
    const D = durata(tipo, cfg), M = minGiorno(cfg, tipo), n = Math.max(1, Math.floor(M / D + 1e-9));
    return { n, dur: D, min: n * D };
  }
  // giorni che servono per un esame: i giorni del profilo valgono RIF minuti ciascuno
  const giorniPer = (giorniProfilo, minAlGiorno) => Math.max(1, Math.ceil(giorniProfilo * RIF / Math.max(1, minAlGiorno)));

  /* Le sessioni di un giorno. parti: [{ id, q }] (q: la quota di tempo di quell'esame, 1 se è da solo).
     Ogni esame ha le sue sessioni del suo tipo; tra due materie diverse c'è una pausa. */
  function giorno(parti, cfg, d) {
    const out = [];
    const tipoG = tipoDi(cfg, parti[0] && parti[0].id, d), M = minGiorno(cfg, tipoG);
    parti.forEach((p, j) => {
      const tipo = tipoDi(cfg, p.id, d), D = durata(tipo, cfg), m = parti.length > 1 ? M * p.q : Math.max(M, D);
      let n = Math.max(1, Math.floor(m / D + 1e-9)), dur = D;
      if (m < D) { n = 1; dur = cinque(m); }   // con due materie, una parte più corta della sessione diventa una sessione più corta
      for (let k = 0; k < n; k++) out.push({ id: p.id, tipo, dur, k: k + 1, pausaPrima: j > 0 && k === 0 ? 10 : 0 });
    });
    return out;
  }

  /* Studia insieme: proposta di divisione del tempo tra due o tre esami, in base a quanto manca all'appello,
     agli argomenti rimasti e ai CFU. Restituisce le percentuali (multipli di 5) e il perché in una frase. */
  function proposta(esami) {
    const L = esami.filter(Boolean);
    if (!L.length) return { quote: {}, perche: '' };
    // lavoro rimasto (argomenti × CFU) diviso per la radice dei giorni all'appello: chi ha l'esame prima pesa di più, senza schiacciare l'altro
    const peso = x => Math.max(1, x.argomenti || 1) * Math.max(1, x.cfu || 6) / Math.sqrt(Math.max(3, x.giorni || 30));
    const P = L.map(peso), T = P.reduce((a, b) => a + b, 0), min = Math.round(60 / L.length / 5) * 5;   // mai meno del 30% (due esami) o del 20% (tre)
    let q = P.map(p => Math.max(min, Math.round(p / T * 100 / 5) * 5));
    while (q.reduce((a, b) => a + b, 0) > 100) { const i = q.indexOf(Math.max(...q)); q[i] -= 5; }
    const tot = q.reduce((a, b) => a + b, 0); q[q.indexOf(Math.max(...q))] += 100 - tot;
    const quote = {}; L.forEach((x, i) => { quote[x.id] = q[i]; });
    const primo = L.slice().sort((a, b) => (a.giorni || 999) - (b.giorni || 999))[0], piu = L[q.indexOf(Math.max(...q))];
    const perche = L.length === 1 ? '' : (q.every(v => v === q[0]) ? 'Gli esami hanno un peso simile: tempo diviso in parti uguali.'
      : L.filter((x, i) => q[i] === Math.max(...q)).length > 1 ? `Più tempo per ${L.filter((x, i) => q[i] === Math.max(...q)).map(x => x.n).join(' e ')}: hanno più argomenti da fare e l'appello prima.`
      : `Più tempo per ${piu.n}: ${piu === primo ? 'l\'appello è il primo (tra ' + piu.giorni + ' giorni), ' : ''}${piu.argomenti} argomenti da fare${piu.cfu ? ' e ' + piu.cfu + ' CFU' : ''}.`);
    return { quote, perche };
  }

  /* Divide i giorni di studio tra gli esami del gruppo.
     giorni: date ordinate; membri: [{ id, ex (data dell'esame), q (quota 0-100), passato }]
     modo: 'stesso' (ogni giorno tutte le materie), 'alterni', 'blocchi' (blocco giorni di fila), 'manuale' (scelta: data → id).
     crescente: negli ultimi 7 giorni di studio prima del primo esame la sua parte sale almeno all'80%.
     Dopo un esame (data passata o superato) il tempo va agli altri. Risultato: { id: [date] } e per 'stesso' anche quote[data][id]. */
  function dividi(giorni, membri, modo, opz) {
    const o = opz || {}, out = {}, quote = {};
    membri.forEach(m => { out[m.id] = []; });
    const attivi = d => membri.filter(m => !m.passato && d < m.ex);
    const primo = membri.filter(m => !m.passato).slice().sort((a, b) => a.ex < b.ex ? -1 : 1)[0];
    const ultimi = primo ? giorni.filter(d => d < primo.ex).slice(-7) : [];
    const pesi = (d, A) => {
      const w = {}; A.forEach(m => { w[m.id] = Math.max(1, m.q || 1); });
      if (o.crescente && primo && A.length > 1 && A.includes(primo) && ultimi.includes(d)) {
        const altri = A.filter(m => m !== primo), resto = altri.reduce((a, m) => a + w[m.id], 0) || 1, quota = Math.max(80, w[primo.id] / (w[primo.id] + resto) * 100);
        w[primo.id] = quota; altri.forEach(m => { w[m.id] = (100 - quota) * w[m.id] / resto; });
      }
      return w;
    };
    const fatti = {}; membri.forEach(m => { fatti[m.id] = 0; });
    let blocco = null, nel = 0;
    for (const d of giorni) {
      const A = attivi(d); if (!A.length) continue;
      const w = pesi(d, A), sw = A.reduce((a, m) => a + w[m.id], 0);
      if (modo === 'stesso') { quote[d] = {}; A.forEach(m => { out[m.id].push(d); quote[d][m.id] = w[m.id] / sw; }); continue; }
      let scelto = null;
      if (modo === 'manuale' && o.manuale && o.manuale[d] && A.some(m => m.id === o.manuale[d])) scelto = A.find(m => m.id === o.manuale[d]);
      if (!scelto && modo === 'blocchi' && blocco && A.includes(blocco) && nel < (o.blocco || 3)) { scelto = blocco; nel++; }
      if (!scelto) {
        // la materia più indietro rispetto alla sua parte (a parità, quella con l'esame prima)
        scelto = A.slice().sort((a, b) => (fatti[a.id] / w[a.id]) - (fatti[b.id] / w[b.id]) || (a.ex < b.ex ? -1 : 1))[0];
        if (modo === 'blocchi') { blocco = scelto; nel = 1; }
      }
      out[scelto.id].push(d); fatti[scelto.id]++;
    }
    return { giorni: out, quote };
  }

  const api = { RIF, TIPI, ORDINE, pulisci, durata, nome, tipoDi, fasi, alGiorno, minGiorno, giorniPer, giorno, proposta, dividi };
  if (typeof window !== 'undefined') window.SESSIONI = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
