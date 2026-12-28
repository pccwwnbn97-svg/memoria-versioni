/* Stato e CFU di un esame e dei suoi moduli: un pezzo solo, uguale in configurazione, pagina dell'esame, Profilo,
   esami superati e Impostazioni.
   - tre stati: «Da preparare», «Già superato», «Non ancora / non aggiungere» (no);
   - esame «Già superato» → tutti i moduli superati; tutti i moduli superati → l'esame è superato; misto → «In parte · 1 di 2»;
   - togliere «Superato» a un modulo che ha voto o data chiede conferma, dicendo quale e cosa si perde: senza conferma non cambia niente;
   - un modulo superato mostra voto e data (facoltativi: senza voto è un'idoneità);
   - CFU dal menu a mezzi punti (web/cfu.js) con «Altro valore…»; aggiungendo l'ultimo modulo si propongono i CFU che mancano
     al totale; se la somma non torna lo si dice senza bloccare.
   La logica è senza pagina (prove in test/statomoduli.test.js); le pagine usano i pezzi di HTML e conferma(). */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.STATOMOD = api;
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';
  const MO = () => (root && root.MODULI) || (typeof require === 'function' ? require('./moduli') : null);
  const CF = () => (root && root.CFU) || (typeof require === 'function' ? require('./cfu') : null);
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = s => (root && root.I18N && root.I18N.t ? root.I18N.t(s) : s);
  const nc = v => { const x = +String(v == null ? '' : v).replace(',', '.'); return isFinite(x) ? x : 0; };
  const STATI = [['prep', 'Da preparare'], ['sup', 'Già superato'], ['no', 'Non ancora / non aggiungere']];
  const DATA = /^\d{4}-\d{2}-\d{2}$/;
  const dIt = d => (DATA.test(d || '') ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '');

  // stato di un modulo
  const statoModulo = m => (MO().fatto(m) ? 'sup' : m && m.no ? 'no' : 'prep');
  // stato dell'esame dai moduli: sup (tutti), parte (alcuni), prep, no (tutti «non ancora»)
  function statoEsame(e) {
    const M = MO().moduli(e);
    if (!M.length) return { stato: e && (e.sup || MO().votoNum(e.voto) != null) ? 'sup' : e && e.no ? 'no' : 'prep', fatti: 0, tutti: 0, testo: '' };
    const fatti = M.filter(m => MO().fatto(m)).length, no = M.filter(m => !MO().fatto(m) && m.no).length;
    const stato = fatti === M.length ? 'sup' : fatti ? 'parte' : no === M.length ? 'no' : 'prep';
    return { stato, fatti, tutti: M.length, testo: stato === 'parte' ? T(`In parte · ${fatti} di ${M.length}`) : T((STATI.find(s => s[0] === stato) || STATI[0])[1]) };
  }
  // cosa si perde togliendo «Superato» a un modulo (per la domanda di conferma)
  function perdite(m) {
    const p = [];
    if (MO().votoNum(m && m.voto) != null) p.push(T(`voto ${m.voto === '30L' ? '30 e lode' : m.voto}`));
    if (DATA.test((m && m.d) || '')) p.push(T(`data ${dIt(m.d)}`));
    return p;
  }
  // domanda unica per uno o più moduli: «Togli “Superato” da Biochimica (voto 28, data 12/01/2026)?»
  function domanda(L) {
    const r = L.filter(x => x.p.length).map(x => `«${x.n}» (${x.p.join(', ')})`);
    return r.length ? T(`Togli «Superato» da ${r.join(', ')}? Voto e data si cancellano.`) : '';
  }
  // cambia lo stato di un modulo; conferma(testo) → true/false. Restituisce il modulo nuovo, o null se non confermato.
  function cambiaModulo(m, stato, conferma) {
    const prima = statoModulo(m); if (prima === stato) return Object.assign({}, m);
    const n = Object.assign({}, m);
    if (prima === 'sup') {
      const q = domanda([{ n: m.n || m.nome || '', p: perdite(m) }]);
      if (q && !(conferma || (() => false))(q)) return null;
      delete n.sup; delete n.voto; delete n.d; delete n.scade;
    }
    delete n.no;
    if (stato === 'sup') n.sup = true;
    if (stato === 'no') n.no = true;
    return n;
  }
  // stato dell'esame intero: «Già superato» segna tutti i moduli (voti e date restano); tornando indietro si chiede
  // conferma per i moduli che hanno voto o data, tutti insieme. Restituisce l'esame nuovo, o null se non confermato.
  function cambiaEsame(e, stato, conferma) {
    const n = Object.assign({}, e), M = MO().moduli(e);
    if (!M.length) { delete n.no; if (stato === 'no') n.no = true; return n; }
    if (stato === 'sup') { n.moduli = (e.moduli || []).map(m => (m && m.n ? Object.assign({}, m, { sup: true, no: undefined }) : m)).map(pulito); return n; }
    const L = M.filter(m => MO().fatto(m)).map(m => ({ n: m.n, p: perdite(m) }));
    const q = domanda(L);
    if (q && !(conferma || (() => false))(q)) return null;
    n.moduli = (e.moduli || []).map(m => { if (!m || !m.n) return m; const x = Object.assign({}, m); delete x.sup; delete x.voto; delete x.d; delete x.scade; delete x.no; if (stato === 'no') x.no = true; return x; });
    return n;
  }
  const pulito = m => { const x = Object.assign({}, m); for (const k of Object.keys(x)) if (x[k] === undefined) delete x[k]; return x; };
  // CFU che mancano al totale dell'esame, da proporre all'ultimo modulo (null se non si sa o non manca niente)
  function cfuMancanti(e, i) {
    const tot = nc(e && e.cfu); if (!(tot > 0)) return null;
    const altri = (e.moduli || []).reduce((a, m, j) => a + (j === i ? 0 : nc(m && m.cfu)), 0), r = tot - altri;
    return r >= 0.5 && CF().multiplo(r) ? r : null;
  }
  // avviso (non blocca) se la somma dei CFU dei moduli non fa il totale
  function avvisoSomma(e) {
    const M = (e && e.moduli || []).filter(m => m && nc(m.cfu) > 0); if (!M.length || !(nc(e.cfu) > 0)) return '';
    const s = M.reduce((a, m) => a + nc(m.cfu), 0);
    // frase intera: la traduce la pagina (chiave «I CFU dei moduli fanno #, l'esame ne ha #.»)
    return Math.abs(s - nc(e.cfu)) < 1e-9 ? '' : `I CFU dei moduli fanno ${CF().mostra(s)}, l'esame ne ha ${CF().mostra(e.cfu)}.`;
  }

  /* pezzi di pagina: a ogni menu si passano gli attributi della pagina che lo usa (data-…), così ogni pagina
     salva a modo suo ma l'aspetto e le regole sono gli stessi */
  const menuStato = (cur, attrs, label) => `<select class="sm-stato" ${attrs || ''} aria-label="${H(label || T('Stato'))}">${STATI.map(([v, t]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${H(T(t))}</option>`).join('')}</select>`;
  const menuCfu = (cur, attrs, label, max) => `<select ${attrs || ''} aria-label="${H(label || 'CFU')}">${CF().opzioni(cur, max || 30)}</select>`;
  // voto e data di un modulo superato (vuoto se non è superato)
  const votoData = (m, aVoto, aData, nome) => statoModulo(m) !== 'sup' ? '' :
    `<label class="sm-f"><span class="small mut">${T('Voto')}</span><select ${aVoto} aria-label="${H(T('Voto') + ' ' + (nome || ''))}">${MO().opzioniVoto(m.voto)}</select></label>` +
    `<label class="sm-f"><span class="small mut">${T('Data')}</span><input type="date" ${aData} value="${H(m.d || '')}" aria-label="${H(T('Data') + ' ' + (nome || ''))}"></label>` +
    `<small class="mut">${T('Senza voto (idoneità): lascia «—».')}</small>`;
  // etichetta dello stato dell'esame («In parte · 1 di 2»)
  const etichetta = e => { const s = statoEsame(e); return s.tutti ? `<span class="small sm-et sm-${s.stato}">${H(s.testo)}</span>` : ''; };
  // conferma del browser, tradotta (nelle prove si sostituisce window.confirm)
  const conferma = q => { try { return root.confirm(q); } catch (e) { return false; } };

  return { STATI, statoModulo, statoEsame, perdite, domanda, cambiaModulo, cambiaEsame, cfuMancanti, avvisoSomma, menuStato, menuCfu, votoData, etichetta, conferma };
});
