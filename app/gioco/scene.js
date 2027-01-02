/* Le scene (PLAN-8, punto 4; docs/GIOCO.md, 8): le regole, uguali in tutti i mondi. I testi, le condizioni e i disegni stanno
   nel mondo (web/gioco/mondi/). Per la montagna:
   - Le 24 scene del documento, con i loro testi; la 8, la 10, la 11 e la 12 si ripetono con parole diverse (quattro varianti).
   - Partono solo da fatti veri (sessioni, errori, Dubbi, appelli, esiti, CFU, tirocinio, tesi, laurea).
   - Al massimo una al giorno, mai mentre si studia (né durante una sessione, né nelle pagine di studio), mai come notifica:
     una scheda nella Home, sopra la mappa, che si chiude con un tocco.
   - Se ne capitano due, vince la più importante; l'altra si salta, tranne esame superato, laurea ed esame andato male, che
     aspettano il primo giorno libero. Quelle passate non partono in ritardo: ognuna vale solo il suo giorno (gli esiti
     d'esame, che si segnano spesso dopo, per tre giorni; quelle che aspettano, per due settimane).
   - La 14 e la 16: niente animazioni né suoni, e niente altro quel giorno (nessun oggetto, nessun invito).
   - Si rileggono da «Le pagine», nello zaino. Ogni scena ha una piccola immagine fatta con gli elementi del gioco.
   - Dottorato e Curiosi: solo le scene dalla 2 alla 8.
   Puro: scegli(candidate, visti, oggi, scene del mondo, nome del mondo). Nel browser: fatti dai dati veri, scheda, pagine. */
