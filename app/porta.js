/* «Porta sul telefono»: il piano in un file, e l'unione di due piani senza perdere niente.
   - esporta(st, profilo) → { tipo: 'memoria-piano', v: 1, creato, piano, profilo }: il profilo (corso, esami, sessioni) serve al telefono,
     che non ha le Impostazioni; le cartelle del computer restano fuori. leggiProfilo(testo) lo restituisce (o null).
   - unisci(qui, la) → { piano, conti }: tutto quello che c'è da una parte sola entra; quando c'è da tutte e due:
     sessioni, tentativi e schede: vince il più recente (ts); note dello stesso giorno diverse: si tengono tutte e due;
     impegni per uid; punti deboli: «fatto» vince; scelte e impostazioni: restano quelle di questo dispositivo.
   Modulo puro: si prova con require. Nessun dato lascia il computer se non scarichi tu il file. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.PORTA = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const TIPO = 'memoria-piano';
  const copia = x => JSON.parse(JSON.stringify(x == null ? null : x));
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : {};
  function senzaCartelle(p) { const o = copia(ogg(p)); delete o.cartelle; return o; }
  function esporta(st, profilo) { const o = { tipo: TIPO, v: 1, creato: new Date().toISOString(), piano: copia(st) }; if (profilo && Object.keys(ogg(profilo)).length) o.profilo = senzaCartelle(profilo); return o; }
  function leggiProfilo(testo) { let o; try { o = JSON.parse(testo); } catch (e) { return null; } return o && o.tipo === TIPO && o.profilo && typeof o.profilo === 'object' && !Array.isArray(o.profilo) ? senzaCartelle(o.profilo) : null; }
  function leggi(testo) {
    let o; try { o = JSON.parse(testo); } catch (e) { throw new Error('Il file non è un piano di Memoria.'); }
    if (!o || o.tipo !== TIPO || !o.piano || typeof o.piano !== 'object') throw new Error('Il file non è un piano di Memoria.');
    return o.piano;
  }
  function unisci(qui, la) {
    const a = copia(qui) || {}, b = ogg(la), c = { nuovi: 0, aggiornati: 0, tenutiEntrambi: 0 };
    const mappa = (k, scegli) => {
      const A = a[k] = ogg(a[k]);
      for (const [id, v] of Object.entries(ogg(b[k]))) {
        if (!(id in A)) { A[id] = copia(v); c.nuovi++; continue; }
        const r = scegli ? scegli(A[id], v) : A[id];
        if (JSON.stringify(r) !== JSON.stringify(A[id])) { A[id] = copia(r); c.aggiornati++; }
      }
    };
    // sessioni: giorno → sessione; vince la più recente
    a.sedute = ogg(a.sedute);
    for (const [d, L] of Object.entries(ogg(b.sedute))) {
      const A = a.sedute[d] = ogg(a.sedute[d]);
      for (const [sid, r] of Object.entries(ogg(L))) {
        if (!(sid in A)) { A[sid] = copia(r); c.nuovi++; }
        else if ((+r.ts || 0) > (+A[sid].ts || 0)) { A[sid] = copia(r); c.aggiornati++; }
      }
    }
    const rank = { skip: 1, half: 2, ok: 3 };
    mappa('days', (x, y) => (rank[y] || 0) > (rank[x] || 0) ? y : x);
    // note dello stesso giorno: se diverse, si tengono tutte e due
    mappa('notes', (x, y) => { if (x === y || !y) return x; if (!x) return y; if (String(x).includes(y)) return x; c.tenutiEntrambi++; return x + '\n— dal telefono —\n' + y; });
    // flashcard: vince quella ripassata più di recente (stesso esito su computer e telefono)
    mappa('cards', (x, y) => String((y && y.last) || '') > String((x && x.last) || '') ? y : x); mappa('free');
    // immagini delle flashcard coperte: vince la versione modificata più di recente
    mappa('occImg', (x, y) => (+(y && y.ts) || 0) > (+(x && x.ts) || 0) ? y : x);
    // prove d'esame: per esame, prove per codice e simulazioni senza doppioni
    { const A = a.proveEsame = ogg(a.proveEsame); for (const [k, v] of Object.entries(ogg(b.proveEsame))) { const x = A[k] = { prove: Array.isArray(ogg(A[k]).prove) ? A[k].prove : [], sim: Array.isArray(ogg(A[k]).sim) ? A[k].sim : [] }; const ids = new Set(x.prove.map(p => p && p.id)); for (const p of Array.isArray(v && v.prove) ? v.prove : []) if (p && !ids.has(p.id)) { x.prove.push(copia(p)); ids.add(p.id); c.nuovi++; } const sk = s => [s.d, s.modo, s.da, s.tot, s.max].join('|'), vs = new Set(x.sim.map(sk)); for (const s of Array.isArray(v && v.sim) ? v.sim : []) if (s && !vs.has(sk(s))) { x.sim.push(copia(s)); vs.add(sk(s)); c.nuovi++; } } }
    // registro dei ripassi: si sommano, senza doppioni
    if (Array.isArray(b.ripLog)) { const v = new Set((Array.isArray(a.ripLog) ? a.ripLog : []).map(x => x.k + x.d + x.g)); a.ripLog = (Array.isArray(a.ripLog) ? a.ripLog : []).concat(b.ripLog.filter(x => x && !v.has(x.k + x.d + x.g) && (v.add(x.k + x.d + x.g), true))).sort((x, y) => String(x.d).localeCompare(String(y.d))); } mappa('rifiuti'); mappa('avvisi'); mappa('alias'); mappa('giorni'); mappa('argFatti'); mappa('exams');
    // errori: vince la voce ripassata più di recente; le risposte giuste si uniscono; chiuso vince (e resta nello storico)
    mappa('weak', (x, y) => {
      if (!y) return x; if (!x) return y;
      const z = Object.assign({}, (y.last || '') > (x.last || '') ? y : x);
      const g = [...new Set([...(x.giuste || []), ...(y.giuste || [])])].sort(); if (g.length) z.giuste = g;
      if ((y.done || y.stato === 'chiuso') && !(x.done || x.stato === 'chiuso')) Object.assign(z, { done: true, stato: 'chiuso', chiuso: y.chiuso || x.chiuso || '' });
      return z;
    });
    mappa('padronanza', (x, y) => (y && (y.at || '') > ((x && x.at) || '')) ? y : x);
    if (Array.isArray(b.prove)) { const visti = new Set((a.prove || []).map(p => JSON.stringify(p))); a.prove = (a.prove || []).slice(); for (const p of b.prove) if (!visti.has(JSON.stringify(p))) { a.prove.push(p); c.nuovi++; } }
    mappa('schede', (x, y) => (+ogg(y).ts || 0) > (+ogg(x).ts || 0) ? y : x);
    // tentativi d'esame: per esame e data, vince il più recente
    const T = new Map((Array.isArray(a.tentativi) ? a.tentativi : []).map(t => [t.id + '|' + t.d, t]));
    for (const t of Array.isArray(b.tentativi) ? b.tentativi : []) {
      const k = t.id + '|' + t.d, x = T.get(k);
      if (!x) { T.set(k, copia(t)); c.nuovi++; } else if ((+t.ts || 0) > (+x.ts || 0)) { T.set(k, copia(t)); c.aggiornati++; }
    }
    a.tentativi = [...T.values()];
    // impegni: per uid
    const U = new Set((Array.isArray(a.eventi) ? a.eventi : []).map(e => e.uid));
    a.eventi = Array.isArray(a.eventi) ? a.eventi : [];
    for (const e of Array.isArray(b.eventi) ? b.eventi : []) if (e && !U.has(e.uid)) { a.eventi.push(copia(e)); U.add(e.uid); c.nuovi++; }
    if ((!Array.isArray(a.metodo) || !a.metodo.length) && Array.isArray(b.metodo) && b.metodo.length) { a.metodo = copia(b.metodo); c.nuovi++; }
    // lettura attiva: note per codice (vince la più recente), pagine viste unite, tempo il più lungo; dubbi: «chiuso» vince
    const LA = a.lettura = ogg(a.lettura), LB = ogg(b.lettura);
    LA.note = ogg(LA.note); LA.file = ogg(LA.file);
    for (const [id, n] of Object.entries(ogg(LB.note))) {
      if (!(id in LA.note)) { LA.note[id] = copia(n); c.nuovi++; } else if ((+ogg(n).ts || 0) > (+ogg(LA.note[id]).ts || 0)) { LA.note[id] = copia(n); c.aggiornati++; }
    }
    for (const [p, f] of Object.entries(ogg(LB.file))) {
      const x = LA.file[p]; if (!x) { LA.file[p] = copia(f); c.nuovi++; continue; }
      const pg = [...new Set([...(x.pagine || []), ...(ogg(f).pagine || [])])].sort((m, n) => m - n);
      if (pg.length !== (x.pagine || []).length || (+f.ms || 0) > (+x.ms || 0)) { LA.file[p] = Object.assign({}, x, { pagine: pg, ms: Math.max(+x.ms || 0, +f.ms || 0), tot: Math.max(+x.tot || 0, +f.tot || 0) }); c.aggiornati++; }
    }
    if (!LA.domande && LB.domande) LA.domande = copia(LB.domande);
    mappa('dubbi', (x, y) => (y && y.chiuso && !(x && x.chiuso)) ? Object.assign({}, x, { chiuso: y.chiuso }) : x);
    return { piano: a, conti: c };
  }
  return { esporta, leggi, leggiProfilo, unisci, TIPO };
});
