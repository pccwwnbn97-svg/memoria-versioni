/* Comincia da un file (docs/STRUTTURA.md, «La configurazione»): dal file alla prima flashcard, senza IA e senza rete.
   Sta dentro la finestra della configurazione (web/onboarding.js), che tiene i pulsanti, la bozza e il salvataggio.
   Il file resta dov'è: se ne leggono i byte, si mostra una pagina e non si copia niente. I testi del file sono solo testo da mostrare.
   F = quello che si riprende se si chiude a metà: { p, nome, file, pag, n, testo, scan, carta, ricordo, dom, ris, k, fatte }.
   p: nome → leggi → ricordi → confronta → fatto. Le parti senza pagina (nomeEsame, inPagine, primaPagina) si provano da sole. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(null); else root.PRIMOFILE = factory(root);
})(typeof self !== 'undefined' ? self : this, function (W) {
  const MAX = 100e6, PASSI = ['nome', 'leggi', 'ricordi', 'confronta', 'fatto'], LEGGO = ['pdf', 'pptx', 'docx', 'txt', 'md'], FOTO = ['png', 'jpg', 'jpeg', 'webp', 'gif'];
  const est = n => (/\.([a-z0-9]+)$/i.exec(String(n || '')) || ['', ''])[1].toLowerCase();
  /* dal nome del file al nome dell'esame: via date, numeri di lezione e parole che non dicono la materia */
  const VIA = /(^|\s)(appunti|sbobin[ae]|dispens[ae]|slides?|lucidi|lezion[ei]|lecture|lectures|notes|riassunt[oi]|schem[ai]|capitol[oi]|cap|chapter|parte|part|pdf|def|definitiv[oa]|final[ei]?|copia|copy|nuov[oa]|scansione|scan|ver|versione|v|n|prof|a\s?a)(?=\s|$)/gi;
  function nomeEsame(file) {
    let s = String(file || '').normalize('NFC').replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]{1,5}$/i, '').replace(/\(\d+\)/g, ' ').replace(/([\p{Ll}])(\p{Lu})/gu, '$1 $2').replace(/[_\-–.,;()[\]+°#]+/g, ' ');
    s = s.replace(/(\p{L})(\d{2,})/gu, '$1 $2').replace(/(^|\s)v\d+(?=\s|$)/gi, ' ').replace(VIA, ' ').replace(VIA, ' ').replace(/(^|\s)\d{2,}(?=\s|$)/g, ' ').replace(/(^|\s)\d{2,}(?=\s|$)/g, ' ').replace(/^\s*\d+(?=\s)/, ' ').replace(/\s+/g, ' ').trim();
    if (!/\p{L}{3}/u.test(s)) return '';
    return (s[0].toUpperCase() + (s === s.toUpperCase() ? s.slice(1).toLowerCase() : s.slice(1))).slice(0, 120);
  }
  // un testo lungo senza pagine (Word, appunti): pezzi che si leggono in un minuto, tagliati fra un capoverso e l'altro
  function inPagine(t, quanto = 1800) {
    const out = []; let c = '';
    for (let p of String(t || '').replace(/\r/g, '').split(/\n{2,}|\n(?=#)/)) {
      p = p.trim(); if (!p) continue;
      while (p.length > quanto * 1.5) { let i = p.lastIndexOf('. ', quanto); if (i < quanto / 3) i = quanto; if (c) { out.push(c); c = ''; } out.push(p.slice(0, i + 1).trim()); p = p.slice(i + 1).trim(); }
      if (c && c.length + p.length > quanto) { out.push(c); c = ''; } c += (c ? '\n\n' : '') + p;
    }
    if (c) out.push(c); return out;
  }
  // la prima pagina con qualcosa da leggere: di solito la copertina no
  function primaPagina(L) { const i = L.findIndex(t => String(t || '').trim().length >= 250); if (i >= 0) return i + 1; let m = 0; L.forEach((t, j) => { if (String(t || '').trim().length > String(L[m] || '').trim().length) m = j; }); return m + 1; }
  const nuovo = x => Object.assign({ p: 'nome', nome: '', file: '', pag: 1, n: 0, testo: '', scan: false, carta: false, ricordo: '', dom: '', ris: '', k: '', fatte: 0 }, x);
  // una bozza riletta dal browser: solo i campi attesi
  function pulisci(x) { if (!x || typeof x !== 'object' || !PASSI.includes(x.p)) return null; const o = nuovo({ p: x.p }); for (const k of ['nome', 'file', 'testo', 'ricordo', 'dom', 'ris', 'k']) o[k] = String(x[k] || '').slice(0, 20000); for (const k of ['pag', 'n', 'fatte']) o[k] = Math.max(k === 'pag' ? 1 : 0, Math.round(+x[k]) || 0); o.scan = !!x.scan; o.carta = !!x.carta; return o; }
  const no = (code, m) => Object.assign(new Error(m), { code });
  if (!W) return { nomeEsame, inPagine, primaPagina, pulisci, nuovo, MAX };

  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (W.I18N && W.I18N.t ? W.I18N.t(t) : t);
  /* apre un file: { n, testo(i), disegna(i, box) }. Gli errori si leggono e dicono come andare avanti */
  async function apri(f) {
    const e = est(f.name);
    if (!LEGGO.concat(FOTO).includes(e)) throw no('tipo', 'Qui si aprono PDF, PowerPoint (.pptx), Word (.docx), testo e immagini. Salva il file come PDF, oppure scegline un altro.');
    if (f.size > MAX) throw no('enorme', 'Questo file è molto grande (oltre 100 MB). Scegline uno più piccolo, per esempio una lezione sola.');
    if (!f.size) throw no('vuoto', 'Questo file è vuoto. Scegline un altro.');
    if (FOTO.includes(e)) { const u = URL.createObjectURL(f); return { n: 1, testo: async () => '', disegna: async (i, box) => { const im = new Image(); im.alt = T('La pagina'); im.src = u; box.replaceChildren(im); }, chiudi: () => URL.revokeObjectURL(u) }; }
    const u8 = new Uint8Array(await f.arrayBuffer());
    if (e === 'pdf') {
      let doc; try { doc = await W.GUIDA.pdf(u8); } catch (er) {
        if (er && er.name === 'PasswordException') throw no('protetto', 'Questo PDF è protetto da una password. Aprilo, salvane una copia senza password e scegli quella.');
        throw no('rotto', 'Questo PDF non si apre: forse è rovinato. Scegline un altro.');
      }
      return { n: doc.numPages, testo: async i => { const tc = await (await doc.getPage(i)).getTextContent(); return tc.items.map(x => x.str + (x.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]+/g, ' ').trim(); },
        disegna: async (i, box) => { const p = await doc.getPage(i), v0 = p.getViewport({ scale: 1 }), largo = Math.max(240, box.clientWidth || 600), v = p.getViewport({ scale: largo / v0.width * Math.min(2, W.devicePixelRatio || 1) }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; c.setAttribute('role', 'img'); c.setAttribute('aria-label', T('La pagina')); await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; box.replaceChildren(c); }, chiudi: () => doc.destroy() };
    }
    let P; try { P = await W.GUIDA.testoFile(f.name, u8); } catch (er) { throw no('rotto', 'Questo file non si apre: forse è rovinato o protetto. Salvalo come PDF, oppure scegline un altro.'); }
    if (e !== 'pptx') P = inPagine(P.join('\n\n'));
    if (!P.some(t => String(t).trim())) throw no('vuoto', 'In questo file non trovo testo da leggere. Salvalo come PDF, oppure scegline un altro.');
    return { n: P.length, testo: async i => P[i - 1] || '', chiudi: () => {} };
  }
  // la pagina da cui partire, guardando solo le prime
  async function parti(D) { const L = []; for (let i = 1; i <= Math.min(D.n, 12); i++) { L.push(await D.testo(i)); if (L[i - 1].length >= 250) break; } return { pag: primaPagina(L), scan: !!D.disegna && L.join('').trim().length < 40 }; }

  const scegli = (t, pri) => `<label class="btn${pri ? ' pri' : ''} pf-file">${H(t)} <input type="file" data-pffile="1" accept="${LEGGO.concat(FOTO).map(x => '.' + x).join(',')}"></label>`;
  const campo = (k, t, v, nota, righe) => `<label class="nsob-f"><span>${H(t)}</span>${righe ? `<textarea data-pf="${k}" rows="${righe}">${H(v)}</textarea>` : `<input data-pf="${k}" value="${H(v)}" maxlength="120">`}${nota ? `<small class="mut">${H(nota)}</small>` : ''}</label>`;
  // le due strade
  const strade = (F, errore) => `<div class="pf-strade">
    <section class="pf-s" aria-labelledby="pfS1"><h3 id="pfS1">Comincia da un file</h3><p>Un PDF, delle slide o degli appunti. In cinque minuti hai la tua prima flashcard.</p>
      ${F ? `<p><button type="button" class="btn pri" data-act="pfriprendi">Riprendi da dove eri</button></p>` : ''}${scegli('Scegli un file', !F)}<p class="small mut pf-tr">Oppure trascinalo qui. Il file resta dov'è.</p></section>
    <section class="pf-s" aria-labelledby="pfS2"><h3 id="pfS2">Carico il piano di studi</h3><p>Corso, esami e disciplina in tre passi. Lo carichi, lo incolli o scrivi i nomi.</p><button type="button" class="btn" data-act="pfpiano">Carico il piano di studi</button></section></div>
    ${errore ? `<div class="nsob-box pf-err" role="alert"><p>${H(errore)}</p><p class="row"><button type="button" class="btn" data-act="pfcarta">Uso un libro di carta</button></p></div>` : ''}`;
  const pagina = F => F.carta ? `<div class="pf-pag pf-carta"><p>Prendi il libro o gli appunti e leggi una pagina sola. Poi torna qui.</p></div>`
    : `<div class="row pf-nav" id="pfNav"></div><div class="pf-pag" id="pfPag" tabindex="0" role="region" aria-label="La pagina"><p class="mut">Apro la pagina…</p></div>`;
  const VISTE = {
    nome: F => `<h2>Di quale esame è?</h2>${campo('nome', 'Nome dell\'esame', F.nome, F.carta ? '' : 'Te lo propongo dal nome del file: correggilo se serve.')}${F.file ? `<p class="small mut"><span translate="no">${H(F.file)}</span></p>` : ''}${F.scan ? '<p class="nsob-nota">Sembra una scansione: il testo non si può cercare, ma la pagina si legge lo stesso.</p>' : ''}`,
    leggi: F => `<h2>Leggi una pagina</h2><p>Una sola, con calma. Dopo la copro e ti chiedo che cosa ricordi.</p>${pagina(F)}`,
    ricordi: F => `<h2>Che cosa ti ricordi?</h2><p>La pagina è coperta. Bastano due righe, con parole tue.</p>${campo('ricordo', 'Mi ricordo che…', F.ricordo, '', 5)}`,
    confronta: F => `<h2>Confronta</h2><p>Che cosa mancava? Scegli una cosa sola e scrivila come domanda: è la tua prima flashcard.</p><div class="pf-due"><div><h3>La pagina</h3>${pagina(F)}</div><div><h3>Quello che ricordavi</h3><p class="pf-ric" translate="no">${F.ricordo.trim() ? H(F.ricordo) : '–'}</p>${campo('dom', 'Domanda', F.dom, '', 2)}${campo('ris', 'Risposta', F.ris, '', 3)}</div></div>`,
    fatto: F => `<h2>Hai cominciato.</h2><p>${F.fatte ? (F.fatte === 1 ? 'La tua prima flashcard è salvata: domani te la richiedo.' : 'Le tue flashcard sono salvate: domani te le richiedo.') : 'L\'esame è salvato. Le flashcard le aggiungi quando vuoi.'}</p><p class="row"><button type="button" class="btn pri" data-act="pfhome">Vai alla Home</button><button type="button" class="btn" data-act="pfancora">Continua con un'altra pagina</button></p>`
  };
  const AVANTI = { nome: 'Avanti', leggi: 'Ho letto, copri la pagina', ricordi: 'Confronta', confronta: 'Salva la flashcard' };
  const vista = F => VISTE[F.p](F);
  const piede = F => F.p === 'fatto' ? '' : `${F.k && F.p === 'leggi' ? '' : '<button type="button" class="btn" data-act="pfindietro">Indietro</button>'}<button type="button" class="btn" data-act="pfsalta">Salta</button><button type="button" class="btn pri" data-act="pfavanti">${AVANTI[F.p]}</button>`;
  // riempie la pagina dopo il disegno: dal file aperto, o dal testo tenuto nella bozza se l'app è stata chiusa
  let giro = 0;
  async function mostra(el, F, D) {
    const box = el.querySelector('#pfPag'), nav = el.querySelector('#pfNav'); if (!box) return; const io = ++giro;
    if (D) nav.innerHTML = `<button type="button" class="btn sm" data-pfpag="-1" aria-label="Pagina prima"${F.pag <= 1 ? ' disabled' : ''}>‹</button><span>${H(T('Pagina'))} ${F.pag} / ${D.n}</span><button type="button" class="btn sm" data-pfpag="1" aria-label="Pagina dopo"${F.pag >= D.n ? ' disabled' : ''}>›</button>`;
    else nav.innerHTML = `<span class="small">${H(T(F.testo ? 'Per cambiare pagina scegli di nuovo il file.' : 'Per rivedere la pagina scegli di nuovo il file.'))}</span>${scegli(T('Scegli un file'))}`;
    const testo = t => { const p = document.createElement('div'); p.className = 'pf-testo'; p.setAttribute('translate', 'no'); p.textContent = t; box.replaceChildren(p); };
    if (!D) { if (F.testo) testo(F.testo); else box.hidden = true; return; }
    try { if (D.disegna) await D.disegna(F.pag, { clientWidth: box.clientWidth, replaceChildren: x => { if (io === giro) box.replaceChildren(x); } }); else testo(F.testo); }
    catch (e) { if (io === giro) testo(F.testo || T('Questa pagina non si vede. Prova la prossima.')); }
  }
  return { nomeEsame, inPagine, primaPagina, pulisci, nuovo, MAX, apri, parti, strade, vista, piede, mostra, PASSI };
});
