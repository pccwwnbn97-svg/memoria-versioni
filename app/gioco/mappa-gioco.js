/* Il gioco sulla mappa «Montagna» del Profilo (PLAN-7, punti 7, 8, 13). Solo con il gioco acceso e nella modalità Studente.
   - Luci (PLAN-8, punto 1): case accanto alla tappa, una finestra per argomento. Fragile: luce debole; In costruzione:
     media; Solido: piena; Da iniziare e Dati insufficienti: vetro scuro. Si abbassano ma non si spengono (luce più alta
     nello stato del gioco); gli esami superati sono accesi; un esame superato senza argomenti ha un lampione.
     Disegni diversi per livello (vetro scuro, mezza finestra, finestra intera, finestra con la tenda aperta), mai solo
     il colore. Di sera e di notte le finestre accese illuminano intorno. Ogni casa si raggiunge con la tastiera.
     Un tocco: gli argomenti in parole, livello per livello, e «Ripassa».
   - Dubbi: al massimo 6 (due per tappa), sul sentiero prima della tappa del loro esame, grandi abbastanza da vedersi.
     Un tocco: la sua battuta, «Ripassa», «Non ora».
   - Giorno, sera e notte dall'ora del dispositivo; quattro stagioni (classi sul disegno, colori in web/lab.css).
   La vista «Semplice» (la linea) non ha il gioco sopra: il gioco resta acceso, con ponte, Dubbi e personaggio nel ripasso. */
