/* «Lo zaino per chi arriva» nell'app (PLAN-11, punto 9). Logica in web/zaino.js.
   - Dopo la scena 23 («Da quassù si vedono altre montagne. Una è spenta.») e, prima della laurea, dalla pagina di un
     esame superato: si scelgono le proprie lezioni (Studia › Spiegalo a qualcuno) e diventano un file solo.
   - Chi apre il file (Spiegalo a qualcuno › Apri) trova le lezioni fra quelle ricevute; nel prato della mappa ci sono
     luci accese da un'altra persona, accanto all'argomento che si chiama come il loro. Non contano come cose che si
     sanno: non toccano padronanza, stato del gioco o piano. Niente spiegazioni dei simboli, premi o conteggi. */
(() => {
const PI = window.PIANO, Z = window.ZAINO;
if (!PI || !Z) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = s => window.I18N ? window.I18N.t(s) : s;
const SOPR = 'memoria.lezione.soprannome';
const mie = ex => Object.entries(PI.st.lezioniMie || {}).filter(([, v]) => v && !v.via && (v.testo || (v.domande || []).length) && (!ex || v.ex === ex || (PI.E[v.ex] && PI.E[v.ex].padre === ex)));
const RIC = () => { if (!PI.st.lezioni || typeof PI.st.lezioni !== 'object') PI.st.lezioni = {}; return PI.st.lezioni; };
const argDi = v => { const e = PI.E[v.ex]; const u = e && (e.u || []).find(x => x[2] === v.uid); return u ? u[0] : ''; };
let pop = null, ante = null, chiDaDove = null;
function apri(ex) {
  chiDaDove = document.activeElement;
  if (!pop) { pop = document.createElement('div'); pop.id = 'znPop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-labelledby', 'znTit'); document.body.appendChild(pop);
    pop.addEventListener('click', clic); pop.addEventListener('keydown', e => { if (e.key === 'Escape') chiudi(); }); }
  const L = mie(ex);
  let so = ''; try { so = localStorage.getItem(SOPR) || ''; } catch (e) { so = ''; }
  pop.innerHTML = `<h3 id="znTit">${T('Lo zaino per chi arriva')}</h3>
    ${L.length ? `<p class="small">${T('Scegli le lezioni da lasciare a chi comincia adesso. Diventano un file solo, che mandi tu.')}</p>
    <fieldset class="spfs"><legend class="small">${T('Le tue lezioni')}</legend>${L.map(([id, v]) => `<label class="chk small"><input type="checkbox" data-znl="${H(id)}" checked> ${H(v.titolo || T('Lezione'))}${argDi(v) ? ' <span class="mut">· ' + H(argDi(v)) + '</span>' : ''}</label>`).join('')}</fieldset>
    <label class="small">${T('Il tuo nome nel file (facoltativo)')} <input data-znda="1" maxlength="40" value="${H(so)}"></label>
    <div class="row"><button type="button" class="btn pri" data-znok="1">${T('Prepara lo zaino')}</button><button type="button" class="btn" data-znno="1">${T('Annulla')}</button></div>`
    : `<p class="small">${T('Non hai ancora lezioni da lasciare: le prepari in Studia › Spiegalo a qualcuno.')}</p><div class="row"><a class="btn pri" href="#spiega" data-znno="1">${T('Spiegalo a qualcuno')}</a><button type="button" class="btn" data-znno="1">${T('Chiudi')}</button></div>`}
    <p class="small" role="status" data-znmsg="1"></p>`;
  pop.hidden = false; const f = pop.querySelector('input, a, button'); if (f) f.focus();
}
function chiudi() { if (pop) pop.hidden = true; if (chiDaDove && chiDaDove.focus) try { chiDaDove.focus(); } catch (e) {} }
function clic(e) {
  const b = e.target.closest('[data-znok],[data-znno]'); if (!b) return;
  if (b.dataset.znno) { chiudi(); return; }
  const scelte = [...pop.querySelectorAll('[data-znl]:checked')].map(x => x.dataset.znl), M = PI.st.lezioniMie || {};
  if (!scelte.length) { pop.querySelector('[data-znmsg]').textContent = T('Scegli almeno una lezione.'); return; }
  const da = pop.querySelector('[data-znda]').value.trim(); try { localStorage.setItem(SOPR, da); } catch (x) {}
  const voci = scelte.map(id => Object.assign({ id }, M[id])).map(v => ({ argomento: argDi(v), lezione: window.LEZIONEUI.lezioneDi(Object.assign({}, v, { soprannome: da || v.soprannome, parole: v.parole || [], carte: v.carte || [], domande: v.domande || [] })) }));
  const o = Z.crea(voci, da), bl = new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' }), u = URL.createObjectURL(bl), a = document.createElement('a');
  a.href = u; a.download = 'lo-zaino-per-chi-arriva.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => { try { URL.revokeObjectURL(u); } catch (x) {} }, 2000);
  pop.querySelector('[data-znmsg]').textContent = T('File pronto: mandalo tu, come vuoi.');
}
// aprire uno zaino: dal pulsante «Apri» di Spiegalo a qualcuno (web/lezioneui.js chiede prima qui)
function prova(testo) {
  let tipo = ''; try { tipo = (JSON.parse(testo) || {}).tipo; } catch (e) { return false; }
  if (tipo !== Z.TIPO) return false;
  const r = Z.leggi(testo), box = $('spAnte'); if (!box) return true; box.hidden = false;
  if (!r.ok) { ante = null; box.innerHTML = `<p class="small w">${H(T(r.errore))}</p>`; return true; }
  ante = r.zaino;
  box.innerHTML = `<h3>${T('Lo zaino per chi arriva')}</h3><p class="small">${r.zaino.da ? T('Preparato da') + ' <b>' + H(r.zaino.da) + '</b>' : T('Senza soprannome')}</p>
    ${(r.avvisi || []).map(a => `<p class="small w">${H(T(a))}</p>`).join('')}
    <ul class="small">${r.zaino.voci.map(v => `<li><b>${H(v.lezione.titolo)}</b>${v.argomento ? ' · ' + H(v.argomento) : ''}</li>`).join('')}</ul>
    <div class="row"><button type="button" class="btn pri" data-znaccetta="1">${T('Apri lo zaino')}</button><button type="button" class="btn" data-znrifiuta="1">${T('Lascia stare')}</button></div>`;
  return true;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-znapri],[data-znaccetta],[data-znrifiuta],[data-gialtrui],[data-znlez]'); if (!b) return; const d = b.dataset;
  if (d.znapri != null) { apri(d.znapri); return; }
  if (d.znrifiuta) { ante = null; $('spAnte').hidden = true; $('spAnte').innerHTML = ''; return; }
  if (d.znaccetta && ante) {
    const oggi = PI.today(), ora = Date.now();
    for (const v of ante.voci) RIC()[v.lezione.id] = { lez: v.lezione, at: oggi, ts: ora, luci: true, arg: v.argomento };
    ante = null; PI.save(); $('spAnte').hidden = true; $('spAnte').innerHTML = '';
    if (window.LEZIONEUI && window.LEZIONEUI.elenco) window.LEZIONEUI.elenco();
    const m = $('spMsg'); if (m) m.textContent = T('Le lezioni sono fra quelle ricevute.');
    window.dispatchEvent(new Event('memoria-mappa'));
    return;
  }
  if (d.gialtrui) { info(d.gialtrui); return; }
  if (d.znlez) { location.hash = '#spiega'; setTimeout(() => { if (window.LEZIONEUI && window.LEZIONEUI.vista) window.LEZIONEUI.vista(d.znlez); const v = $('spVista'); if (v && v.scrollIntoView) v.scrollIntoView({ block: 'start' }); }, 60); }
});
document.addEventListener('keydown', e => { const g = e.target.closest && e.target.closest('[data-gialtrui]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); info(g.dataset.gialtrui); } });
function info(id) {
  const x = RIC()[id], box = $('pfMappa'); if (!x || x.via || !box) return;
  let el = box.querySelector('.gi-altrui-info'); if (!el) { el = document.createElement('div'); el.className = 'gi gi-altrui-info'; el.setAttribute('aria-live', 'polite'); const sc = box.querySelector('.mp-scroll'); if (sc) sc.after(el); else box.append(el); }
  el.innerHTML = `<p><b>${H(x.lez.titolo)}</b>${x.arg ? ' · ' + H(x.arg) : ''}</p><p class="small mut">${x.lez.da ? H(x.lez.da) : ''}</p><div class="row"><button type="button" class="btn sm pri" data-znlez="${H(id)}">${T('Apri la lezione')}</button></div>`;
}
// sulla mappa: lanterne accese da un'altra persona, nel prato o accanto alla tappa dell'argomento che si chiama come il loro
function sullaMappa(L) {
  const LU = Z.luci(PI.st.lezioni); if (!LU.length || !L || !L.P || !L.P.length) return '';
  const usati = {}; let h = '';
  const start = (L.sent && L.sent[0]) || [L.P[0].x, L.P[0].y + 40];
  for (const l of LU) {
    const p = Z.posto(PI.E, l.arg, l.titolo), tappa = p && L.P.find(q => q.t && q.t.k === p.ex);
    const chiave = tappa ? p.ex : '_prato', j = usati[chiave] = (usati[chiave] || 0) + 1; if (j > 6) continue;
    const x = tappa ? tappa.x + 34 + (j - 1) % 3 * 12 : start[0] - 30 + (j - 1) * 14, y = tappa ? tappa.y - 6 - Math.floor((j - 1) / 3) * 14 : start[1] - 8;
    h += `<g class="gi-tocco gi-altrui" tabindex="0" role="button" data-gialtrui="${H(l.id)}" aria-label="${H(l.titolo)}"><title>${H(l.titolo)}${l.arg ? ' · ' + H(l.arg) : ''}</title><rect x="${(x - 12).toFixed(1)}" y="${(y - 20).toFixed(1)}" width="24" height="24" class="gi-area"/><path d="M${x.toFixed(1)} ${y.toFixed(1)} v-6" class="gi-palo"/><circle cx="${x.toFixed(1)}" cy="${(y - 8).toFixed(1)}" r="3.2" class="gi-luce gi-luce-altrui"/></g>`;
  }
  return h;
}
window.ZAINOUI = { apri, prova, sullaMappa, info };
})();
