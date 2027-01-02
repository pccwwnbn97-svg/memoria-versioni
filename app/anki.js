/* Anki, formato testo (File › Esporta › «Note in testo semplice» e File › Importa): fronte, retro, etichette.
   Solo logica (test/anki.test.js). Il mazzo completo .apkg è in web/apkg.js.
   Un file importato è testo da mostrare, mai codice: HTML e script si tolgono, le entità si traducono. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./matematicafuori'));
  else root.ANKI = factory(root.MATEFUORI);
})(typeof self !== 'undefined' ? self : this, function (MF) {
  const SEP = { tab: '\t', comma: ',', semicolon: ';', pipe: '|', space: ' ', colon: ':' };
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };

  // da HTML a testo: script e stili spariscono con il loro contenuto; <br>, </div>, </p>, </li> vanno a capo
  function testo(v) {
    let s = String(v == null ? '' : v);
    s = s.replace(/<(script|style|iframe|object|embed|template)\b[\s\S]*?<\/\1\s*>/gi, '').replace(/<(script|style|iframe|object|embed)\b[^>]*>/gi, '');
    s = s.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|li|tr|h[1-6])\s*>/gi, '\n').replace(/<li\b[^>]*>/gi, '• ');
    s = s.replace(/<img\b[^>]*>/gi, '[immagine]').replace(/<[^>]*>/g, '').replace(/\[sound:[^\]]*\]/g, '');
    s = s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
      if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 && n !== 60 && n !== 62 ? String.fromCodePoint(n) : n === 60 ? '<' : n === 62 ? '>' : ''; }
      return ENT[e.toLowerCase()] != null ? ENT[e.toLowerCase()] : m;
    });
    return s.replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().normalize('NFC');
  }

  // le formule di Anki, \(…\) e \[…\], diventano quelle di Memoria, e al contrario quando si esporta (web/matematicafuori.js)
  const conFormule = t => (MF ? MF.daAnki(t) : t), fuori = t => (MF ? MF.versoAnki(t) : t);

  // una riga CSV con virgolette (i campi fra "..." possono contenere separatori e a capo)
  function campi(t, sep) {
    const righe = []; let r = [], f = '', q = false, i = 0;
    while (i < t.length) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i += 2; continue; } q = false; i++; continue; } f += c; i++; continue; }
      if (c === '"' && f === '') { q = true; i++; continue; }
      if (c === sep) { r.push(f); f = ''; i++; continue; }
      if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; r.push(f); righe.push(r); r = []; f = ''; i++; continue; }
      f += c; i++;
    }
    if (f !== '' || r.length) { r.push(f); righe.push(r); }
    return righe;
  }

  function leggi(txt) {
    let t = String(txt || '').replace(/^\uFEFF/, '');
    const intest = {}, corpo = [];
    for (const riga of t.split(/\r?\n/)) { const m = /^#([a-z ]+):(.*)$/i.exec(riga); if (m && !corpo.length) intest[m[1].trim().toLowerCase()] = m[2].trim(); else corpo.push(riga); }
    t = corpo.join('\n');
    let sep = SEP[(intest.separator || '').toLowerCase()] || (intest.separator && intest.separator.length === 1 ? intest.separator : null);
    if (!sep) sep = /\t/.test(t) ? '\t' : /;/.test(t) ? ';' : ',';
    const col = k => { const v = parseInt(intest[k + ' column'], 10); return v > 0 ? v - 1 : -1; };
    const speciali = new Set(['guid', 'notetype', 'deck', 'tags'].map(col).filter(x => x >= 0));
    const tagCol = col('tags');
    const carte = []; let scartate = 0;
    for (const r of campi(t, sep)) {
      if (!r.length || (r.length === 1 && !r[0].trim())) continue;
      const dati = r.filter((_, i) => !speciali.has(i));
      const q = conFormule(testo(dati[0])), a = conFormule(testo(dati[1]));
      if (!q || !a) { scartate++; continue; }
      const tag = tagCol >= 0 && r[tagCol] ? testo(r[tagCol]).split(/\s+/).filter(Boolean).slice(0, 10) : [];
      carte.push({ q: q.slice(0, 1000), a: a.slice(0, 3000), tag });
    }
    return { carte, scartate };
  }

  const norma = s => String(s || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
  // doppioni: nel file stesso e con le carte che ci sono già (stessa domanda)
  function doppioni(carte, esistenti) {
    const visti = new Set((esistenti || []).map(c => norma(c && c.q)));
    return carte.map(c => { const k = norma(c.q), d = visti.has(k); visti.add(k); return Object.assign({}, c, { doppione: d }); });
  }

  // esportazione: HTML attivo (gli a capo diventano <br>), etichette nella terza colonna
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
  const tagOk = s => String(s || '').normalize('NFC').replace(/[\s"]+/g, '_').replace(/[^\p{L}\p{N}_:\-]/gu, '').slice(0, 60);
  function esporta(carte) {
    const righe = ['#separator:tab', '#html:true', '#tags column:3'];
    for (const c of carte || []) { if (!c || !c.q || !c.a) continue; righe.push([esc(fuori(c.q)), esc(fuori(c.a)), (c.tag || []).map(tagOk).filter(Boolean).join(' ')].join('\t')); }
    return righe.join('\n') + '\n';
  }

  return { testo, conFormule, fuori, campi, leggi, doppioni, esporta, norma };
});
