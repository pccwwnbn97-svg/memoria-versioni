/* I Guardiani nella pagina (PLAN-12, punti 1-3). Si carica solo con il gioco acceso (web/gioco/avvio.js).
   - Sulla mappa un Guardiano solo: quello del prossimo esame, grande il doppio del personaggio, accanto alla tappa.
     Esce dal buio man mano che l'appello si avvicina; senza appello si vede appena la sagoma.
   - Un tocco: nome (si cambia), famiglia (un clic: «Un altro»), una frase, le crepe dorate in parole, «Ripassa», «Prova».
   - Dopo l'esame superato si siede lungo il sentiero, a maschera abbassata; in vetta, alla laurea, ci sono tutti.
   - Durante la simulazione sta in un angolo, fermo e zitto, e si nasconde con un clic (proveui.js chiama prova()).
   Logica in web/gioco/guardiani.js; disegni in web/gioco/guardiani/*.js. Scrive solo nello stato del gioco. */
(function () {
  'use strict';
  const G = window.GIOCO, GG = window.GIOCO_GUARDIANI, FORME = window.GIOCO_GUARDIANI_FORME || {};
  if (!G || !GG) return;
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const studente = () => !window.LAB || !window.LAB.mode || window.LAB.mode === 'studente';
  const NSP = () => window.NS_PROFILE || {};
  // frasi più morbide, per chi si è già seduto
  const DOPO = {
    comma: 'Hai letto bene. Anche la virgola.', radicosta: 'Adesso lo sai: era tutto attaccato.', bullone: 'Ha retto. Si è visto.',
    millefogli: 'Non l\'hai letto a caso.', bilancino: 'È costato. Ne valeva la pena.', ampollo: 'Ha cambiato colore. Si è visto.',
    parentesi: 'La riga sette adesso c\'è.', portaperta: 'Me l\'hai detto tutto. Dall\'inizio.', eco: 'L\'hai detto. In un modo tuo.',
    polvere: 'Anche questo è già successo. Ed è tuo.', macigno: 'Ho avuto tempo. Anche tu.'
  };
  const esame = k => (NSP().esami || {})[k] || (NSP().superati || []).find(x => x && x.k === k) || null;
  const nomeEsame = k => { const e = esame(k); return (e && e.n) || k; };
  const superato = k => (NSP().superati || []).some(x => x && x.k === k);
  const scelta = k => GG.di(G.stato().guardiani, k, nomeEsame(k), NSP().corsoDiLaurea);
  const colore = k => { const E = window.PIANO && window.PIANO.E; const c = (E && E[k] && E[k].c) || ''; return /^#[0-9a-f]{6}$/i.test(c) ? c : '#8a8f98'; };
  // gli argomenti veri (non il segnaposto «Argomenti da definire…» che il piano mette agli esami senza argomenti)
  const argomenti = k => (window.GIOCO_MAPPA && window.GIOCO_MAPPA.livelli ? window.GIOCO_MAPPA.livelli(k, superato(k)) : []).filter(a => !/^Argomenti da definire/.test(a.n || ''));
  const href = (k, s) => window.ESAME && window.ESAME.href ? window.ESAME.href(k, s) : '#esame/' + encodeURIComponent(k) + (s ? '/' + s : '');
  // gli occhi del personaggio, sotto la maschera: stesso colore e stessa forma tonda
  function occhi(v) {
    const pers = G.stato().pers || {}, P = window.GIOCO_PERSONAGGI, sp = P && P.specie ? P.specie(pers.tipo) : null;
    const c = /^#[0-9a-f]{6}$/i.test(pers.colore || '') ? pers.colore : (sp && sp.colore) || '#e07a5f';
    return [-5.5, 5.5].map(dx => `<circle cx="${v.x + dx}" cy="${v.y}" r="3.6" fill="${H(c)}" class="gg-iride"/><circle cx="${v.x + dx}" cy="${v.y}" r="1.7" class="gg-pupilla"/><circle cx="${v.x + dx + 1}" cy="${v.y - 1.2}" r=".7" class="gg-riflesso"/>`).join('');
  }
  const maschera = (x, y, s, cl) => `<g transform="translate(${x} ${y}) scale(${s})" class="gg-maschera${cl ? ' ' + cl : ''}"><path d="M-12 -4 Q-12 -15 0 -15 Q12 -15 12 -4 Q12 10 0 13 Q-12 10 -12 -4 Z"/><path d="M-8 -3 h5 M3 -3 h5" class="gg-fessura"/><path d="M-3 6 h6" class="gg-fessura"/></g>`;
  /* la figura: f famiglia, opz { c, M (maschere), C (crepe), luce 0-4, seduto, zone (aree da toccare per argomento) } */
  function figura(f, opz) {
    opz = opz || {}; const F = FORME[f] || FORME.macigno; if (!F) return '';
    const v = F.volto, b = F.corpo, M = opz.M || [{ giu: false }], su = M.filter(m => !m.giu), giu = M.filter(m => m.giu);
    let h = F.disegna({ c: opz.c || '#8a8f98' });
    for (const c of opz.C || []) {
      if (!c.aperta) continue;
      const x = b.x + c.x * b.w, y = b.y + c.y * b.h, dx = Math.cos(c.a) * 6, dy = Math.sin(c.a) * 6;
      h += `<path d="M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)} l${(dx * .6 + dy * .3).toFixed(1)} ${(dy * .6 - dx * .3).toFixed(1)} l${(dx * .8 - dy * .5).toFixed(1)} ${(dy * .8 + dx * .5).toFixed(1)} l${(dx * .6 + dy * .2).toFixed(1)} ${(dy * .6 - dx * .2).toFixed(1)}" class="gg-crepa${c.spessa ? ' spessa' : ''}"/>`;
    }
    // occhi visibili solo quando tutte le maschere sono giù
    if (!su.length) h += occhi(v);
    su.forEach((m, i) => { h += maschera(v.x + (su.length - 1 - i) * 3, v.y + 1 - (su.length - 1 - i) * 2, 1, ''); });
    // le maschere cadute pendono alla cintura
    giu.forEach((m, i) => { h += `<g transform="rotate(${-14 + i * 10} ${b.x + 8 + i * 11} ${b.y + b.h - 6})">${maschera(b.x + 8 + i * 11, b.y + b.h - 2, .42, 'giu')}</g>`; });
    if (opz.zone) for (const c of opz.C || []) h += `<circle cx="${(b.x + c.x * b.w).toFixed(1)}" cy="${(b.y + c.y * b.h).toFixed(1)}" r="6" class="gg-zona" data-ggzona="${H(c.uid)}"><title>${H(c.n)}</title></circle>`;
    if (opz.seduto) h = `<g transform="translate(0 10)">${h}</g><path d="M-30 52 Q-32 36 -14 34 H14 Q32 36 30 52 Z" class="gg-sasso"/>`;
    return `<g class="gg gg-${H(f)} gg-luce${opz.luce == null ? 4 : opz.luce}${opz.seduto ? ' seduto' : ''}">${h}</g>`;
  }
  // tutto quello che serve per disegnare il Guardiano di un esame
  function quadroDi(k, oggi, appello) {
    const sc = scelta(k), sup = superato(k), A = argomenti(k), C = GG.crepe(A, G.stato().luce);
    return { k, f: sc.f, nome: sc.nome, scelto: sc.scelto, sup, A, C, stato: GG.quadro(C), M: GG.maschere(esame(k), sup, window.MODULI), luce: sup ? 4 : GG.luce(appello, oggi), c: colore(k) };
  }
  // la data che conta: l'appello dell'esame, o per un esame a moduli il prossimo appello di un modulo non ancora superato
  function appelloDi(t, oggi) {
    if (t.d) return t.d;
    const e = esame(t.k), M = e && Array.isArray(e.moduli) ? e.moduli : [];
    const D = M.filter(m => m && !(m.sup === true || /^(1[89]|2\d|30|30L)$/i.test(String(m.voto || '').trim()))).map(m => m.exam).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && d >= oggi).sort();
    return D[0] || '';
  }
  // il prossimo esame: fra quello che la mappa chiama «prossimo» e gli esami a moduli in corso, la data più vicina
  function prossimo(L, oggi) {
    const C = L.P.filter(q => q.t.k && (q.t.tipo === 'prossimo' || q.t.tipo === 'moduli')).map(q => ({ q, d: appelloDi(q.t, oggi) }));
    C.sort((a, b) => (a.d ? 0 : 1) - (b.d ? 0 : 1) || a.d.localeCompare(b.d) || (a.q.t.tipo === 'prossimo' ? -1 : 1));
    return C.length ? C[0].q : null;
  }
  // il Guardiano del prossimo esame (o dell'esame a moduli in corso), quelli seduti, quelli in vetta
  function sullaMappa(L, TT) {
    if (!studente()) return '';
    const oggi = G.oggi(); let h = '';
    // dal lato dove la tappa vicina è più lontana (così non copre le case accanto); a parità, nel verso del sentiero
    const lato = p => { const gap = sg => Math.min(1e9, ...L.P.filter(q => q !== p && Math.abs(q.y - p.y) < 40 && Math.sign(q.x - p.x) === sg).map(q => Math.abs(q.x - p.x)), Math.max(0, sg > 0 ? L.W - p.x : p.x) * 2); const d = dir(p); return gap(-d) > gap(d) + 1 ? -d : d; };
    const dir = p => { const g = L.gambe && L.gambe[Math.max(0, L.gambe.findIndex(g => Math.abs(g.y0 - p.y) < 40))]; return g ? g.dx : 1; };
    const p = prossimo(L, oggi);
    if (p && p.t.k) {
      const Q = quadroDi(p.t.k, oggi, appelloDi(p.t, oggi)), x = Math.max(40, Math.min(L.W - 40, p.x + 58 * lato(p)));
      const etich = Q.nome + ' — ' + nomeEsame(p.t.k);
      h += `<g class="gi-tocco gg-mappa" tabindex="0" role="button" data-gguard="${H(p.t.k)}" aria-label="${H(etich)}" transform="translate(${x.toFixed(1)} ${(p.y - 26).toFixed(1)}) scale(.62)"><title>${H(etich)}</title><rect x="-48" y="-62" width="96" height="116" class="gi-area"/>${figura(Q.f, Q)}</g>`;
    }
    const uni = L.P.find(q => q.t.tipo === 'universita' && q.t.fatto);
    const seduti = L.P.filter(q => q.t.tipo === 'bandiera' && q.t.k);
    if (uni) {
      // in vetta si ritrovano tutti, seduti, senza parole
      const N = seduti.length, per = Math.min(N, 12);
      h += `<g class="gg-vetta" aria-hidden="true">` + seduti.slice(0, 24).map((q, i) => { const r = Math.floor(i / per), j = i % per, x = uni.x - (per - 1) * 9 + j * 18, y = uni.y + 34 + r * 16; const Q = quadroDi(q.t.k, oggi, ''); return `<g transform="translate(${x} ${y}) scale(.17)">${figura(Q.f, Object.assign({}, Q, { seduto: true }))}</g>`; }).join('') + `</g>`;
    } else {
      for (const q of seduti) {
        const Q = quadroDi(q.t.k, oggi, ''), x = q.x - 30 * dir(q), etich = Q.nome + ' — ' + nomeEsame(q.t.k);
        h += `<g class="gi-tocco gg-seduto" tabindex="0" role="button" data-ggseduto="${H(q.t.k)}" aria-label="${H(etich)}" transform="translate(${x.toFixed(1)} ${(q.y - 6).toFixed(1)}) scale(.26)"><title>${H(etich)}</title><rect x="-40" y="-50" width="80" height="110" class="gi-area"/>${figura(Q.f, Object.assign({}, Q, { seduto: true }))}</g>`;
      }
    }
    return h;
  }
  // il pannello sotto la mappa
  let aperto = null, voto = false;
  function pannello() {
    const box = document.getElementById('pfMappa'); if (!box) return;
    let el = box.querySelector('.gg-info');
    if (!aperto || !G.acceso()) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.className = 'gi gg-info'; el.setAttribute('aria-live', 'polite'); const sc = box.querySelector('.mp-scroll'); if (sc) sc.after(el); else box.append(el); }
    const k = aperto.k, oggi = G.oggi(), t = window.MAPPAUI && window.MAPPAUI.tappe ? window.MAPPAUI.tappe().find(x => x.k === k) : null;
    const Q = quadroDi(k, oggi, t ? appelloDi(t, oggi) : '');
    const fig = `<svg class="gg-grande" viewBox="-56 -66 112 124" aria-hidden="true">${figura(Q.f, Object.assign({}, Q, { zone: !aperto.seduto, seduto: aperto.seduto }))}</svg>`;
    const chiudi = `<button type="button" class="btn sm" data-ggchiudi>${H(T('Chiudi'))}</button>`;
    if (aperto.seduto) {
      const s = (NSP().superati || []).find(x => x && x.k === k) || {};
      const quando = s.d && window.LAB && window.LAB.dIt ? window.LAB.dIt(s.d) : (s.d || '');
      el.innerHTML = `<div class="gg-riga">${fig}<div><p><b>${H(Q.nome)}</b> · ${H(nomeEsame(k))}${quando ? ' · ' + H(quando) : ''}</p><p class="gg-frase">«${H(T(DOPO[Q.f] || DOPO.macigno))}»</p>`
        + (voto && s.voto ? `<p class="small">${H(T('Voto'))}: ${H(String(s.voto).toUpperCase() === '30L' ? '30 e lode' : s.voto)}</p>` : '')
        + `<div class="row">${s.voto && !voto ? `<button type="button" class="btn sm" data-ggvoto>${H(T('Mostra il voto'))}</button>` : ''}${chiudi}</div></div></div>`;
      return;
    }
    const fa = Q.C.filter(c => c.aperta), intere = Q.C.filter(c => !c.aperta);
    const stato = Q.stato === 'vuoto' ? `<p><a class="btn sm pri" href="${H(href(k, 'argomenti'))}">${H(T('Aggiungi gli argomenti'))}</a></p>`
      : Q.stato === 'tutte' ? `<p class="gg-pronto">${H(T('Si può andare'))}</p>` : '';
    const voce = c => `<li>${H(c.n)} <span class="mut">· ${H(T(c.aperta ? (c.spessa ? 'crepa dorata' : 'crepa sottile') : 'intera'))}</span></li>`;
    const elenco = Q.C.length ? `<details class="gg-crepe"><summary>${H(T('Le crepe'))}</summary><ul class="small">${fa.concat(intere).map(voce).join('')}</ul></details>` : '';
    const zona = aperto.zona ? Q.C.find(c => c.uid === aperto.zona) : null;
    el.innerHTML = `<div class="gg-riga">${fig}<div><p><b>${H(Q.nome)}</b> · ${H(nomeEsame(k))}</p><p class="gg-frase">«${H(T(GG.frase(Q.f, oggi, k)))}»</p>${stato}`
      + (zona ? `<p class="small"><b>${H(zona.n)}</b> · ${H(T(zona.aperta ? (zona.spessa ? 'crepa dorata' : 'crepa sottile') : 'intera'))}</p>` : '')
      + `<div class="row">${Q.C.length ? `<a class="btn sm pri" href="${H(href(k))}">${H(T('Ripassa'))}</a>` : ''}<a class="btn sm" href="${H(href(k, 'prove'))}">${H(T('Prova'))}</a>${chiudi}</div>`
      + `${elenco}<details class="gg-chi"><summary>${H(T('Nome'))}</summary><div class="row"><label class="small">${H(T('Nome'))} <input data-ggnome maxlength="40" value="${H(Q.nome)}"></label><button type="button" class="btn sm" data-ggaltro>${H(T('Un altro'))}</button></div></details></div></div>`;
  }
  function salva(k, campi) {
    G.cambia(s => { s.guardiani = Object.assign({}, s.guardiani); const v = Object.assign({}, s.guardiani[k] || {}, campi, { mod: Date.now() }); if (!v.f) v.f = scelta(k).f; s.guardiani[k] = v; return s; });
  }
  document.addEventListener('click', e => {
    const t = e.target; if (!t.closest) return;
    const g = t.closest('[data-gguard],[data-ggseduto]');
    if (g) { e.stopPropagation(); aperto = { k: g.dataset.gguard || g.dataset.ggseduto, seduto: !!g.dataset.ggseduto }; voto = false; pannello(); return; }
    const z = t.closest('[data-ggzona]'); if (z && aperto) { aperto.zona = z.dataset.ggzona; pannello(); return; }
    if (t.closest('[data-ggchiudi]')) { aperto = null; pannello(); return; }
    if (t.closest('[data-ggvoto]')) { voto = true; pannello(); return; }
    if (t.closest('[data-ggaltro]') && aperto) { const k = aperto.k, sc = scelta(k); salva(k, { f: GG.dopo(sc.f), nome: sc.nome === GG.FAMIGLIE[sc.f].nome ? '' : sc.nome }); pannello(); }
  }, true);
  document.addEventListener('keydown', e => { const g = e.target.closest && e.target.closest('[data-gguard],[data-ggseduto]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); g.click(); } }, true);
  document.addEventListener('change', e => { const t = e.target; if (t.matches && t.matches('[data-ggnome]') && aperto) { salva(aperto.k, { nome: t.value.trim() }); } });
  const dopo = () => setTimeout(() => { if (document.defaultView) pannello(); }, 0);   // a pagina chiusa non si ridisegna
  window.addEventListener('memoria-mappa', dopo);
  window.addEventListener('memoria-gioco', dopo);
  // le stesse crepe in parole, per l'elenco delle tappe (lettori di schermo)
  function elenco(k) {
    const Q = quadroDi(k, G.oggi(), ''), fa = Q.C.filter(c => c.aperta), intere = Q.C.filter(c => !c.aperta);
    if (Q.stato === 'vuoto') return Q.nome + ': ' + T('Aggiungi gli argomenti');
    return Q.nome + ': ' + (Q.stato === 'tutte' ? T('Si può andare') + ' · ' : '') + (fa.length ? T('crepa dorata') + ': ' + fa.map(c => c.n).join(', ') : '') + (fa.length && intere.length ? ' · ' : '') + (intere.length ? T('intera') + ': ' + intere.map(c => c.n).join(', ') : '');
  }
  /* durante la simulazione: in un angolo, fermo e zitto; si nasconde con un clic (per questa volta) */
  let nascosto = false;
  function prova(box, k) {
    if (!G.acceso() || !studente() || nascosto || !box || !k || !esame(k)) return;
    const sec = box.querySelector('.prsim'); if (!sec) return;
    const Q = quadroDi(k, G.oggi(), '');
    sec.insertAdjacentHTML('beforeend', `<div class="gi gg-angolo"><svg viewBox="-56 -66 112 124" aria-hidden="true" focusable="false">${figura(Q.f, Object.assign({}, Q, { luce: 4 }))}</svg><button type="button" class="btn sm" data-ggnascondi aria-label="${H(T('Nascondi il Guardiano'))}">×</button></div>`);
  }
  /* alla fine della simulazione una frase sola. Andata male (sotto il 60%): la strada segnata, tre argomenti da rivedere.
     La maschera non cade: cade solo con l'esame vero. */
  function fine(box, k, quota) {
    if (!G.acceso() || !studente() || !box || !esame(k)) return;
    const Q = quadroDi(k, G.oggi(), '');
    let h;
    if (quota < 0.6) {
      const ord = Q.A.slice().sort((a, b) => a.liv - b.liv).slice(0, 3);
      h = `<p><b>${H(Q.nome)}</b>: «${H(T('Torna quando vuoi. Ti ho segnato la strada'))}».</p>${ord.length ? `<ul class="small">${ord.map(a => `<li>${H(a.n)}</li>`).join('')}</ul><a class="btn sm pri" href="${H(href(k))}">${H(T('Ripassa'))}</a>` : ''}`;
    } else h = `<p><b>${H(Q.nome)}</b>: «${H(T(GG.frase(Q.f, G.oggi(), k)))}»</p>`;
    box.querySelectorAll('.gg-fine').forEach(x => x.remove());
    box.insertAdjacentHTML('afterbegin', `<div class="gi gg-fine" role="status">${h}</div>`);
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ggnascondi]'); if (b) { nascosto = true; const a = b.closest('.gg-angolo'); if (a) a.remove(); } });
  window.GIOCO_GUARDIANI_UI = { prova, fine, elenco, prossimo, appelloDi, figura, quadroDi, sullaMappa, pannello, DOPO, apri: (k, seduto) => { aperto = { k, seduto: !!seduto }; pannello(); } };
})();
