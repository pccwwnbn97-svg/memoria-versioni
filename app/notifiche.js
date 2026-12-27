/* Notifiche con flashcard: una carta in scadenza (PIANO.due) come notifica sul computer, solo la domanda.
   Al clic (o tornando sulla pagina poco dopo) si apre la carta: si scopre la risposta e si valuta con PIANO.gradeCard.
   Mai mentre si studia: timer della sessione in corso o in pausa da meno di 30 minuti, cronometro dello studio libero
   attivo, orale simulato in uso negli ultimi 20 minuti, video in riproduzione. Mai nel giorno di un esame.
   Impostazioni: spente di base, fascia oraria, massimo al giorno (3), almeno 2 ore tra una e l'altra.
   Con più schede aperte ne parte una sola (prenotazione in localStorage).
   Arrivano solo mentre la pagina è aperta: niente server push. */
(() => {
const PI = window.PIANO;
if (!PI) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ORA = 36e5, K_ULTIMA = 'memoria-carte-ultima', K_GIORNO = 'memoria-carte-giorno', K_PRENOTA = 'memoria-carte-prenota';
const scheda = Math.random().toString(36).slice(2);
const LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
const leggi = (k, d) => { try { return JSON.parse(LS.getItem(k)) || d; } catch (e) { return d; } };
const scrivi = (k, v) => { try { LS.setItem(k, JSON.stringify(v)); } catch (e) {} };

function imp() {
  const st = PI.st;
  if (!st.notCarte || typeof st.notCarte !== 'object') st.notCarte = {};
  const o = st.notCarte;
  if (typeof o.on !== 'boolean') o.on = false;
  if (!/^\d\d:\d\d$/.test(o.da || '')) o.da = '09:00';
  if (!/^\d\d:\d\d$/.test(o.a || '')) o.a = '21:00';
  o.max = Math.min(10, Math.max(1, +o.max || 3));
  o.gap = Math.max(2, +o.gap || 2);
  return o;
}
const hm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const nellaFascia = (o, d) => { const x = hm(d); return o.da <= o.a ? x >= o.da && x < o.a : x >= o.da || x < o.a; };

// perché adesso no (stringa vuota = si può)
function motivo(now) {
  now = now || new Date();
  const o = imp(), t = PI.today(), tm = PI.tm, fw = PI.fw, P = PI.P;
  if (!o.on) return 'spente';
  if (P && P.exams && P.exams[t]) return 'giorno d\'esame';
  if (tm && tm.run) return 'sessione in corso';
  if (tm && !tm.run && tm.pausaDa && now - tm.pausaDa < 30 * 6e4) return 'sessione in pausa da meno di 30 minuti';
  if (fw && fw.run) return 'studio libero in corso';
  if (window.NS_ORALE_ATTIVO && now - window.NS_ORALE_ATTIVO < 20 * 6e4) return 'orale in corso';
  if (window.NS_VIDEO_ATTIVO || [...document.querySelectorAll('video')].some(v => !v.paused)) return 'video in corso';
  if (!nellaFascia(o, now)) return 'fuori dalla fascia oraria';
  const g = leggi(K_GIORNO, {}); if (g.d === t && g.n >= o.max) return 'massimo del giorno raggiunto';
  if (now - (+leggi(K_ULTIMA, 0) || 0) < o.gap * ORA) return 'meno di ' + o.gap + ' ore dall\'ultima';
  if (!PI.due().length) return 'nessuna carta in scadenza';
  return '';
}
function scegli() {
  const L = PI.due(), ult = leggi(K_GIORNO, {}).k;
  const x = L.find(([k]) => k !== ult) || L[0];
  return x ? { k: x[0], c: x[1] } : null;
}
let aperta = null;
async function tick(now) {
  now = now || new Date();
  if (motivo(now)) return false;
  // una sola scheda: prenota, aspetta un attimo, controlla di aver vinto
  scrivi(K_PRENOTA, { s: scheda, t: +now });
  await new Promise(r => setTimeout(r, 60));
  const p = leggi(K_PRENOTA, {});
  if (p.s !== scheda || motivo(now)) return false;
  const x = scegli(); if (!x) return false;
  const t = PI.today(), g = leggi(K_GIORNO, {});
  scrivi(K_ULTIMA, +now); scrivi(K_GIORNO, { d: t, n: (g.d === t ? g.n : 0) + 1, k: x.k });
  aperta = { k: x.k, t: +now };
  const ok = await PI.notify(String(x.c.q).slice(0, 240), 'Flashcard', () => apri(x.k));
  return ok;
}
// tornando sulla pagina entro 10 minuti dalla notifica: dove la piattaforma non passa il clic
window.addEventListener('focus', () => { if (aperta && Date.now() - aperta.t < 10 * 6e4 && !box) apri(aperta.k); });

let box = null;
function apri(k) {
  aperta = null;
  const c = PI.cardsAll()[k]; if (!c || box) return;
  box = document.createElement('div'); box.className = 'momento-sfondo';
  box.innerHTML = `<div class="momento card" role="dialog" aria-modal="true" aria-labelledby="ncT">
    <h3 id="ncT">Flashcard</h3><p class="momento-testo" translate="no">${H(c.q)}</p>
    <div id="ncA" hidden><p class="small mut">Risposta</p><p translate="no">${H(c.a)}</p></div>
    <div class="row"><button type="button" class="btn pri" data-nc="show">Mostra la risposta</button><button type="button" class="btn" data-nc="si" hidden>La sapevo</button><button type="button" class="btn" data-nc="no" hidden>Da ripassare</button><span class="sp"></span><button type="button" class="btn" data-nc="chiudi">Più tardi</button></div></div>`;
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-nc]'); if (!b) return;
    const a = b.dataset.nc;
    if (a === 'show') { box.querySelector('#ncA').hidden = false; b.hidden = true; box.querySelector('[data-nc="si"]').hidden = box.querySelector('[data-nc="no"]').hidden = false; box.querySelector('[data-nc="si"]').focus(); return; }
    if (a === 'si' || a === 'no') PI.gradeCard(k, a === 'si');
    box.remove(); box = null;
  });
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { box.remove(); box = null; } });
  document.body.appendChild(box);
  box.querySelector('[data-nc="show"]').focus();
}

