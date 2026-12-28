/* PhD (PLAN-6, punto 6): dalla pagina unica «Dottorato» (archivio lab/dottorato) ai progetti. Modulo puro (prove con require).
   migra(vecchio, st, ora, caso) sposta tutto senza perdere nulla e si può ripetere:
     - dati del dottorato (inizio, durata, corso)            → st.phd
     - tappe e scadenze                                         → st.eventi, tipo «scadenza», nello stesso calendario di studio e impegni
     - pubblicazioni e diario                                   → nel primo progetto (st.lavori), con il titolo già scritto
     - formazione (ore)                                         → registro delle ore del tirocinio (lab/tirocinio), attività «formazione-phd»
     - quello che non si riconosce                              → «Da sistemare» nel progetto, mai perso
   I codici sono ricavati da quelli di prima (phd-tappe-t00…), così ripetere il passaggio non crea doppioni.
   L'archivio lab/dottorato non si cancella: riceve solo la data del passaggio (migrato). */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./lavori')); else root.PHD = f(root.LAVORI); })(typeof self !== 'undefined' ? self : this, function (LV) {
  const pad = n => String(n).padStart(2, '0');
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const pd = s => new Date(s + 'T12:00');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const addM = (s, m) => { const d = pd(s); d.setMonth(d.getMonth() + m); return ymd(d); };
  const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  const ogg = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  // stati delle pubblicazioni: quelli di prima più «Respinto», da cui si riparte con un'altra rivista
  const STATI = [['idea', 'Idea'], ['bozza', 'Bozza'], ['inviato', 'Inviato'], ['revisione', 'In revisione'], ['accettato', 'Accettato'], ['respinto', 'Respinto']];
  const CAT = { cong: 'Congresso o abstract', amm: 'Relazione o adempimento', corso: 'Corso o seminario', pub: 'Pubblicazione', did: 'Didattica', est: 'Estero', ric: 'Ricerca', tesi: 'Tesi', altro: 'Altro' };
  const FORM = 'formazione-phd';

  // tappe tipiche, in mesi dall'inizio: date indicative, ogni scuola ha il suo regolamento (le stesse della pagina di prima)
  function tappe(inizio, anni) {
    if (!D.test(inizio || '')) return [];
    anni = [3, 4].includes(+anni) ? +anni : 3;
    const T = [
      [0, 'Inizio del dottorato e iscrizione', 'amm'], [2, 'Piano formativo e progetto di ricerca concordati con il supervisore', 'amm'],
      [4, 'Revisione della letteratura: lo stato dell\'arte del progetto', 'ric'], [11, 'Relazione di fine anno e passaggio al 2° anno', 'amm'],
      [14, 'Primo contributo a un congresso (abstract o poster)', 'cong'], [18, 'Periodo all\'estero (almeno 3 mesi; per il Doctor Europaeus)', 'est'],
      [20, 'Primo articolo inviato a una rivista', 'pub'], [23, 'Relazione di fine anno e passaggio al 3° anno', 'amm']];
    const last = anni * 12;
    if (anni === 4) T.push([26, 'Secondo congresso: presentazione orale', 'cong'], [35, 'Relazione di fine anno e passaggio al 4° anno', 'amm']);
    T.push([last - 10, 'Indice della tesi approvato dal supervisore', 'tesi'], [last - 6, 'Stesura dei capitoli della tesi', 'tesi'],
      [last - 3, 'Consegna della tesi ai valutatori esterni', 'tesi'], [last - 1, 'Giudizio dei valutatori: ammissione alla difesa o revisione (fino a 6 mesi)', 'tesi'],
      [last + 2, 'Esame finale: discussione della tesi', 'tesi']);
    return T.map(([m, t, cat], i) => ({ k: 't' + pad(i), t, d: addM(inizio, m), cat }));
  }
  const evento = (uid, t, d, cat, fatto, lav, mod) => ({ uid, titolo: str(t, 120), tipo: 'scadenza', d, rip: 'no', effetto: 'niente', fatto: !!fatto, cat: CAT[cat] ? cat : 'altro', lav, mod: mod || Date.now() });

  // scadenze del dottorato nel calendario: dalle date (nuove o cambiate); quelle già spuntate restano spuntate
  function creaTappe(st, inizio, anni, lav) {
    st.eventi = Array.isArray(st.eventi) ? st.eventi : [];
    const prima = new Map(st.eventi.filter(e => /^phd-tappe-/.test(e.uid)).map(e => [e.uid, e]));
    st.eventi = st.eventi.filter(e => !/^phd-tappe-/.test(e.uid));
    for (const x of tappe(inizio, anni)) { const uid = 'phd-tappe-' + x.k, p = prima.get(uid); st.eventi.push(evento(uid, x.t, x.d, x.cat, p && p.titolo === x.t ? p.fatto : false, lav)); }
    return st.eventi.filter(e => /^phd-tappe-/.test(e.uid)).length;
  }

  // il passaggio: vecchio = lab/dottorato ({ prof, tappe, eventi, pub, form, diario }), st = piano, tir = lab/tirocinio
  function migra(vecchio, st, tir, ora, caso) {
    const V = ogg(vecchio), conti = { scadenze: 0, pubblicazioni: 0, diario: 0, formazione: 0, daSistemare: 0, nuovo: false };
    const t = ora || Date.now();
    st.lavori = ogg(st.lavori); st.eventi = Array.isArray(st.eventi) ? st.eventi : [];
    const P = ogg(V.prof);
    st.phd = Object.assign({}, ogg(st.phd));
    if (D.test(P.inizio || '') && !st.phd.inizio) st.phd.inizio = P.inizio;
    if ([3, 4].includes(+P.anni) && !st.phd.anni) st.phd.anni = +P.anni;
    if (str(P.scuola, 120) && !st.phd.scuola) st.phd.scuola = str(P.scuola, 120);
    // il primo progetto: lo stesso a ogni passaggio (il codice resta in st.phd.progetto)
    let id = st.phd.progetto;
    if (!id || !st.lavori[id] || st.lavori[id].del) {
      id = LV.crea(st.lavori, 'progetto', { n: str(P.progetto, 120) || 'Il mio progetto di dottorato', stato: 'attivo' }, t, caso);
      st.phd.progetto = id; conti.nuovo = true;
    }
    const prog = st.lavori[id], dati = Object.assign({ pubblicazioni: {}, diario: {}, daSistemare: {} }, prog.dati || {});
    for (const k of ['pubblicazioni', 'diario', 'daSistemare']) dati[k] = ogg(dati[k]);
    const sistema = (k, v, perche) => { if (!dati.daSistemare[k]) { dati.daSistemare[k] = { perche, dati: JSON.parse(JSON.stringify(v == null ? null : v)) }; conti.daSistemare++; } };
    // tappe e scadenze proprie → calendario
    const uids = new Set(st.eventi.map(e => e.uid));
    for (const [src, L] of [['tappe', V.tappe], ['eventi', V.eventi]]) for (const [k, x] of Object.entries(ogg(L))) {
      const uid = 'phd-' + src + '-' + str(k, 40);
      if (!x || !str(x.t, 120) || !D.test(x.data || '')) { sistema(uid, x, 'scadenza senza titolo o senza data'); continue; }
      if (uids.has(uid)) continue;
      st.eventi.push(evento(uid, x.t, x.data, x.tipo, x.fatto, id, t)); uids.add(uid); conti.scadenze++;
    }
    // pubblicazioni → nel progetto
    for (const [k, p] of Object.entries(ogg(V.pub))) {
      if (!p || !str(p.t, 300)) { sistema('pub-' + k, p, 'pubblicazione senza titolo'); continue; }
      if (dati.pubblicazioni[k]) continue;
      dati.pubblicazioni[k] = { t: str(p.t, 300), rivista: str(p.rivista, 200), stato: STATI.some(s => s[0] === p.stato) ? p.stato : 'idea', at: D.test(p.at || '') ? p.at : '', storia: [], revisori: {} };
      if (!STATI.some(s => s[0] === p.stato)) sistema('pub-stato-' + k, p, 'stato non riconosciuto: messo in «Idea»');
      conti.pubblicazioni++;
    }
    // diario → nel progetto
    for (const [k, x] of Object.entries(ogg(V.diario))) {
      if (!x || !str(x.testo, 4000)) { sistema('diario-' + k, x, 'nota del diario vuota'); continue; }
      if (dati.diario[k]) continue;
      dati.diario[k] = { d: D.test(x.data || '') ? x.data : '', testo: str(x.testo, 4000) };
      if (!D.test(x.data || '')) sistema('diario-data-' + k, x, 'nota senza data');
      conti.diario++;
    }
    // formazione → registro delle ore (lab/tirocinio), attività «formazione-phd»
    if (tir) {
      tir.a = ogg(tir.a); tir.extra = Array.isArray(tir.extra) ? tir.extra : [];
      const F = ogg(V.form), items = ogg(F.items);
      if (Object.keys(items).length || F.obiettivo) {
        if (!tir.extra.some(a => a && a.id === FORM)) tir.extra.push({ id: FORM, n: 'Formazione del dottorato', cfu: 0, anno: 0 });
        const r = tir.a[FORM] = Object.assign({ ore: [], hpc: 25, fatto: false }, ogg(tir.a[FORM]));
        r.obiettivo = +F.obiettivo > 0 ? +F.obiettivo : (r.obiettivo || 60);
        const fatti = new Set(r.ore.map(o => o.k).filter(Boolean));
        for (const [k, x] of Object.entries(items)) {
          if (!x || !(+x.ore > 0)) { sistema('form-' + k, x, 'corso senza ore'); continue; }
          if (fatti.has('phd-' + k)) continue;
          // il registro vuole una data: senza, si usa il giorno del passaggio e lo si segna «da sistemare»
          if (!D.test(x.data || '')) sistema('form-data-' + k, x, 'corso senza data: segnato al giorno del passaggio');
          r.ore.push({ k: 'phd-' + k, d: D.test(x.data || '') ? x.data : ymd(new Date(t)), h: Math.min(200, +x.ore), nota: str(x.t, 200) }); conti.formazione++;
        }
      }
    }
    // tutto il resto che c'era nell'archivio: da sistemare, mai perso
    for (const k of Object.keys(V)) if (!['init', 'prof', 'tappe', 'eventi', 'pub', 'form', 'diario', 'migrato'].includes(k)) sistema('altro-' + k, V[k], 'dato non riconosciuto');
    LV.cambia(st.lavori, id, { dati }, t);
    st.phd.migrato = st.phd.migrato || t;
    return { progetto: id, conti };
  }
  // elenco di tutte le pubblicazioni (Profilo): da ogni progetto, con il nome del progetto
  function pubblicazioni(lavori) {
    const out = [];
    for (const v of LV.vivi(lavori, 'progetto')) for (const [k, p] of Object.entries(ogg(ogg(v.dati).pubblicazioni))) out.push(Object.assign({ k, progetto: v.id, nomeProgetto: v.n }, p));
    return out.sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  }
  // relazione annuale senza IA: un documento ordinato con i dati veri dell'anno (dal giorno «da» al giorno «a»)
  function relazione(st, tir, da, a) {
    const L = LV.vivi(st.lavori, 'progetto'), sez = [];
    const fatte = (st.eventi || []).filter(e => e.tipo === 'scadenza' && e.fatto && e.d >= da && e.d <= a).sort((x, y) => x.d.localeCompare(y.d));
    sez.push(['Attività di ricerca svolta', L.length ? L.map(v => `${v.n}${v.stato ? ' (' + v.stato + ')' : ''}`).join('\n') : '[da completare]']);
    sez.push(['Tappe concluse', fatte.length ? fatte.map(e => `${e.d}: ${e.titolo}`).join('\n') : '[da completare]']);
    const pub = pubblicazioni(st.lavori);
    sez.push(['Prodotti della ricerca', pub.length ? pub.map(p => `${p.t}${p.rivista ? ' (' + p.rivista + ')' : ''}: ${(STATI.find(s => s[0] === p.stato) || [, p.stato])[1]}`).join('\n') : '[da completare]']);
    const r = tir && ogg(tir.a)[FORM], ore = r ? r.ore.filter(o => !o.d || (o.d >= da && o.d <= a)) : [];
    sez.push(['Formazione', ore.length ? ore.map(o => `${o.d || 'senza data'}: ${o.nota || 'corso'} (${o.h} ore)`).join('\n') + `\nTotale: ${ore.reduce((n, o) => n + (+o.h || 0), 0)} ore` : '[da completare]']);
    const dia = [];
    for (const v of L) for (const x of Object.values(ogg(ogg(v.dati).diario))) if (x.d && x.d >= da && x.d <= a) dia.push(`${x.d} · ${v.n}: ${x.testo}`);
    sez.push(['Dal diario di ricerca', dia.length ? dia.sort().join('\n') : '[da completare]']);
    sez.push(['Piano per il prossimo anno', '[da completare]']);
    return sez.map(([t, x]) => ({ titolo: t, testo: x }));
  }
  return { STATI, CAT, FORM, tappe, creaTappe, migra, pubblicazioni, relazione };
});