(function (root, f) { const S = f(); if (typeof module === 'object' && module.exports) module.exports = S; else root.GIOCO_SCENE = S; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MD = (typeof window !== 'undefined' && window.GIOCO_MONDI) || null;
  const MONTE = MD ? MD.di('montagna').scene : require('./mondi/montagna').scene;
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const giorni = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);

  /* oggi: quale scena (al massimo una), quali si saltano. visti: stato.scene. S: le scene del mondo, m: il suo nome
     (niente per la montagna: le sue scene si chiamano con un numero, quelle degli altri mondi con una parola).
     → { scena: {n, chiave, v, m} | null, salta: [chiavi] } (la scena di partenza si segna da sola) */
  const stessa = (x, n, m) => x.n === n && (x.m || '') === (m || '');
  function scegli(C, visti, oggi, S, m) {
    S = S || MONTE;
    const V = visti || {}, out = { scena: null, salta: [] }, rango = n => { const i = S.ORDINE.indexOf(n); return i < 0 ? 999 : i; };
    const oggiGia = Object.entries(V).find(([, x]) => x.d === oggi && x.s === 'vista');
    if (oggiGia) return Object.assign(out, { scena: { n: oggiGia[1].n, chiave: oggiGia[0], v: oggiGia[1].v, gia: true, m: oggiGia[1].m } });
    const buone = C.filter(c => !V[c.chiave] && c.n !== S.INIZIO && c.d <= oggi && oggi <= c.fino).sort((a, b) => rango(a.n) - rango(b.n));
    if (!buone.length) return out;
    const s = buone[0], volte = Object.values(V).filter(x => stessa(x, s.n, m) && x.s === 'vista').length;
    out.scena = { n: s.n, chiave: s.chiave, v: S.RIPETONO.has(s.n) ? volte % S.TESTI[s.n].length : 0, m };
    // le altre di oggi: si saltano, tranne quelle che aspettano (e quelle che valgono anche domani per conto loro)
    for (const c of buone.slice(1)) if (!S.ASPETTANO.has(c.n)) out.salta.push(c.chiave);
    return out;
  }
  const testo = (n, v, S) => { const t = (S || MONTE).TESTI[n] || [[]]; return t[Math.min(v || 0, t.length - 1)]; };
  const quieta = (n, S) => (S || MONTE).QUIETE.has(n);

  const { TESTI, TITOLI, ORDINE, RIPETONO, ASPETTANO, QUIETE, PIENO, candidate } = MONTE;   // quelle della montagna, per chi le cerca qui
  const api = { TESTI, TITOLI, ORDINE, RIPETONO, ASPETTANO, QUIETE, PIENO, candidate, scegli, testo, quieta };
  if (typeof window === 'undefined' || !window.document) return api;

  /* ---------- nel browser ---------- */
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const G = window.GIOCO;
  if (!G) return api;
  const oggiD = () => G.oggi();
  const modo = () => (window.LAB && window.LAB.mode) || 'studente';
  const localeD = ts => { const t = new Date(+ts); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  let inSessione = false;
  window.addEventListener('piano-phase', e => { const i = +e.detail; inSessione = i >= 0 && i < 5; if (!inSessione) setTimeout(mostra, 0); });

  function fatti() {
    const oggi = oggiD(), PI = window.PIANO, st = (PI && PI.st) || {}, s = G.stato();
    let F = {}; try { F = window.GIOCO_FATTI ? window.GIOCO_FATTI.fatti(oggi) : {}; } catch (e) { F = {}; }
    const notte = [];
    for (const R of Object.values(st.sedute || {})) for (const r of Object.values(R || {})) if (r && r.ts && (r.esito === 'ok' || r.esito === 'half')) { const h = new Date(+r.ts).getHours(); if (h < 5) notte.push(localeD(r.ts)); }
    const errori = Object.values(st.weak || {}).filter(Boolean).map(e => ({ at: D.test(e.at || '') ? e.at : (D.test(e.d || '') ? e.d : ''), chiuso: D.test(e.chiuso || '') ? e.chiuso : '' }));
    let liberoOggi = false, dueEsamiOggi = false;
    try {
      const S = (PI && PI.P && PI.P.sess) || {}, L = S[oggi] || [];
      dueEsamiOggi = new Set(L.map(x => x.id)).size >= 2;
      const prossimi = Object.keys(S).filter(d => d > oggi && giorni(oggi, d) <= 14 && (S[d] || []).length).length;
      liberoOggi = !L.length && prossimi > 0;
    } catch (e) { /* senza piano */ }
    const appelli = {};
    try { for (const k of F.esami || []) { const d = PI.dateOf ? PI.dateOf(k) : ''; if (D.test(d || '')) appelli[k] = d; } } catch (e) { /* niente */ }
    let tirocinio = '';
    try { const A = (window.LAB && window.LAB.tirStore && window.LAB.tirStore.data && window.LAB.tirStore.data.a) || {}; tirocinio = Object.values(A).flatMap(x => (x && x.ore) || []).map(o => o && o.d).filter(d => D.test(d || '')).sort()[0] || ''; } catch (e) { /* niente */ }
    let tesi = '';
    try { const L = PI && PI.lavori && PI.lavori.tutti ? PI.lavori.tutti('tesi') : []; const c = L.map(v => +v.creato).filter(Boolean).sort((a, b) => a - b)[0]; if (c) tesi = localeD(c); } catch (e) { /* niente */ }
    const P = window.NS_PROFILE || {}, anni = (+F.cfuTotali || 0) / 60;
    return {
      oggi, ora: new Date().getHours(), inizio: s.inizio, modo: modo(),
      sessioni: F.sessioni || [], notte, errori, amici: Object.values(s.amici || {}).map(a => a.d), liberoOggi, dueEsamiOggi, attivita: F.attivita || [],
      appelli, tentativi: F.tentativi || [], superati: F.superati || [], esami: F.esami || [], cfuTotali: F.cfuTotali || 0,
      tirocinio, tesi, laurea: !!F.laurea, laureaVista: s.laurea || (F.laurea ? oggi : ''), corso: { inizio: D.test(P.inizio || '') ? P.inizio : '', anni },
    };
  }
  // il mondo di adesso e quello di una scena già vista (stato.scene[…].m); le scene di Dottorato e Curiosi sono della montagna
  const mondo = m => MD.di(m) || MD.di('montagna');
  const qui = () => { const w = MD.attivo(); return w && w.scene ? w : MD.di('montagna'); };
  const dati = x => mondo(x && x.m).scene;
  // la scelta di oggi, segnata nello stato del gioco (una volta: chi riapre l'app vede la stessa)
  function oggi() {
    if (!G.acceso()) return null;
    const W = qui(), S = W.scene, m = W.id === 'montagna' ? undefined : W.id;
    const F = S.fatti ? S.fatti() : fatti(), s = G.stato(), d = F.oggi;
    const C = S.candidate(F, s.scene), r = scegli(C, s.scene, d, S, m);
    const serve = S.segna.serve(s, F) || r.salta.length || (r.scena && !r.scena.gia);
    const nuova = (n, v, st, c) => Object.assign({ n, d, v, s: st, c }, m ? { m } : {});
    const per = new Map(C.map(c => [c.chiave, c.n]));
    if (serve) G.cambia(x => {
      x.scene = x.scene || {};
      S.segna.fai(x, F, d);
      for (const k of r.salta) if (!x.scene[k]) x.scene[k] = nuova(per.get(k), 0, 'saltata', true);
      if (r.scena && !r.scena.gia && !x.scene[r.scena.chiave]) x.scene[r.scena.chiave] = nuova(r.scena.n, r.scena.v, 'vista', false);
      return x;
    });
    return r.scena;
  }
  // quieto: oggi c'è una scena che vuole silenzio (niente oggetti, niente inviti, niente suoni)
  const quieto = () => { try { const s = G.stato(), d = oggiD(); return Object.values(s.scene || {}).some(x => x.d === d && x.s === 'vista' && dati(x).QUIETE.has(x.n)); } catch (e) { return false; } };

  /* ---------- le immagini: gli elementi comuni (personaggio, oggetti, Dubbi, finestre, fuoco); il resto lo mette il mondo ---------- */
  function figura(stato) { const P = window.GIOCO_PERSONAGGI; return P && P.svg ? P.svg(G.stato().pers, stato || 'fermo') : ''; }
  const ogg = (id, x, y, l, liv) => { const O = window.GIOCO_OGGETTI; if (!O) return ''; return O.disegno(id, liv || 1).replace('<svg ', `<svg x="${x}" y="${y}" `).replace(/width="40" height="40"/, `width="${l}" height="${l}"`); };
  const dubbio = (x, y, s) => { const DB = window.GIOCO_DUBBI; return DB ? `<g transform="translate(${x} ${y}) scale(${s || 0.9})" class="gd gd-nebbiolo">${DB.SVG.nebbiolo || Object.values(DB.SVG)[0]}</g>` : ''; };
  const finestra = (x, y, l) => `<rect x="${x}" y="${y}" width="9" height="9" rx="1" class="gi-luce l${l}"/>`;
  const fuoco = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-9 0 L9 -3 M-9 -3 L9 0" class="gi-legna"/><path d="M0 -4 Q-6 -10 0 -20 Q6 -10 0 -4 Z" class="gi-fiamma"/></g>`;
  const chi = (x, y, s, st) => `<g transform="translate(${x} ${y}) scale(${s || 0.55})">${figura(st)}</g>`;
  const comuni = { figura, ogg, dubbio, finestra, fuoco, chi };
  function immagine(n, m) {
    const W = mondo(m), S = W.scene, P = S.pezzi(comuni);
    let corpo = ''; try { corpo = (P[n] || P[S.INIZIO])(); } catch (e) { corpo = ''; }
    return `<svg viewBox="0 0 160 90" width="160" height="90" class="gi-sc-img${S.NOTTE.has(n) ? ' gi-sc-notte' : ''}${m ? ' gi-sc-' + m : ''}" aria-hidden="true"><rect width="160" height="90" class="gi-sc-cielo"/>${corpo}</svg>`;
  }

  /* ---------- la scheda nella Home (mai nelle pagine di studio, mai durante una sessione) ---------- */
  function host() {
    if (!/^#?(home)?$/.test(location.hash || '')) return null;
    const hm = document.getElementById('hMappa'); if (!hm) return null;
    let b = document.getElementById('giScena');
    if (!b) { b = document.createElement('div'); b.id = 'giScena'; hm.parentNode.insertBefore(b, hm); }
    return b;
  }
  function scheda(sc) {
    const S = dati(sc), righe = testo(sc.n, sc.v, S), q = S.QUIETE.has(sc.n);
    return `<section class="gi gi-scena${q ? ' gi-quieta' : ''}" role="group" aria-label="${H(T('Una pagina'))}">${immagine(sc.n, sc.m)}<div><p class="gi-sc-t">${righe.map(r => H(T(r))).join('<br>')}</p>${sc.n === 23 && window.GIOCO_ORIZZONTE ? window.GIOCO_ORIZZONTE.html() : ''}
      <div class="row">${sc.n === 23 && window.ZAINOUI ? `<button type="button" class="btn sm" data-znapri="">${H(T('Lascia qualcosa a chi arriva'))}</button>` : ''}<button type="button" class="btn sm" data-gi-scena-chiudi="${H(sc.chiave)}">${H(T('Chiudi'))}</button></div></div></section>`;
  }
  function mostra() {
    const b = document.getElementById('giScena');
    if (!G.acceso() || inSessione) { if (b) b.innerHTML = ''; return; }
    const box = host(); if (!box) { if (b) b.innerHTML = ''; return; }
    let sc = null; try { sc = oggi(); } catch (e) { sc = null; }
    const v = sc && G.stato().scene[sc.chiave];
    if (!sc || !v || v.c) { box.innerHTML = ''; return; }
    box.innerHTML = scheda(sc);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-gi-scena-chiudi]'); if (!b) return;
    const k = b.dataset.giScenaChiudi;
    G.cambia(x => { if (x.scene && x.scene[k]) x.scene[k].c = true; return x; });
    const box = document.getElementById('giScena'); if (box) box.innerHTML = '';
  });

  /* ---------- «Le pagine», nello zaino: le scene viste, da rileggere ---------- */
  function pagine() {
    const L = Object.entries(G.stato().scene || {}).filter(([, x]) => x.s === 'vista' && (!x.m || MD.di(x.m))).sort((a, b) => a[1].d.localeCompare(b[1].d) || (+a[1].n - +b[1].n || 0));
    const extra = (window.GIOCO_FOGLI && window.GIOCO_FOGLI.zaino ? window.GIOCO_FOGLI.zaino() : '') + (window.COMPAGNI && window.COMPAGNI.pagine ? window.COMPAGNI.pagine() : '');
    if (!L.length && !extra) return '';
    const q = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString((window.I18N && window.I18N.lang) || 'it', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } };
    return `<div class="gi-pagine"><h3>${H(T('Le pagine'))}</h3>${extra}${L.length ? `<ul class="gi-pag-l">${L.map(([k, x]) => `<li><details><summary>${H(T(dati(x).TITOLI[x.n]))} <small class="mut">${H(q(x.d))}</small></summary>
      <div class="gi-pag">${immagine(x.n, x.m)}<p>${testo(x.n, x.v, dati(x)).map(r => H(T(r))).join('<br>')}</p>${x.n === 23 && window.GIOCO_ORIZZONTE ? window.GIOCO_ORIZZONTE.html() : ''}${x.n === 23 && window.ZAINOUI ? `<button type="button" class="btn sm" data-znapri="">${H(T('Lascia qualcosa a chi arriva'))}</button>` : ''}</div></details></li>`).join('')}</ul>` : ''}</div>`;
  }

  const giro = () => { if (document.defaultView) mostra(); };
  window.addEventListener('hashchange', () => setTimeout(giro, 0));
  window.addEventListener('memoria-gioco', () => setTimeout(giro, 0));
  window.addEventListener('memoria-mappa', () => setTimeout(giro, 0));
  setTimeout(giro, 0);
  return Object.assign(api, { oggi, quieto, mostra, pagine, immagine, fatti });
});
