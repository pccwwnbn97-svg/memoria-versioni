/* Impegni del calendario: modulo puro (pagina e prove con require).
   Un impegno: { uid, titolo, tipo, d, fine?, ora?, rip: 'no'|'settimana'|'mese', fino?, effetto: 'nostudio'|'meno'|'niente', meno? }.
   - effetto: Non studio (il giorno non è di studio), Studio meno (minuti in meno quel giorno), Non cambia niente.
   - Ripetizione settimanale o mensile fino a una data (al massimo 2 anni). Un impegno può durare più giorni (fine).
   - .ics: esporta gli impegni; importa senza doppioni (stesso UID, oppure stesso titolo, giorno e ora). Gli impegni
     importati non cambiano il piano finché non scegli tu l'effetto. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.EVENTI = f(); })(typeof self !== 'undefined' ? self : this, function () {
  // «scadenza»: tappe e scadenze di progetti, dottorato e tesi (PLAN-6): stesso calendario di studio e impegni
  const TIPI = { lezione: 'Lezione o laboratorio', lavoro: 'Lavoro', visita: 'Visita o appuntamento', viaggio: 'Viaggio', scadenza: 'Scadenza', scrittura: 'Scrittura della tesi', altro: 'Altro' };
  const EFFETTI = {
    nostudio: ['Non studio', 'Quel giorno il piano non mette sessioni.'],
    meno: ['Studio meno', 'Quel giorno il piano toglie i minuti che indichi.'],
    niente: ['Non cambia niente', 'L\'impegno compare nel calendario, il piano resta com\'è.'],
  };
  const D = /^\d{4}-\d{2}-\d{2}$/, O = /^\d{2}:\d{2}$/;
  const pad = n => String(n).padStart(2, '0');
  const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const ds = x => x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
  const add = (s, n) => { const x = pd(s); x.setDate(x.getDate() + n); return ds(x); };
  const addM = (s, n) => { const x = pd(s), g = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + n); const ult = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(g, ult)); return ds(x); };
  const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  let seq = 0;
  const nuovoUid = () => 'ev' + Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

  function pulisci(L) {
    return (Array.isArray(L) ? L : []).filter(e => e && D.test(e.d || '') && str(e.titolo, 120)).slice(0, 1000).map(e => {
      const o = { uid: str(e.uid, 80) || nuovoUid(), titolo: str(e.titolo, 120), tipo: TIPI[e.tipo] ? e.tipo : 'altro', d: e.d, rip: ['settimana', 'mese'].includes(e.rip) ? e.rip : 'no', effetto: EFFETTI[e.effetto] ? e.effetto : 'niente' };
      if (D.test(e.fine || '') && e.fine > e.d && e.fine <= add(e.d, 60)) o.fine = e.fine;
      if (O.test(e.ora || '')) o.ora = e.ora;
      if (o.rip !== 'no') o.fino = D.test(e.fino || '') && e.fino >= e.d ? (e.fino <= add(e.d, 731) ? e.fino : add(e.d, 731)) : add(e.d, 182);
      if (o.effetto === 'meno') o.meno = Math.max(10, Math.min(600, Math.round((+e.meno || 60) / 5) * 5));
      // scadenze: fatta o no, il lavoro a cui appartengono (codice di web/lavori.js) e la categoria (congresso, relazione…)
      if (o.tipo === 'scrittura' && /^(pj|pc|ts|cn)-[a-z0-9]{4,16}$/.test(e.lav || '')) o.lav = e.lav;
      if (o.tipo === 'scadenza') { o.fatto = !!e.fatto; if (/^(pj|pc|ts|cn)-[a-z0-9]{4,16}$/.test(e.lav || '')) o.lav = e.lav; if (/^[a-z]{2,12}$/.test(e.cat || '')) o.cat = e.cat; if (/^(regola|mano|bando)$/.test(e.fonte || '')) o.fonte = e.fonte; if (+e.mod > 0) o.mod = +e.mod; }
      return o;
    });
  }
  // inizi delle ripetizioni (al massimo 800)
  function inizi(e) {
    if (e.rip === 'no') return [e.d];
    const out = []; for (let i = 0, d = e.d; d <= e.fino && i < 800; i++) { out.push(d); d = e.rip === 'settimana' ? add(e.d, 7 * (i + 1)) : addM(e.d, i + 1); }
    return out;
  }
  const durata = e => e.fine ? Math.round((pd(e.fine) - pd(e.d)) / 864e5) : 0;
  // giorni in cui cade l'impegno, tra da e a (compresi)
  function giorni(e, da, a) {
    const n = durata(e), out = [];
    for (const s of inizi(e)) { if (s > a) break; for (let k = 0; k <= n; k++) { const d = k ? add(s, k) : s; if (d >= da && d <= a) out.push(d); } }
    return out;
  }
  const delGiorno = (L, d) => (L || []).filter(e => giorni(e, d, d).length);
  const blocca = (L, d) => delGiorno(L, d).some(e => e.effetto === 'nostudio');
  const meno = (L, d) => delGiorno(L, d).filter(e => e.effetto === 'meno').reduce((a, e) => a + (e.meno || 0), 0);
  // tutte le occorrenze tra da e a, in ordine
  const agenda = (L, da, a) => (L || []).flatMap(e => giorni(e, da, a).map(d => ({ d, e }))).sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : (x.e.ora || '') < (y.e.ora || '') ? -1 : 1);

  /* ---------- .ics ---------- */
  const esc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const icsD = d => d.replace(/-/g, '');
  function ics(L) {
    const r = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Memoria//Impegni//IT', 'CALSCALE:GREGORIAN'];
    for (const e of L || []) {
      r.push('BEGIN:VEVENT', 'UID:' + e.uid + '@memoria', 'SUMMARY:' + esc(e.titolo));
      if (e.ora) r.push('DTSTART:' + icsD(e.d) + 'T' + e.ora.replace(':', '') + '00', 'DURATION:PT1H');
      else r.push('DTSTART;VALUE=DATE:' + icsD(e.d), 'DTEND;VALUE=DATE:' + icsD(add(e.fine || e.d, 1)));
      if (e.rip !== 'no') r.push('RRULE:FREQ=' + (e.rip === 'settimana' ? 'WEEKLY' : 'MONTHLY') + ';UNTIL=' + icsD(e.fino));
      r.push('CATEGORIES:' + esc(TIPI[e.tipo]), 'X-MEMORIA-EFFETTO:' + e.effetto + (e.meno ? ';' + e.meno : ''), 'END:VEVENT');
    }
    r.push('END:VCALENDAR');
    return r.join('\r\n') + '\r\n';
  }
  const unesc = s => s.replace(/\\n/gi, '\n').replace(/\\([;,\\])/g, '$1');
  function leggiIcs(testo, esistenti) {
    const righe = String(testo || '').replace(/\r?\n[ \t]/g, '').split(/\r?\n/), out = [], doppi = [];
    const chiave = e => e.titolo.toLowerCase() + '|' + e.d + '|' + (e.ora || '');
    const uids = new Set((esistenti || []).map(e => e.uid)), chiavi = new Set((esistenti || []).map(chiave));
    let cur = null;
    for (const r of righe) {
      if (r === 'BEGIN:VEVENT') { cur = {}; continue; }
      if (r === 'END:VEVENT') {
        if (cur && cur.d && cur.titolo) {
          const e = pulisci([cur])[0];
          if (e && (uids.has(e.uid) || chiavi.has(chiave(e)))) doppi.push(e); else if (e) { out.push(e); uids.add(e.uid); chiavi.add(chiave(e)); }
        }
        cur = null; continue;
      }
      if (!cur) continue;
      const i = r.indexOf(':'); if (i < 0) continue;
      const k = r.slice(0, i).split(';')[0].toUpperCase(), v = r.slice(i + 1);
      if (k === 'SUMMARY') cur.titolo = unesc(v);
      else if (k === 'UID') cur.uid = v.replace(/@memoria$/, '');
      else if (k === 'DTSTART') { const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/.exec(v); if (m) { cur.d = m[1] + '-' + m[2] + '-' + m[3]; if (m[4]) cur.ora = m[4] + ':' + m[5]; } }
      else if (k === 'DTEND') { const m = /^(\d{4})(\d{2})(\d{2})$/.exec(v); if (m) cur.fineEsclusa = m[1] + '-' + m[2] + '-' + m[3]; }
      else if (k === 'RRULE') { const f = /FREQ=(WEEKLY|MONTHLY)/.exec(v), u = /UNTIL=(\d{4})(\d{2})(\d{2})/.exec(v); if (f) cur.rip = f[1] === 'WEEKLY' ? 'settimana' : 'mese'; if (u) cur.fino = u[1] + '-' + u[2] + '-' + u[3]; }
      else if (k === 'X-MEMORIA-EFFETTO') { const [ef, mn] = v.split(';'); cur.effetto = ef; if (mn) cur.meno = +mn; }
      if (cur.fineEsclusa && cur.d) { const f = add(cur.fineEsclusa, -1); if (f > cur.d) cur.fine = f; delete cur.fineEsclusa; }
    }
    return { nuovi: out, doppi };
  }
  return { TIPI, EFFETTI, pulisci, giorni, delGiorno, blocca, meno, agenda, ics, leggiIcs, nuovoUid };
});