(function () {
  'use strict';
  const G = window.GIOCO, M = window.MAPPA, MU = window.MAPPAUI;
  if (!G || !M || !MU) return;
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const MONTE = window.GIOCO_MONDI.di('montagna'), { case_, lampione } = MONTE;   // luci e case: web/gioco/mondi/montagna.js
  const momento = d => window.GIOCO_MONDI.parte('momento')(d);   // le luci del mondo di adesso
  const NOMI = ['Da iniziare', 'Fragile', 'In costruzione', 'Solido'];
  const LIV = { inizio: 0, pochi: 0, fragile: 1, costruzione: 2, solido: 3 };

  // livello da mostrare: quello di adesso, ma una luce già accesa non scende sotto «debole»; esame superato: piena
  function livelli(k, superato) {
    const PI = window.PIANO, PD = window.PADRONANZA, E = (PI && PI.E) || {}, s = G.stato(), oggi = G.oggi();
    const out = [];
    for (const t of (E[k] && E[k].u) || []) {
      if (!t || !t[2]) continue;
      let liv = 0; try { liv = LIV[PD.livello(PI.st, t[2], oggi).liv] || 0; } catch (e) { liv = 0; }
      if (superato) liv = 3; else if (!liv && (s.luce[t[2]] || 0) >= 2) liv = 1;
      out.push({ uid: t[2], n: t[0], liv });
    }
    return out;
  }
  let info = null;   // ciò che si è toccato: { tipo: 'luce'|'gruppo'|'dubbio', … }
  function strato() {
    const box = document.getElementById('pfMappa');
    const svg = box && box.querySelector('.mp-scroll[data-stile="montagna"] svg');
    if (box) box.querySelectorAll('.gi-strato').forEach(x => x.remove());
    const vi = box && box.querySelector('.gi-luce-info'); if (vi && !info) vi.remove();
    if (svg) { svg.classList.remove('gi-acceso', 'gi-giorno', 'gi-sera', 'gi-notte', 'gi-inverno', 'gi-primavera', 'gi-estate', 'gi-autunno'); }
    const studenteOn = svg && G.acceso() && !(window.LAB && window.LAB.mode && window.LAB.mode !== 'studente');
    if (!studenteOn) { if (box) box.querySelectorAll('.gi-elenco').forEach(x => x.remove()); return; }
    const mo = (window.GIOCO_MAPPA && window.GIOCO_MAPPA.momento || momento)(); svg.classList.add('gi-acceso', 'gi-' + mo.ora, 'gi-' + mo.stagione);
    const TT = MU.tappe(), L = M.montagna(TT);
    // sera e notte: un velo sul paesaggio, sotto il sentiero, le tappe e i nomi (che restano leggibili)
    if (mo.ora !== 'giorno') { const sent = svg.querySelector('.mp-sent-b, .mp-sent, .mp-tappa'); const v = `<rect class="gi gi-strato gi-buio" width="${L.W}" height="${L.H}" aria-hidden="true"/>`; if (sent) sent.insertAdjacentHTML('beforebegin', v); }
    let h = '<g class="gi gi-strato">';
    // magistrale: la montagna di prima, accesa, sullo sfondo
    if (G.stato().partenza === 'magistrale') { const W = L.W;
      svg.insertAdjacentHTML('afterbegin', `<g class="gi gi-strato gi-prima" aria-hidden="true"><path d="M${W * .55} 120 L${W * .72} 40 L${W * .9} 120 Z" class="gi-prima-m"/>${[0, 1, 2, 3, 4].map(i => `<circle cx="${W * .6 + i * W * .05}" cy="${108 - Math.abs(i - 2) * 18 + 10}" r="2.2" class="gi-luce l3"/>`).join('')}</g>`); }
    const tutteLuci = []; let aloni = '';
    L.P.forEach(p => {
      const t = p.t; if (!t.k || t.tipo === 'tentativo') return;
      const sup = t.fatto && t.tipo === 'bandiera';
      const A = livelli(t.k, sup);
      const nome = t.n || t.k, base = p.y - 27;
      if (!A.length && sup) {   // esame superato senza argomenti nel piano: un lampione acceso
        aloni += `<circle cx="${p.x + 26}" cy="${p.y - 30}" r="26" class="gi-alone a3"/>`;
        h += `<g class="gi-tocco" tabindex="0" role="button" data-gicasa="${H(t.k)}" aria-label="${H(nome)}: ${H(T('Solido'))}"><title>${H(nome)}: ${H(T('Solido'))}</title><rect x="${p.x + 14}" y="${p.y - 46}" width="24" height="44" class="gi-area"/>${lampione(p.x + 26, p.y - 4)}</g>`;
        return;
      }
      if (!A.length) return;
      tutteLuci.push(...A.filter(a => a.uid).map(a => ({ uid: a.uid, liv: ['inizio', 'fragile', 'costruzione', 'solido'][a.liv] })));
      const c = case_(A, p.x, base), conta = [3, 2, 1, 0].map(l => [l, A.filter(a => a.liv === l).length]).filter(x => x[1]).map(([l, n]) => T(NOMI[l]) + ' ' + n).join(', ');
      aloni += c.alone;
      h += `<g class="gi-tocco gi-case" tabindex="0" role="button" data-gicasa="${H(t.k)}" aria-label="${H(nome)}: ${H(conta)}"><title>${H(nome)}: ${H(conta)}</title><rect x="${p.x - c.larg / 2 - 4}" y="${base - 46}" width="${c.larg + 8}" height="48" class="gi-area"/>${c.h}</g>`;
    });
    // la nebbia sulle tappe non ancora studiate (PLAN-12, punto 4): sotto le tappe, non si tocca
    if (window.GIOCO_NEBBIA) h += window.GIOCO_NEBBIA.sullaMappa(L, M.qui(TT), G);
    // la luce delle finestre intorno: sopra il velo della sera, sotto il sentiero e i nomi
    const buio = svg.querySelector('.gi-buio'); if (buio && aloni) buio.insertAdjacentHTML('afterend', `<g class="gi gi-strato gi-aloni" aria-hidden="true"><defs><radialGradient id="giAlone"><stop offset="0" stop-color="#ffd34d" stop-opacity=".95"/><stop offset=".45" stop-color="#ffc94a" stop-opacity=".45"/><stop offset="1" stop-color="#ffc94a" stop-opacity="0"/></radialGradient></defs>${aloni}</g>`);
    // la luce più alta si salva (non scende)
    if (tutteLuci.length) { const s0 = G.stato(), s1 = window.GIOCO_STATO.luci(s0, tutteLuci); if (JSON.stringify(s1.luce) !== JSON.stringify(s0.luce)) G.cambia(() => s1); }
    // Dubbi: al massimo 6
    const DD = window.GIOCO_DUBBIARIO, DB = window.GIOCO_DUBBI;
    if (DD && DB) {
      const prossimo = (TT.find(t => t.tipo === 'prossimo') || {}).k;
      const sul = DB.perMappa(DD.tutti().filter(d => !DD.nonOra.has(d.key)), prossimo);
      // sul sentiero, prima della tappa del loro esame: due per tappa, sei in tutto (gli altri sono nel Dubbiario)
      const POSTI = [[-33, -7], [-65, -7]], usati = {};
      sul.forEach(d => { const p = L.P.find(q => q.t.k === d.ex) || L.P[0], j = usati[d.ex] = (usati[d.ex] || 0) + 1; if (j > POSTI.length) return;
        const dir = (L.gambe && L.gambe[Math.max(0, L.gambe.findIndex(g => Math.abs(g.y0 - p.y) < 40))] || { dx: 1 }).dx, x = p.x + POSTI[j - 1][0] * dir, y = p.y + POSTI[j - 1][1];
        h += `<g class="gi-tocco gd" tabindex="0" role="button" data-gidubbio="${H(d.key)}" aria-label="${H(T(DB.NOMI[d.specie]))}"><title>${H(T(DB.NOMI[d.specie]))}</title><rect x="${x - 15}" y="${y - 15}" width="30" height="30" class="gi-area"/><g transform="translate(${x} ${y}) scale(.95)">${DB.SVG[d.specie]}</g></g>`; });
    }
    // il Rifugio: una baita ai piedi del sentiero, con la porta aperta (web/rifugio.js)
    if (window.RIFUGIO && L.sent && L.sent.length) { const q = L.sent[Math.min(2, L.sent.length - 1)], rx = q[0] > L.W / 2 ? q[0] - 58 : q[0] + 58;
      h += `<g class="gi-tocco gi-rifugio" data-rf-apri="" role="button" tabindex="0" aria-label="${H(T('Rifugio'))}" transform="translate(${rx.toFixed(1)} ${(q[1] - 6).toFixed(1)})"><title>${H(T('Rifugio'))}</title><rect x="-24" y="-24" width="48" height="36" class="gi-area"/>${window.RIFUGIO.BAITA.replace(/<\/?svg[^>]*>/g, '')}</g>`; }
    if (window.GIOCO_VETTA && window.GIOCO_VETTA.sullaMappa) h += window.GIOCO_VETTA.sullaMappa(L);   // la vetta, con la laurea vera
    if (window.GIOCO_FOGLI && window.GIOCO_FOGLI.sullaMappa) h += window.GIOCO_FOGLI.sullaMappa(L, TT);   // le pagine trovate sul sentiero
    if (window.ZAINOUI && window.ZAINOUI.sullaMappa) h += window.ZAINOUI.sullaMappa(L);   // luci accese da un'altra persona (PLAN-11, punto 9): non contano
    if (window.GIOCO_GUARDIANI_UI) h += window.GIOCO_GUARDIANI_UI.sullaMappa(L, TT);   // i Guardiani (PLAN-12, punti 1-3)
    if (window.GIOCO_CAMPO_UI) h += window.GIOCO_CAMPO_UI.sullaMappa(L, M.qui(TT));   // il campo, accanto al personaggio (PLAN-12, punto 7)
    for (const f of window.GIOCO_STRATI || []) h += f.sullaMappa(L);   // altri strati, caricati solo quando servono (web/gioco/avvio.js)
    h += '</g>';
    svg.insertAdjacentHTML('beforeend', h);
    // prima i nomi e le date: le tappe e il personaggio stanno sopra tutto il resto
    svg.querySelectorAll(':scope > .mp-tappa, :scope > .mp-chi').forEach(x => svg.appendChild(x));
    elenco(L);
    for (const f of window.GIOCO_STRATI || []) if (f.elenco) f.elenco(box);
    mostraInfo();
  }
  // il Guardiano del prossimo esame in parole, nell'elenco delle tappe (i livelli degli argomenti li scrive già web/mappaui.js)
  function elenco(L) {
    const box = document.getElementById('pfMappa'), GU = window.GIOCO_GUARDIANI_UI; if (!box) return;
    box.querySelectorAll('.gi-elenco').forEach(x => x.remove());
    const p = GU && GU.prossimo(L, G.oggi()); if (!p) return;
    const li = box.querySelector(`.mp-elenco [data-mpi="${L.P.indexOf(p)}"]`); if (!li) return;
    const g = document.createElement('div'); g.className = 'small gi gi-elenco gg-elenco'; g.textContent = GU.elenco(p.t.k); li.closest('li').append(g);
  }
  function mostraInfo() {
    const box = document.getElementById('pfMappa'); if (!box) return;
    let el = box.querySelector('.gi-luce-info');
    if (!info) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.className = 'gi gi-luce-info'; el.setAttribute('aria-live', 'polite'); const sc = box.querySelector('.mp-scroll'); if (sc) sc.after(el); else box.append(el); }
    const href = k => window.ESAME && window.ESAME.href ? window.ESAME.href(k) : '#esame/' + encodeURIComponent(k);
    const nelPiano = !!(window.PIANO && window.PIANO.E && window.PIANO.E[info.k]);
    if (info.tipo === 'casa') el.innerHTML = `<p><b>${H(info.n)}</b></p>${[3, 2, 1, 0].filter(l => info.A.some(a => a.liv === l)).map(l => `<p class="small"><span class="gi-el-liv">${H(T(NOMI[l]))}:</span> ${info.A.filter(a => a.liv === l).map(a => H(a.n)).join(', ')}</p>`).join('')}<div class="row">${nelPiano ? `<a class="btn sm pri" href="${H(href(info.k))}">${H(T('Ripassa'))}</a>` : ''}<button type="button" class="btn sm" data-gichiudi>${H(T('Chiudi'))}</button></div>`;
    else if (info.tipo === 'luce') el.innerHTML = `<p><b>${H(info.n)}</b> · ${H(T(NOMI[info.liv]))}</p><div class="row">${nelPiano ? `<a class="btn sm pri" href="${H(href(info.k))}">${H(T('Ripassa'))}</a>` : ''}<button type="button" class="btn sm" data-gichiudi>${H(T('Chiudi'))}</button></div>`;
    else if (info.tipo === 'gruppo') el.innerHTML = `<p><b>${H(T(NOMI[info.liv]))}</b></p><ul class="small">${info.A.map(a => `<li>${H(a.n)}</li>`).join('')}</ul><div class="row"><a class="btn sm pri" href="${H(href(info.k))}">${H(T('Ripassa'))}</a><button type="button" class="btn sm" data-gichiudi>${H(T('Chiudi'))}</button></div>`;
    else if (info.tipo === 'dubbio') { const DB = window.GIOCO_DUBBI; el.innerHTML = `<p><b>${H(T(DB.NOMI[info.d.specie]))}</b>: ${H(DB.virgolette(T(DB.battuta(info.d, G.oggi()))))}</p><div class="row"><a class="btn sm pri" href="${info.d.rif.err ? '#deboli' : '#flash'}">${H(T('Ripassa'))}</a><button type="button" class="btn sm" data-gdora="${H(info.d.key)}">${H(T('Non ora'))}</button></div>`; }
  }
  function tocca(g) {
    if (g.dataset.gicasa) { const k = g.dataset.gicasa, t = MU.tappe().find(x => x.k === k), sup = !!(t && t.fatto && t.tipo === 'bandiera'); let A = livelli(k, sup); if (!A.length && sup) A = [{ n: (t && t.n) || k, liv: 3 }]; info = { tipo: 'casa', k, n: (t && t.n) || k, A }; }
    else if (g.dataset.giluce) { const [k, uid] = g.dataset.giluce.split('|'); const TT = MU.tappe(), t = TT.find(x => x.k === k); const a = uid ? livelli(k, t && t.fatto && t.tipo === 'bandiera').find(x => x.uid === uid) : t && { n: t.n || k, liv: 3 }; if (a) info = { tipo: 'luce', k, n: a.n, liv: a.liv }; }
    else if (g.dataset.gigruppo) { const [k, l] = g.dataset.gigruppo.split('|'); const TT = MU.tappe(), t = TT.find(x => x.k === k); info = { tipo: 'gruppo', k, liv: +l, A: livelli(k, t && t.fatto && t.tipo === 'bandiera').filter(a => a.liv === +l) }; }
    else if (g.dataset.gidubbio) { const d = window.GIOCO_DUBBIARIO.tutti().find(x => x.key === g.dataset.gidubbio); if (d) info = { tipo: 'dubbio', d }; }
    mostraInfo();
  }
  document.addEventListener('click', e => {
    const g = e.target.closest && e.target.closest('.gi-tocco'); if (g) { tocca(g); return; }
    if (e.target.closest && e.target.closest('[data-gichiudi]')) { info = null; mostraInfo(); }
    if (e.target.closest && e.target.closest('[data-gdora]') && info && info.tipo === 'dubbio') { info = null; setTimeout(strato, 0); }
  });
  document.addEventListener('keydown', e => { const g = e.target.closest && e.target.closest('.gi-tocco'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tocca(g); } });
  function avvia() { window.addEventListener('memoria-mappa', strato); window.addEventListener('memoria-gioco', strato); strato(); }
  window.GIOCO_MAPPA = { avvia, strato, momento, livelli };
})();
