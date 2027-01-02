/* Ore e turni: il calendario (docs/STRUTTURA.md). Lo stesso nella pagina di un'attività (#tirocinio/<codice>) e in quella di tutte
   (#tirocinio). La logica è in web/turni.js, il registro è quello del tirocinio (LAB.tirStore).
   TURNIUI.monta(host, { id, sotto(giorni) → html, cambiato() }): id vuoto = tutte le attività.
   Previsto = chiaro, tratteggiato; fatto = pieno, e solo allora conta. Ogni cambio si può annullare. */
(() => {
const LAB = window.LAB, PI = window.PIANO, TU = window.TURNI; if (!LAB || !LAB.tirStore || !TU) return;
const TIR = LAB.tirStore, H = LAB.H, T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const oggi = () => PI.today(), nf = x => String(Math.round((+x || 0) * 100) / 100).replace('.', ','), dIt = d => d.split('-').reverse().join('/');
const GG = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'], MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const V = { id: '', mese: '', sett: '', vista: 'mese', filtro: '', scelti: [], piu: false, mod: '', timbro: '', pronto: null, msg: '', prima: null, opz: {} };
let host = null;
const att = () => LAB.attivita(), reg = id => LAB.attDati(id, att().find(a => a.id === id)), veste = id => TU.veste(reg(id), Math.max(0, att().findIndex(a => a.id === id)));
const mostrate = () => att().filter(a => !V.filtro || a.id === V.filtro);
const voci = tutte => (tutte ? att() : mostrate()).flatMap(a => TU.voci(reg(a.id)).map(v => Object.assign(v, { a: a.id })));
const orario = v => (v.inizio ? v.inizio.replace(/^0|:00$/g, '').replace(/^$/, '0') + '–' + v.fine.replace(/^0|:00$/g, '') : nf(v.h) + ' h');
const pronto = id => TU.pronti(TIR.data).find(p => p.id === id), chiaro = c => { const n = parseInt(c.slice(1), 16), f = x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255) > .2; };
const nomeV = v => { const p = v.pr && pronto(v.pr); return p ? T(p.n) : ''; };
// ogni modifica passa da qui: salva, si può annullare, e le ore in alto si aggiornano
function fai(f, msg) { const prima = JSON.stringify(TIR.data); try { const r = f(); V.prima = prima; V.msg = msg || ''; TIR.save(); LAB.renderAtt(); if (V.opz.cambiato) V.opz.cambiato(); disegna(); return r == null ? true : r; } catch (e) { dici(e.message); return false; } }
const dici = t => { const m = host && (host.querySelector('[data-tgmsg]') || host.querySelector('.tu-m')); if (m) m.textContent = T(t); };
function annulla() { if (!V.prima) return; TIR.data = JSON.parse(V.prima); V.prima = null; V.msg = 'Tutto come prima.'; TIR.save(); LAB.renderAtt(); if (V.opz.cambiato) V.opz.cambiato(); disegna(); }

const chip = (v, lungo) => { const q = veste(v.a), p = V.filtro && v.pr && pronto(v.pr), c = p ? p.c : q.c, n = (att().find(a => a.id === v.a) || {}).n || '', acc = accav.has(v.id); return `<button type="button" class="tut st-${v.st}${acc ? ' acc' : ''}" draggable="${v.st !== 'f'}" data-tut="${H(v.a)}:${H(v.id)}" style="--c:${H(c)};--t:${chiaro(c) ? '#111' : '#fff'}" aria-label="${H([n, nomeV(v), orario(v), T(TU.STATI[v.st]), acc ? T('si accavalla') : ''].filter(Boolean).join(', '))}"><i aria-hidden="true">${v.st === 'f' ? '✓' : q.sg}</i><span>${H(orario(v))}</span>${lungo ? `<small>${H([nomeV(v), n].filter(Boolean).join(' · '))}</small>` : ''}</button>`; };
let accav = new Set();
const festivi = (da, a) => { try { return window.FESTIVITA.pause(window.NS_PROFILE || {}, da, a, { atenei: window.ATENEI, calendari: (window.CHIUSURE || {}).calendari }); } catch (e) { return []; } };
function griglia(L) {
  const sett = V.vista === 'sett', [da, a] = sett ? TU.settimana(V.sett) : TU.mese(V.mese), vuoti = sett ? 0 : (TU.pd(da).getDay() + 6) % 7, F = new Map(festivi(da, a).map(g => [g.data, g.nome])); let h = '<span></span>'.repeat(vuoti);
  for (let x = da; x <= a; x = TU.piu(x, 1)) {
    const G = L.filter(v => v.d === x), n = +x.slice(8), ore = G.filter(v => v.st === 'f').reduce((s, v) => s + TU.oreDi(v), 0);
    h += `<div class="tuc${x === oggi() ? ' oggi' : ''}${F.has(x) ? ' fes' : ''}" data-tgd="${x}"><button type="button" class="tug" data-tg="${x}" aria-pressed="${V.scelti.includes(x)}" aria-label="${n} ${T(MESI[+x.slice(5, 7) - 1])}${ore ? ', ' + nf(ore) + ' ' + T('ore') : ''}${F.has(x) ? ', ' + H(T(F.get(x))) : ''}">${sett ? `<small>${H(T(GG[(TU.pd(x).getDay() + 6) % 7]).slice(0, 3))}</small> ` : ''}${n}</button>${G.slice(0, sett ? 20 : 4).map(v => chip(v, sett)).join('')}${!sett && G.length > 4 ? `<small class="mut">+${G.length - 4}</small>` : ''}</div>`;
  }
  return `<div class="tuw${sett ? ' sett' : ''}" aria-hidden="true">${GG.map(x => `<span>${H(T(x).slice(0, 3))}</span>`).join('')}</div><div class="tugr${sett ? ' sett' : ''}${V.timbro ? ' tim' : ''}">${h}</div>`;
}
function somme(L) { const g = V.vista === 'sett' ? V.sett : V.mese === oggi().slice(0, 7) ? oggi() : V.mese + '-01', s = TU.somme(L, ...TU.settimana(g)), m = TU.somme(L, ...TU.mese(V.vista === 'sett' ? V.sett.slice(0, 7) : V.mese)), r = (t, x) => `<span><b>${H(T(t))}</b> ${nf(x.f)} ${H(T('ore fatte'))} · ${nf(x.p)} ${H(T('previste'))}</span>`; return `<p class="tu-s small">${r('Settimana', s)}${r('Mese', m)}</p>`; }
function daConfermare(L) { const P = L.filter(v => v.st === 'p' && v.d < oggi()); if (!P.length) return ''; return `<div class="tu-c"><b>${H(T('Turni passati da confermare'))} (${P.length})</b><ul>${P.slice(0, 6).map(v => `<li><span>${chip(v)} ${H(dIt(v.d))} <small class="mut" translate="no">${H((att().find(a => a.id === v.a) || {}).n)}</small></span><button type="button" class="btn sm pri" data-tuok="${H(v.a)}:${H(v.id)}">${H(T('Fatto'))}</button><button type="button" class="btn sm" data-tuas="${H(v.a)}:${H(v.id)}">${H(T('Assente'))}</button></li>`).join('')}</ul>${P.length > 1 ? `<button type="button" class="btn sm" data-tutuok="1">${H(T('Sono stati fatti tutti'))}</button>` : ''}</div>`; }
function prontiHtml() {
  const P = TU.pronti(TIR.data), e = V.pronto, f = e && e.id ? P.find(p => p.id === e.id) || {} : {};
  return `<div class="tu-p"><span class="small">${H(T('Turni pronti'))}</span>${P.map(p => `<button type="button" class="tupr" draggable="true" data-tupr="${H(p.id)}" aria-pressed="${V.timbro === p.id}" style="--c:${H(p.c)}"><i></i>${H(T(p.n))} <small>${H(orario(p))}</small></button>`).join('')}<button type="button" class="btn sm" data-tupn="1">${H(T('Nuovo turno pronto'))}</button>${V.timbro ? `<button type="button" class="btn sm" data-tupm="${H(V.timbro)}">${H(T('Modifica questo'))}</button>` : ''}</div>
    ${V.timbro ? `<p class="small" role="status">${H(T('Tocca i giorni dove metterlo; toccali di nuovo per toglierlo.'))} <button type="button" class="lnk" data-tupx="1">${H(T('Ho finito'))}</button></p>` : ''}
    ${e ? `<div class="tu-pf row"><label class="small">${H(T('Nome'))} <input data-tuf="n" maxlength="40" value="${H(f.n ? T(f.n) : '')}"></label><label class="small">${H(T('Inizio'))} <input type="time" data-tuf="inizio" value="${H(f.inizio || '08:00')}"></label><label class="small">${H(T('Fine'))} <input type="time" data-tuf="fine" value="${H(f.fine || '14:00')}"></label><label class="small">${H(T('Pausa (minuti)'))} <input type="number" data-tuf="pausa" min="0" max="600" step="5" value="${+f.pausa || 0}"></label><label class="small">${H(T('Colore'))} <input type="color" data-tuf="c" value="${H(f.c || TU.COLORI[0])}"></label><button type="button" class="btn sm pri" data-tufs="1">${H(T('Salva'))}</button>${f.id ? `<button type="button" class="btn sm" data-tufd="1">${H(T('Elimina'))}</button>` : ''}<button type="button" class="btn sm" data-tufx="1">${H(T('Annulla'))}</button><span class="small" data-tgmsg role="status"></span></div>` : ''}`;
}
function riga(v) {
  const n = (att().find(a => a.id === v.a) || {}).n, parte = (reg(v.a).parti || []).find(p => p.id === v.parte), k = `${H(v.a)}:${H(v.id)}`;
  return `<li>${chip(v)}<span class="tu-rt"><b>${H(T(TU.STATI[v.st]))}</b> · ${nf(v.h)} ${H(T('ore'))}${nomeV(v) ? ' · ' + H(nomeV(v)) : ''}${V.filtro ? '' : ` · <span translate="no">${H(n)}</span>`}${parte ? ' · ' + H(parte.n) : ''}${v.pausa ? ` · ${H(T('pausa'))} ${v.pausa} min` : ''}${accav.has(v.id) ? ` <b class="w">${H(T('si accavalla'))}</b>` : ''}${v.nota ? `<small translate="no">${H(v.nota)}</small>` : ''}</span><span class="row">${v.st !== 'f' ? `<button type="button" class="btn sm pri" data-tuok="${k}">${H(T('Fatto'))}</button>` : ''}<button type="button" class="btn sm" data-tumod="${k}">${H(T('Modifica'))}</button><button type="button" class="btn sm" data-tudel="${k}">${H(T('Togli'))}</button></span></li>`;
}
function giorno(L) {
  if (!V.scelti.length || V.timbro) return ''; const uno = V.scelti.length === 1, D = V.scelti[0], QUI = uno ? L.filter(v => v.d === D) : [], m = V.mod && QUI.find(v => v.a + ':' + v.id === V.mod), o = m || {}, A = V.filtro || o.a || V.att || (att()[0] || {}).id, parti = A ? reg(A).parti || [] : [], st = o.st || (V.scelti.every(x => x <= oggi()) ? 'f' : 'p');
  const serie = m && m.serie && m.st === 'p' && TU.daQui(reg(m.a), m).length > 1;
  return `<div class="tic" id="tpGiorno"><div class="row"><b>${uno ? H(T(GG[(TU.pd(D).getDay() + 6) % 7])) + ' ' + H(dIt(D)) : V.scelti.length + ' ' + H(T('giorni scelti'))}</b><span class="sp"></span><button type="button" class="btn" data-tchiudi aria-label="${H(T('Chiudi'))}">✕</button></div>
    ${QUI.length ? `<ul class="tu-l">${QUI.map(riga).join('')}</ul>` : ''}
    <div class="tu-f"><b class="small">${H(T(m ? 'Modifica il turno' : QUI.length ? 'Aggiungi un altro turno' : uno ? 'Segna un turno' : 'Lo stesso turno nei giorni scelti'))}</b>
    <div class="row">${V.filtro || m ? '' : `<label class="small">${H(T('Attività'))} <select data-tgatt>${att().map(a => `<option value="${H(a.id)}"${a.id === A ? ' selected' : ''}>${H(a.n)}</option>`).join('')}</select></label>`}
      <label class="small">${H(T('Turno pronto'))} <select data-tgpr><option value="">—</option>${TU.pronti(TIR.data).map(p => `<option value="${H(p.id)}"${p.id === o.pr ? ' selected' : ''}>${H(T(p.n))} ${H(orario(p))}</option>`).join('')}</select></label>
      <label class="small">${H(T('Inizio'))} <input type="time" data-tgi value="${H(o.inizio || '')}"></label><label class="small">${H(T('Fine'))} <input type="time" data-tgf value="${H(o.fine || '')}"></label><label class="small">${H(T('Pausa (minuti)'))} <input type="number" data-tgp min="0" max="600" step="5" value="${H(o.pausa || '')}"></label>
      <label class="small">${H(T('oppure solo le ore'))} <input type="number" data-tgh min="0.5" max="24" step="0.5" value="${H(o.inizio ? '' : o.h || '')}"></label>
      <label class="small">${H(T('Com\'è'))} <select data-tgst>${Object.entries(TU.STATI).map(([k, t]) => `<option value="${k}"${k === st ? ' selected' : ''}>${H(T(t))}</option>`).join('')}</select></label>
      ${parti.length ? `<label class="small">${H(T('Parte'))} <select data-tgparte><option value="">—</option>${parti.map(p => `<option value="${H(p.id)}"${p.id === o.parte ? ' selected' : ''}>${H(p.n)}</option>`).join('')}</select></label>` : ''}</div>
    <label class="small blk" data-tgnl${st === 'm' ? ' hidden' : ''}>${H(T('Lavoro svolto (facoltativo)'))} <textarea data-tgn rows="2" maxlength="600">${H(o.nota || '')}</textarea></label>
    <p class="small w" role="note">${H(T('Non scrivere nomi o dati dei pazienti e non fotografarli.'))}</p>
    ${m ? (serie ? `<label class="small">${H(T('Il turno si ripete: cambia'))} <select data-tgser><option value="uno">${H(T('Solo questo'))}</option><option value="qui">${H(T('Da qui in avanti'))}</option></select></label>` : '') : uno ? `<details class="small" data-tgr><summary>${H(T('Ripeti'))}</summary><div class="row">${GG.map((g, i) => `<label><input type="checkbox" value="${i + 1}"${i === (TU.pd(D).getDay() + 6) % 7 ? ' checked' : ''}> ${H(T(g).slice(0, 3))}</label>`).join('')}</div><div class="row"><label>${H(T('Fino al'))} <input type="date" data-tgal min="${D}"></label><label><input type="checkbox" data-tgfe checked> ${H(T('Salta i festivi'))}</label><label><input type="checkbox" data-tgch checked> ${H(T('Salta le chiusure'))}</label></div></details>` : ''}
    <div class="row"><button type="button" class="btn pri" data-tgsalva>${H(T(m ? 'Salva le modifiche' : 'Metti il turno'))}</button>${m ? `<button type="button" class="btn" data-tgno>${H(T('Annulla'))}</button>` : ''}<span class="small" data-tgmsg role="status"></span></div></div>${V.opz.sotto ? V.opz.sotto(V.scelti) : ''}</div>`;
}
function pianoHtml() {
  if (!PI || !window.EVENTI) return ''; const E = PI.st.eventi || [], A = mostrate(), da = A.filter(a => TU.daAggiornare(E, a, reg(a.id), oggi()) && (TU.impegni(a, reg(a.id), oggi()).length || reg(a.id).inPiano)), gia = A.filter(a => TU.delPiano(E, a.id).length);
  return `<details class="tic" data-tupiano${da.length ? ' open' : ''}><summary><b>${H(T('Nel Piano'))}</b> <span class="small mut">${H(T(da.length ? 'i turni sono cambiati: il Piano non lo sa ancora' : gia.length ? 'i turni tolgono tempo allo studio' : 'non ancora'))}</span></summary><p class="small mut">${H(T('I turni previsti tolgono tempo di studio nei loro giorni. Prima di cambiare il Piano vedi l\'anteprima; i giorni messi prima si sostituiscono, senza doppioni.'))}</p>
    <div class="row">${da.length ? `<button type="button" class="btn" data-tpprova>${H(T(gia.length ? 'Aggiorna nel Piano' : 'Metti nel Piano'))}</button>` : ''}${gia.length ? `<button type="button" class="btn" data-tptogli>${H(T('Togli dal Piano'))}</button>` : ''}<span class="small" data-tppmsg role="status"></span></div><div id="tpAnt"></div></details>`;
}
function disegna() {
  if (!host || !host.isConnected) return; const A = att(), L = voci(), tit = V.vista === 'sett' ? TU.settimana(V.sett).map(d => dIt(d).slice(0, 5)).join(' – ') : T(MESI[+V.mese.slice(5) - 1]) + ' ' + V.mese.slice(0, 4);
  accav = new Set(TU.accavallati(voci(true)).flat().map(v => v.id));
  const dove = document.activeElement && host.contains(document.activeElement) ? ['tg', 'tm', 'tupr', 'tuvista'].map(k => [k, document.activeElement.dataset[k]]).find(x => x[1]) : null, r = host.querySelector('[data-tgr]'), ap = r && r.open;
  const v0 = V.filtro && veste(V.filtro);
  host.innerHTML = `<div class="tu"><div class="tu-b"><div class="row"><button type="button" class="btn" data-tm="-1" aria-label="${H(T('Indietro'))}">‹</button><h2>${H(tit)}</h2><button type="button" class="btn" data-tm="1" aria-label="${H(T('Avanti'))}">›</button><button type="button" class="btn sm" data-tuo="1">${H(T('Oggi'))}</button></div>
      <div class="row"><span role="group" aria-label="${H(T('Vista'))}">${[['mese', 'Mese'], ['sett', 'Settimana']].map(([k, t]) => `<button type="button" class="btn sm${V.vista === k ? ' pri' : ''}" data-tuvista="${k}" aria-pressed="${V.vista === k}">${H(T(t))}</button>`).join('')}</span>
      ${A.length > 1 || !V.id ? `<label class="small">${H(T('Mostra'))} <select data-tufiltro><option value="">${H(T('Tutte le attività'))}</option>${A.map(a => `<option value="${H(a.id)}"${a.id === V.filtro ? ' selected' : ''}>${veste(a.id).sg} ${H(a.n)}</option>`).join('')}</select></label>` : ''}<button type="button" class="btn sm" data-tucond="1">${H(T('Condividi'))}</button><button type="button" class="btn sm" data-tbda="ti:${H(V.filtro)}">${H(T('Apri come tabella'))}</button></div></div>
    ${somme(L)}${V.filtro ? `<div class="row small"><label>${H(T('Colore'))} <input type="color" data-tuc value="${H(v0.c)}"></label><label>${H(T('Segno'))} <select data-tusg>${TU.SEGNI.map(s => `<option${s === v0.sg ? ' selected' : ''}>${s}</option>`).join('')}</select></label></div>` : `<p class="tu-le small">${A.map(a => { const q = veste(a.id); return `<span><i style="color:${H(q.c)}">${q.sg}</i> <span translate="no">${H(a.n)}</span></span>`; }).join('')}</p>`}
    ${daConfermare(L)}${prontiHtml()}<label class="small"><input type="checkbox" data-tpiu${V.piu ? ' checked' : ''}> ${H(T('Più giorni: scegli i giorni e segnali insieme'))}</label>
    <p class="small tu-m" role="status">${H(T(V.msg))}${V.prima ? ` <button type="button" class="lnk" data-tuann="1">${H(T('Annulla'))}</button>` : ''}</p>${griglia(L)}${giorno(L)}${pianoHtml()}</div>`;
  if (ap && host.querySelector('[data-tgr]')) host.querySelector('[data-tgr]').open = true;
  if (dove) { const x = host.querySelector(`[data-${dove[0]}="${dove[1]}"]`); if (x) x.focus({ preventScroll: true }); }
}
const pezzo = s => { const i = s.indexOf(':'); return [s.slice(0, i), s.slice(i + 1)]; };
function metti(giorni, pr, a) { const p = pronto(pr), id = a || V.filtro || V.att || (att()[0] || {}).id; if (!p || !id) return; return fai(() => { for (const g of giorni) TU.metti(reg(id), { d: g, inizio: p.inizio, fine: p.fine, pausa: p.pausa, pr, st: 'p' }); }, 'Turno messo come previsto.'); }
function salvaGiorno() {
  const P = host.querySelector('#tpGiorno'), q = s => P.querySelector(s), val = s => (q(s) ? q(s).value : ''), v = { inizio: val('[data-tgi]'), fine: val('[data-tgf]'), pausa: +val('[data-tgp]') || 0, h: 0, pr: val('[data-tgpr]'), parte: val('[data-tgparte]'), nota: val('[data-tgn]'), st: val('[data-tgst]') };
  if (!v.inizio && !v.fine) { v.h = +val('[data-tgh]'); v.pausa = 0; } else if (!v.inizio || !v.fine) return dici('Inizio, fine e pausa non tornano.');
  if (V.mod) { const [a, id] = pezzo(V.mod), o = TU.trova(reg(a), id); if (!o) return; const qui = val('[data-tgser]') === 'qui' ? TU.daQui(reg(a), o) : [o]; if (fai(() => { for (const x of qui) TU.metti(reg(a), Object.assign({}, x, v)); V.mod = ''; }, qui.length > 1 ? 'Turni cambiati da qui in avanti.' : 'Turno cambiato.')) return; return; }
  const a = val('[data-tgatt]') || V.filtro || (att()[0] || {}).id; V.att = a; let G = V.scelti, serie = ''; const al = val('[data-tgal]'), R = q('[data-tgr]');
  if (al && R) { const g = [...R.querySelectorAll('.row:first-of-type input:checked')].map(x => +x.value), F = festivi(V.scelti[0], al), salta = new Set(F.filter(x => (x.tipo === 'chiusura' ? q('[data-tgch]').checked : q('[data-tgfe]').checked)).map(x => x.data)); G = TU.ripeti(V.scelti[0], al, g, salta); if (!G.length) return dici('In quelle date non c\'è nessun giorno da segnare.'); serie = TU.nid(); }
  fai(() => { for (const g of G) TU.metti(reg(a), Object.assign({ d: g, serie }, v, serie && v.st === 'f' && g > oggi() ? { st: 'p' } : {})); if (!V.piu) V.scelti = G.length > 1 ? [] : V.scelti; else V.scelti = []; }, G.length > 1 ? 'Turni messi.' : 'Turno messo.');
}
async function togli(k) {
  const [a, id] = pezzo(k), v = TU.trova(reg(a), id); if (!v) return; const Q = TU.daQui(reg(a), v); let tutti = false;
  if (Q.length > 1) { const r = await window.CHIEDI({ titolo: 'Il turno si ripete', campi: [{ k: 'q', t: 'Togli', tipo: 'scelta', voci: [['uno', 'Solo questo'], ['qui', 'Da qui in avanti']] }], si: 'Togli' }); if (!r) return; tutti = r.q === 'qui'; }
  fai(() => { for (const x of tutti ? Q : [v]) TU.togli(reg(a), x.id); if (V.mod === k) V.mod = ''; }, tutti ? 'Turni tolti.' : 'Turno tolto.');
}
function piano(via) {
  const A = mostrate(), prova = st => { let E = st.eventi || []; for (const a of A) E = TU.conTurni(E, a, via ? {} : reg(a.id), oggi()); st.eventi = window.EVENTI.pulisci(E); }, m = t => { const x = host.querySelector('[data-tppmsg]'); if (x) x.textContent = T(t); };
  const altri = (PI.st.eventi || []).length, n = via ? 0 : A.reduce((s, a) => s + TU.impegni(a, reg(a.id), oggi()).length, 0); if (altri + n > 990) return m('Ci sono troppi impegni nel Piano: metti un\'attività alla volta.');
  const fatto = () => { for (const a of A) { if (via) delete reg(a.id).inPiano; else reg(a.id).inPiano = true; } TIR.save(); disegna(); m(via ? 'Tolto dal Piano.' : 'Fatto: il Piano tiene conto dei turni.'); };
  let r = null; try { r = PI.anteprima(prova); } catch (e) { r = null; } const tocca = r && JSON.stringify(r.prima.sess) !== JSON.stringify(r.dopo.sess), OR = window.ORGANIZZA;
  if (tocca && OR && OR.anteprima) OR.anteprima(host.querySelector('#tpAnt'), via ? 'Turni tolti dal Piano' : 'Turni nel Piano', prova, fatto); else { PI.applica(prova); fatto(); }
}
const dentro = e => host && host.isConnected && e.target.closest && host.contains(e.target);
document.addEventListener('click', e => {
  if (!dentro(e)) return; const b = e.target.closest('button'), d = b ? b.dataset : {};
  if (d.tm) { const n = +d.tm; if (V.vista === 'sett') { V.sett = TU.piu(V.sett, 7 * n); V.mese = V.sett.slice(0, 7); } else { const x = TU.pd(V.mese + '-01'); x.setMonth(x.getMonth() + n); V.mese = TU.ds(x).slice(0, 7); V.sett = V.mese + '-01'; } disegna(); return; }
  if (d.tuo) { V.mese = oggi().slice(0, 7); V.sett = oggi(); disegna(); return; } if (d.tuvista) { V.vista = d.tuvista; if (V.vista === 'sett') V.sett = V.scelti[0] || (V.mese === oggi().slice(0, 7) ? oggi() : V.mese + '-01'); disegna(); return; }
  if (d.tuann) return annulla(); if (d.tucond) { window.CONDIVIDI.apri('ti:' + V.filtro); return; }
  if (d.tuok) { const [a, id] = pezzo(d.tuok); fai(() => { TU.conferma(reg(a), id); }, 'Confermato: adesso conta.'); return; } if (d.tuas) { const [a, id] = pezzo(d.tuas); fai(() => { TU.metti(reg(a), Object.assign(TU.trova(reg(a), id), { st: 'a' })); }, 'Segnato come assente: non conta.'); return; }
  if (d.tutuok) { const P = voci().filter(v => v.st === 'p' && v.d < oggi()); fai(() => { for (const v of P) TU.conferma(reg(v.a), v.id); }, 'Confermati: adesso contano.'); return; }
  if (d.tudel) { togli(d.tudel); return; } if (d.tumod || d.tut) { const k = d.tumod || d.tut, [a, id] = pezzo(k), v = TU.trova(reg(a), id); if (!v) return; V.timbro = ''; V.piu = false; V.scelti = [v.d]; V.mod = d.tumod ? k : V.mod === k ? k : ''; disegna(); vai(); return; }
  if (d.tupr) { V.timbro = V.timbro === d.tupr ? '' : d.tupr; V.pronto = null; V.scelti = []; V.mod = ''; disegna(); return; } if (d.tupx) { V.timbro = ''; disegna(); return; } if (d.tupn) { V.pronto = {}; disegna(); host.querySelector('[data-tuf=n]').focus(); return; } if (d.tupm) { V.pronto = { id: d.tupm }; disegna(); return; } if (d.tufx) { V.pronto = null; disegna(); return; }
  if (d.tufs) { const o = { id: V.pronto.id }; host.querySelectorAll('[data-tuf]').forEach(i => { o[i.dataset.tuf] = i.value; }); fai(() => { TU.mettiPronto(TIR.data, o); V.pronto = null; }, 'Turno pronto salvato.'); return; } if (d.tufd) { fai(() => { TU.togliPronto(TIR.data, V.pronto.id); V.pronto = null; V.timbro = ''; }, 'Turno pronto eliminato. I turni già messi restano.'); return; }
  if (b && b.matches('[data-tgsalva]')) return salvaGiorno(); if (b && b.matches('[data-tgno]')) { V.mod = ''; disegna(); return; } if (b && b.matches('[data-tchiudi]')) { V.scelti = []; V.mod = ''; disegna(); return; } if (b && b.matches('[data-tpprova]')) return piano(false); if (b && b.matches('[data-tptogli]')) return piano(true);
  const c = e.target.closest('[data-tgd]'); if (!c || (b && !d.tg)) return; const x = c.dataset.tgd;
  if (V.timbro) { const a = V.filtro || V.att || (att()[0] || {}).id, g = TU.voci(reg(a)).find(v => v.d === x && v.pr === V.timbro && v.st === 'p'); if (g) fai(() => { TU.togli(reg(a), g.id); }, 'Turno tolto.'); else metti([x], V.timbro); return; }
  V.mod = ''; V.scelti = V.piu ? (V.scelti.includes(x) ? V.scelti.filter(y => y !== x) : V.scelti.concat([x]).sort()) : V.scelti[0] === x && V.scelti.length === 1 ? [] : [x]; disegna(); if (!V.piu) vai();
});
const vai = () => { const p = host.querySelector('#tpGiorno'); if (p && p.scrollIntoView) p.scrollIntoView({ block: 'nearest' }); };
document.addEventListener('change', e => {
  if (!dentro(e)) return; const t = e.target, d = t.dataset;
  if (d.tufiltro != null) { V.filtro = t.value; V.scelti = []; V.mod = ''; disegna(); } else if (d.tpiu != null) { V.piu = t.checked; V.timbro = ''; V.scelti = V.piu ? V.scelti.filter(x => !voci().some(v => v.d === x)) : V.scelti.slice(-1); disegna(); } else if (d.tuc != null) fai(() => { reg(V.filtro).c = t.value; }, ''); else if (d.tusg != null) fai(() => { reg(V.filtro).sg = t.value; }, '');
  else if (d.tgpr != null) { const p = pronto(t.value), q = s => host.querySelector(s); if (p) { q('[data-tgi]').value = p.inizio; q('[data-tgf]').value = p.fine; q('[data-tgp]').value = p.pausa || ''; q('[data-tgh]').value = ''; } } else if (d.tgst != null) host.querySelector('[data-tgnl]').hidden = t.value === 'm'; else if (d.tgatt != null) { V.att = t.value; disegna(); }
});
// trascinare: un turno pronto su un giorno, o un turno già messo su un altro giorno
document.addEventListener('dragstart', e => { if (!dentro(e)) return; const b = e.target.closest('[data-tupr],[data-tut]'); if (b) { e.dataTransfer.setData('application/x-memoria-turno', b.dataset.tupr ? 'p|' + b.dataset.tupr : 't|' + b.dataset.tut); e.dataTransfer.effectAllowed = 'copyMove'; } });
document.addEventListener('dragover', e => { if (!dentro(e) || ![...((e.dataTransfer || {}).types || [])].includes('application/x-memoria-turno')) return; const c = e.target.closest('[data-tgd]'); host.querySelectorAll('.tuc.su').forEach(x => x !== c && x.classList.remove('su')); if (c) { e.preventDefault(); c.classList.add('su'); } });
document.addEventListener('drop', e => { if (!dentro(e)) return; const s = e.dataTransfer.getData('application/x-memoria-turno'), c = e.target.closest('[data-tgd]'); if (!s || !c) return; e.preventDefault(); const x = c.dataset.tgd, k = s.slice(2); if (s[0] === 'p') { metti([x], k); return; } const [a, id] = pezzo(k); fai(() => { const v = TU.trova(reg(a), id); if (v && v.st !== 'f') TU.metti(reg(a), Object.assign(v, { d: x })); }, 'Turno spostato.'); });

/* ---------- Condividi: il foglio delle presenze del mese, i turni previsti, il lavoro svolto, il calendario ---------- */
const C = window.CONDIVIDI;
if (C) C.registra('ti', (id, im) => {
  const A = att().filter(a => !id || a.id === id); if (!A.length) return null; const m = V.mese || oggi().slice(0, 7), [da, a] = TU.mese(m), L = A.flatMap(x => TU.voci(reg(x.id)).map(v => Object.assign(v, { n: x.n }))).sort((x, y) => (x.d + (x.inizio || '') < y.d + (y.inizio || '') ? -1 : 1)), M = L.filter(v => v.d >= da && v.d <= a), F = M.filter(v => v.st === 'f'), P = M.filter(v => v.st === 'p'), S = M.filter(v => 'amr'.includes(v.st)), una = A.length === 1, tot = F.reduce((s, v) => s + TU.oreDi(v), 0);
  const tab = (R, coda) => [[['Giorno', 'Inizio', 'Fine', 'Pausa', 'Ore'].map(T).concat(una ? [] : [T('Attività')], coda ? [T(coda)] : []), ...R.map(v => [dIt(v.d), v.inizio || '', v.fine || '', v.pausa ? v.pausa + ' min' : '', nf(v.h)].concat(una ? [] : [v.n], coda ? [''] : []))]][0], d = una ? reg(A[0].id) : {};
  const X = [{ k: 'f', t: 'Foglio delle presenze', n: F.length, titolo: false, blocchi: [{ tab: tab(F, 'Firma'), nome: T('Presenze') }, { p: T('Totale del mese') + ': ' + nf(tot) + ' ' + T('ore') + '. ' + T('La notte conta nel giorno in cui comincia.') }, { p: T('Firma di chi svolge le ore') + ': ______________________________' }, { p: T('Firma di chi segue le ore') + ': ______________________________' }] }];
  if (P.length) X.push({ k: 'p', t: 'Turni previsti', n: P.length, blocchi: [{ tab: tab(P) }] }); const N = F.filter(v => v.nota); if (N.length) X.push({ k: 'n', t: 'Lavoro svolto', n: N.length, privato: 1, blocchi: N.map(v => ({ p: dIt(v.d) + ': ' + v.nota })) }); if (S.length) X.push({ k: 's', t: 'Assenze', n: S.length, privato: 1, blocchi: S.map(v => ({ li: dIt(v.d) + ' · ' + T(TU.STATI[v.st]) })) });
  if (im && im.length) X.push({ k: 'i', t: 'Immagini allegate', n: im.length, privato: 1, blocchi: im });
  const ev = s => L.filter(v => TU.vera(v.d)).filter(v => (v.st === 'f' && s.has('f')) || (v.st === 'p' && s.has('p'))).map(v => ({ uid: 'turno-' + v.id, t: [nomeV(v), v.n].filter(Boolean).join(' · '), d: v.d, ora: v.inizio || '', min: TU.orologio(v) }));
  return { nome: T('Presenze') + ' - ' + (una ? A[0].n + ' - ' : '') + T(MESI[+m.slice(5) - 1]) + ' ' + m.slice(0, 4), sotto: una ? [d.sede, d.tutor && T('Tutor') + ': ' + d.tutor].filter(Boolean).join(' · ') : '', parti: X, extra: { ics: ['Calendario', 'ics', 'text/calendar', s => window.CONDIVIDERE.ics(ev(s), T('Turni'))] } };
});
window.TURNIUI = { stato: V, disegna, monta: (h, o) => { const id = (o && o.id) || ''; if (host !== h || V.id !== id || !V.mese) Object.assign(V, { id, filtro: id, scelti: [], mod: '', timbro: '', pronto: null, piu: false, msg: '', prima: null, mese: V.mese || oggi().slice(0, 7), sett: V.sett || oggi() }); host = h; V.opz = o || {}; disegna(); } };
})();
