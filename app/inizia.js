/* Home, un solo «Inizia» (docs/STRUTTURA.md, «Inizia»). Il pulsante dice che cosa apre e perché, in quest'ordine: sessione lasciata
   a metà, sessione di oggi, flashcard in scadenza, l'esame (o progetto, percorso, concorso) più vicino ancora da aprire, studio libero.
   «Scelgo io» apre le altre strade. In Autonomo resta «Inizia», senza suggerimento. Consiglia e basta: non cambia nessun dato.
   decidi() è pura (prove in test/inizia15.test.js). */
(function (root, f) { const p = f(); if (typeof module === 'object' && module.exports) { module.exports = p; return; } root.INIZIA = p; p.monta(root); })(typeof self !== 'undefined' ? self : this, function () {
  // d: { autonomo, meta: {n, ex}, oggi: {n, ex}, carte, vicino: {n, href, data, tipo}, nessuno: {t, href} (modalità senza niente ancora) }
  function decidi(d) {
    if (d.autonomo) return { caso: 'autonomo', t: 'Inizia', perche: '', href: '#sessione' };
    if (d.meta) return { caso: 'meta', t: 'Riprendi la sessione', nome: d.meta.n || '', perche: 'L\'hai lasciata a metà.', href: '#sessione', ex: d.meta.ex };
    if (d.oggi) return { caso: 'oggi', t: 'Inizia la sessione', nome: d.oggi.n || '', perche: 'È nel piano di oggi.', href: '#sessione', ex: d.oggi.ex };
    if (d.carte > 0) return { caso: 'carte', t: d.carte === 1 ? 'Ripassa una flashcard' : 'Ripassa # flashcard', n: d.carte, perche: 'Sono quelle da rivedere oggi.', href: '#flash' };
    if (d.vicino) return { caso: 'vicino', t: 'Comincia', nome: d.vicino.n, perche: d.vicino.data ? 'È la data più vicina, e qui non hai ancora studiato niente.' : 'Qui non hai ancora studiato niente.', href: d.vicino.href, ex: d.vicino.ex };
    if (d.nessuno) return { caso: 'nessuno', t: d.nessuno.t, perche: 'È il primo passo.', href: d.nessuno.href };
    return { caso: 'libero', t: 'Studio libero', perche: 'Oggi non c\'è niente in programma: scegli tu che cosa.', href: '#libero' };
  }

  function monta(w) {
    const $ = i => document.getElementById(i), PI = w.PIANO, LAB = w.LAB; if (!PI || !LAB || !$('hInizia')) return;
    const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), T = t => (w.I18N && w.I18N.t ? w.I18N.t(t) : t);
    const terza = w.MODALITA.di(LAB.mode).terza, nomeEx = id => (PI.E[id] || {}).n || '', acceso = id => { const s = $(id); return !!s && !s.dataset.modoff; };
    const ids = k => (w.ESAME ? w.ESAME.idsDi(k) : [k]);
    // il primo fra quelli ancora intatti, per data: gli esami dello studente, o i lavori della modalità
    function vicino() {
      const t = PI.today(), futura = L => L.filter(d => d && d >= t).sort()[0] || '';
      const perData = (a, b) => (a.data || '9999').localeCompare(b.data || '9999');
      if (LAB.mode === 'studente') {
        const L = PI.ORDER.filter(k => PI.exStatus(k) !== 'passed' && !(PI.E[k] || {}).lavoro && ids(k).some(id => ((PI.E[id] || {}).u || []).length))
          .filter(k => !ids(k).some(id => ((PI.E[id] || {}).u || []).some(u => u[2] && PI.argStato(u[2]))))
          .map(k => ({ n: nomeEx(k), ex: k, href: '#sessione', data: futura(ids(k).map(id => PI.dateOf(id))) })).sort(perData);
        return L[0] || null;
      }
      const L = PI.lavori.tutti(terza.tipo).filter(v => v.stato !== 'concluso' && !((v.dati || {}).tappe || []).some(x => x.fatto) && !((PI.E[v.id] || {}).u || []).some(u => u[2] && PI.argStato(u[2])))
        .map(v => ({ n: v.n, href: w.LAVORI.href(v.id), data: futura([v.data]) })).sort(perData);
      return L[0] || null;
    }
    function dati() {
      const tm = PI.tm, S = PI.sessioniOggi(), piano = !LAB.viewOff('piano'), da = S.find(s => s.esito === 'half'), q = tm && (S.find(s => s.sid === tm.sid) || {});
      const fare = piano && S.find(s => !s.esito), no = LAB.mode !== 'studente' && !PI.lavori.tutti(terza.tipo).length;
      return { autonomo: PI.modoDi && PI.modoDi() === 'autonomo', meta: tm ? { n: nomeEx(q.id), ex: q.id } : da ? { n: nomeEx(da.id), ex: da.id } : null, oggi: fare ? { n: nomeEx(fare.id), ex: fare.id } : null,
        carte: PI.due().length, vicino: vicino(), nessuno: no ? { href: terza.href, t: { concorso: 'Nuovo concorso', percorso: 'Nuovo percorso', progetto: 'Nuovo progetto' }[terza.tipo] } : null };
    }
    // apre la sessione guidata con quell'esame già scelto (anche dai comandi rapidi)
    function sessione(k) {
      LAB.go('sessione', () => setTimeout(() => { const s = document.querySelector('[data-ctx="ex"]'), id = [k].concat(ids(k)).find(z => s && [...s.options].some(p => p.value === z)); if (s && id && s.value !== id) { s.value = id; s.dispatchEvent(new Event('change', { bubbles: true })); } }, 60));
    }
    function altre(scelta) {
      const n = PI.due().length, err = PI.erroriOggi ? PI.erroriOggi() : 0, lib = PI.studioOggi ? PI.studioOggi() : '', carte = Object.keys(PI.cardsAll ? PI.cardsAll() : {}).length;
      const L = [['sessione', 'Sessione guidata', ''], ['flash', carte ? 'Flashcard' : 'Crea le prime flashcard', n || ''], ['deboli', 'Errori e dubbi', err || ''], ['misto', 'Ripasso misto', ''], ['orale', w.MODALITA.parola(LAB.mode, 'Orale simulato'), ''], ['libero', 'Studio libero', lib && lib !== '0' ? lib : '']]
        .filter(x => acceso(x[0]) && '#' + x[0] !== scelta.href).map(([h, t, q]) => ({ t, q, href: '#' + h }));
      if (!LAB.viewOff(terza.v[0])) L.push({ t: terza.t, q: '', href: terza.href });
      return L;
    }
    let ora = null;
    function disegna() {
      const a = $('hInizia'), p = $('hPerche'), s = $('hScelte'), x = ora = decidi(dati());
      a.href = x.href; a.dataset.caso = x.caso; const t = T(x.t).replace('#', x.n);
      a.innerHTML = `<span>${H(t)}</span>${x.nome ? `<span class="hin" translate="no">${H(x.nome)}</span>` : ''}`;
      p.textContent = T(x.perche); p.hidden = !x.perche;
      s.innerHTML = altre(x).map(o => `<a class="hchip" href="${H(o.href)}"><span>${H(T(o.t))}</span>${o.q ? `<b>${H(o.q)}</b>` : ''}</a>`).join('');
    }
    $('hInizia').addEventListener('click', e => { if (!ora || !ora.ex || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); sessione(ora.ex); });
    Object.assign(api, { disegna, sessione, dati }); disegna();
    if (w.addEventListener) w.addEventListener('load', disegna);
  }
  const api = { decidi, monta }; return api;
});
