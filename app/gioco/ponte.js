/* Il ponte (PLAN-7, punto 6; docs/GIOCO.md, 5). Una scena piccola sopra la carta: Flashcard, ripasso misto, sessione guidata.
   - Ogni risposta posa un'asse, sempre. «Non la sapevo» posa un'asse traballante; si ripara un altro giorno,
     quando la stessa carta torna e la sai (mai lo stesso giorno).
   - Legge soltanto: le carte di oggi dal registro dei ripassi (st.ripLog); errori e domande del ripasso misto dagli avvisi
     «memoria-risposta» (tenuti per oggi in sessionStorage). Non scrive niente nei dati dello studio.
   - Non rallenta: si ridisegna una volta per fotogramma, mostra al massimo le ultime 40 assi; sul telefono al più 1/5
     dello schermo e si chiude.
   - Finito il ripasso di oggi: «Per oggi basta, il campo ti aspetta». */
(function () {
  'use strict';
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const SS = (() => { try { return window.sessionStorage; } catch (e) { return null; } })();
  const KC = 'memoria.ponteChiuso', MAX = 40;
  const oggi = () => (window.GIOCO ? window.GIOCO.oggi() : new Date().toISOString().slice(0, 10));
  const kAltre = () => 'memoria.ponte.' + oggi();
  const altre = () => { try { return JSON.parse(SS && SS.getItem(kAltre()) || '[]') || []; } catch (e) { return []; } };

  /* assi di oggi: [{ k, tipo: 'salda' | 'traballa' | 'riparata' }] nell'ordine delle risposte (puro: si prova con require) */
  function assi(ripLog, extra, giorno) {
    const L = Array.isArray(ripLog) ? ripLog : [], out = [], prima = {};
    for (const x of L) if (x && x.d < giorno) (prima[x.k] = prima[x.k] || []).push(x);
    const giaRip = new Set();
    for (const x of L) {
      if (!x || x.d !== giorno) continue;
      if (+x.g === 1) { out.push({ k: x.k, tipo: 'traballa' }); continue; }
      // riparata: l'ultima volta prima di oggi non la sapevi
      const P = prima[x.k], ultima = P && P[P.length - 1];
      if (ultima && +ultima.g === 1 && !giaRip.has(x.k)) { giaRip.add(x.k); out.push({ k: x.k, tipo: 'riparata' }); }
      else out.push({ k: x.k, tipo: 'salda' });
    }
    for (const e of Array.isArray(extra) ? extra : []) out.push({ k: e.k, tipo: !e.ok ? 'traballa' : e.rip ? 'riparata' : 'salda' });
    return out;
  }

  if (typeof window === 'undefined') { if (typeof module === 'object' && module.exports) module.exports = { assi }; return; }
  let el = null, chiuso = (LS && LS.getItem(KC)) === '1', attesa = 0;
  function bersaglio() {
    // prima la sessione guidata, poi il ripasso misto in corso, poi le Flashcard
    const vis = x => x && x.isConnected && !x.closest('[hidden]');
    for (const x of document.querySelectorAll('[data-ponte]')) if (vis(x)) return x;
    const mx = document.getElementById('mxBox'); if (vis(mx) && mx.querySelector('.mxq')) return mx;
    const fc = document.getElementById('fcBox'); if (vis(fc)) return fc;
    return null;
  }
  function figura() {
    const P = window.GIOCO_PERSONAGGI, s = window.GIOCO ? window.GIOCO.stato() : null;
    return P && P.svg ? P.svg(s && s.pers, 'cammina') : (window.MAPPA_PERSONAGGIO || '');
  }
  function disegna() {
    attesa = 0;
    if (!document.defaultView) return;   // pagina chiusa
    if (!window.GIOCO || !window.GIOCO.acceso()) { if (el) el.remove(); el = null; return; }
    const MD = window.GIOCO_MONDI, PS = MD.parte('passaggio'), b = bersaglio();
    if (!b) { if (el) el.remove(); el = null; return; }
    if (!el) { el = document.createElement('section'); el.className = 'gi gi-ponte'; }
    el.setAttribute('aria-label', T(PS.nome));
    if (el.nextElementSibling !== b) b.parentNode.insertBefore(el, b);
    const st = (window.PIANO && window.PIANO.st) || {};
    const A = assi(st.ripLog, altre(), oggi()), vis = A.slice(-MAX);
    // i quiz dicono da sé quando sono finiti; altrove vale il ripasso di oggi
    const qz = b.dataset ? b.dataset.ponte : '', fatto = A.length && (qz ? qz === 'fine' : window.PIANO && window.PIANO.due && !window.PIANO.due().length);
    const tr = A.filter(a => a.tipo === 'traballa').length;
    // il disegno è del mondo: un ponte in montagna, una fila di impronte nel deserto
    const mo = window.GIOCO_MAPPA && window.GIOCO_MAPPA.momento ? window.GIOCO_MAPPA.momento() : { ora: 'giorno' };
    const svg = PS.disegna({ A, vis, tr, ora: mo.ora, figura: figura() });
    const etichetta = T(chiuso ? PS.mostra : PS.nascondi);
    el.innerHTML = `<div class="row gi-ponte-tit"><span class="small mut">${H(T(PS.nome))}</span><span class="sp"></span><button type="button" class="gi-icona" data-gi-ponte aria-expanded="${!chiuso}" aria-label="${H(etichetta)}" title="${H(etichetta)}"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="${chiuso ? 'M5 8 L10 13 L15 8' : 'M5 12 L10 7 L15 12'}" class="gi-icona-f"/></svg></button></div>`
      + (chiuso ? '' : svg + (fatto ? `<p class="small gi-fine"><button type="button" class="lnk small" data-gcampo="">${H(T(PS.fine))}</button></p>` : ''));
  }
  // se la pagina si sta chiudendo non si disegna niente (e un errore del ponte non ferma mai la carta)
  const sicuro = () => { try { disegna(); } catch (e) { attesa = 0; } };
  const presto = () => { if (!attesa) attesa = (window.requestAnimationFrame || setTimeout)(sicuro); };
  window.addEventListener('memoria-risposta', e => {
    const d = e.detail || {};
    if (d.err || d.misto) { let L = []; try { L = altre(); } catch (er) { return; } L.push({ k: String(d.k || ''), ok: !!d.ok, ...(d.rip ? { rip: 1 } : {}) }); try { SS && SS.setItem(kAltre(), JSON.stringify(L.slice(-500))); } catch (er) { /* niente */ } }
    presto();
  });
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-gi-ponte]')) { chiuso = !chiuso; if (LS) LS.setItem(KC, chiuso ? '1' : '0'); disegna(); } });
  // la carta si ridisegna spesso: si controlla dopo ogni cambio della pagina, al più una volta per fotogramma
  const mo = new MutationObserver(() => { try { if (!el || !el.isConnected || el.nextElementSibling !== bersaglio()) presto(); } catch (e) { /* pagina chiusa */ } });
  window.addEventListener('pagehide', () => mo.disconnect());
  function avvia() { mo.observe(document.body, { childList: true, subtree: true }); window.addEventListener('memoria-gioco', presto); window.addEventListener('hashchange', presto); presto(); }
  window.GIOCO_PONTE = { assi, avvia, disegna };
})();
