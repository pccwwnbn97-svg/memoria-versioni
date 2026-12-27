/* Consigli di organizzazione (Planner › Sessioni e materie insieme).
   - 2 o 3 modi di organizzare lo studio, ognuno con il suo perché, più «Organizzo io»: si sceglie con anteprima (Applica / Annulla).
   - Consigli dai tuoi dati solo dopo almeno 5 sessioni segnate: quali durate e quali orari completi più spesso.
     Accetta / Modifica / Faccio io; un consiglio rifiutato non torna uguale (st.rifiuti, chiave con i numeri del consiglio).
   - In Autonomo niente consigli: resta solo «Organizzo io». */
(() => {
const PI = window.PIANO, SS = window.SESSIONI, OR = window.ORGANIZZA;
if (!PI || !SS || !OR) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const E = PI.E;
const MIN_SESSIONI = 5;

const aperti = () => PI.PORDER.filter(id => PI.dateOf(id) && PI.dateOf(id) >= PI.today() && PI.exStatus(id) !== 'passed').sort((a, b) => PI.dateOf(a) < PI.dateOf(b) ? -1 : 1);
// modi di organizzare: sempre «una materia alla volta»; con due esami aperti anche «due materie al giorno» e «a giorni alterni»
function opzioni() {
  const L = aperti(), o = [{ k: 'una', t: 'Una materia alla volta', perche: 'ti concentri su un esame fino all\'appello, poi passi al successivo', f: st => { st.insieme = st.insieme.filter(g => !g.auto); } }];
  if (L.length >= 2) {
    const [a, b] = L, gg = Math.round((Date.parse(PI.dateOf(b)) - Date.parse(PI.dateOf(a))) / 864e5);
    const g = modo => st => { st.insieme = st.insieme.filter(x => !(x.ids.includes(a) && x.ids.includes(b))); const p = OR.proponi([a, b]); st.insieme.push({ ids: [a, b], modo, quote: p.quote, crescente: false, blocco: 3, manuale: {}, on: true, perche: p.perche, auto: true }); };
    o.push({ k: 'stesso', t: `Due materie al giorno: ${E[a].k} e ${E[b].k}`, perche: gg <= 14 ? `i due appelli sono a ${gg} giorni l'uno dall'altro` : 'tieni vive tutte e due le materie', f: g('stesso') });
    o.push({ k: 'alterni', t: `A giorni alterni: ${E[a].k} e ${E[b].k}`, perche: 'un giorno una materia, il giorno dopo l\'altra: meno cambi nella stessa giornata', f: g('alterni') });
  }
  return o;
}
// dai dati: completamento per durata e per fascia oraria (solo sessioni segnate, almeno MIN_SESSIONI)
function dati() {
  const R = Object.values(PI.st.sedute || {}).flatMap(L => Object.values(L || {})).filter(r => r && ['ok', 'half', 'skip'].includes(r.esito) && !r.stimato);
  if (R.length < MIN_SESSIONI) return { n: R.length, consigli: [] };
  const gruppo = (f) => { const m = {}; for (const r of R) { const k = f(r); if (k == null) continue; const g = m[k] = m[k] || { n: 0, ok: 0 }; g.n++; if (r.esito === 'ok') g.ok++; } return m; };
  const pct = g => Math.round(g.ok / g.n * 100), out = [];
  const D = gruppo(r => +r.dur || null), dk = Object.keys(D).filter(k => D[k].n >= 2).sort((a, b) => pct(D[b]) - pct(D[a]));
  const cur = SS.durata(PI.st.sessioni.tipo, PI.st.sessioni);
  if (dk.length >= 2 && +dk[0] !== cur && pct(D[dk[0]]) - pct(D[dk[dk.length - 1]]) >= 20) {
    const m = +dk[0], tipo = SS.ORDINE.find(t => SS.durata(t, PI.st.sessioni) === m);
    if (tipo) out.push({ k: 'dur:' + m + ':' + pct(D[dk[0]]), t: `Sessioni da ${PI.minTxt(m)}`, perche: `completi il ${pct(D[dk[0]])}% delle sessioni da ${PI.minTxt(m)} e il ${pct(D[dk[dk.length - 1]])}% di quelle da ${PI.minTxt(+dk[dk.length - 1])}`, f: st => { st.sessioni.tipo = tipo; } });
  }
  const fascia = o => { const h = +String(o || '').slice(0, 2); return !o ? null : h < 13 ? 'mattina' : h < 18 ? 'pomeriggio' : 'sera'; };
  const F = gruppo(r => fascia(r.ora)), fk = Object.keys(F).filter(k => F[k].n >= 2).sort((a, b) => pct(F[b]) - pct(F[a]));
  const ORA = { mattina: '09:00', pomeriggio: '15:00', sera: '20:00' };
  if (fk.length >= 2 && fascia(PI.st.studyAt) !== fk[0] && pct(F[fk[0]]) - pct(F[fk[fk.length - 1]]) >= 20)
    out.push({ k: 'ora:' + fk[0] + ':' + pct(F[fk[0]]), t: `Studiare di ${fk[0]} (dalle ${ORA[fk[0]]})`, perche: `di ${fk[0]} completi il ${pct(F[fk[0]])}% delle sessioni, di ${fk[fk.length - 1]} il ${pct(F[fk[fk.length - 1]])}%`, f: st => { st.studyAt = ORA[fk[0]]; } });
  return { n: R.length, consigli: out.filter(c => !PI.st.rifiuti['consiglio:' + c.k]) };
}

function render() {
  const box = $('conCfg'); if (!box) return;
  const aut = PI.modoDi() === 'autonomo', O = opzioni(), Dt = dati(), io = PI.st.auto.organizzoIo;
  box.innerHTML = `<h3>Come organizzare lo studio</h3>
    ${aut ? '<p class="small mut">Lavori in Autonomo: niente consigli. Organizzi tu, l\'app tiene tempo e progressi.</p>' : io ? `<p class="small"><span>Organizzi tu: niente proposte qui.</span> <button type="button" class="lnk" data-co="riapri">Mostra di nuovo le proposte</button></p>` : `
    ${O.map((o, i) => `<label class="small blk"><input type="radio" name="conOp" value="${i}"${i === 0 ? ' checked' : ''}> <b>${H(o.t)}</b> <span class="mut">(<span>perché ${H(o.perche)}</span>)</span></label>`).join('')}
    <div class="row"><button type="button" class="btn" data-co="vedi">Vedi l'anteprima</button><button type="button" class="btn" data-co="io">Organizzo io</button></div>
    <div id="conAnt"></div>
    <h3>Dai tuoi dati</h3>
    ${Dt.n < MIN_SESSIONI ? `<p class="small mut">I consigli dai tuoi dati arrivano dopo ${MIN_SESSIONI} sessioni segnate (ora ${Dt.n}).</p>`
      : Dt.consigli.length ? Dt.consigli.map(c => `<div class="sug" data-ck="${H(c.k)}"><p class="small"><b>${H(c.t)}</b> <span class="mut">(<span>perché ${H(c.perche)}</span>)</span></p>
        <div class="row"><button type="button" class="btn" data-cs="si">Accetta</button><button type="button" class="btn" data-cs="mod">Modifica</button><button type="button" class="btn" data-cs="no">Faccio io</button></div><div class="cant"></div></div>`).join('')
      : '<p class="small mut">Per ora i tuoi dati non suggeriscono cambi: continua così come ti trovi.</p>'}`}`;
}
document.addEventListener('click', e => {
  const box = $('conCfg'); if (!box || !box.contains(e.target)) return;
  const b = e.target.closest('[data-co],[data-cs]'); if (!b) return;
  if (b.dataset.co === 'io') { PI.applica(st => { st.auto.organizzoIo = true; }); return; }
  if (b.dataset.co === 'riapri') { PI.applica(st => { delete st.auto.organizzoIo; }); return; }
  if (b.dataset.co === 'vedi') { const o = opzioni()[+(box.querySelector('input[name="conOp"]:checked') || { value: 0 }).value]; OR.anteprima($('conAnt'), o.t, o.f); return; }
  const c = b.closest('[data-ck]'), k = c && c.dataset.ck, cons = dati().consigli.find(x => x.k === k); if (!cons) return;
  if (b.dataset.cs === 'si') OR.anteprima(c.querySelector('.cant'), cons.t, cons.f);
  else if (b.dataset.cs === 'no') PI.applica(st => { st.rifiuti['consiglio:' + k] = PI.today(); });
  else { const s = $('sesCfg'); if (s) { s.scrollIntoView && s.scrollIntoView({ block: 'start' }); const f = s.querySelector('select, input'); if (f) f.focus(); } }
});
window.addEventListener('piano-update', render);
window.CONSIGLI = { render, opzioni, dati, MIN_SESSIONI };
render();
})();
