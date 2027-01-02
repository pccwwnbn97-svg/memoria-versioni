/* Le missioni nel quaderno dello zaino (PLAN-12, punto 6). Logica in web/gioco/missioni.js.
   Legge il Piano e la padronanza, non li cambia mai. Si carica solo con il gioco acceso. */
(function () {
  'use strict';
  const G = window.GIOCO, MI = window.GIOCO_MISSIONI;
  if (!G || !MI) return;
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const NOMI = { breve: 'Una breve', coraggiosa: 'Una coraggiosa', gentile: 'Una gentile' };
  // le sessioni del Piano con titolo e padronanza (solo lettura)
  function contesto(oggi) {
    const PI = window.PIANO, PD = window.PADRONANZA, S = (PI && PI.P && PI.P.sess) || {}, st = (PI && PI.st) || {}, E = (PI && PI.E) || {};
    const sess = {};
    for (const d of Object.keys(S)) {
      if (d < oggi || d > MI.piu(MI.lunedi(oggi), 6)) continue;
      sess[d] = (S[d] || []).map(x => {
        let t = ''; try { t = PI.topic(x).t; } catch (e) { t = ''; }
        let liv = null; try { const u = E[x.id] && x.u >= 0 && E[x.id].u[x.u]; if (u && u[2] && PD) liv = PD.livello(st, u[2], oggi).liv; } catch (e) { liv = null; }
        return { id: x.id, ph: x.ph, u: x.u, dur: x.dur, t, liv };
      });
    }
    let appelli = []; try { appelli = (PI.ORDER || []).flatMap(k => PI.appelliOf(k)); } catch (e) { appelli = []; }
    const L = S[oggi] || [], prossimi = Object.keys(S).some(d => d > oggi && d <= MI.piu(oggi, 14) && (S[d] || []).length);
    const quieto = !!(window.GIOCO_SCENE && window.GIOCO_SCENE.quieto && window.GIOCO_SCENE.quieto());
    return { oggi, sess, appelli, quieto, libero: !L.length && prossimi };
  }
  function quando(d) {
    if (!d) return '';
    try { const [y, m, g] = d.split('-').map(Number); return new Date(y, m - 1, g).toLocaleDateString(document.documentElement.lang || 'it', { weekday: 'long' }); } catch (e) { return ''; }
  }
  const riga = x => `<span class="gm-tipo small">${H(T(NOMI[x.tipo]))}</span> <span class="gm-t">${H(x.tipo === 'gentile' ? T(x.t) : x.t)}</span>${x.d ? ` <span class="small mut">(${H(quando(x.d))})</span>` : ''}`;
  // nel quaderno: le tre di questa settimana, o quella scelta
  function zaino() {
    const oggi = G.oggi(); let m = MI.diQuesta(G.stato().missioni, oggi);
    const c = contesto(oggi), fermo = MI.blocco(c);
    if (!m.sett) {
      if (fermo) return '';
      const M = MI.proponi(c);
      G.cambia(s => { s.missioni = { sett: MI.lunedi(oggi), M, scelta: '', fatta: '', mod: Date.now() }; return s; });
      m = MI.diQuesta(G.stato().missioni, oggi);
    }
    let corpo = '';
    if (!m.scelta) {
      if (fermo) return '';
      corpo = `<ul class="gm-lista">${m.M.map(x => `<li>${riga(x)} <button type="button" class="btn sm" data-gmprendi="${H(x.id)}">${H(T('Prendo questa'))}</button></li>`).join('')}</ul>
        <button type="button" class="lnk small" data-gmprendi="nessuna">${H(T('Nessuna, grazie'))}</button>`;
    } else if (m.scelta === 'nessuna') {
      corpo = `<p class="small mut">${H(T('Nessuna, questa settimana.'))} <button type="button" class="lnk small" data-gmprendi="">${H(T('Cambia idea'))}</button></p>`;
    } else {
      const x = m.M.find(y => y.id === m.scelta);
      corpo = x ? `<p>${riga(x)}</p>` + (m.fatta ? `<p class="small gm-fatta">${H(T('Fatta.'))}</p>` : `<div class="row"><button type="button" class="btn sm" data-gmfatta="">${H(T('Fatta'))}</button><button type="button" class="lnk small" data-gmprendi="">${H(T('Cambia idea'))}</button></div>`) : '';
    }
    return `<section class="gm-quaderno"><h3>${H(T('Il quaderno'))}</h3>${corpo}</section>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-gmprendi],[data-gmfatta]'); if (!b) return;
    const oggi = G.oggi();
    G.cambia(s => {
      const m = MI.diQuesta(s.missioni, oggi); if (!m.sett) return s;
      if (b.hasAttribute('data-gmfatta')) { if (m.scelta && m.scelta !== 'nessuna') m.fatta = oggi; }
      else { m.scelta = b.dataset.gmprendi; m.fatta = ''; }
      m.mod = Date.now(); s.missioni = m; return s;
    });
    // il quaderno si ridisegna sul posto (il resto dello zaino non cambia)
    const q = b.closest('.gm-quaderno'); if (q) { const t = document.createElement('div'); t.innerHTML = zaino(); if (t.firstElementChild) q.replaceWith(t.firstElementChild); else q.remove(); }
  });
  window.GIOCO_MISSIONI_UI = { zaino, contesto };
})();
