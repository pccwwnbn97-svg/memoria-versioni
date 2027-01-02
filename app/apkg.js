/* Pacchetti di Anki (.apkg e .colpkg): lettura e scrittura senza librerie esterne, nel browser, sul telefono e nei test.
   Contiene un lettore di archivi zip, un decompressore zstd (RFC 8878, per i pacchetti delle versioni recenti di Anki),
   un lettore e uno scrittore di database SQLite (formato 3) e la traduzione fra le note di Anki e le carte di Memoria.
   Solo logica (test/apkg.test.js); la parte visibile è in web/occlusioneui.js.
   Un pacchetto importato è un insieme di dati: il testo delle carte passa da ANKI.testo (niente HTML attivo, niente script). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./anki'));
  else root.APKG = factory(root.ANKI);
})(typeof self !== 'undefined' ? self : this, function (ANKI) {
  'use strict';
  let TD = null, TE = null;   // creati al primo uso
  const td = { decode: x => (TD || (TD = new TextDecoder('utf-8'))).decode(x) }, te = { encode: x => (TE || (TE = new TextEncoder())).encode(x) };
  const u16 = (b, o) => b[o] | (b[o + 1] << 8), u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
  const b16 = (b, o) => (b[o] << 8) | b[o + 1], b32 = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
  const errore = m => { const e = new Error(m); e.apkg = true; return e; };

  /* ---------------- zip ---------------- */
  function leggiZip(buf) {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    let e = b.length - 22;
    while (e >= 0 && u32(b, e) !== 0x06054b50) e--;
    if (e < 0) throw errore('non è un archivio zip');
    let n = u16(b, e + 10), p = u32(b, e + 16);
    const out = {};
    for (let i = 0; i < n; i++) {
      if (u32(b, p) !== 0x02014b50) throw errore('archivio zip rovinato');
      const metodo = u16(b, p + 10), comp = u32(b, p + 20), size = u32(b, p + 24), ln = u16(b, p + 28), lx = u16(b, p + 30), lc = u16(b, p + 32), loc = u32(b, p + 42);
      const nome = td.decode(b.subarray(p + 46, p + 46 + ln));
      const inizio = loc + 30 + u16(b, loc + 26) + u16(b, loc + 28);
      out[nome] = { metodo, size, dati: b.subarray(inizio, inizio + comp) };
      p += 46 + ln + lx + lc;
    }
    return out;
  }
  async function inflate(d) {
    if (typeof DecompressionStream === 'undefined') throw errore('decompressione non disponibile');
    const s = new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function estrai(voce) {
    if (!voce) return null;
    if (voce.metodo === 0) return voce.dati;
    if (voce.metodo === 8) return inflate(voce.dati);
    throw errore('compressione zip non supportata');
  }
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = d => { let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  // archivio senza compressione: { nome: Uint8Array }
  function scriviZip(files) {
    const parti = [], centr = []; let off = 0;
    const w16 = (a, o, v) => { a[o] = v & 255; a[o + 1] = (v >>> 8) & 255; }, w32 = (a, o, v) => { w16(a, o, v & 0xffff); w16(a, o + 2, (v >>> 16) & 0xffff); };
    for (const [n, d] of Object.entries(files)) {
      const nb = te.encode(n), c = crc32(d), h = new Uint8Array(30 + nb.length), k = new Uint8Array(46 + nb.length);
      w32(h, 0, 0x04034b50); w16(h, 4, 20); w16(h, 6, 0x800); w32(h, 14, c); w32(h, 18, d.length); w32(h, 22, d.length); w16(h, 26, nb.length); h.set(nb, 30);
      w32(k, 0, 0x02014b50); w16(k, 4, 20); w16(k, 6, 20); w16(k, 8, 0x800); w32(k, 16, c); w32(k, 20, d.length); w32(k, 24, d.length); w16(k, 28, nb.length); w32(k, 42, off); k.set(nb, 46);
      parti.push(h, d); centr.push(k); off += h.length + d.length;
    }
    const lc = centr.reduce((a, x) => a + x.length, 0), e = new Uint8Array(22);
    w32(e, 0, 0x06054b50); w16(e, 8, centr.length); w16(e, 10, centr.length); w32(e, 12, lc); w32(e, 16, off);
    return unisci([...parti, ...centr, e]);
  }
  function unisci(L) { const t = L.reduce((a, x) => a + x.length, 0), o = new Uint8Array(t); let p = 0; for (const x of L) { o.set(x, p); p += x.length; } return o; }

  /* ---------------- zstd (RFC 8878) ---------------- */
  const hb = v => 31 - Math.clz32(v);   // bit più alto
  // flusso di bit letto all'indietro (sequenze, Huffman, pesi): i primi bit letti sono i più alti
  function indietro(b, s, e) {
    if (e <= s) throw errore('zstd: flusso vuoto');
    const ult = b[e - 1]; if (!ult) throw errore('zstd: flusso senza marcatore');
    const r = { pos: (e - s - 1) * 8 + hb(ult) };
    const bit = (lo, n) => {   // n bit da lo (lo può essere negativo: zeri)
      if (n === 0) return 0;
      let v = 0, sh = 0;
      if (lo < 0) { sh = -lo; n += lo; lo = 0; if (n <= 0) return 0; }
      let q = 0, k = lo, preso = 0;
      while (preso < n) { const byte = b[s + (k >> 3)], o = k & 7, t = Math.min(8 - o, n - preso); q += ((byte >> o) & ((1 << t) - 1)) * 2 ** preso; preso += t; k += t; }
      v = q * 2 ** sh; return v;
    };
    r.leggi = n => { r.pos -= n; return bit(r.pos, n); };
    r.guarda = n => bit(r.pos - n, n);
    r.salta = n => { r.pos -= n; };
    return r;
  }
  function nCount(b, p, maxSym) {
    let bp = 0;
    const guarda = n => { let v = 0; for (let i = 0; i < n; i++) { const k = bp + i, byte = b[p + (k >> 3)] || 0; v += ((byte >> (k & 7)) & 1) * 2 ** i; } return v; };
    const al = guarda(4) + 5; bp += 4;
    if (al > 9) throw errore('zstd: tabella troppo grande');
    let resto = (1 << al) + 1, soglia = 1 << al, nb = al + 1, sym = 0, zero = false;
    const norm = [];
    while (resto > 1 && sym <= maxSym) {
      if (zero) {
        let n0 = sym;
        while ((guarda(2) & 3) === 3) { n0 += 3; bp += 2; }
        n0 += guarda(2) & 3; bp += 2;
        while (sym < n0) norm[sym++] = 0;
        if (sym > maxSym) break;
      }
      const max = 2 * soglia - 1 - resto, v = guarda(nb);
      let c;
      if ((v & (soglia - 1)) < max) { c = v & (soglia - 1); bp += nb - 1; } else { c = v & (2 * soglia - 1); if (c >= soglia) c -= max; bp += nb; }
      c--; resto -= c < 0 ? -c : c; norm[sym++] = c; zero = c === 0;
      while (resto < soglia) { nb--; soglia >>= 1; }
    }
    if (resto !== 1) throw errore('zstd: tabella non valida');
    return { norm, al, letti: (bp + 7) >> 3 };
  }
  function tabellaFse(norm, al) {
    const n = 1 << al, sym = new Uint16Array(n), nbit = new Uint8Array(n), base = new Uint16Array(n), prossimo = [];
    let alto = n - 1;
    norm.forEach((c, s) => { if (c === -1) { sym[alto--] = s; prossimo[s] = 1; } else prossimo[s] = c; });
    const passo = (n >> 1) + (n >> 3) + 3, m = n - 1; let pos = 0;
    norm.forEach((c, s) => { for (let i = 0; i < c; i++) { sym[pos] = s; do pos = (pos + passo) & m; while (pos > alto); } });
    for (let u = 0; u < n; u++) { const s = sym[u], x = prossimo[s]++; nbit[u] = al - hb(x); base[u] = (x << nbit[u]) - n; }
    return { sym, nbit, base, al };
  }
  const tabellaRle = s => ({ sym: Uint16Array.of(s), nbit: Uint8Array.of(0), base: Uint16Array.of(0), al: 0 });
  const LL_DEF = [4, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 2, 1, 1, 1, 1, 1, -1, -1, -1, -1];
  const ML_DEF = [1, 4, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1, -1, -1];
  const OF_DEF = [1, 1, 1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1];
  const LL_B = [16, 18, 20, 22, 24, 28, 32, 40, 48, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536], LL_X = [1, 1, 1, 1, 2, 2, 3, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
  const ML_B = [35, 37, 39, 41, 43, 47, 51, 59, 67, 83, 99, 131, 259, 515, 1027, 2051, 4099, 8195, 16387, 32771, 65539], ML_X = [1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
  let DEF = null;
  const predefinite = () => DEF || (DEF = { ll: tabellaFse(LL_DEF, 6), ml: tabellaFse(ML_DEF, 6), of: tabellaFse(OF_DEF, 5) });
  function huffman(b, p) {   // descrizione dell'albero: { tab, nbit, max, letti }
    const h = b[p]; let pesi = [], letti;
    if (h < 128) {
      const t = nCount(b, p + 1, 255); if (t.al > 6) throw errore('zstd: pesi non validi');
      const f = tabellaFse(t.norm, t.al), s = p + 1 + t.letti, e = p + 1 + h, r = indietro(b, s, e);
      let s1 = r.leggi(f.al), s2 = r.leggi(f.al);
      for (;;) {
        pesi.push(f.sym[s1]); s1 = f.base[s1] + r.leggi(f.nbit[s1]);
        if (r.pos < 0) { pesi.push(f.sym[s2]); break; }
        pesi.push(f.sym[s2]); s2 = f.base[s2] + r.leggi(f.nbit[s2]);
        if (r.pos < 0) { pesi.push(f.sym[s1]); break; }
        if (pesi.length > 255) throw errore('zstd: troppi pesi');
      }
      letti = 1 + h;
    } else {
      const n = h - 127; letti = 1 + ((n + 1) >> 1);
      for (let i = 0; i < n; i++) { const byte = b[p + 1 + (i >> 1)]; pesi.push(i & 1 ? byte & 15 : byte >> 4); }
    }
    let tot = 0; for (const w of pesi) if (w) tot += 1 << (w - 1);
    if (!tot) throw errore('zstd: albero vuoto');
    const max = hb(tot) + 1, resto = (1 << max) - tot;
    if (resto & (resto - 1)) throw errore('zstd: albero non valido');
    pesi.push(hb(resto) + 1);
    if (max > 11) throw errore('zstd: codici troppo lunghi');
    const tab = new Uint8Array(1 << max), nbit = new Uint8Array(1 << max); let pos = 0;
    for (let w = 1; w <= max; w++) pesi.forEach((x, s) => { if (x === w) { const k = 1 << (w - 1); for (let i = 0; i < k; i++) { tab[pos] = s; nbit[pos] = max + 1 - w; pos++; } } });
    return { tab, nbit, max, letti };
  }
  function decHuff(h, b, s, e, out, o, n) {
    const r = indietro(b, s, e);
    for (let i = 0; i < n; i++) { const k = r.guarda(h.max); out[o + i] = h.tab[k]; r.salta(h.nbit[k]); }
  }
  function zstd(buf) {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    let cap = Math.max(1024, b.length * 4), out = new Uint8Array(cap), n = 0;
    const spazio = k => { if (n + k <= cap) return; while (n + k > cap) cap *= 2; const x = new Uint8Array(cap); x.set(out.subarray(0, n)); out = x; };
    let p = 0;
    while (p + 4 <= b.length) {
      const magia = u32(b, p);
      if ((magia & 0xfffffff0) === 0x184d2a50) { p += 8 + u32(b, p + 4); continue; }
      if (magia !== 0xfd2fb528) throw errore('non è un file zstd');
      p += 4;
      const d = b[p++], fcs = d >> 6, unico = (d >> 5) & 1, somma = (d >> 2) & 1, dict = d & 3;
      if (!unico) p++;
      p += [0, 1, 2, 4][dict];
      p += [unico ? 1 : 0, 2, 4, 8][fcs];
      const inizio = n; let rep = [1, 4, 8], hp = null, tll = null, tml = null, tof = null;
      for (let ultimo = 0; !ultimo;) {
        const h = b[p] | (b[p + 1] << 8) | (b[p + 2] << 16); p += 3;
        ultimo = h & 1; const tipo = (h >> 1) & 3, dim = h >>> 3;
        if (tipo === 0) { spazio(dim); out.set(b.subarray(p, p + dim), n); n += dim; p += dim; continue; }
        if (tipo === 1) { spazio(dim); out.fill(b[p], n, n + dim); n += dim; p += 1; continue; }
        if (tipo !== 2) throw errore('zstd: blocco non valido');
        const fine = p + dim;
        // letterali
        const b0 = b[p], lt = b0 & 3, sf = (b0 >> 2) & 3;
        let lit, nl;
        if (lt < 2) {
          let hl; if (sf === 0 || sf === 2) { nl = b0 >> 3; hl = 1; } else if (sf === 1) { nl = (b0 >> 4) + (b[p + 1] << 4); hl = 2; } else { nl = (b0 >> 4) + (b[p + 1] << 4) + (b[p + 2] << 12); hl = 3; }
          p += hl;
          if (lt === 0) { lit = b.subarray(p, p + nl); p += nl; } else { lit = new Uint8Array(nl).fill(b[p]); p += 1; }
        } else {
          let nc, hl, quattro = sf !== 0;
          if (sf < 2) { const v = b0 | (b[p + 1] << 8) | (b[p + 2] << 16); nl = (v >>> 4) & 0x3ff; nc = (v >>> 14) & 0x3ff; hl = 3; }
          else if (sf === 2) { const v = u32(b, p); nl = (v >>> 4) & 0x3fff; nc = (v >>> 18) & 0x3fff; hl = 4; }
          else { nl = (b0 >> 4) | (b[p + 1] << 4) | ((b[p + 2] & 0x3f) << 12); nc = (b[p + 2] >> 6) | (b[p + 3] << 2) | (b[p + 4] << 10); hl = 5; }
          p += hl; const fineL = p + nc;
          if (lt === 2) { hp = huffman(b, p); p += hp.letti; } else if (!hp) throw errore('zstd: albero mancante');
          lit = new Uint8Array(nl);
          if (!quattro) decHuff(hp, b, p, fineL, lit, 0, nl);
          else {
            const l1 = u16(b, p), l2 = u16(b, p + 2), l3 = u16(b, p + 4), s1 = p + 6, s2 = s1 + l1, s3 = s2 + l2, s4 = s3 + l3, seg = (nl + 3) >> 2;
            decHuff(hp, b, s1, s2, lit, 0, seg); decHuff(hp, b, s2, s3, lit, seg, seg); decHuff(hp, b, s3, s4, lit, 2 * seg, seg); decHuff(hp, b, s4, fineL, lit, 3 * seg, nl - 3 * seg);
          }
          p = fineL;
        }
        // sequenze
        let ns = b[p++];
        if (ns >= 128) { if (ns < 255) ns = ((ns - 128) << 8) + b[p++]; else { ns = b[p] + (b[p + 1] << 8) + 0x7f00; p += 2; } }
        let li = 0;
        if (ns > 0) {
          const modi = b[p++], P = predefinite();
          const tab = (m, def, max, vecchia) => {
            if (m === 0) return def;
            if (m === 1) return tabellaRle(b[p++]);
            if (m === 2) { const t = nCount(b, p, max); p += t.letti; return tabellaFse(t.norm, t.al); }
            if (!vecchia) throw errore('zstd: tabella da ripetere mancante');
            return vecchia;
          };
          tll = tab(modi >> 6, P.ll, 35, tll); tof = tab((modi >> 4) & 3, P.of, 31, tof); tml = tab((modi >> 2) & 3, P.ml, 52, tml);
          const r = indietro(b, p, fine);
          let sl = r.leggi(tll.al), so = r.leggi(tof.al), sm = r.leggi(tml.al);
          for (let i = 0; i < ns; i++) {
            const oc = tof.sym[so], mc = tml.sym[sm], lc = tll.sym[sl];
            let ov = 2 ** oc + r.leggi(oc);
            const ml = mc < 32 ? mc + 3 : ML_B[mc - 32] + r.leggi(ML_X[mc - 32]);
            const ll = lc < 16 ? lc : LL_B[lc - 16] + r.leggi(LL_X[lc - 16]);
            let off;
            if (ov > 3) { off = ov - 3; rep = [off, rep[0], rep[1]]; }
            else {
              let k = ov + (ll === 0 ? 1 : 0);
              if (k === 1) off = rep[0];
              else { off = k === 4 ? rep[0] - 1 : rep[k - 1]; if (k > 2) rep[2] = rep[1]; rep[1] = rep[0]; rep[0] = off; }
            }
            if (i < ns - 1) { sl = tll.base[sl] + r.leggi(tll.nbit[sl]); sm = tml.base[sm] + r.leggi(tml.nbit[sm]); so = tof.base[so] + r.leggi(tof.nbit[so]); }
            spazio(ll + ml);
            out.set(lit.subarray(li, li + ll), n); n += ll; li += ll;
            if (off > n - inizio || off < 1) throw errore('zstd: distanza non valida');
            for (let j = 0; j < ml; j++) { out[n] = out[n - off]; n++; }
          }
        }
        const resto = lit.length - li; spazio(resto); out.set(lit.subarray(li), n); n += resto;
        p = fine;
      }
      if (somma) p += 4;
    }
    return out.slice(0, n);
  }

  /* ---------------- SQLite: lettura ---------------- */
  function varint(b, p) {
    let v = 0;
    for (let i = 0; i < 8; i++) { const c = b[p + i]; v = v * 128 + (c & 127); if (!(c & 128)) return [v, p + i + 1]; }
    return [v * 256 + b[p + 8], p + 9];
  }
  function intero(b, p, n) {
    let v = 0; for (let i = 0; i < n; i++) v = v * 256 + b[p + i];
    if (n && b[p] & 128) v -= 2 ** (8 * n);
    return v;
  }
  function record(b) {
    let [hs, p] = varint(b, 0); const tipi = [];
    while (p < hs) { const r = varint(b, p); tipi.push(r[0]); p = r[1]; }
    const v = []; let q = hs;
    for (const t of tipi) {
      if (t === 0) v.push(null);
      else if (t <= 6) { const n = [0, 1, 2, 3, 4, 6, 8][t]; v.push(intero(b, q, n)); q += n; }
      else if (t === 7) { v.push(new DataView(b.buffer, b.byteOffset + q, 8).getFloat64(0)); q += 8; }
      else if (t === 8 || t === 9) v.push(t - 8);
      else if (t >= 12 && t % 2 === 0) { const n = (t - 12) / 2; v.push(b.slice(q, q + n)); q += n; }
      else if (t >= 13) { const n = (t - 13) / 2; v.push(td.decode(b.subarray(q, q + n))); q += n; }
      else v.push(null);
    }
    return v;
  }
  function apriDb(buf) {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    if (td.decode(b.subarray(0, 15)) !== 'SQLite format 3') throw errore('non è un database SQLite');
    let ps = b16(b, 16); if (ps === 1) ps = 65536;
    const U = ps - b[20];
    const pagina = n => (n - 1) * ps;
    const carico = (p, P, indice) => {   // contenuto della cella, con le pagine di trabocco
      const X = indice ? Math.floor((U - 12) * 64 / 255) - 23 : U - 35, M = Math.floor((U - 12) * 32 / 255) - 23;
      let loc = P; if (P > X) { const K = M + (P - M) % (U - 4); loc = K <= X ? K : M; }
      if (loc === P) return b.subarray(p, p + P);
      const o = new Uint8Array(P); o.set(b.subarray(p, p + loc)); let k = loc, ov = b32(b, p + loc), giri = 0;
      while (k < P && ov && giri++ < 1e6) { const s = pagina(ov), t = Math.min(U - 4, P - k); o.set(b.subarray(s + 4, s + 4 + t), k); k += t; ov = b32(b, s); }
      return o;
    };
    function giro(root, fn, prof) {
      if ((prof || 0) > 40) throw errore('database rovinato');
      const s = pagina(root), h = s + (root === 1 ? 100 : 0), tipo = b[h], nc = b16(b, h + 3), inter = tipo === 2 || tipo === 5, hl = inter ? 12 : 8;
      for (let i = 0; i < nc; i++) {
        let c = s + b16(b, h + hl + 2 * i);
        if (tipo === 13) { let P, id; [P, c] = varint(b, c); [id, c] = varint(b, c); fn(record(carico(c, P, false)), id); }
        else if (tipo === 10) { let P; [P, c] = varint(b, c); fn(record(carico(c, P, true)), null); }
        else if (tipo === 5) giro(b32(b, c), fn, (prof || 0) + 1);
        else if (tipo === 2) { const f = b32(b, c); let P; [P, c] = varint(b, c + 4); giro(f, fn, (prof || 0) + 1); fn(record(carico(c, P, true)), null); }
        else throw errore('pagina del database sconosciuta');
      }
      if (inter) giro(b32(b, h + 8), fn, (prof || 0) + 1);
    }
    const schema = [];
    giro(1, r => schema.push({ tipo: r[0], nome: r[1], tabella: r[2], root: r[3], sql: r[4] || '' }));
    const colonne = sql => {
      sql = String(sql).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
      const a = sql.indexOf('('), z = sql.lastIndexOf(')'); if (a < 0) return [];
      const parti = []; let d = 0, cur = '';
      for (const ch of sql.slice(a + 1, z)) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { parti.push(cur); cur = ''; } else cur += ch; }
      parti.push(cur);
      return parti.map(x => x.trim()).filter(x => x && !/^(primary\s+key|unique|check|foreign|constraint)\b/i.test(x))
        .map(x => ({ nome: x.match(/^["`\[]?([^"`\]\s]+)/)[1], ipk: /^\S+\s+integer\b[^,]*\bprimary\s+key/i.test(x) }));
    };
    return {
      tabelle: () => schema.filter(x => x.tipo === 'table').map(x => x.nome),
      righe(nome) {
        const t = schema.find(x => x.tipo === 'table' && x.nome === nome); if (!t || !t.root) return [];
        const col = colonne(t.sql), ipk = col.findIndex(c => c.ipk), out = [];
        giro(t.root, (v, id) => { const o = {}; col.forEach((c, i) => { o[c.nome] = i === ipk && id != null ? id : v[i] === undefined ? null : v[i]; }); out.push(o); });
        return out;
      }
    };
  }

  /* ---------------- SQLite: scrittura ---------------- */
  function vEnc(v) {
    if (v <= 0x7f) return [v];
    const o = []; let x = v;
    if (v >= 2 ** 56) throw errore('numero troppo grande');
    while (x > 0) { o.unshift(x % 128); x = Math.floor(x / 128); }
    return o.map((c, i) => i < o.length - 1 ? c | 128 : c);
  }
  function rec(vals) {
    const tipi = [], corpo = [];
    for (const v of vals) {
      if (v == null) tipi.push(0);
      else if (typeof v === 'number' && Number.isInteger(v)) {
        if (v === 0) tipi.push(8); else if (v === 1) tipi.push(9);
        else { const n = v >= -128 && v < 128 ? 1 : v >= -32768 && v < 32768 ? 2 : v >= -8388608 && v < 8388608 ? 3 : v >= -2147483648 && v < 2147483648 ? 4 : v >= -(2 ** 47) && v < 2 ** 47 ? 6 : 8;
          tipi.push([0, 1, 2, 3, 4, 0, 5, 0, 6][n]); let x = v < 0 ? 2 ** (8 * n) + v : v; const by = []; for (let i = 0; i < n; i++) { by.unshift(x % 256); x = Math.floor(x / 256); } corpo.push(...by); }
      } else if (typeof v === 'number') { tipi.push(7); const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, v); corpo.push(...new Uint8Array(d.buffer)); }
      else if (v instanceof Uint8Array) { tipi.push(12 + 2 * v.length); for (const x of v) corpo.push(x); }
      else { const t = te.encode(String(v)); tipi.push(13 + 2 * t.length); for (const x of t) corpo.push(x); }
    }
    const ht = tipi.flatMap(vEnc); let hs = ht.length + 1; if (vEnc(hs).length > 1) hs = ht.length + 2;
    return Uint8Array.from([...vEnc(hs), ...ht, ...corpo]);
  }
  // confronto come SQLite (BINARY): null < numeri < testo < blob
  function conf(a, b) {
    const cl = v => v == null ? 0 : typeof v === 'number' ? 1 : typeof v === 'string' ? 2 : 3;
    for (let i = 0; i < a.length; i++) {
      const x = a[i], y = b[i], cx = cl(x), cy = cl(y);
      if (cx !== cy) return cx - cy;
      if (cx === 1 && x !== y) return x < y ? -1 : 1;
      if (cx >= 2) { const p = cx === 2 ? te.encode(x) : x, q = cy === 2 ? te.encode(y) : y; for (let k = 0; k < Math.min(p.length, q.length); k++) if (p[k] !== q[k]) return p[k] - q[k]; if (p.length !== q.length) return p.length - q.length; }
    }
    return 0;
  }
  // tables: [{ nome, sql, colonne: ['id', ...], righe: [[...]] }] (prima colonna = integer primary key); indici: [{ nome, tabella, sql, colonne: [...] }]
  function scriviDb(tables, indici) {
    const PS = 4096, U = PS, pagine = [null];
    const nuova = () => { pagine.push(new Uint8Array(PS)); return pagine.length - 1; };
    const cella = (testa, P, payload, indice) => {   // testa: byte prima del contenuto; payload con trabocco
      const X = indice ? Math.floor((U - 12) * 64 / 255) - 23 : U - 35, M = Math.floor((U - 12) * 32 / 255) - 23;
      let loc = P; if (P > X) { const K = M + (P - M) % (U - 4); loc = K <= X ? K : M; }
      if (loc === P) return Uint8Array.from([...testa, ...payload]);
      let resto = payload.subarray(loc), primo = 0, prec = 0;
      while (resto.length) { const n = nuova(); if (!primo) primo = n; else { const pp = pagine[prec]; pp[0] = n >>> 24; pp[1] = (n >>> 16) & 255; pp[2] = (n >>> 8) & 255; pp[3] = n & 255; } const t = resto.subarray(0, U - 4); pagine[n].set(t, 4); resto = resto.subarray(t.length); prec = n; }
      return Uint8Array.from([...testa, ...payload.subarray(0, loc), primo >>> 24, (primo >>> 16) & 255, (primo >>> 8) & 255, primo & 255]);
    };
    const scriviPagina = (n, tipo, celle, destra, off) => {
      const p = pagine[n], h = off || 0, inter = tipo === 2 || tipo === 5, hl = inter ? 12 : 8;
      p[h] = tipo; p[h + 3] = celle.length >> 8; p[h + 4] = celle.length & 255;
      let top = PS;
      celle.forEach((c, i) => { top -= c.length; p.set(c, top); const q = h + hl + 2 * i; p[q] = top >> 8; p[q + 1] = top & 255; });
      p[h + 5] = (top >> 8) & 255; p[h + 6] = top & 255; if (top === 65536) { p[h + 5] = 0; p[h + 6] = 0; }
      if (inter) { p[h + 8] = destra >>> 24; p[h + 9] = (destra >>> 16) & 255; p[h + 10] = (destra >>> 8) & 255; p[h + 11] = destra & 255; }
    };
    const entra = (celle, off, inter) => off + (inter ? 12 : 8) + celle.reduce((a, c) => a + c.length + 2, 0) <= PS;
    // albero di una tabella con rowid: [{ id, payload }] in ordine
    function alberoTabella(righe, radice) {
      let livello = []; let cur = [], curId = 0;
      const chiudi = () => { const n = cur.pagina || nuova(); scriviPagina(n, 13, cur, 0, n === 1 ? 100 : 0); livello.push({ n, max: curId }); cur = []; };
      for (const r of righe) {
        const c = cella([...vEnc(r.payload.length), ...vEnc(r.id)], r.payload.length, r.payload, false);
        if (cur.length && !entra([...cur, c], 0, false)) chiudi();
        cur.push(c); curId = r.id;
      }
      if (cur.length || !livello.length) chiudi();
      while (livello.length > 1) {
        const su = []; let g = [];
        const fine = () => { const ult = g.pop(), n = nuova(); scriviPagina(n, 5, g.map(x => Uint8Array.from([x.n >>> 24, (x.n >>> 16) & 255, (x.n >>> 8) & 255, x.n & 255, ...vEnc(x.max)])), ult.n); su.push({ n, max: ult.max }); g = []; };
        for (const x of livello) { g.push(x); if (!entra(g.map(() => new Uint8Array(13)), 0, true)) { const y = g.pop(); fine(); g.push(y); } }
        if (g.length) fine();
        livello = su;
      }
      return radice ? spostaRadice(livello[0].n, radice) : livello[0].n;
    }
    // albero di un indice: [payload] già ordinati
    function alberoIndice(chiavi) {
      if (!chiavi.length) { const n = nuova(); scriviPagina(n, 10, [], 0); return n; }
      // foglie piene una dopo l'altra; fra una foglia e la successiva una chiave sale al livello sopra
      const costruisci = lista => {
        const nodi = [], sep = []; let i = 0;
        while (i < lista.length) {
          const cur = [];
          while (i < lista.length) { const e = lista[i], c = cella(vEnc(e.payload.length), e.payload.length, e.payload, true); if (cur.length && !entra([...cur, c], 0, false)) break; cur.push(c); i++; }
          const n = nuova(); scriviPagina(n, 10, cur, 0); nodi.push(n);
          if (i < lista.length) { sep.push(lista[i]); i++; }
        }
        return { nodi, sep };
      };
      let { nodi, sep } = costruisci(chiavi.map(k => ({ payload: k })));
      while (nodi.length > 1) {
        // livello sopra: ogni separatore ha come figlio a sinistra il nodo prima; l'ultimo nodo è a destra
        const lista = sep.map((s, k) => ({ payload: s.payload, sinistra: nodi[k] }));
        lista.push({ payload: null, sinistra: nodi[nodi.length - 1], fine: true });
        const r = costruisciInterni(lista);
        nodi = r.nodi; sep = r.sep;
      }
      return nodi[0];
      function costruisciInterni(lista) {
        const nod = [], sp = []; let i = 0;
        while (i < lista.length) {
          const cur = [];
          while (i < lista.length) {
            const e = lista[i];
            if (e.fine) { const n = nuova(); scriviPagina(n, 2, cur.map(x => x.c), e.sinistra); nod.push(n); i++; return { nodi: nod, sep: sp }; }
            const c = cella([e.sinistra >>> 24, (e.sinistra >>> 16) & 255, (e.sinistra >>> 8) & 255, e.sinistra & 255, ...vEnc(e.payload.length)], e.payload.length, e.payload, true);
            if (cur.length && !entra([...cur.map(x => x.c), c, new Uint8Array(0)], 0, true)) break;
            cur.push({ e, c }); i++;
          }
          // pagina piena: l'ultimo elemento sale, il suo figlio diventa il figlio a destra di questa pagina
          const ult = cur.pop(); i--;
          const n = nuova(); scriviPagina(n, 2, cur.map(x => x.c), ult.e.sinistra); nod.push(n);
          sp.push({ payload: lista[i].payload }); i++;
        }
        return { nodi: nod, sep: sp };
      }
    }
    function spostaRadice(n, a) { pagine[a] = pagine[n]; pagine[n] = new Uint8Array(PS); scriviPagina(n, 13, [], 0); return a; }
    // pagina 1: lo schema (sqlite_master); si riserva e si scrive alla fine
    pagine.push(new Uint8Array(PS));
    const schema = [];
    for (const t of tables) {
      const righe = t.righe.map(r => ({ id: r[0], payload: rec([null, ...r.slice(1)]) })).sort((a, b) => a.id - b.id);
      const root = alberoTabella(righe);
      schema.push(['table', t.nome, t.nome, root, t.sql]);
      for (const ix of indici.filter(x => x.tabella === t.nome)) {
        const pos = ix.colonne.map(c => t.colonne.indexOf(c));
        const chiavi = t.righe.map(r => [...pos.map(i => r[i] === undefined ? null : r[i]), r[0]]).sort(conf).map(rec);
        schema.push(['index', ix.nome, t.nome, alberoIndice(chiavi), ix.sql]);
      }
    }
    const celleSchema = schema.map((r, i) => { const pl = rec(r); return cella([...vEnc(pl.length), ...vEnc(i + 1)], pl.length, pl, false); });
    if (!entra(celleSchema, 100, false)) throw errore('schema troppo grande');
    scriviPagina(1, 13, celleSchema, 0, 100);
    const n = pagine.length - 1, p1 = pagine[1];
    p1.set(te.encode('SQLite format 3\0'), 0);
    const wb = (o, v, k) => { for (let i = k - 1; i >= 0; i--) { p1[o + i] = v & 255; v = Math.floor(v / 256); } };
    wb(16, PS, 2); p1[18] = 1; p1[19] = 1; p1[20] = 0; p1[21] = 64; p1[22] = 32; p1[23] = 32;
    wb(24, 1, 4); wb(28, n, 4); wb(32, 0, 4); wb(36, 0, 4); wb(40, 1, 4); wb(44, 4, 4); wb(48, 0, 4); wb(52, 0, 4); wb(56, 1, 4); wb(60, 0, 4); wb(64, 0, 4); wb(92, 1, 4); wb(96, 3045000, 4);
    return unisci(pagine.slice(1));
  }

  /* ---------------- protobuf minimo (pacchetti recenti) ---------------- */
  function proto(b) {   // { campo: [valori] } con valori numeri o Uint8Array
    const o = {}; let p = 0;
    const vi = () => { let v = 0, m = 1; for (;;) { const c = b[p++]; v += (c & 127) * m; if (!(c & 128)) return v; m *= 128; } };
    while (p < b.length) {
      const k = vi(), f = Math.floor(k / 8), t = k & 7;
      let v;
      if (t === 0) v = vi(); else if (t === 2) { const n = vi(); v = b.subarray(p, p + n); p += n; } else if (t === 1) { p += 8; continue; } else if (t === 5) { p += 4; continue; } else break;
      (o[f] = o[f] || []).push(v);
    }
    return o;
  }
  const ptesto = v => v instanceof Uint8Array ? td.decode(v) : '';

  /* ---------------- da Anki a Memoria ---------------- */
  const SEP = '\x1f';
  // modello: rende un lato di una carta come fa Anki (campi, sezioni condizionali, cloze)
  function rendi(tpl, campi, opz) {
    const val = n => { const k = Object.keys(campi).find(x => x.toLowerCase() === n.toLowerCase()); return k == null ? '' : campi[k]; };
    let s = String(tpl || '');
    for (let g = 0; g < 5; g++) s = s.replace(/\{\{([#^])\s*([^}]+?)\s*\}\}([\s\S]*?)\{\{\/\s*\2\s*\}\}/g, (m, t, n, c) => { const v = ANKI.testo(val(n)).trim(); return (t === '#') === !!v ? c : ''; });
    return s.replace(/\{\{([^}]+?)\}\}/g, (m, x) => {
      x = x.trim(); if (x === 'FrontSide') return opz.fronte || '';
      const parti = x.split(':'), n = parti.pop().trim(), filtri = parti.map(f => f.trim().toLowerCase());
      if (filtri.includes('type')) return '';
      let v = val(n);
      if (filtri.includes('cloze')) v = cloze(v, opz.ord + 1, opz.lato);
      if (filtri.includes('hint')) return '';
      return v;
    });
  }
  function cloze(t, k, lato) {
    return String(t || '').replace(/\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g, (m, n, r, h) => +n !== k ? r : lato === 'q' ? '[' + (h || '...') + ']' : '[' + r + ']');
  }
  const numeriCloze = t => [...new Set([...String(t || '').matchAll(/\{\{c(\d+)::/g)].map(m => +m[1]))].sort((a, b) => a - b);
  // immagine coperta di Anki (dalla versione 23.10): «{{c1::image-occlusion:rect:left=.1:top=.2:width=.3:height=.4:oi=1}}»
  function forme(t) {
    const out = [];
    for (const m of String(t || '').matchAll(/\{\{c(\d+)::image-occlusion:([a-z]+):([^}]*?)\}\}/g)) {
      const k = {}; for (const p of m[3].split(':')) { const i = p.indexOf('='); if (i > 0) k[p.slice(0, i)] = p.slice(i + 1); }
      let x = +k.left || 0, y = +k.top || 0, w = +k.width || 0, h = +k.height || 0;
      if (m[2] === 'ellipse') { w = 2 * (+k.rx || 0) || w; h = 2 * (+k.ry || 0) || h; }
      if (m[2] === 'polygon' && k.points) { const P = k.points.split(' ').map(q => q.split(',').map(Number)).filter(q => q.length === 2 && q.every(isFinite)); if (P.length) { const xs = P.map(q => q[0]), ys = P.map(q => q[1]); x = Math.min(...xs); y = Math.min(...ys); w = Math.max(...xs) - x; h = Math.max(...ys) - y; } }
      if (m[2] === 'text') continue;
      out.push({ n: +m[1], x, y, w, h, tutte: k.oi === '1' });
    }
    return out;
  }
  const immaginiDi = html => [...String(html || '').matchAll(/<img\b[^>]*?\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)].map(m => decodeURIComponent((m[1] || m[2] || m[3] || '').trim())).filter(x => x && !/^(https?:|data:)/i.test(x));
  const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp' };
  const mime = n => MIME[(String(n).split('.').pop() || '').toLowerCase()] || '';
  const ds = ms => new Date(ms).toISOString().slice(0, 10);

  // lettura del pacchetto: { note: n, carte: [...], immagini: { nome: { mime, dati } }, mazzi: [...], avvisi: [...] }
  async function leggi(buf) {
    const z = leggiZip(buf), avvisi = [];
    let db, nuovo = false;
    if (z['collection.anki21b']) { db = zstd(await estrai(z['collection.anki21b'])); nuovo = true; }
    else if (z['collection.anki21']) db = await estrai(z['collection.anki21']);
    else if (z['collection.anki2']) db = await estrai(z['collection.anki2']);
    else throw errore('nel pacchetto non c\'è un mazzo di Anki');
    const D = apriDb(db), T = D.tabelle();
    // tipi di nota e mazzi
    const tipi = {}, mazzi = {};
    if (T.includes('notetypes')) {
      for (const r of D.righe('notetypes')) { const c = proto(r.config instanceof Uint8Array ? r.config : new Uint8Array()); tipi[r.id] = { nome: r.name, cloze: (c[1] || [0])[0] === 1, campi: [], modelli: [] }; }
      for (const r of D.righe('fields')) if (tipi[r.ntid]) tipi[r.ntid].campi[r.ord] = r.name;
      for (const r of D.righe('templates')) if (tipi[r.ntid]) { const c = proto(r.config instanceof Uint8Array ? r.config : new Uint8Array()); tipi[r.ntid].modelli[r.ord] = { q: ptesto((c[1] || [])[0]), a: ptesto((c[2] || [])[0]) }; }
      for (const r of D.righe('decks')) mazzi[r.id] = r.name.replace(/\x1f/g, '::');
    }
    const col = (D.righe('col')[0]) || {};
    if (!Object.keys(tipi).length) {
      try { for (const m of Object.values(JSON.parse(col.models || '{}'))) tipi[m.id] = { nome: m.name, cloze: m.type === 1, campi: (m.flds || []).sort((a, b) => a.ord - b.ord).map(f => f.name), modelli: (m.tmpls || []).sort((a, b) => a.ord - b.ord).map(t => ({ q: t.qfmt, a: t.afmt })) }; } catch (e) { /* modelli illeggibili */ }
      try { for (const d of Object.values(JSON.parse(col.decks || '{}'))) mazzi[d.id] = d.name; } catch (e) { /* mazzi illeggibili */ }
    }
    const crt = (+col.crt || 0) * 1000;
    // file delle immagini
    const media = {};
    if (z.media) {
      let m = await estrai(z.media);
      if (nuovo || (m[0] === 0x28 && m[1] === 0xb5)) {
        try { m = zstd(m); const pr = proto(m); (pr[1] || []).forEach((e, i) => { const x = proto(e); media[String(i)] = ptesto((x[1] || [])[0]); }); } catch (e) { avvisi.push('immagini'); }
      } else { try { Object.assign(media, JSON.parse(td.decode(m))); } catch (e) { avvisi.push('immagini'); } }
    }
    const perNome = {}; for (const [k, n] of Object.entries(media)) perNome[n] = k;
    const usate = new Set();
    // note e carte
    const note = {}; for (const r of D.righe('notes')) note[r.id] = { campi: String(r.flds || '').split(SEP), tag: String(r.tags || '').trim().split(/\s+/).filter(Boolean), mid: r.mid };
    const ripassi = {}; if (T.includes('revlog')) for (const r of D.righe('revlog')) if (r.ease >= 1 && r.ease <= 4) (ripassi[r.cid] = ripassi[r.cid] || []).push({ d: ds(r.id), g: r.ease, iv: Math.max(0, r.ivl > 0 ? r.ivl : 0) });
    const carte = [], occ = {};
    for (const c of D.righe('cards')) {
      const nt = note[c.nid]; if (!nt) continue;
      const tp = tipi[nt.mid] || { campi: [], modelli: [], cloze: false };
      const campi = {}; tp.campi.forEach((n, i) => { campi[n || 'Campo' + (i + 1)] = nt.campi[i] || ''; });
      if (!tp.campi.length) nt.campi.forEach((v, i) => { campi['Campo' + (i + 1)] = v; });
      const mazzo = mazzi[c.did] || '';
      const sched = programma(c, crt, ripassi[c.id]);
      if (/image occlusion/i.test(tp.nome || '') || forme(nt.campi[0]).length) {
        // immagine coperta: una sola immagine per nota, un riquadro per ogni numero cN
        const img = immaginiDi(nt.campi[1] || Object.values(campi).join(' '))[0];
        const io = occ[c.nid] || (occ[c.nid] = { nid: c.nid, img, titolo: ANKI.testo(nt.campi[2] || '').slice(0, 300), extra: ANKI.testo(nt.campi[3] || '').slice(0, 1000), forme: forme(nt.campi[0]), carte: [], tag: nt.tag, mazzo });
        if (img) usate.add(img);
        io.carte.push(Object.assign({ n: c.ord + 1 }, sched));
        continue;
      }
      let q, a;
      if (tp.cloze || (!tp.modelli.length && numeriCloze(nt.campi[0]).length)) {
        const k = c.ord + 1, m = tp.modelli[0];
        q = m ? rendi(m.q, campi, { ord: c.ord, lato: 'q' }) : cloze(nt.campi[0], k, 'q');
        a = m ? rendi(m.a, campi, { ord: c.ord, lato: 'a', fronte: '' }) : cloze(nt.campi[0], k, 'a') + (nt.campi[1] ? '\n' + nt.campi[1] : '');
      } else {
        const m = tp.modelli[c.ord] || tp.modelli[0];
        if (m) { q = rendi(m.q, campi, { ord: c.ord, lato: 'q' }); a = rendi(m.a, campi, { ord: c.ord, lato: 'a', fronte: '' }); }
        else { q = nt.campi[0]; a = nt.campi[1] || ''; }
      }
      const imq = immaginiDi(q), ima = immaginiDi(a).filter(x => !imq.includes(x));
      imq.concat(ima).forEach(x => usate.add(x));
      const tq = ANKI.conFormule(ANKI.testo(q)).replace(/\[immagine\]/g, '').trim(), ta = ANKI.conFormule(ANKI.testo(a)).replace(/\[immagine\]/g, '').trim();
      if (!tq && !imq.length) continue;
      carte.push(Object.assign({ q: (tq || '[immagine]').slice(0, 1000), a: (ta || (ima.length ? '[immagine]' : '')).slice(0, 3000), tag: nt.tag.slice(0, 10), mazzo, nid: c.nid, ord: c.ord, imgQ: imq[0] || '', imgA: ima[0] || '' }, sched));
    }
    const immagini = {};
    for (const n of usate) { const k = perNome[n]; if (k == null || !z[k] || !mime(n)) continue; let d = await estrai(z[k]); if (d[0] === 0x28 && d[1] === 0xb5 && d[2] === 0x2f && d[3] === 0xfd) { try { d = zstd(d); } catch (e) { continue; } } immagini[n] = { mime: mime(n), dati: d }; }
    const io = Object.values(occ).filter(x => x.forme.length);
    if (Object.values(occ).some(x => !x.forme.length)) avvisi.push('forme');
    return { carte, occlusioni: io, immagini, mazzi: [...new Set(carte.map(c => c.mazzo).concat(io.map(x => x.mazzo)).filter(Boolean))], note: Object.keys(note).length, avvisi, recente: nuovo };
  }
  // stato del ripasso di Anki → campi di Memoria (date, stabilità e difficoltà stimate)
  function programma(c, crt, log) {
    log = (log || []).sort((a, b) => a.d < b.d ? -1 : 1);
    const o = { log };
    if (c.queue === -1 || c.queue === -2 || c.queue === -3) o.sospesa = true;
    if (c.type === 2 && c.ivl > 0) {
      const due = c.queue === 2 || c.queue === -1 || c.queue < 0 ? ds(crt + c.due * 864e5 + 12 * 36e5) : '';
      const ult = log.length ? log[log.length - 1].d : due ? ds(Date.parse(due + 'T12:00:00Z') - c.ivl * 864e5) : '';
      let fs = { s: Math.max(1, c.ivl), d: Math.max(1, Math.min(10, 11 - (c.factor || 2500) / 300)), n: Math.max(1, c.reps || log.length || 1) };
      try { const x = JSON.parse(c.data || '{}'); if (x && +x.s > 0 && +x.d > 0) fs = { s: +x.s, d: Math.max(1, Math.min(10, +x.d)), n: fs.n }; } catch (e) { /* dati vuoti */ }
      if (due && ult) Object.assign(o, { due, last: ult, fs, step: Math.min(5, Math.max(1, Math.round(Math.log2(c.ivl + 1)))) });
    }
    return o;
  }

  /* ---------------- da Memoria ad Anki (.apkg compatibile con tutte le versioni) ---------------- */
  const CSS = '.card { font-family: arial; font-size: 20px; text-align: center; color: black; background-color: white; }\n.occ { position: relative; display: inline-block; max-width: 100%; }\n.occ img { max-width: 100%; display: block; }\n.occ .r { position: absolute; background: #ff8e8e; border: 2px solid #212121; box-sizing: border-box; }\n.occ .r.t { background: #ffeba2; }\n.occ .r.v { background: transparent; border-color: #d00; }';
  const escH = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\r?\n/g, '<br>');
  const tagOk = s => String(s || '').normalize('NFC').replace(/[\s"]+/g, '_').replace(/[^\p{L}\p{N}_:\-]/gu, '').slice(0, 60);
  function sha1sum(t) {   // somma per il campo «csum» di Anki: primi 8 numeri esadecimali dello SHA-1 del primo campo
    const m = te.encode(t), l = m.length, w = new Uint32Array(80), n = ((l + 8 >> 6) + 1) * 16, x = new Uint32Array(n);
    for (let i = 0; i < l; i++) x[i >> 2] |= m[i] << (24 - (i & 3) * 8);
    x[l >> 2] |= 0x80 << (24 - (l & 3) * 8); x[n - 1] = l * 8;
    let a = 0x67452301, b = 0xefcdab89, c = 0x98badcfe, d = 0x10325476, e = 0xc3d2e1f0;
    for (let i = 0; i < n; i += 16) {
      let A = a, B = b, C = c, Dd = d, E = e;
      for (let j = 0; j < 80; j++) {
        w[j] = j < 16 ? x[i + j] : ((w[j - 3] ^ w[j - 8] ^ w[j - 14] ^ w[j - 16]) << 1) | ((w[j - 3] ^ w[j - 8] ^ w[j - 14] ^ w[j - 16]) >>> 31);
        const f = j < 20 ? (B & C) | (~B & Dd) : j < 40 ? B ^ C ^ Dd : j < 60 ? (B & C) | (B & Dd) | (C & Dd) : B ^ C ^ Dd;
        const k = j < 20 ? 0x5a827999 : j < 40 ? 0x6ed9eba1 : j < 60 ? 0x8f1bbcdc : 0xca62c1d6;
        const t = (((A << 5) | (A >>> 27)) + f + E + k + w[j]) >>> 0; E = Dd; Dd = C; C = (B << 30) | (B >>> 2); B = A; A = t;
      }
      a = (a + A) >>> 0; b = (b + B) >>> 0; c = (c + C) >>> 0; d = (d + Dd) >>> 0; e = (e + E) >>> 0;
    }
    return a;
  }
  // carte: [{ q, a, tag, mazzo, imgQ: nomefile, imgA, occ: { img: nomefile, rett: [...], i, modo }, due, last, fs, log }]; immagini: { nome: Uint8Array }
  // oggi: 'AAAA-MM-GG'. Restituisce i byte del .apkg (con «collection.anki2», lo schema che tutte le versioni di Anki leggono)
  function scrivi(carte, immagini, oggi, opz) {
    opz = opz || {};
    const adesso = opz.adesso || Date.parse(oggi + 'T12:00:00Z'), crtMs = Date.parse(oggi + 'T00:00:00Z') - 365 * 864e5, crt = Math.floor(crtMs / 1000);
    const giorno = d => Math.round((Date.parse(d + 'T00:00:00Z') - crtMs) / 864e5);
    const mid = 1700000000001, mod = Math.floor(adesso / 1000);
    const nomeMazzo = String(opz.mazzo || 'Memoria').replace(/[\x00-\x1f"]/g, ' ').trim() || 'Memoria';
    const mazzi = { 1: { id: 1, name: 'Default', mod, usn: 0, lrnToday: [0, 0], revToday: [0, 0], newToday: [0, 0], timeToday: [0, 0], collapsed: false, browserCollapsed: false, desc: '', dyn: 0, conf: 1, extendNew: 0, extendRev: 0 } };
    const idMazzo = {}; let prossimo = 1700000000100;
    const mazzo = n => { const k = n ? nomeMazzo + '::' + String(n).replace(/::/g, ' ').replace(/[\x00-\x1f"]/g, ' ').trim() : nomeMazzo; if (!idMazzo[k]) { idMazzo[k] = prossimo++; mazzi[idMazzo[k]] = Object.assign({}, mazzi[1], { id: idMazzo[k], name: k }); } return idMazzo[k]; };
    mazzo('');
    const modello = { id: mid, name: 'Memoria', type: 0, mod, usn: 0, sortf: 0, did: idMazzo[nomeMazzo], tags: [], vers: [], css: CSS, latexPre: '\\documentclass[12pt]{article}\n\\special{papersize=3in,5in}\n\\usepackage[utf8]{inputenc}\n\\usepackage{amssymb,amsmath}\n\\pagestyle{empty}\n\\setlength{\\parindent}{0in}\n\\begin{document}\n', latexPost: '\\end{document}', latexsvg: false, req: [[0, 'any', [0]]],
      flds: ['Fronte', 'Retro'].map((name, ord) => ({ name, ord, sticky: false, rtl: false, font: 'Arial', size: 20, media: [] })),
      tmpls: [{ name: 'Carta 1', ord: 0, qfmt: '{{Fronte}}', afmt: '{{FrontSide}}\n\n<hr id=answer>\n\n{{Retro}}', bqfmt: '', bafmt: '', did: null, bfont: '', bsize: 0 }] };
    const dconf = { 1: { id: 1, name: 'Default', mod: 0, usn: 0, maxTaken: 60, autoplay: true, timer: 0, replayq: true, dyn: false, new: { delays: [1, 10], ints: [1, 4, 0], initialFactor: 2500, order: 1, perDay: 20, bury: false }, rev: { perDay: 200, ease4: 1.3, ivlFct: 1, maxIvl: 36500, hardFactor: 1.2, bury: false }, lapse: { delays: [10], mult: 0, minInt: 1, leechFails: 8, leechAction: 1 } } };
    const conf = { nextPos: 1, estTimes: true, activeDecks: [1], sortType: 'noteFld', timeLim: 0, sortBackwards: false, addToCur: true, curDeck: 1, newBury: true, newSpread: 0, dueCounts: true, curModel: String(mid), collapseTime: 1200 };
    const files = {}, mediaMap = {}; let mi = 0;
    for (const [n, d] of Object.entries(immagini || {})) { files[String(mi)] = d; mediaMap[String(mi)] = n; mi++; }
    const notes = [], cards = [], revlog = []; let id = Math.floor(adesso) * 1000 % 1e12 + 1e12, nuove = 0, rid = adesso - 864e5 * 3650;
    const occHtml = (o, lato) => `<div class="occ"><img src="${escH(o.img)}">${(o.rett || []).map((r, i) => (o.modo === 'tutte' || i === o.i) ? `<div class="r${i === o.i ? (lato === 'a' ? ' v' : ' t') : ''}" style="left:${(r.x * 100).toFixed(2)}%;top:${(r.y * 100).toFixed(2)}%;width:${(r.w * 100).toFixed(2)}%;height:${(r.h * 100).toFixed(2)}%"></div>` : '').join('')}</div>`;
    for (const c of carte || []) {
      if (!c || (!c.q && !c.occ)) continue;
      const fronte = (c.occ ? occHtml(c.occ, 'q') + '<br>' : '') + (c.imgQ ? `<img src="${escH(c.imgQ)}"><br>` : '') + escH(ANKI.fuori(c.q));
      const retro = (c.occ ? occHtml(c.occ, 'a') + '<br>' : '') + (c.imgA ? `<img src="${escH(c.imgA)}"><br>` : '') + escH(ANKI.fuori(c.a));
      const nid = id++, cid = id++, sfld = ANKI.testo(fronte) || '[immagine]';
      notes.push([nid, Math.random().toString(36).slice(2, 12), mid, mod, -1, ' ' + (c.tag || []).map(tagOk).filter(Boolean).join(' ') + ' ', fronte + SEP + retro, sfld, sha1sum(sfld), 0, '']);
      const did = mazzo(c.mazzo || '');
      const D = /^\d{4}-\d{2}-\d{2}$/;
      const log = (c.log || []).filter(x => x && D.test(x.d || '') && x.g >= 1 && x.g <= 4).sort((a, b) => a.d < b.d ? -1 : 1);
      if (D.test(c.due || '') && D.test(c.last || '')) {
        const ivl = Math.max(1, Math.round((Date.parse(c.due) - Date.parse(c.last)) / 864e5));
        const fsr = c.fs && c.fs.s > 0 ? JSON.stringify({ s: +(+c.fs.s).toFixed(4), d: +(+c.fs.d || 5).toFixed(4), dr: 0.9 }) : '';
        cards.push([cid, nid, did, 0, mod, -1, 2, c.sospesa ? -1 : 2, giorno(c.due), ivl, 2500, Math.max(1, log.length || (c.fs && c.fs.n) || 1), 0, 0, 0, 0, 0, fsr ? fsr : '{}']);
      } else cards.push([cid, nid, did, 0, mod, -1, 0, c.sospesa ? -1 : 0, ++nuove, 0, 0, 0, 0, 0, 0, 0, 0, '{}']);
      let prima = 0;
      for (const x of log) { const t = Math.max(Date.parse(x.d + 'T12:00:00Z'), rid + 1); rid = t; revlog.push([t, cid, -1, x.g, Math.max(1, x.iv || 1), prima, 2500, 0, prima ? 1 : 0]); prima = Math.max(1, x.iv || 1); }
    }
    const S = {
      col: 'CREATE TABLE col (\n    id              integer primary key,\n    crt             integer not null,\n    mod             integer not null,\n    scm             integer not null,\n    ver             integer not null,\n    dty             integer not null,\n    usn             integer not null,\n    ls              integer not null,\n    conf            text not null,\n    models          text not null,\n    decks           text not null,\n    dconf           text not null,\n    tags            text not null\n)',
      notes: 'CREATE TABLE notes (\n    id              integer primary key,   /* 0 */\n    guid            text not null,         /* 1 */\n    mid             integer not null,      /* 2 */\n    mod             integer not null,      /* 3 */\n    usn             integer not null,      /* 4 */\n    tags            text not null,         /* 5 */\n    flds            text not null,         /* 6 */\n    sfld            integer not null,      /* 7 */\n    csum            integer not null,      /* 8 */\n    flags           integer not null,      /* 9 */\n    data            text not null          /* 10 */\n)',
      cards: 'CREATE TABLE cards (\n    id              integer primary key,   /* 0 */\n    nid             integer not null,      /* 1 */\n    did             integer not null,      /* 2 */\n    ord             integer not null,      /* 3 */\n    mod             integer not null,      /* 4 */\n    usn             integer not null,      /* 5 */\n    type            integer not null,      /* 6 */\n    queue           integer not null,      /* 7 */\n    due             integer not null,      /* 8 */\n    ivl             integer not null,      /* 9 */\n    factor          integer not null,      /* 10 */\n    reps            integer not null,      /* 11 */\n    lapses          integer not null,      /* 12 */\n    left            integer not null,      /* 13 */\n    odue            integer not null,      /* 14 */\n    odid            integer not null,      /* 15 */\n    flags           integer not null,      /* 16 */\n    data            text not null          /* 17 */\n)',
      revlog: 'CREATE TABLE revlog (\n    id              integer primary key,\n    cid             integer not null,\n    usn             integer not null,\n    ease            integer not null,\n    ivl             integer not null,\n    lastIvl         integer not null,\n    factor          integer not null,\n    time            integer not null,\n    type            integer not null\n)',
      graves: 'CREATE TABLE graves (\n    usn             integer not null,\n    oid             integer not null,\n    type            integer not null\n)'
    };
    const tabelle = [
      { nome: 'col', sql: S.col, colonne: ['id', 'crt', 'mod', 'scm', 'ver', 'dty', 'usn', 'ls', 'conf', 'models', 'decks', 'dconf', 'tags'], righe: [[1, crt, adesso, adesso, 11, 0, 0, 0, JSON.stringify(conf), JSON.stringify({ [mid]: modello }), JSON.stringify(mazzi), JSON.stringify(dconf), '{}']] },
      { nome: 'notes', sql: S.notes, colonne: ['id', 'guid', 'mid', 'mod', 'usn', 'tags', 'flds', 'sfld', 'csum', 'flags', 'data'], righe: notes },
      { nome: 'cards', sql: S.cards, colonne: ['id', 'nid', 'did', 'ord', 'mod', 'usn', 'type', 'queue', 'due', 'ivl', 'factor', 'reps', 'lapses', 'left', 'odue', 'odid', 'flags', 'data'], righe: cards },
      { nome: 'revlog', sql: S.revlog, colonne: ['id', 'cid', 'usn', 'ease', 'ivl', 'lastIvl', 'factor', 'time', 'type'], righe: revlog },
      // graves non ha rowid esplicito: si scrive vuota
      { nome: 'graves', sql: S.graves, colonne: ['rowid', 'usn', 'oid', 'type'], righe: [] }
    ];
    const ix = (nome, tab, cols) => ({ nome, tabella: tab, colonne: cols, sql: `CREATE INDEX ${nome} on ${tab} (${cols.join(', ')})` });
    const indici = [ix('ix_notes_usn', 'notes', ['usn']), ix('ix_cards_usn', 'cards', ['usn']), ix('ix_revlog_usn', 'revlog', ['usn']), ix('ix_cards_nid', 'cards', ['nid']), ix('ix_cards_sched', 'cards', ['did', 'queue', 'due']), ix('ix_revlog_cid', 'revlog', ['cid']), ix('ix_notes_csum', 'notes', ['csum'])];
    const db = scriviDb(tabelle, indici);
    return scriviZip(Object.assign({ 'collection.anki2': db, media: te.encode(JSON.stringify(mediaMap)) }, files));
  }

  /* ---------------- passaggio alle carte di Memoria (senza pagina: lo usa web/occlusioneui.js) ---------------- */
  const b64 = d => { if (typeof Buffer !== 'undefined') return Buffer.from(d).toString('base64'); let s = ''; for (let i = 0; i < d.length; i += 0x8000) s += String.fromCharCode.apply(null, d.subarray(i, i + 0x8000)); return btoa(s); };
  const daB64 = t => { if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(t, 'base64')); const s = atob(t), o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; };
  const dataUrl = im => 'data:' + im.mime + ';base64,' + b64(im.dati);
  const daDataUrl = u => { const m = /^data:([a-z/+.-]+);base64,(.*)$/i.exec(String(u || '')); return m ? { mime: m[1], dati: daB64(m[2]) } : null; };
  const D10 = /^\d{4}-\d{2}-\d{2}$/;
  const piuGiorni = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  // i campi del ripasso di una carta di Anki per Memoria: le carte mai ripassate partono da domani
  function campi(x, oggi) {
    const o = { step: 0, due: piuGiorni(oggi, 1), at: oggi };
    if (x && D10.test(x.due || '') && D10.test(x.last || '') && x.fs) Object.assign(o, { step: x.step || 1, due: x.due, last: x.last, fs: { s: +(+x.fs.s).toFixed(4), d: +(+x.fs.d).toFixed(4), n: Math.round(+x.fs.n || 1) } });
    return o;
  }
  // riquadri di un'immagine coperta di Anki: uno per ogni numero (le forme con lo stesso numero si uniscono);
  // le versioni vecchie scrivono i pixel, le recenti le frazioni dell'immagine
  function riquadri(io, w, h) {
    const px = io.forme.some(f => f.x + f.w > 1.5 || f.y + f.h > 1.5), per = {};
    for (const f of io.forme) {
      const q = px ? { x: f.x / (w || 1), y: f.y / (h || 1), w: f.w / (w || 1), h: f.h / (h || 1) } : f;
      const g = per[f.n];
      if (!g) per[f.n] = { n: f.n, x: q.x, y: q.y, x2: q.x + q.w, y2: q.y + q.h, tutte: f.tutte };
      else { g.x = Math.min(g.x, q.x); g.y = Math.min(g.y, q.y); g.x2 = Math.max(g.x2, q.x + q.w); g.y2 = Math.max(g.y2, q.y + q.h); }
    }
    const L = Object.values(per).sort((a, b) => a.n - b.n).map(g => { const r4 = v => Math.round(v * 1e4) / 1e4, x = r4(Math.max(0, g.x)), y = r4(Math.max(0, g.y)); return { n: g.n, x, y, w: r4(Math.min(1, g.x2) - x), h: r4(Math.min(1, g.y2) - y) }; }).filter(q => q.w > 0 && q.h > 0);
    return { rett: L, modo: io.forme.some(f => f.tutte) ? 'tutte' : 'una' };
  }
  // carte di Memoria → carte per scrivi(): esame come sotto-mazzo, ripassi dal registro
  function daMemoria(cards, ripLog, nomeEsame) {
    const log = {}; for (const x of ripLog || []) if (x && x.k) (log[x.k] = log[x.k] || []).push({ d: x.d, g: x.g, iv: x.iv });
    return Object.entries(cards || {}).filter(([, c]) => c && (c.q || c.occ)).map(([k, c]) => ({ k, q: String(c.q || ''), a: String(c.a || ''), tag: (c.tag || []).slice(0, 10), mazzo: nomeEsame ? nomeEsame(c.ex) : '', due: c.last ? c.due : '', last: c.last || '', fs: c.fs, log: log[k] || [] }));
  }

  return { campi, riquadri, daMemoria, dataUrl, daDataUrl, b64, leggiZip, estrai, scriviZip, crc32, zstd, apriDb, scriviDb, proto, leggi, scrivi, rendi, cloze, forme, immaginiDi, programma, sha1sum };
});
