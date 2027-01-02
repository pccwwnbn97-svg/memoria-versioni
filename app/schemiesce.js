/* Uno schema esce ed entra (docs/STRUTTURA.md, «Schemi»): le parti di «Condividi», l'arrivo di un File di Memoria,
   «Metti in…» (un capitolo della tesi o una lezione). La logica sta in web/schemifile.js. */
(() => {
const SC = window.SCHEMI, SF = window.SCHEMIFILE, UI = window.SCHEMIUI, PI = window.PIANO, LAB = window.LAB; if (!SC || !SF || !UI || !PI || !LAB) return;
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), H = LAB.H, dice = t => window.ALBERO && window.ALBERO.dice(T(t)), tutti = () => PI.st.miei.schemi || {}, vivo = id => { const v = tutti()[id]; return v && !v.via ? v : null; };
const lingua = () => (window.I18N && window.I18N.lang) || 'it';
const carica = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('immagine')); i.src = u; });
// le immagini dello schema, pronte da mettere nel file; con «lato» si rimpiccioliscono
async function immagini(s, lato) { const M = new Map(); for (const p of new Set(s.L.filter(e => e.f === 'img' && e.p).map(e => e.p))) { try { let u = await window.ARRIVO.immagine(p); if (u && lato) { const i = await carica(u), k = Math.min(1, lato / Math.max(i.naturalWidth, i.naturalHeight)); if (k < 1 || u.length > 9e5) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); u = c.toDataURL('image/jpeg', .82); } } if (u) M.set(p, u); } catch (e) { /* sta su un altro dispositivo: resta il suo riquadro con il nome */ } } return M; }
const disegno = async (s, o) => { const M = await immagini(s); return SC.svg(s, Object.assign({ tema: 'chiaro', mis: UI.mis, img: p => M.get(p) || '' }, o)); };
async function png(s, trasparente) {
  const t = await disegno(s, { sfondo: !trasparente }), m = /width="([\d.]+)" height="([\d.]+)"/.exec(t), w = +m[1], h = +m[2], k = Math.min(3, 8000 / Math.max(w, h), Math.sqrt(4e7 / (w * h))), i = await carica('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t)), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('immagine'))), 'image/png'));
}
const aUrl = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(b); });
// la figura per un documento: { img, t, w0, h0 }
async function figura(s) { const b = await png(s), u = await aUrl(b), i = await carica(u); return { img: u, t: s.n, w0: i.naturalWidth, h0: i.naturalHeight }; }
async function dati(s) { for (const lato of [1200, 800, 500, 0]) { const v = SF.fuori(s, lato ? Object.fromEntries(await immagini(s, lato)) : {}); if (JSON.stringify(v).length < 4.2e6) return v; } return SF.fuori(s); }
function parti(id) {
  const s = vivo(id); if (!s || !s.L.length) return null; const E = SC.elenco(s), n = SF.pagine(s).fogli.length, stampa = molti => async () => { const M = await immagini(s, 1600); return SF.stampa(s, { molti, mis: UI.mis, img: p => M.get(p) || '', lingua: lingua(), dice: (r, c) => T('Riga') + ' ' + r + ', ' + T('colonna') + ' ' + c }); };
  return { nome: s.n, insieme: ['png', 'memoria'], vista: () => SC.svg(s, { tema: UI.tema(), mis: UI.mis, img: UI.img, sfondo: false }), html: stampa(0), formati: ['word', 'testo'],
    parti: [{ k: 'd', t: 'Il disegno', titolo: false, blocchi: [{ fai: () => figura(s) }] }, { k: 'e', t: 'L\'elenco dei collegamenti', titolo: false, spento: 1, blocchi: E.flatMap(e => [{ li: (e.d ? e.d + ': ' : '') + e.n }, ...e.verso.map(v => ({ p: '    ' + (v.pu ? '→ ' : '— ') + (v.t ? v.t + ': ' : '') + v.n }))]) }],
    extra: { png: ['Immagine', 'png', 'image/png', () => png(s), 1], pngt: ['Immagine con lo sfondo trasparente', 'png', 'image/png', () => png(s, 1), 1], pdf: ['PDF', 'pdf', 'application/pdf', null, 1], ...(n > 1 ? { pdfp: ['PDF su più fogli, da unire', 'pdf', 'application/pdf', null, 1] } : {}), svg: ['Disegno (SVG)', 'svg', 'image/svg+xml', () => disegno(s, { sfondo: false }), 1], memoria: ['File di Memoria', 'memoria', 'application/json', async () => JSON.stringify(window.CONDIVIDERE.memoria('sk', s.n, '', await dati(s)), null, 1)] },
    pagine: { pdf: stampa(0), pdfp: stampa(1) } };
}
// un File di Memoria con uno schema: si guarda prima, entra solo se si accetta
async function arriva(nome, grezzo, avvisi) {
  const { s, imm } = SF.dentro(grezzo), L = window.DATI.voci().map(v => [v.k, v.x.n, 1]).concat(PI.lavori.tutti().map(x => [x.id, x.n, 1])), E = SC.elenco(s);
  const r = await window.CHIEDI({ titolo: 'Aggiungere questo schema ai tuoi?', testo: [...(avvisi || []).map(T), T('È di un\'altra persona? Controllalo. Finché non accetti, non cambia niente.')].join(' '), percorsi: [['Schema', nome + ' · ' + T(SC.TIPI[s.tipo])], ['Anteprima', E.slice(0, 12).map(e => e.n.slice(0, 60)).join('\n')]], campi: [{ k: 'ex', t: 'Per', tipo: 'scelta', voci: [['', 'Nessuno'], ...L] }], si: 'Aggiungi' }); if (!r) return;
  const dove = new Map(); for (const [p, u] of Object.entries(imm)) try { const b = await (await fetch(u)).blob(); dove.set(p, (await window.ARRIVO.conserva(new File([b], (s.L.find(e => e.p === p).t || 'immagine').slice(0, 60).replace(/[\\/:*?"<>|]/g, '-') + (b.type === 'image/png' ? '.png' : b.type === 'image/webp' ? '.webp' : '.jpg'), { type: b.type }))).p); } catch (e) { /* resta il riquadro con il nome */ }
  s.L = s.L.map(e => (e.f === 'img' ? Object.assign({}, e, { p: dove.get(e.p) || '' }) : e)); UI.apri(UI.nuovo(Object.assign(s, { n: nome, ex: r.ex, at: PI.today() })));
}

/* ---------- «Metti in…»: un capitolo della tesi, una lezione ---------- */
const tesi = () => PI.lavori.tutti().filter(v => v.tipo === 'tesi'), lezioni = () => Object.entries(PI.st.lezioniMie || {}).filter(([, v]) => v && !v.via);
async function metti(id) {
  const V = tesi().flatMap(v => (PI.lavori.dati(v.id).capitoli || []).map(c => ['t|' + v.id + '|' + c.k, v.n + ' › ' + c.t, 1])).concat(lezioni().map(([k, v]) => ['l|' + k, T('Lezione') + ': ' + (v.titolo || T('Senza titolo')), 1])); if (!V.length) return dice('Prima serve un capitolo della tesi o una lezione: poi lo schema si può mettere lì.');
  const r = await window.CHIEDI({ titolo: 'Dove metto questo schema?', testo: 'Resta uno solo: se lo cambi, cambia anche lì.', campi: [{ k: 'x', t: 'Dove', tipo: 'scelta', voci: V }], si: 'Metti qui' }); if (!r || !r.x) return; const [t, a, k] = r.x.split('|');
  if (t === 't') { const d = PI.lavori.dati(a), c = d.capitoli.find(x => x.k === k); if (!c) return; c.sk = [...new Set([...(c.sk || []), id])].slice(0, 30); PI.lavori.salvaDati(a, d); } else { const l = PI.st.lezioniMie[a]; l.schemi = [...new Set([...(l.schemi || []), id])].slice(0, 12); l.ts = Date.now(); PI.save(); } dice('Fatto: lo schema è anche lì.');
}
// dove si vede: piccolo, e con un clic si apre
const mostra = (v, o) => `<figure class="skfig">${SC.svg(v, Object.assign({ tema: UI.tema(), mis: UI.mis, img: UI.img, sfondo: false }, o))}<figcaption class="small" translate="no">${H(v.n)}</figcaption></figure>`;
(window.SCHEMIPIU = window.SCHEMIPIU || []).push({ foglio: A => `<div class="row"><button type="button" class="btn sm" data-skmetti="${H(A.id)}"${A.s.L.length ? '' : ' disabled'}>${H(T('Metti in una tesi o lezione'))}</button></div>` });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-skmetti]'); if (b) { e.preventDefault(); UI.salvaOra(); metti(b.dataset.skmetti); } });
window.SCHEMIESCE = { parti, png, figura, dati, arriva, metti, mostra, vivo };
})();
