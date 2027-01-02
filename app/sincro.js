/* Sincronizzazione (docs/STRUTTURA.md): il motore, senza sapere dove stanno i file. Modulo puro.
   Il «posto» ha quattro azioni: elenca() → [{ nome, rev, peso }], leggi(nome) → byte, scrivi(nome, byte) → { rev }, elimina(nome).
   Ogni dispositivo scrive solo i suoi file (un codice casuale, più un numero per la parte) e legge quelli degli altri: due dispositivi non
   si sovrascrivono mai. Tutto parte già cifrato (web/codice-cifra.js). L'unione è una sola: PORTA.unisci, con le orme (web/orme.js).
   «casa» sono le cose di questo dispositivo: leggi() → il piano intero; applica(cambi); prendi/poni(chiave) per le orme e le copie. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./orme'), require('./porta'), require('./codice-cifra')); else root.SINCRO = f(root.ORME, root.PORTA, root.CODICE_CIFRA); })(typeof self !== 'undefined' ? self : this, function (O, PORTA, CI) {
  const V = 1, COPIE = 10, PARTI = [['chat'], ['penna'], ['aula'], ['libreria']], NOME = /^([0-9a-f]{16})-(\d)$/, CHIAVE = /^k-([0-9a-f]{16})$/, hex = u => Array.from(u, x => x.toString(16).padStart(2, '0')).join(''), nuovoDisp = () => hex(CI.caso(8));
  const errore = (tipo, piu) => Object.assign(new Error(tipo), { tipo }, piu), parteDi = p => PARTI.findIndex(L => L.includes(p.split(O.SEP, 1)[0])) + 1, conta = m => Object.values(m).filter(v => !O.tolta(v)).length;
  const enc = s => new TextEncoder().encode(s), dec = u => new TextDecoder('utf-8', { fatal: true }).decode(u);
  // si stringe prima di cifrare, dove si può: il primo byte dice come (1 = gzip)
  const flusso = async (u, T, tipo) => { const s = new T(tipo), w = s.writable.getWriter(); const scrive = w.write(u).then(() => w.close()); scrive.catch(() => {}); const pezzi = [], r = s.readable.getReader(); let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > 4e8) throw new Error('troppo grande'); pezzi.push(value); } await scrive; const o = new Uint8Array(n); let i = 0; for (const x of pezzi) { o.set(x, i); i += x.length; } return o; };
  async function stringi(u) { if (typeof CompressionStream === 'undefined') { const o = new Uint8Array(u.length + 1); o.set(u, 1); return o; } const z = await flusso(u, CompressionStream, 'gzip'), o = new Uint8Array(z.length + 1); o[0] = 1; o.set(z, 1); return o; }
  async function allarga(u) { if (u[0] === 0) return u.slice(1); if (u[0] !== 1 || typeof DecompressionStream === 'undefined') throw new Error('forma'); return flusso(u.slice(1), DecompressionStream, 'gzip'); }
  // fuori dalla cifra c'è solo la versione: chi è più vecchio si ferma prima di toccare qualcosa
  async function chiudi(K, nome, doc, v) { const c = await CI.chiudiByte(K, await stringi(enc(JSON.stringify(doc))), nome), o = new Uint8Array(c.length + 5); o.set([77, 69, 77, 49, v || V]); o.set(c, 5); return o; }
  async function apri(K, nome, u) {
    if (!u || u.length < 34 || u[0] !== 77 || u[1] !== 69 || u[2] !== 77 || u[3] !== 49) throw errore('rovinato', { nome }); if (u[4] > V) throw errore('versione', { nome });
    const b = await CI.apriByte(K, u.slice(5), nome); if (!b) throw errore('chiuso', { nome }); let d; try { d = JSON.parse(dec(await allarga(b))); } catch (e) { throw errore('rovinato', { nome }); }
    const c = O.controlla(d); if (!c) throw errore('rovinato', { nome }); if (c.nuova) throw errore('versione', { nome }); c.disp = String(d.disp || '').slice(0, 16); c.chi = String(d.chi || '').slice(0, 60); c.ora = +d.ora || 0; return c;
  }

  /* ---------- la chiave: nel posto sta solo chiusa con la frase ---------- */
  async function accendi(posto, frase, iter) { const L = await posto.elenca(); if (L.some(f => CHIAVE.test(f.nome))) throw errore('gia'); const { K, meta } = await CI.creaConFrase(frase, iter), id = nuovoDisp(); await posto.scrivi('k-' + id, enc(JSON.stringify(meta))); return { K, id }; }
  async function entra(posto, frase) { const f = (await posto.elenca()).filter(x => CHIAVE.test(x.nome)).sort((a, b) => (a.nome < b.nome ? -1 : 1)); if (!f.length) throw errore('niente'); for (const x of f) { let meta; try { meta = JSON.parse(dec(await posto.leggi(x.nome))); } catch (e) { if (e && e.tipo) throw e; continue; } if (!(+meta.iter >= 1000 && +meta.iter <= 5e6)) continue; const K = await CI.apriChiave(meta, frase, 'f'); if (K) return { K, id: CHIAVE.exec(x.nome)[1] }; } throw errore('frase'); }
  // un dispositivo perso: chiave nuova, file nuovi; quelli di prima si eliminano solo quando i nuovi ci sono
  async function rinnova(posto, frase, iter) { const prima = (await posto.elenca()).map(f => f.nome), { K, meta } = await CI.creaConFrase(frase, iter), id = nuovoDisp(); await posto.scrivi('k-' + id, enc(JSON.stringify(meta))); return { K, id, prima }; }
  async function svuota(posto) { let n = 0; for (const f of await posto.elenca()) { await posto.elimina(f.nome); n++; } if ((await posto.elenca()).length) throw errore('resta'); return n; }

  /* ---------- un giro ---------- */
  const spostate = (m, n) => { const L = []; for (const p of new Set([...Object.keys(m), ...Object.keys(n)])) if (!(p in n) || !(p in m) || O.canon(m[p]) !== O.canon(n[p])) L.push([p, n[p]]); return L.sort((a, b) => (a[0].endsWith(O.SEP + '.') ? 0 : 1) - (b[0].endsWith(O.SEP + '.') ? 0 : 1)); };
  const troppe = (n, tot) => n > Math.max(15, tot * 0.1);
  // opz: { posto, casa, K, chiave, disp, chi, ora, ok: Set di freni già confermati, salta: Set di file rovinati da saltare }
  async function giro(opz) {
    const { posto, casa, K, disp } = opz, ok = opz.ok || new Set(), ora = opz.ora || (() => Date.now()), st = Object.assign({ visti: {}, inviati: {}, revs: {} }, await casa.prendi('stato')), reg0 = O.daJson(st.reg);
    const files = await posto.elenca(); if (opz.chiave && !files.some(f => f.nome === 'k-' + opz.chiave)) throw errore(files.some(f => CHIAVE.test(f.nome)) ? 'cambiata' : 'vuoto');
    const m = O.dividi(await casa.leggi()), vive = conta(m), S = O.segna(reg0, m, ora(), disp);
    if (!ok.has('spariti') && troppe(S.sparite.length, Object.keys(reg0.o).length)) return { freno: 'spariti', n: S.sparite.length };
    const nuovi = [], visti = Object.assign({}, st.visti), rovinati = [];
    for (const f of files) { const x = NOME.exec(f.nome); if (!x || x[1] === disp || visti[f.nome] === f.rev) continue; try { const d = await apri(K, f.nome, await posto.leggi(f.nome)); if (!Object.keys(d.o).length) throw errore('rovinato', { nome: f.nome }); nuovi.push([f, d]); } catch (e) { if (e.tipo === 'manca') continue; if (!['rovinato', 'chiuso'].includes(e.tipo)) throw e; rovinati.push(f.nome); } }
    if (rovinati.length && !rovinati.every(n => opz.salta && opz.salta.has(n))) return { freno: 'rovinato', file: rovinati };
    for (const f of files) if (rovinati.includes(f.nome)) visti[f.nome] = f.rev;   // saltato una volta: si riguarda quando cambia
    const qui = O.documento(S.reg, m); let doc = qui; const conti = { nuovi: 0, aggiornati: 0, tolti: 0, doppie: 0 }, disps = Object.assign({}, st.dispositivi);
    for (const [f, d] of nuovi) { const r = PORTA.unisci(doc, d); doc = r.piano; for (const k of Object.keys(conti)) conti[k] += r.conti[k]; visti[f.nome] = f.rev; if (d.disp) disps[d.disp] = { chi: d.chi, ora: d.ora }; }
    { const ci = new Set(files.map(f => (NOME.exec(f.nome) || [])[1])); for (const d of Object.keys(disps)) if (!ci.has(d)) delete disps[d]; }
    const cambi = nuovi.length ? spostate(qui.m, doc.m) : [], via = cambi.filter(([p, v]) => p in m && !O.tolta(m[p]) && O.tolta(v)).length;
    if (!ok.has('tolti') && troppe(via, vive)) return { freno: 'tolti', n: via };
    if (cambi.length) {
      const adesso = O.dividi(await casa.leggi()); if (spostate(m, adesso).length || opz.calmo && !opz.calmo()) return { riprova: true };   // intanto hai cambiato qualcosa: si ricomincia da lì
      await copia(casa, m, ora(), cambi); await casa.applica(cambi);
    }
    const poi = cambi.length ? O.dividi(await casa.leggi()) : m, reg = { o: doc.o, max: Math.max(S.reg.max, O.massimo(doc.o)) }; for (const [p, x] of Object.entries(S.reg.o)) if (!qui.o[p] && !reg.o[p]) reg.o[p] = x; if (cambi.length) O.riallinea(reg, poi);
    const salva = () => casa.poni('stato', { reg, visti, inviati: st.inviati, revs: st.revs, dispositivi: disps, ultima: st.ultima || 0, peso: st.peso || 0 }); await salva();
    // si manda solo la parte cambiata
    const tutto = O.documento(reg, poi); let mandati = 0, peso = 0; const miei = new Map(files.map(f => [f.nome, f]));   // il mio file manca o non è più quello che ho mandato io: si rimanda
    for (let i = 0; i <= PARTI.length; i++) { const n = disp + '-' + i, o = {}, q = {}; for (const p of Object.keys(tutto.o)) if (parteDi(p) === i) { o[p] = tutto.o[p]; if (p in tutto.m) q[p] = tutto.m[p]; } const h = O.impronta(O.canon({ o, q })); if (!Object.keys(o).length && i && !miei.has(n) || st.inviati[n] === h && miei.has(n) && st.revs[n] === miei.get(n).rev) continue; const u = await chiudi(K, n, { v: O.V, disp, chi: opz.chi || '', ora: ora(), o, m: q }); st.revs[n] = (await posto.scrivi(n, u)).rev; miei.set(n, { peso: u.length }); st.inviati[n] = h; mandati++; peso += u.length; }
    st.ultima = ora(); st.peso = [...miei.values()].reduce((a, f) => a + (+f.peso || 0), 0); await salva(); return { ok: true, conti, cambi: cambi.length, mandati, peso, saltati: rovinati };
  }

  /* ---------- le copie prima di ogni unione ---------- */
  // il piano intero; delle parti pesanti (conversazioni, penna, lezioni, libreria) solo le voci che l'unione cambia
  async function copia(casa, m, ora, cambi) { const L = (await casa.prendi('copie')) || [], id = 'copia-' + ora.toString(36) + '-' + nuovoDisp().slice(0, 4), q = {}, via = []; for (const [p, v] of Object.entries(m)) if (!parteDi(p)) q[p] = v; for (const [p] of cambi) if (parteDi(p)) { if (p in m) q[p] = m[p]; else via.push(p); } await casa.poni(id, { ora, m: q, via }); const r = await casa.prendi(id); if (!r || Object.keys(ogg(r.m)).length !== Object.keys(q).length) throw errore('copia'); L.unshift({ id, ora, n: conta(m) }); await casa.poni('copie', L.slice(0, COPIE)); for (const x of L.slice(COPIE)) await casa.poni(x.id, null); }
  const ogg = x => (x && typeof x === 'object' ? x : {});
  // «No, tienile»: le voci tolte altrove che qui ci sono ancora valgono come rimesse adesso. Restituisce le orme nuove
  async function tieni({ posto, K, disp, casa, ora }) { const t = ora || (() => Date.now()), m = O.dividi(await casa.leggi()), st = ogg(await casa.prendi('stato')), reg = O.segna(O.daJson(st.reg), m, t(), disp).reg; for (const f of await posto.elenca()) { const x = NOME.exec(f.nome); if (!x || x[1] === disp) continue; let d; try { d = await apri(K, f.nome, await posto.leggi(f.nome)); } catch (e) { if (['rovinato', 'chiuso', 'manca'].includes(e.tipo)) continue; throw e; } for (const [p, y] of Object.entries(d.o)) if (y[0] % 2 === 1 && p in m && !O.tolta(m[p]) && (!reg.o[p] || reg.o[p][0] < y[0])) { reg.max = Math.max(t(), reg.max + 1, y[1] + 1); reg.o[p] = [y[0] + 1, reg.max, disp, O.impronta(O.canon(m[p]))]; } } return reg; }
  // torna com'era: vale come una tua modifica di adesso; quello che c'è adesso diventa a sua volta una copia
  async function torna(casa, id, disp, ora) { const c = await casa.prendi(id); if (!c) throw errore('copia'); const m = O.dividi(await casa.leggi()), q = Object.assign({}, c.m); for (const [p, v] of Object.entries(m)) if (parteDi(p) && !(p in q) && !(c.via || []).includes(p)) q[p] = v; const D = spostate(m, q); await copia(casa, m, ora, D); await casa.applica(D); const st = Object.assign({ visti: {}, inviati: {} }, await casa.prendi('stato')), poi = O.dividi(await casa.leggi()); st.reg = O.segna(O.daJson(st.reg), poi, ora, disp, { tutte: true }).reg; await casa.poni('stato', st); }
  return { V, COPIE, NOME, CHIAVE, nuovoDisp, chiudi, apri, accendi, entra, rinnova, svuota, giro, tieni, torna, spostate, errore };
});