// impostazioni nella sezione Promemoria
function ui() {
  const el = $('ncBox'); if (!el) return;
  const o = imp();
  el.innerHTML = `<label class="pfmom"><input type="checkbox" id="ncOn" ${o.on ? 'checked' : ''}> <span><b>Attiva</b> <small class="mut">Una carta in scadenza come notifica: solo la domanda; con un clic la apri e rispondi.</small></span></label>
    <div class="row"><label>Dalle <input type="time" id="ncDa" value="${o.da}" style="max-width:130px"></label><label>alle <input type="time" id="ncA2" value="${o.a}" style="max-width:130px"></label><label>Al massimo <input type="number" id="ncMax" min="1" max="10" value="${o.max}" style="max-width:80px"> al giorno</label></div>
    <p class="small mut">Almeno 2 ore tra una notifica e l'altra. Mai mentre studi (sessione in corso o in pausa da meno di 30 minuti, studio libero, orale, video) e mai nel giorno di un esame. Con più schede aperte ne arriva una sola.</p>
    <p class="small nsob-nota" role="note"><b>Arrivano solo mentre Memoria è aperta</b> (anche in una scheda in secondo piano). A pagina chiusa non arriva niente.</p>
    <p class="msg" id="ncMsg" aria-live="polite"></p>`;
}
document.addEventListener('change', async e => {
  const id = e.target && e.target.id; if (!/^nc(On|Da|A2|Max)$/.test(id || '')) return;
  const o = imp();
  if (id === 'ncOn') o.on = e.target.checked;
  if (id === 'ncDa' && /^\d\d:\d\d$/.test(e.target.value)) o.da = e.target.value;
  if (id === 'ncA2' && /^\d\d:\d\d$/.test(e.target.value)) o.a = e.target.value;
  if (id === 'ncMax') o.max = Math.min(10, Math.max(1, +e.target.value || 3));
  PI.save();
  const m = $('ncMsg');
  if (m && o.on) { const s = await PI.notifState(); m.textContent = s === 'granted' ? 'Attive.' : 'Attiva anche le notifiche sul computer qui accanto, altrimenti non arriva niente.'; }
  else if (m) m.textContent = '';
});
ui();
window.NS_NOTIFICHE_CARTE = { tick, motivo, imp, apri, ui };
})();
