/* Elenco di progetti e percorsi (PLAN-6, punto 4): la terza voce del menu per PhD (#progetti) e Curiosi (#percorsi).
   Un solo componente per tutti e due: crea, apre (pagina a schede comune, web/esame.js) e mostra lo stato.
   I dati stanno nel piano (web/lavori.js), quindi nella copia dei dati e in «Porta sul telefono». */
(() => {
const LAB = window.LAB, PI = window.PIANO, LV = window.LAVORI;
if (!LAB || !PI || !LV || !PI.lavori) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const TESTI = {
  progetto: { titolo: 'Progetti', sub: 'Le tue ricerche: in laboratorio, in archivio, in biblioteca o sul campo.', nuovo: 'Nuovo progetto', segnaposto: 'Titolo del progetto', vuoto: 'Ancora nessun progetto: scrivi il titolo e crealo.' },
  concorso: { titolo: 'Concorsi', sub: 'Concorsi pubblici, concorsi scuola, esami di Stato e abilitazioni, test di ammissione. Vale sempre il bando ufficiale.', nuovo: 'Nuovo concorso', segnaposto: 'Nome del concorso (es. Istruttore amministrativo, Comune di…)', vuoto: 'Ancora nessun concorso: scrivi il nome e scegli il tipo. Poi carichi il bando.' },
  percorso: { titolo: 'Percorsi', sub: 'Quello che vuoi imparare per piacere, una tappa alla volta.', nuovo: 'Nuovo percorso', segnaposto: 'Che cosa vuoi scoprire?', vuoto: 'Ancora nessun percorso: scrivi un argomento e crealo.' }
};
const STATI = { idea: 'Idea', attivo: 'Attivo', pausa: 'In pausa', concluso: 'Concluso' };
const tipo = () => LAB.lavoriTipo || (window.MODALITA.di(LAB.mode).terza.tipo) || 'progetto';
function render() {
  const t = tipo(), X = TESTI[t] || TESTI.progetto, L = PI.lavori.tutti(t).sort((a, b) => (b.mod || 0) - (a.mod || 0));
  $('lvT').textContent = T(X.titolo); $('lvSub').textContent = T(X.sub);
  $('lvBox').innerHTML = `<form class="row lvnuovo" data-lvnuovo="${t}"><label class="vh" for="lvN">${H(T(X.segnaposto))}</label>
      <input id="lvN" name="n" maxlength="120" placeholder="${H(T(X.segnaposto))}" required style="flex:1;min-width:200px">
      ${t === 'concorso' && window.CONCORSO ? `<label class="small">${H(T('Tipo'))} <select name="tipoC">${Object.entries(window.CONCORSO.TIPI).map(([k, v]) => `<option value="${k}">${H(T(v.nome))}</option>`).join('')}</select></label>` : ''}
      <button class="btn pri" type="submit">${H(T(X.nuovo))}</button></form>
    ${L.length ? `<ul class="lvlist">${L.map(v => `<li style="--c:${H(v.c)}"><a href="${H(LV.href(v.id))}"><b>${H(v.n)}</b>${v.stato ? ` <span class="chip">${H(T(STATI[v.stato] || v.stato))}</span>` : ''}${v.tipo === 'concorso' && window.CONCORSO ? ` <span class="chip">${H(T(window.CONCORSO.di(v.dati && v.dati.tipo).nome))}</span>` : ''}</a>
      <span class="small mut">${v.u.length} ${H(T(v.u.length === 1 ? 'argomento' : 'argomenti'))}${v.data ? ' · ' + H(PI.long(v.data)) : ''}</span></li>`).join('')}</ul>`
      : `<p class="small mut">${H(T(X.vuoto))}</p>`}`;
}
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-lvnuovo]'); if (!f) return;
  e.preventDefault();
  const n = f.elements.n.value.trim(); if (!n) return;
  const t = f.dataset.lvnuovo;
  const id = PI.lavori.crea(t, t === 'progetto' ? { n, stato: 'attivo' } : t === 'concorso' && window.CONCORSO ? { n, dati: { tipo: window.CONCORSO.tipoValido(f.elements.tipoC && f.elements.tipoC.value) } } : { n });
  location.hash = LV.href(id).slice(1);
});
LAB.show_lavori = render;
window.addEventListener('piano-update', () => { if ($('v-lavori') && !$('v-lavori').hidden) render(); });
window.LAVORIUI = { render };
})();
