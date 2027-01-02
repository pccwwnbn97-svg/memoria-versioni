/* La guardia dei testi privati: l'ultimo controllo prima che qualcosa parta verso l'IA, da qualunque strada (chat, foglio, tesi, tutor, istruzioni).
   Lettere, risposte, compagni, note dell'isola e ricevute non partono mai, neanche copiati a mano: la richiesta si ferma e l'app dice perché.
   La chiama web/ns-shim.js per ogni richiesta. Le frasi molto corte non contano, perché si trovano ovunque. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.GUARDIA = f(root); })(typeof self !== 'undefined' ? self : this, function (root) {
  const piana = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const SALTA = new Set(['id', 'mod', 'tipo', 'lav', 'd', 'ref', 'quando', 'scritta', 'foto', 'audio', 'img', 'coppia', 'esame', 'ex', 'data', 'nome', 'n']);
  function raccogli(v, o, k) { if (typeof v === 'string') { if (!SALTA.has(k) && !/^data:|^\d{4}-\d\d-\d\d/.test(v)) for (const r of v.split(/\n+|(?<=[.!?])\s+/)) { const p = piana(r); if (p.length >= 24) o.add(p); } const t = piana(v); if (t.length >= 24 && t.length < 5000 && !SALTA.has(k)) o.add(t); } else if (Array.isArray(v)) v.forEach(x => raccogli(x, o, k)); else if (v && typeof v === 'object') for (const [q, x] of Object.entries(v)) raccogli(x, o, q); return o; }
  // le ricevute sono corte (un numero di pratica): contano già da sei segni se hanno una cifra
  function ricevute(L, o) { for (const r of L || []) for (const t of [r && r.testo, r && r.file && String(r.file).split(/[\\/]/).pop()]) { const p = piana(t || ''); if (p.length >= 24 || (p.length >= 6 && /\d{4}/.test(p))) o.add(p); } return o; }
  function frasi() { const o = new Set(), P = root && root.PRIVATO, C = root && root.CONC_PRIVATI; try { if (P && P.dati) { const d = P.dati() || {}; for (const r of P.RACCOLTE || []) raccogli(d[r], o, ''); } } catch (e) { /* archivio chiuso: non c'è testo da confrontare */ } try { if (C && C.dati) ricevute((C.dati() || {}).ricevute, o); } catch (e) { /* idem */ } return o; }
  const trova = (testo, F) => { const t = ' ' + piana(testo) + ' '; for (const f of F) if (t.includes(' ' + f + ' ')) return true; return false; };
  const privato = testo => { const F = frasi(); return F.size ? trova(testo, F) : false; };
  const PERCHE = 'Qui c\'è un testo privato: lettere, Rifugio, compagni e ricevute non vanno mai all\'IA. Non è partito niente.';
  // i messaggi di una richiesta, in qualunque forma
  const testoDi = v => (typeof v === 'string' ? v : Array.isArray(v) ? v.map(testoDi).join('\n') : v && typeof v === 'object' ? (v.type === 'image' ? '' : Object.values(v).map(testoDi).join('\n')) : '');
  return { piana, raccogli, ricevute, trova, privato, testoDi, PERCHE };
});
