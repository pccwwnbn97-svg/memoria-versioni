/* Fra un mondo e l'altro (docs/GIOCO.md, «Il deserto»).
   - Dalla cima, dopo la scena 23, si vedono anche il deserto e il mare: «E adesso, dove vai?». Il deserto porta alla modalità
     Concorsi, se chi studia la accende; il mare per ora si vede e basta, senza scritte.
   - Con due modalità accese si passa da un mondo all'altro con lo stesso pulsante di sempre (web/duemodi.js): il personaggio
     cammina da una parte all'altra, un attimo solo, e si può saltare. Niente cammino con le animazioni ferme, nei giorni
     che vogliono silenzio o fra due modalità che stanno nello stesso mondo. */
(function () {
  'use strict';
  const G = window.GIOCO, MD = window.GIOCO_MONDI; if (!G || !MD) return;
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const DM = () => window.DUEMODI, DURATA = 1900;
  const figura = s => { const P = window.GIOCO_PERSONAGGI; return P && P.svg ? P.svg(G.stato().pers, s) : ''; };
  const stelle = [[14, 12, 1], [38, 26, .7], [61, 9, .8], [90, 21, 1.1], [118, 12, .7], [143, 29, .8], [171, 10, 1], [196, 24, .7], [223, 14, .9], [251, 28, .7], [279, 11, 1], [303, 23, .8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" class="de-stella"/>`).join('');
  const dune = '<path d="M52 92 Q84 74 104 70 Q108 78 134 88 Q160 72 178 69 Q182 78 210 92 V120 H52 Z" class="de-d1"/><path d="M104 70 Q100 84 88 94 M178 69 Q174 84 162 94" class="de-cresta l"/><path d="M40 104 Q90 84 124 82 Q128 92 166 98 Q190 90 214 106 V120 H40 Z" class="de-d3"/>';
  const citta = '<ellipse cx="146" cy="78" rx="30" ry="12" class="de-alone"/><path d="M136 80 v-6 h4 v-4 q2 -4 4 0 v4 h3 v-7 q2.5 -4 5 0 v7 h4 v6 Z" class="de-torre"/><path d="M145 80 v-3 q1.5 -2 3 0 v3 Z" class="de-luce"/>';
  const mare = '<path d="M206 82 H320 V120 H196 Q214 104 206 82 Z" class="or-mare"/><path d="M220 90 q5 -2 10 0 t10 0 M246 97 q5 -2 10 0 t10 0 t10 0 M226 106 q5 -2 10 0 t10 0 M272 90 q5 -2 10 0 t10 0 t10 0" class="gi-onda ferma"/><path d="M288 84 h4 M285 88 h10 M287 93 h6 M284 98 h12" class="or-riflesso"/>';
  const luna = '<circle cx="290" cy="34" r="8" class="de-luna"/>';
  const cielo = '<rect width="320" height="120" class="or-cielo"/>' + stelle + luna;

  /* ---------- dalla cima ---------- */
  function html() {
    const D = DM(), accesa = !!D && D.disponibili().includes('concorsi');
    return `<div class="gi-orizzonte" data-orizzonte><p>${H(T('E adesso, dove vai?'))}</p>
      <svg viewBox="0 0 320 120" class="de-vesti or-vista" aria-hidden="true">${cielo}${mare}${citta}${dune}<path d="M0 120 V86 Q18 78 34 84 L58 104 L66 120 Z" class="or-cima"/><path d="M10 82 h12 l-2 -5 h-8 Z M12 77 h8 l-2 -4 h-4 Z" class="gi-sc-pietre"/><g transform="translate(38 74) scale(.42)">${figura('fermo')}</g></svg>
      <div class="row"><button type="button" class="btn sm" data-orverso="concorsi">${H(T(accesa ? 'Vai nel deserto' : 'Il deserto'))}</button></div><div data-orchiedi aria-live="polite"></div></div>`;
  }
  document.addEventListener('click', e => {
    const t = e.target.closest ? e.target : null, b = t && t.closest('[data-orverso]'); if (!b) return;
    const D = DM(), k = 'concorsi', box = b.closest('[data-orizzonte]'); if (!D) return;
    if (D.disponibili().includes(k)) { D.passa(k); return; }
    if (b.dataset.orsi) { D.imposta(k, true); if (window.DUEMODI_MENU) window.DUEMODI_MENU(); D.passa(k); return; }
    const q = box.querySelector('[data-orchiedi]');
    q.innerHTML = `<p class="small">${H(T('Il deserto è la modalità Concorsi. La accendi adesso? La montagna resta dov\'è.'))}</p><div class="row"><button type="button" class="btn sm pri" data-orverso="${k}" data-orsi="1">${H(T('Accendi i Concorsi'))}</button></div>`;
    q.querySelector('button').focus();
  });

  /* ---------- il cammino ---------- */
  const fermo = () => { try { return document.documentElement.hasAttribute('data-fermo') || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || (window.GIOCO_SCENE && window.GIOCO_SCENE.quieto()); } catch (e) { return true; } };
  // il mondo di una modalità, anche se i suoi file non sono caricati
  const mondoDi = k => (window.GIOCO_AVVIO_MONDI || {})[k] || MD.PRIMO;
  function cammina(da, a) {
    if (!G.acceso() || mondoDi(da) === mondoDi(a) || fermo()) return null;
    return new Promise(ok => {
      const d = document.createElement('div'), verso = mondoDi(a) === MD.PRIMO ? 'indietro' : 'avanti'; d.className = 'gi or-cammino'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', T('In cammino'));
      d.innerHTML = `<div><svg viewBox="0 0 320 120" class="de-vesti or-vista" aria-hidden="true">${cielo}<path d="M-20 104 L42 34 L70 66 L92 48 L140 104 Z" class="or-cima"/><path d="M32 45 L42 34 L50 43 Q42 48 32 45 Z" class="or-neve"/><g transform="translate(108 0)">${citta}${dune}</g><path d="M0 104 H320 V120 H0 Z" class="de-d3"/><path d="M0 104 H120 Q150 104 170 120 H0 Z" class="or-prato"/><path d="M0 111 H320" class="de-pista-b sottile"/><g class="or-chi ${verso}"><g transform="translate(0 92) scale(.72)">${figura('cammina')}</g></g></svg><button type="button" class="btn sm" data-orsalta>${H(T('Salta'))}</button></div>`;
      let fatto = false; const fine = () => { if (fatto) return; fatto = true; clearTimeout(tm); document.removeEventListener('keydown', tasto, true); d.remove(); ok(); };
      const tasto = e => { if (e.key === 'Escape') { e.preventDefault(); fine(); } }, tm = setTimeout(fine, DURATA);
      document.addEventListener('keydown', tasto, true); d.addEventListener('click', e => { if (e.target.closest('[data-orsalta]')) fine(); });
      document.body.append(d); d.querySelector('button').focus();
    });
  }
  window.GIOCO_ORIZZONTE = { html, cammina, DURATA };
})();
