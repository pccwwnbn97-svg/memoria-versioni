/* Condividere una lezione e portarla altrove (docs/STRUTTURA.md, «Sono a lezione»).
   - Di partenza escono appunti e foto. La trascrizione si accende; l'audio è fra le cose private, con scritto che contiene la voce di altre persone.
   - Un file solo (.memoria, dentro è uno zip: lezione.json, foto, audio se scelto) passa dal telefono al computer e torna: la stessa lezione si unisce, non si raddoppia.
   - «Porta sul telefono» e la copia portano appunti, minuti, trascrizione e foto; l'audio mai: si porta una lezione alla volta. */
(() => {
const AU = window.AULA, AD = window.AULADATI, PI = window.PIANO, Z = window.APKG; if (!AU || !AD || !PI || !Z) return;
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), dice = t => window.ALBERO && window.ALBERO.dice(T(t)), te = new TextEncoder(), ogg = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const EST = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/aac': 'aac', 'audio/flac': 'flac' }, MASSIMO = 6e8;
const detto = t => Object.assign(new Error(t), { detto: t }), b64 = u => Uint8Array.from(atob(u.slice(u.indexOf(',') + 1)), c => c.charCodeAt(0));
async function carica(id) { const d = await AD.dati(id); await Promise.all(AU.righe(d).filter(r => r.f).map(r => AD.foto(r.f))); return d; }
const righeB = (d, s) => AU.righe(d).flatMap(r => { const o = [], m = AU.mmss(r.s); if (r.h) return [{ h: m + ' ' + r.t }]; if (r.t || r.k) o.push({ p: m + '  ' + (r.k ? T(AU.SEGNO[r.k]) + (r.t ? ': ' : '') : '') + r.t }); if (r.f && s.has('f') && AD.img(r.f)) o.push({ img: AD.img(r.f), t: T('Foto al minuto') + ' ' + m }); return o; });
async function suoni(id, d) { const o = []; for (let i = 0; i < d.seg.length; i++) { const s = d.seg[i], b = await AD.audio(id, s).catch(() => null); if (!b) throw detto('L\'audio di questa lezione non è tutto su questo dispositivo.'); o.push({ k: s.k, est: EST[s.mime] || 'webm', da: s.da, u: new Uint8Array(await b.arrayBuffer()) }); } return o; }
function parti(id) {
  const x = AD.di(id); if (!x) return null; let d = AD.letta(id); const R = { nome: x.n, sotto: [(x.at || '').split('-').reverse().join('/'), x.dur ? AU.mmss(x.dur) : ''].filter(Boolean).join(' · '), insieme: ['cart'] };
  const metti = () => { const foto = AU.righe(d).filter(r => r.f).length; R.parti = [{ k: 'a', t: 'Appunti', titolo: false, blocchi: s => righeB(d, s) }, { k: 'f', t: 'Foto', altri: 1, n: foto }, { k: 't', t: 'Trascrizione', altri: 1, spento: 1, blocchi: d.tr.map(([s, t]) => ({ p: AU.mmss(s) + '  ' + t })) }, { k: 'v', t: 'Audio: contiene la voce di altre persone', altri: 1, privato: 1, n: d.seg.length }].filter(p => (p.k === 'f' ? foto : p.k === 't' ? d.tr.length : p.k === 'v' ? d.seg.length : 1)); };
  if (d) metti(); else R.parti = []; R.pronto = async () => { d = await carica(id); metti(); return true; };
  R.extra = { cart: ['Cartella compressa, con foto e audio se li scegli', 'zip', 'application/zip', async s => { await R.pronto(); const C = window.CONDIVIDERE, L = []; if (s.has('a')) L.push({ nome: T('Appunti') + '.docx', dati: C.docx({ titolo: x.n, sotto: R.sotto, blocchi: righeB(d, s) }) }); if (s.has('f')) for (const r of AU.righe(d)) if (r.f && AD.img(r.f)) L.push({ dir: [T('Foto')], nome: AU.mmss(r.s).replace(/:/g, '.') + '.jpg', dati: b64(AD.img(r.f)) }); if (s.has('t')) L.push({ nome: T('Trascrizione') + '.txt', dati: d.tr.map(([m, t]) => AU.mmss(m) + '  ' + t).join('\n') + '\n' }); if (s.has('v')) for (const a of await suoni(id, d)) L.push({ dir: [T('Audio')], nome: AU.mmss(a.da).replace(/:/g, '.') + '.' + a.est, dati: a.u }); return C.zip(L); }],
    memoria: ['Lezione per un altro dispositivo, in un file solo', 'memoria', 'application/zip', async s => { await R.pronto(); return pacco(id, x, d, s); }] };
  return R;
}
async function pacco(id, x, d, s) {
  const p = AU.pulisci(d), F = {}; delete p.ric; for (const [k, r] of Object.entries(p.righe)) { delete r.d; if (r.via) { delete p.righe[k]; continue; } if (!s.has('f')) { delete r.f; if (!r.t && !r.k) delete p.righe[k]; } if (!s.has('a') && !r.f) delete p.righe[k]; } p.riv = {}; if (!s.has('t')) { p.tr = []; p.trs = 0; } for (const g of p.seg) delete g.f; if (!s.has('v')) p.seg = [];
  if (s.has('v')) for (const a of await suoni(id, d)) F['audio/' + a.k] = a.u; for (const r of Object.values(p.righe)) if (r.f && AD.img(r.f)) F['foto/' + r.f] = b64(AD.img(r.f));
  return Z.scriviZip(Object.assign({ 'lezione.json': te.encode(JSON.stringify({ tipo: 'memoria-aula', v: 1, id, n: x.n, at: x.at, dati: p })) }, F));
}
const immagine = u => { const t = u[0] === 0xff && u[1] === 0xd8 ? 'jpeg' : u[0] === 0x89 && u[1] === 0x50 ? 'png' : u[0] === 0x52 && u[8] === 0x57 ? 'webp' : ''; if (!t || u.length > 8e6) return ''; let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return 'data:image/' + t + ';base64,' + btoa(s); };
// il file che arriva: null se non è una lezione
async function leggi(f) {
  if (f.size > MASSIMO) throw detto('Il file è troppo grande.'); const z = Z.leggiZip(await f.arrayBuffer()); if (!z['lezione.json']) return null; const t = await Z.estrai(z['lezione.json']); if (t.length > 2e7) throw detto('Il file è troppo grande.'); let o; try { o = JSON.parse(new TextDecoder().decode(t)); } catch (e) { throw detto('Il file è rovinato o non è un file di Memoria.'); }
  if (!o || o.tipo !== 'memoria-aula' || !(+o.v >= 1)) throw detto('Il file è rovinato o non è un file di Memoria.'); if (+o.v > 1) throw detto('Il file è stato fatto con una versione più nuova di Memoria: aggiorna l\'app per aprirlo.'); const d = AU.pulisci(o.dati); delete d.ric; for (const r of Object.values(d.righe)) delete r.d; for (const g of d.seg) delete g.f; d.seg = d.seg.filter(g => z['audio/' + g.k]);
  return { z, d, id: /^[a-z0-9]{4,24}$/.test(o.id || '') ? o.id : AU.nuovoId(), n: String(o.n || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 160) || T('Lezione'), at: /^\d{4}-\d\d-\d\d$/.test(o.at || '') ? o.at : PI.today() };
}
async function arriva(f) {
  let q; try { q = await leggi(f); } catch (e) { return dice(e.detto || 'Il file è rovinato o non è un file di Memoria.'); } if (!q) return dice('Il file è rovinato o non è un file di Memoria.'); const gia = AD.di(q.id), L = AU.righe(q.d), peso = AU.peso(q.d);
  const r = await window.CHIEDI({ titolo: 'Aggiungere questa lezione?', testo: T(gia ? 'C\'è già: le righe si uniscono, non si raddoppia.' : 'È di un\'altra persona? Controllalo. Finché non accetti, non cambia niente.'), percorsi: [['Lezione', q.n], ['Anteprima', T('Righe') + ': ' + L.length + ' · ' + T('Foto') + ': ' + L.filter(x => x.f).length + ' · ' + T('Audio') + ': ' + (q.d.seg.length ? window.AULAASCOLTA.peso(peso) : T('no'))]], campi: gia ? [] : [{ k: 'ex', t: 'Per', tipo: 'scelta', voci: window.AULAUI.esami() }], si: 'Aggiungi' });
  if (!r) return ''; return aggiungi(q, r.ex || '');
}
async function aggiungi(q, ex) {
  const nomi = {}; for (const k of Object.keys(q.z)) if (/^foto\/f-[a-z0-9]{4,40}$/.test(k)) { const u = immagine(await Z.estrai(q.z[k])); if (u) nomi[k.slice(5)] = await AD.mettiFoto(u); } for (const x of Object.values(q.d.righe)) if (x.f) { if (nomi[x.f]) x.f = nomi[x.f]; else delete x.f; }
  if (!AD.di(q.id)) AD.M()[q.id] = { n: q.n, ex, uid: '', at: q.at, ts: Date.now(), dur: 0, b: 0 }; const qui = await AD.dati(q.id), mancano = [];
  for (const g of q.d.seg) { const s = qui.seg.find(x => x.k === g.k); if (s && await AD.audio(q.id, s).catch(() => null)) continue; const u = await Z.estrai(q.z['audio/' + g.k]); try { g.n = await AD.importa(q.id, g.k, new Blob([u], { type: g.mime })); g.b = u.length; } catch (e) { mancano.push(g.k); } }
  await fondi(q.id, Object.assign(q.d, { seg: q.d.seg.filter(g => !mancano.includes(g.k)) })); PI.save(); await window.AULAASCOLTA.dubbi(q.id); await window.AULAASCOLTA.file(q.id); if (mancano.length) dice('Non c\'è abbastanza spazio per l\'audio: appunti e foto ci sono.'); location.hash = 'aula/' + q.id; window.LAB.show_aula(); return q.id;
}
// unire senza perdere i legami di qui: dubbi e file veri
async function fondi(id, n) { const qui = await AD.dati(id), dub = {}; for (const [k, r] of Object.entries(qui.righe)) if (r.d) dub[k] = r.d; const u = AU.unisci(qui, n); for (const [k, v] of Object.entries(dub)) if (u.righe[k] && !u.righe[k].via && !u.righe[k].d) u.righe[k].d = v; if (qui.ult) u.ult = qui.ult; if (qui.ric) u.ric = 1; await AD.sostituisci(id, u); AD.tocca(id, u); }

/* ---------- copia dei dati e «Porta sul telefono»: tutto tranne l'audio ---------- */
let cop = null; const MAXFOTO = 6e7;
async function raccogli(copia) { const o = { d: {}, f: {} }; let n = 0, fuori = 0, audio = 0; for (const [id, v] of Object.entries(AD.M())) { if (!v || v.via) continue; const d = AU.pulisci(await AD.dati(id)); delete d.ric; if (d.seg.length) audio = 1; for (const s of d.seg) delete s.f; o.d[id] = d; for (const r of AU.righe(d)) if (r.f && !o.f[r.f]) { const u = await AD.foto(r.f); if (!u) continue; n += u.length; if (!copia && n > MAXFOTO) fuori++; else o.f[r.f] = u; } } return { o, fuori, audio }; }
async function accogli(x) { for (const u of Object.values(ogg(x.f))) if (typeof u === 'string') await AD.mettiFoto(u).catch(() => {}); for (const [id, g] of Object.entries(ogg(x.d)).slice(0, 5000)) { if (!/^[a-z0-9]{4,24}$/.test(id) || !AD.di(id)) continue; const d = AU.pulisci(g); delete d.ric; for (const s of d.seg) delete s.f; await fondi(id, d); } if (/^#aula/.test(location.hash)) window.LAB.show_aula(); }
window.PORTA_EXTRA = (window.PORTA_EXTRA || []).concat([{ prima: async copia => { cop = await raccogli(copia); }, esporta: o => { const c = cop; cop = null; if (!c || !Object.keys(c.o.d).length) return ''; o.aula = c.o; return [c.audio && T('L\'audio delle lezioni non è dentro: una lezione intera passa con «Condividi», in un file solo.'), c.fuori && T('Qualche foto delle lezioni pesa troppo ed è rimasta qui.')].filter(Boolean).join(' '); }, importa: f => { if (f && f.aula && typeof f.aula === 'object') return accogli(f.aula); } }]);
window.AULAESCE = { parti, pacco, leggi, arriva, aggiungi, carica, fondi, raccogli, accogli };
})();
