/* Codice facoltativo (PLAN-8, punto 9; docs/GIOCO.md, 11): la parte che cifra. Puro: funziona nel browser (Web Crypto) e
   nelle prove (crypto di Node, lo stesso Web Crypto).
   - Una chiave casuale (AES-GCM, 256 bit) cifra i testi privati. La chiave è chiusa due volte: con il codice e con la frase
     di recupero (PBKDF2-SHA-256, sale casuale per ciascuno). Cambiare codice non tocca i testi.
   - La frase: 12 parole da un elenco di 256 (96 bit), scelte con numeri casuali veri.
   - Niente viene scritto nei messaggi della console: né il codice, né la frase, né la chiave. */
(function (root, f) { const S = f(); if (typeof module === 'object' && module.exports) module.exports = S; else root.CODICE_CIFRA = S; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const C = (typeof globalThis !== 'undefined' && globalThis.crypto) || (typeof self !== 'undefined' && self.crypto);
  const ITER = 310000, MIN = 6, PAROLE_FRASE = 12;
  const PAROLE = ('acqua aereo ago alba albero alce alga alpe amaca ambra amico ancora angolo anice anitra antenna ape arancia arco argento ' +
    'aria armadio arpa asino astro atlante autunno avena balena banco banda barca basilico baule becco bianco bicchiere biscotto bosco ' +
    'bottone bozzolo brezza brodo bruco bussola cactus caffe camino campana canale candela cane canoa canto capanna ' +
    'cappello capra carota carta casa castagna castello cavallo cedro cena cerchio cervo cesto chiave chiodo ciliegia cigno cipolla ' +
    'citta cometa conchiglia coniglio coperta corda corno cortile costa cuscino delfino dente diamante dado divano dolce duna ' +
    'edera elica erba estate faro farfalla fata fenice ferro fiamma fico filo fiore fiume foglia fontana forno fragola freccia fumo ' +
    'fungo gabbiano gallo gatto gelato gesso ghianda giardino giglio gioco girasole gomitolo grano grillo grotta gufo inchiostro ' +
    'isola lago lampada lana lanterna lavagna leone lepre libro lima limone lince lucciola luna lupo mandorla mantello mare ' +
    'margherita marmo martello mela melone menta miele mirtillo molla montagna mora mulino muschio nave neve nido nocciola noce nuvola ' +
    'oasi oca ombrello onda orso orto ostrica pagina paglia palla palma pane panda papavero passero pasta pavone pecora pennello ' +
    'pepe pera pesca pietra pigna pino pioggia piuma pollo ponte porta prato quadro quercia radice ragno ramo rana remo riccio riso ' +
    'roccia rondine rosa ruota sabbia sale salice sapone sasso scala scoiattolo secchio sedia seme sentiero serra sole sorgente spiga ' +
    'stella strada tamburo tappeto tavolo tazza teiera tenda terra tigre timone topo torre treno trifoglio tromba tulipano uovo uva ' +
    'valle vaso vela vento verde vetro viola violino volpe vulcano zaino zattera zucca zucchero').split(' ');
  const b64 = u => { let s = ''; const a = new Uint8Array(u); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return (typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64')); };
  const deb64 = s => { const t = typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary'); const a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; };
  const caso = n => C.getRandomValues(new Uint8Array(n));
  const enc = s => new TextEncoder().encode(s);
  // il codice si confronta così com'è; la frase senza maiuscole, accenti e spazi in più
  const pulisciFrase = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, ' ').trim();
  function frase() { const r = caso(PAROLE_FRASE); return Array.from(r, b => PAROLE[b]).join(' '); }
  const fraseValida = s => { const p = pulisciFrase(s).split(' '); return p.length === PAROLE_FRASE && p.every(w => PAROLE.includes(w)); };
  async function deriva(segreto, sale, iter) {
    const base = await C.subtle.importKey('raw', enc(segreto), 'PBKDF2', false, ['deriveKey']);
    return C.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sale, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function chiudiChiave(K, segreto, iter) {
    const sale = caso(16), iv = caso(12), k = await deriva(segreto, sale, iter);
    return { sale: b64(sale), iv: b64(iv), k: b64(await C.subtle.encrypt({ name: 'AES-GCM', iv }, k, K)) };
  }
  // una chiave nuova chiusa con il codice e con la frase → { K (byte), meta }
  async function crea(codice, fr, iter) {
    if (String(codice || '').length < MIN) throw new Error('codice_corto');
    if (!fraseValida(fr)) throw new Error('frase_non_valida');
    const it = iter || ITER, K = caso(32);
    return { K, meta: { v: 1, iter: it, c: await chiudiChiave(K, String(codice), it), f: await chiudiChiave(K, pulisciFrase(fr), it) } };
  }
  // apre la chiave con il codice («c») o con la frase («f»); null se è sbagliato
  async function apriChiave(meta, segreto, tipo) {
    const m = meta && meta[tipo === 'f' ? 'f' : 'c']; if (!m) return null;
    try { const k = await deriva(tipo === 'f' ? pulisciFrase(segreto) : String(segreto || ''), deb64(m.sale), +meta.iter || ITER); return new Uint8Array(await C.subtle.decrypt({ name: 'AES-GCM', iv: deb64(m.iv) }, k, deb64(m.k))); }
    catch (e) { return null; }
  }
  // un codice nuovo per la stessa chiave
  async function nuovoCodice(meta, K, codice) {
    if (String(codice || '').length < MIN) throw new Error('codice_corto');
    return Object.assign({}, meta, { c: await chiudiChiave(K, String(codice), +meta.iter || ITER) });
  }
  const chiaveAES = (K, uso) => C.subtle.importKey('raw', K, 'AES-GCM', false, uso);
  async function chiudi(K, meta, obj) {
    const iv = caso(12), ct = await C.subtle.encrypt({ name: 'AES-GCM', iv }, await chiaveAES(K, ['encrypt']), enc(JSON.stringify(obj)));
    return Object.assign({}, meta, { iv: b64(iv), ct: b64(ct) });
  }
  async function apri(K, cifrato) {
    try { const pt = await C.subtle.decrypt({ name: 'AES-GCM', iv: deb64(cifrato.iv) }, await chiaveAES(K, ['decrypt']), deb64(cifrato.ct)); return JSON.parse(new TextDecoder().decode(pt)); }
    catch (e) { return null; }
  }
  // byte invece di testo (web/sincro.js): «nome» lega il contenuto al suo file, così uno non può prendere il posto di un altro
  async function chiudiByte(K, byte, nome) { const iv = caso(12), ct = new Uint8Array(await C.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc(nome || '') }, await chiaveAES(K, ['encrypt']), byte)), o = new Uint8Array(12 + ct.length); o.set(iv); o.set(ct, 12); return o; }
  async function apriByte(K, tutto, nome) { try { return new Uint8Array(await C.subtle.decrypt({ name: 'AES-GCM', iv: tutto.slice(0, 12), additionalData: enc(nome || '') }, await chiaveAES(K, ['decrypt']), tutto.slice(12))); } catch (e) { return null; } }
  // una chiave chiusa solo con la frase, senza codice
  async function creaConFrase(fr, iter) { if (!fraseValida(fr)) throw new Error('frase_non_valida'); const it = iter || ITER, K = caso(32); return { K, meta: { v: 1, iter: it, f: await chiudiChiave(K, pulisciFrase(fr), it) } }; }
  // dopo tanti errori si aspetta un po' di più (mai cancellare niente)
  const attesa = errori => errori < 3 ? 0 : Math.min(300, 15 * Math.pow(2, errori - 3));
  return { ITER, MIN, PAROLE, PAROLE_FRASE, frase, fraseValida, pulisciFrase, crea, apriChiave, nuovoCodice, chiudi, apri, chiudiByte, apriByte, creaConFrase, b64, deb64, caso, attesa };
});
