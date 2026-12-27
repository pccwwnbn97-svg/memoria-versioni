/* Pacchetto «Servizio sociale»: genogramma ed ecomappa da disegnare.
   Si compila con moduli (quindi anche da tastiera e da telefono) e il disegno si aggiorna da solo.
   Solo casi inventati: l'app lo ricorda sopra il disegno e il caso d'esempio è dichiarato come tale.
   Simboli di base del genogramma: McGoldrick, Gerson e Petry, «Genograms: Assessment and Intervention», 3ª ed., Norton 2008.
   Ecomappa: A. Hartman, «Diagrammatic assessment of family relationships», Social Casework 59(8), 1978. */
(function () {
const L = window.LAB; if (!L || !L.store) return;
const H = L.H, T = s => (window.I18N && window.I18N.t ? window.I18N.t(s) : s);
const S = L.store('lab/genogramma', () => ({ persone: [], coppie: [], figli: [], sistemi: [], esempio: false }));
const D = () => S.data;
const GEN = [[0, 'Nonni'], [1, 'Genitori'], [2, 'Figli']];
const LEG = [['forte', 'Forte'], ['debole', 'Debole'], ['stress', 'Conflittuale o stressante']];
const VERSO = [['', 'Nessuna freccia'], ['dentro', 'Risorse verso la famiglia'], ['fuori', 'Energie dalla famiglia'], ['due', 'In entrambi i sensi']];
const ESEMPIO = {
  persone: [
    { id: 'p1', nome: 'Carlo', sesso: 'M', anno: '1950', morto: true, gen: 0 }, { id: 'p2', nome: 'Anna', sesso: 'F', anno: '1953', gen: 0 },
    { id: 'p3', nome: 'Marco', sesso: 'M', anno: '1978', gen: 1 }, { id: 'p4', nome: 'Giulia', sesso: 'F', anno: '1980', gen: 1 },
    { id: 'p5', nome: 'Luca', sesso: 'M', anno: '2010', gen: 2, indice: true }, { id: 'p6', nome: 'Sara', sesso: 'F', anno: '2014', gen: 2 }],
  coppie: [{ id: 'c1', a: 'p1', b: 'p2', tipo: 'unione' }, { id: 'c2', a: 'p3', b: 'p4', tipo: 'separazione' }],
  figli: [{ figlio: 'p3', coppia: 'c1' }, { figlio: 'p5', coppia: 'c2' }, { figlio: 'p6', coppia: 'c2' }],
  sistemi: [{ id: 's1', nome: 'Scuola', legame: 'forte', verso: 'dentro' }, { id: 's2', nome: 'Servizio sociale del Comune', legame: 'debole', verso: 'dentro' },
    { id: 's3', nome: 'Lavoro del padre', legame: 'stress', verso: 'fuori' }, { id: 's4', nome: 'Nonna Anna', legame: 'forte', verso: 'due' },
    { id: 's5', nome: 'Società sportiva', legame: 'debole', verso: '' }, { id: 's6', nome: 'Consultorio familiare', legame: 'debole', verso: 'dentro' }],
  esempio: true
};
const nomeP = id => { const p = D().persone.find(x => x.id === id); return p ? p.nome : '?'; };
const nomeC = c => nomeP(c.a) + ' + ' + nomeP(c.b);

/* ---------- disegno del genogramma ---------- */
function svgGeno() {
  const d = D(), W = 640, R = 18, rowY = g => 50 + g * 110;
  const perGen = GEN.map(([g]) => d.persone.filter(p => +p.gen === g));
  const pos = {};
  perGen.forEach((l, g) => l.forEach((p, i) => { pos[p.id] = { x: Math.round((W / (l.length + 1)) * (i + 1)), y: rowY(g) }; }));
  let s = '';
  for (const c of d.coppie) {
    const a = pos[c.a], b = pos[c.b]; if (!a || !b) continue;
    const y = Math.max(a.y, b.y) + R + 12;
    s += `<path d="M${a.x} ${a.y + R}V${y}H${b.x}V${b.y + R}" fill="none" stroke="currentColor" stroke-width="2"/>`;
    if (c.tipo === 'separazione') { const m = (a.x + b.x) / 2; s += `<path d="M${m - 4} ${y + 8}l8 -16" stroke="currentColor" stroke-width="2"/>`; }
    const kids = d.figli.filter(f => f.coppia === c.id).map(f => pos[f.figlio]).filter(Boolean);
    if (kids.length) {
      const m = (a.x + b.x) / 2, ky = kids[0].y - R - 16;
      s += `<path d="M${m} ${y}V${ky}" stroke="currentColor" stroke-width="2"/>`;
      const xs = kids.map(k => k.x).concat(m);
      s += `<path d="M${Math.min(...xs)} ${ky}H${Math.max(...xs)}" stroke="currentColor" stroke-width="2"/>`;
      kids.forEach(k => { s += `<path d="M${k.x} ${ky}V${k.y - R}" stroke="currentColor" stroke-width="2"/>`; });
    }
  }
  for (const p of d.persone) {
    const q = pos[p.id]; if (!q) continue;
    const fill = p.indice ? 'var(--acc,#ff6fa3)' : 'var(--card,#fff)';
    s += p.sesso === 'F' ? `<circle cx="${q.x}" cy="${q.y}" r="${R}" fill="${fill}" stroke="currentColor" stroke-width="2"/>`
      : p.sesso === 'M' ? `<rect x="${q.x - R}" y="${q.y - R}" width="${2 * R}" height="${2 * R}" fill="${fill}" stroke="currentColor" stroke-width="2"/>`
      : `<path d="M${q.x} ${q.y - R}L${q.x + R} ${q.y}L${q.x} ${q.y + R}L${q.x - R} ${q.y}Z" fill="${fill}" stroke="currentColor" stroke-width="2"/>`;
    if (p.morto) s += `<path d="M${q.x - R} ${q.y - R}L${q.x + R} ${q.y + R}M${q.x + R} ${q.y - R}L${q.x - R} ${q.y + R}" stroke="currentColor" stroke-width="2"/>`;
    s += `<text x="${q.x + R + 5}" y="${q.y + 5}" text-anchor="start" font-size="12" fill="currentColor">${H(p.anno || '')}</text><text x="${q.x}" y="${q.y + R + 30}" text-anchor="middle" font-size="14" fill="currentColor">${H(p.nome)}</text>`;
  }
  return `<svg class="gg-svg" viewBox="0 0 ${W} 360" role="img" aria-labelledby="ggTit ggDesc" translate="no"><title id="ggTit">${H(T('Genogramma'))}</title><desc id="ggDesc">${H(descGeno())}</desc>${s}</svg>`;
}
function descGeno() {
  const d = D(); if (!d.persone.length) return T('Genogramma vuoto.');
  return d.persone.map(p => `${p.nome}${p.anno ? ' (' + p.anno + ')' : ''}${p.morto ? ', deceduto/a' : ''}${p.indice ? ', persona indice' : ''}`).join('; ') + '. ' +
    d.coppie.map(c => `${nomeC(c)}: ${c.tipo === 'separazione' ? 'separati' : 'coppia'}`).join('; ') + '. ' +
    d.figli.map(f => { const c = d.coppie.find(x => x.id === f.coppia); return c ? `${nomeP(f.figlio)} figlio/a di ${nomeC(c)}` : ''; }).filter(Boolean).join('; ');
}

/* ---------- disegno dell'ecomappa ---------- */
function svgEco() {
  const d = D(), W = 640, Hh = 420, cx = W / 2, cy = Hh / 2, R0 = 60, R1 = 46, dist = 160;
  let s = '<defs><marker id="ecoFr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>';
  const n = d.sistemi.length;
  d.sistemi.forEach((x, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, n), sx = cx + Math.cos(a) * dist * 1.3, sy = cy + Math.sin(a) * dist;
    const ux = Math.cos(a), uy = Math.sin(a) * dist / (dist * 1.3);
    const x1 = cx + ux * R0, y1 = cy + Math.sin(a) * R0, x2 = sx - Math.cos(a) * R1, y2 = sy - Math.sin(a) * (R1 * 0.7);
    const st = x.legame === 'forte' ? 'stroke-width="4"' : x.legame === 'debole' ? 'stroke-width="2" stroke-dasharray="6 6"' : 'stroke-width="2"';
    const mk = x.verso === 'dentro' ? 'marker-start="url(#ecoFr)"' : x.verso === 'fuori' ? 'marker-end="url(#ecoFr)"' : x.verso === 'due' ? 'marker-start="url(#ecoFr)" marker-end="url(#ecoFr)"' : '';
    s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="currentColor" ${st} ${mk}/>`;
    if (x.legame === 'stress') { // tratteggio trasversale: legame conflittuale
      const len = Math.hypot(x2 - x1, y2 - y1), px = -(y2 - y1) / len * 7, py = (x2 - x1) / len * 7;
      for (let k = 1; k < 6; k++) { const mx = x1 + (x2 - x1) * k / 6, my = y1 + (y2 - y1) * k / 6; s += `<path d="M${(mx - px).toFixed(1)} ${(my - py).toFixed(1)}L${(mx + px).toFixed(1)} ${(my + py).toFixed(1)}" stroke="currentColor" stroke-width="2"/>`; }
    }
    s += `<ellipse cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" rx="${R1 + 14}" ry="${R1 * 0.7}" fill="var(--card,#fff)" stroke="currentColor" stroke-width="1.5"/><text x="${sx.toFixed(1)}" y="${(sy + 5).toFixed(1)}" text-anchor="middle" font-size="12" fill="currentColor">${H(x.nome.length > 18 ? x.nome.slice(0, 17) + '…' : x.nome)}</text>`;
  });
  s += `<circle cx="${cx}" cy="${cy}" r="${R0}" fill="var(--card,#fff)" stroke="currentColor" stroke-width="2"/><text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="14" fill="currentColor">${H(T('Nucleo familiare'))}</text>`;
  const desc = d.sistemi.length ? d.sistemi.map(x => `${x.nome}: ${T((LEG.find(l => l[0] === x.legame) || ['', ''])[1])}${x.verso ? ', ' + T((VERSO.find(v => v[0] === x.verso) || ['', ''])[1]) : ''}`).join('; ') : T('Ecomappa vuota.');
  return `<svg class="gg-svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-labelledby="ecoTit ecoDesc" translate="no"><title id="ecoTit">${H(T('Ecomappa'))}</title><desc id="ecoDesc">${H(desc)}</desc>${s}</svg>`;
}

/* ---------- pagina ---------- */
const opt = (l, v) => l.map(([k, t]) => `<option value="${H(k)}"${String(k) === String(v) ? ' selected' : ''}>${H(t)}</option>`).join('');
function render(v) {
  const d = D();
  v.innerHTML = `<header class="band top"><div class="wrap"><p class="eyebrow">Servizio sociale</p><h1>Genogramma ed ecomappa</h1>
    <p class="sub">Due strumenti per la valutazione: il genogramma mostra la famiglia tra le generazioni, l'ecomappa i legami del nucleo con persone e istituzioni.</p></div></header>
  <main><section class="band"><div class="wrap">
    <p class="nsnota-pk" role="note"><b>Solo casi inventati.</b> Non inserire dati di persone reali, né tuoi né di utenti dei servizi: qui si fa esercizio.${d.esempio ? ' <span>Il caso caricato è inventato a scopo didattico: le persone non esistono.</span>' : ''}</p>
    <div class="row"><button type="button" class="btn sm" data-gg="esempio">Carica il caso inventato</button><button type="button" class="btn sm" data-gg="svuota">Svuota</button><span class="small mut" aria-live="polite" id="ggMsg"></span></div>
    <h2>Genogramma</h2>
    <div class="gg-wrap">${svgGeno()}</div>
    <p class="small mut">Quadrato: maschio · cerchio: femmina · rombo: non indicato · X: persona deceduta · riempito: persona indice · linea che unisce dal basso: coppia (con barra: separati) · linee verso il basso: figli.</p>
    <div class="gg-forms">
      <form data-f="persona" class="gg-form"><fieldset><legend>Aggiungi una persona</legend>
        <label>Nome <input name="nome" required maxlength="30" autocomplete="off"></label>
        <label>Sesso <select name="sesso">${opt([['M', 'Maschio'], ['F', 'Femmina'], ['X', 'Non indicato']], 'F')}</select></label>
        <label>Anno di nascita <input name="anno" inputmode="numeric" pattern="[0-9]{4}" maxlength="4"></label>
        <label>Generazione <select name="gen">${opt(GEN, 1)}</select></label>
        <label class="chk"><input type="checkbox" name="morto"> Deceduta</label>
        <label class="chk"><input type="checkbox" name="indice"> Persona indice</label>
        <button class="btn sm pri">Aggiungi</button></fieldset></form>
      <form data-f="coppia" class="gg-form"><fieldset><legend>Aggiungi una coppia</legend>
        <label>Prima persona <select name="a" required>${opt(d.persone.map(p => [p.id, p.nome]))}</select></label>
        <label>Seconda persona <select name="b" required>${opt(d.persone.map(p => [p.id, p.nome]))}</select></label>
        <label>Relazione <select name="tipo">${opt([['unione', 'Coppia'], ['separazione', 'Separati']], 'unione')}</select></label>
        <button class="btn sm pri"${d.persone.length < 2 ? ' disabled' : ''}>Aggiungi</button></fieldset></form>
      <form data-f="figlio" class="gg-form"><fieldset><legend>Collega un figlio</legend>
        <label>Figlio o figlia <select name="figlio" required>${opt(d.persone.map(p => [p.id, p.nome]))}</select></label>
        <label>Della coppia <select name="coppia" required>${opt(d.coppie.map(c => [c.id, nomeC(c)]))}</select></label>
        <button class="btn sm pri"${d.coppie.length ? '' : ' disabled'}>Collega</button></fieldset></form>
    </div>
    ${d.persone.length ? `<h3>Persone</h3><ul class="gg-list">${d.persone.map(p => `<li><span translate="no">${H(p.nome)}</span> <button type="button" class="btn sm" data-del="persone:${H(p.id)}" aria-label="${H(T('Elimina') + ' ' + p.nome)}">✕</button></li>`).join('')}</ul>` : ''}
  </div></section>
  <section class="band soft"><div class="wrap">
    <h2>Ecomappa</h2>
    <div class="gg-wrap">${svgEco()}</div>
    <p class="small mut">Linea spessa: legame forte · tratteggiata: debole · con trattini trasversali: conflittuale o stressante · frecce: verso in cui vanno risorse ed energie.</p>
    <form data-f="sistema" class="gg-form"><fieldset><legend>Aggiungi un legame</legend>
      <label>Persona o istituzione <input name="nome" required maxlength="40" autocomplete="off" placeholder="Es. scuola, lavoro, parrocchia"></label>
      <label>Legame <select name="legame">${opt(LEG, 'forte')}</select></label>
      <label>Frecce <select name="verso">${opt(VERSO, '')}</select></label>
      <button class="btn sm pri">Aggiungi</button></fieldset></form>
    ${d.sistemi.length ? `<ul class="gg-list">${d.sistemi.map(x => `<li><span translate="no">${H(x.nome)}</span> <button type="button" class="btn sm" data-del="sistemi:${H(x.id)}" aria-label="${H(T('Elimina') + ' ' + x.nome)}">✕</button></li>`).join('')}</ul>` : ''}
    <p class="small mt-fonte"><b>Fonti</b>: <span translate="no">M. McGoldrick, R. Gerson, S. Petry, Genograms: Assessment and Intervention, 3ª ed., New York, Norton, 2008 (ISBN 9780393705096)</span> · <a href="https://doi.org/10.1177/104438947805900803" target="_blank" rel="noopener" translate="no">A. Hartman, Diagrammatic assessment of family relationships, Social Casework 59(8):465-476, 1978</a> · <span>controllate il</span> 24/12/2026</p>
  </div></section></main>`;
}
function salva(v, msg, fuoco) { S.save(); render(v); const m = v.querySelector('#ggMsg'); if (m && msg) m.textContent = T(msg); if (fuoco) { const e = v.querySelector(fuoco); if (e) e.focus(); } }
L['show_genogramma'] = () => {
  const v = document.getElementById('v-genogramma'); if (!v) return;
  render(v);
  if (v.dataset.gg) return; v.dataset.gg = '1';
  v.addEventListener('submit', e => {
    const f = e.target.closest('form[data-f]'); if (!f) return; e.preventDefault();
    const x = Object.fromEntries(new FormData(f)), d = D(), id = L.uid ? L.uid() : String(Date.now());
    if (f.dataset.f === 'persona') {
      const nome = String(x.nome || '').trim(); if (!nome) return;
      if (x.indice) d.persone.forEach(p => { p.indice = false; });
      d.persone.push({ id, nome: nome.slice(0, 30), sesso: ['M', 'F', 'X'].includes(x.sesso) ? x.sesso : 'X', anno: /^\d{4}$/.test(x.anno || '') ? x.anno : '', gen: [0, 1, 2].includes(+x.gen) ? +x.gen : 1, morto: !!x.morto, indice: !!x.indice });
      return salva(v, 'Persona aggiunta.', 'form[data-f="persona"] input[name="nome"]');
    }
    if (f.dataset.f === 'coppia') {
      if (!x.a || !x.b || x.a === x.b) { const m = v.querySelector('#ggMsg'); if (m) m.textContent = T('Scegli due persone diverse.'); return; }
      d.coppie.push({ id, a: x.a, b: x.b, tipo: x.tipo === 'separazione' ? 'separazione' : 'unione' });
      return salva(v, 'Coppia aggiunta.', 'form[data-f="coppia"] select');
    }
    if (f.dataset.f === 'figlio') {
      const c = d.coppie.find(k => k.id === x.coppia);
      if (!c || c.a === x.figlio || c.b === x.figlio) { const m = v.querySelector('#ggMsg'); if (m) m.textContent = T('Una persona non può essere figlia della sua coppia.'); return; }
      d.figli = d.figli.filter(k => k.figlio !== x.figlio).concat({ figlio: x.figlio, coppia: x.coppia });
      return salva(v, 'Figlio collegato.', 'form[data-f="figlio"] select');
    }
    if (f.dataset.f === 'sistema') {
      const nome = String(x.nome || '').trim(); if (!nome) return;
      d.sistemi.push({ id, nome: nome.slice(0, 40), legame: LEG.some(l => l[0] === x.legame) ? x.legame : 'forte', verso: VERSO.some(l => l[0] === x.verso) ? x.verso : '' });
      return salva(v, 'Legame aggiunto.', 'form[data-f="sistema"] input[name="nome"]');
    }
  });
  v.addEventListener('click', e => {
    const b = e.target.closest('[data-gg],[data-del]'); if (!b) return;
    const d = D();
    if (b.dataset.gg === 'esempio') { Object.assign(d, JSON.parse(JSON.stringify(ESEMPIO))); return salva(v, 'Caricato il caso inventato.', '[data-gg="esempio"]'); }
    if (b.dataset.gg === 'svuota') { if (!confirm(T('Svuotare genogramma ed ecomappa?'))) return; Object.assign(d, { persone: [], coppie: [], figli: [], sistemi: [], esempio: false }); return salva(v, 'Svuotato.', '[data-gg="svuota"]'); }
    if (b.dataset.del) {
      const [k, id] = b.dataset.del.split(':');
      if (k === 'persone') { d.persone = d.persone.filter(p => p.id !== id); const via = d.coppie.filter(c => c.a === id || c.b === id).map(c => c.id); d.coppie = d.coppie.filter(c => !via.includes(c.id)); d.figli = d.figli.filter(f => f.figlio !== id && !via.includes(f.coppia)); }
      else d.sistemi = d.sistemi.filter(x => x.id !== id);
      return salva(v, 'Eliminato.', k === 'persone' ? 'form[data-f="persona"] input[name="nome"]' : 'form[data-f="sistema"] input[name="nome"]');
    }
  });
};
// già aperta con un link diretto: il router è partito prima di questo file
{ const v0 = document.getElementById('v-genogramma'); if (v0 && !v0.hidden) L['show_genogramma'](); }
})();
