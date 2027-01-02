/* I disegni del deserto (docs/GIOCO.md, «Il deserto»): SVG fatti a mano, nessuna immagine esterna. Colori da web/lab.css
   (.de-…), con le stesse forme piatte, le stesse luci e lo stesso sentiero chiaro della montagna.
   Ogni funzione restituisce testo SVG con la base in (0, 0). Le oasi cambiano forma, non solo colore: sabbia, pozzo,
   pozzo e palma, acqua palme e lanterna. Senza testo: le parole le mette web/gioco/mondi/deserto.js. */
(function (root, f) { const m = f(); if (typeof module === 'object' && module.exports) module.exports = m; else root.DESERTO_DISEGNI = m; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const r1 = n => Math.round(n * 10) / 10;
  // numeri finti ma sempre uguali (il disegno non cambia a ogni apertura)
  const caso = s => () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const palma = (x, y, k, giro) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${giro ? -k : k} ${k})"><path d="M0 0 Q3 -14 -1 -28" class="de-tronco"/><path d="M1 -5 l4 -1 M2 -11 l4 -1 M2 -17 l3 -1" class="de-tacca"/>`
    + '<path d="M-1 -28 Q-12 -36 -20 -25 Q-11 -29 -1 -28 Z M-1 -28 Q-9 -42 -19 -37 Q-9 -36 -1 -28 Z M-1 -28 Q0 -44 9 -45 Q5 -37 -1 -28 Z" class="de-foglia"/><path d="M-1 -28 Q10 -37 19 -25 Q10 -29 -1 -28 Z M-1 -28 Q-4 -20 -12 -15 Q-7 -23 -1 -28 Z M-1 -28 Q7 -24 11 -15 Q3 -21 -1 -28 Z" class="de-foglia2"/></g>';
  const pozzo = (x, y, k) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k || 1})"><path d="M-10 -13 V-30 M10 -13 V-30" class="de-legno"/><path d="M-14 -29 L0 -36 L14 -29 Z" class="de-tettoia"/><path d="M0 -31 V-20" class="de-fune"/><path d="M-3 -20 h6 l-1 6 h-4 Z" class="de-secchio"/><path d="M-12 -12 V-2 Q0 4 12 -2 V-12 Z" class="de-pietra"/><path d="M-12 -7 Q0 -2 12 -7 M-5 -3 v3 M4 -3 v3 M0 -9 v4" class="de-giunto"/><ellipse cy="-12" rx="12" ry="3.6" class="de-bocca"/></g>`;
  const lanterna = (x, y, k) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k || 1})"><path d="M0 0 V-22 H7" class="de-legno"/><path d="M7 -22 v3" class="de-fune"/><rect x="3.5" y="-19" width="7" height="9" rx="1.5" class="de-vetro"/><circle cx="7" cy="-14.2" r="2.4" class="de-fiammella"/></g>`;
  const ciuffo = (x, y) => `<path d="M${r1(x)} ${r1(y)} l-3 -6 M${r1(x)} ${r1(y)} v-7 M${r1(x)} ${r1(y)} l3 -5" class="de-ciuffo"/>`;
  const conca = '<path d="M-30 1 Q-18 -9 -2 -8 Q16 -8 30 1 Q10 6 0 6 Q-14 6 -30 1 Z" class="de-conca"/>';
  // un'oasi per livello: 0 sabbia, 1 un pozzo, 2 pozzo e palma, 3 acqua, palme e una lanterna; coperta: il vento ci ha messo sopra un po' di sabbia
  function oasi(liv, coperta) {
    let h = conca;
    if (!liv) h += '<path d="M-20 -1 Q-9 -6 2 -3 T22 -2 M-12 3 Q-2 -1 12 2" class="de-riga"/>' + [[-17, -3, 3], [-9, -6, 2.4], [13, -5, 2.8], [19, -2, 2]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r1(r * .7)}" class="de-sasso"/>`).join('');
    else if (liv === 1) h += ciuffo(-19, -1) + pozzo(2, -1, .95);
    else if (liv === 2) h += palma(15, -3, .95) + pozzo(-8, 0, .9) + ciuffo(24, 0);
    else h += palma(-17, -4, .92, true) + palma(12, -7, 1.08) + palma(23, -2, .72) + '<ellipse cx="-1" cy="-1" rx="21" ry="5.6" class="de-acqua"/><path d="M-13 -2 h11 M-3 1.4 h13" class="de-riflesso"/>' + lanterna(-26, 1, .95) + ciuffo(25, 2);
    if (coperta) h += '<path d="M-31 5 Q-22 -7 -9 -4 Q3 -9 14 -3 Q25 -6 32 5 Q8 9 -31 5 Z" class="de-coperta"/><path d="M-20 1 Q-10 -3 0 0 M6 1 Q15 -3 24 1" class="de-riga"/>';
    return h;
  }
  const altezza = liv => [14, 38, 46, 54][liv] || 14;
  // la duna che si è spostata: la cresta nuova accanto al segno di quella vecchia
  const duna = '<path d="M-17 4 Q-9 -13 3 -15 Q1 -4 19 4 Z" class="de-mossa"/><path d="M3 -15 Q-4 -5 -3 4" class="de-cresta"/><path d="M-26 4 Q-21 -5 -13 -8" class="de-prima"/>';
  /* la città: una porta sola. porta: '' chiusa e in attesa, 'aperta', 'socchiusa', 'chiusa' */
  function citta(porta) {
    const fin = (x, y) => `<rect x="${x}" y="${y}" width="3.4" height="5" rx="1.2" class="de-finestra"/>`;
    const merli = (x0, x1, y) => { let d = ''; for (let x = x0; x < x1 - 2; x += 8) d += `M${x} ${y} v-5 h4.6 v5 Z `; return `<path d="${d}" class="de-muro"/>`; };
    const torre = (x, l, a, cupola) => `<path d="M${x} 0 V${-a} H${x + l} V0 Z" class="de-torre"/>` + (cupola ? `<path d="M${x - 1} ${-a} Q${x} ${-a - l * .55} ${x + l / 2} ${-a - l * .8} Q${x + l} ${-a - l * .55} ${x + l + 1} ${-a} Z" class="de-cupola"/><path d="M${x + l / 2} ${r1(-a - l * .8)} v-7" class="de-punta"/>` : merli(x, x + l, -a));
    const p = porta === 'aperta' ? '<path d="M-10 0 V-17 Q-10 -28 0 -28 Q10 -28 10 -17 V0 Z" class="de-luce"/><path d="M-10 0 V-17 Q-10 -22 -7 -25 L-16 -21 V3 Z M10 0 V-17 Q10 -22 7 -25 L16 -21 V3 Z" class="de-anta"/>'
      : porta === 'socchiusa' ? '<path d="M-10 0 V-17 Q-10 -28 0 -28 Q10 -28 10 -17 V0 Z" class="de-anta"/><path d="M-1 0 V-27.8 Q3 -28 5 -26 V0 Z" class="de-luce"/><path d="M-1 -27 V0" class="de-stipite"/>'
      : '<path d="M-10 0 V-17 Q-10 -28 0 -28 Q10 -28 10 -17 V0 Z" class="de-anta"/><path d="M0 -28 V0 M-10 -9 H10 M-10 -18 H10" class="de-stipite"/>';
    return torre(-92, 20, 46, true) + torre(-60, 15, 62) + torre(46, 17, 70, true) + torre(74, 20, 40)
      + '<path d="M-36 0 V-54 Q-34 -76 -14 -80 Q6 -76 8 -54 V0 Z" class="de-torre"/><path d="M-14 -80 v-9" class="de-punta"/><path d="M-16 -91 a4 4 0 1 0 5 4 a3.2 3.2 0 1 1 -5 -4 Z" class="de-punta-l"/>'
      + `<path d="M-106 0 V-31 H106 V0 Z" class="de-muro"/>${merli(-106, 106, -31)}<path d="M-106 -24 H106" class="de-corso"/><path d="M-106 0 V-31 H-84 V0 Z" class="de-ombra"/>`
      + [[-84, -40], [-54, -52], [-54, -41], [-24, -58], [-9, -58], [-17, -46], [53, -58], [53, -45], [83, -36], [-70, -19], [-44, -18], [40, -19], [66, -18], [90, -19]].map(([x, y]) => fin(x, y)).join('')
      + `<path d="M-15 0 V-19 Q-14 -34 0 -34 Q14 -34 15 -19 V0 Z" class="de-arco"/>${p}`
      + palma(-78, 3, .5) + palma(33, 4, .55, true) + palma(97, 3, .42);
  }
  // i fuochi lontani: pochi, sempre negli stessi posti, non contano nessuno
  const fuoco = (x, y, k) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k || 1})"><circle cy="-3" r="13" class="de-alone"/><path d="M-5 1 L5 -1 M-5 -1 L5 1" class="de-legno s"/><path d="M0 0 Q-4.5 -4 0 -11 Q4.5 -4 0 0 Z" class="de-fiamma"/></g>`;
  // la tenda del Rifugio, sempre aperta
  const tenda = '<path d="M-22 6 L-3 -17 L3 -17 L22 6 Z" class="de-telo"/><path d="M-3 -17 L-9 6 H9 L3 -17 Z" class="de-interno"/><path d="M-3 -17 Q-8 -6 -16 6 H-9 Z M3 -17 Q8 -6 16 6 H9 Z" class="de-lembo"/><path d="M0 -17 v-4 M-22 6 l-5 2 M22 6 l5 2" class="de-fune"/><circle cy="-2" r="2.2" class="de-fiammella"/>';
  /* le tappe: un segno per tipo, riconoscibile senza colore */
  const TAPPE = {
    domanda: '<path d="M0 2 V-16" class="de-legno"/><rect x="-9" y="-25" width="18" height="12" rx="1.5" class="de-busta"/><path d="M-9 -24 L0 -17 L9 -24" class="de-piega"/>',
    prova: '<path d="M-9 2 Q-9 -4 -3 -4 H4 Q10 -4 9 2 Z M-6 -4 Q-6 -10 0 -10 Q6 -10 6 -4 Z M-3.5 -10 Q-3 -15 0 -15 Q3.5 -15 3.5 -10 Z" class="de-ometto"/>',
    esito: '<path d="M0 2 V-22 H8 M8 -22 v3" class="de-legno"/><rect x="4" y="-19" width="8" height="10" rx="2" class="de-vetro"/><circle cx="8" cy="-14" r="2.6" class="de-fiammella"/>'
  };
  // il cielo: la luna e le stelle sono quelle del mondo del gioco, le stesse per ogni mondo che le mostra
  function stelle(W, alto, ogni) {
    const rnd = caso(4177); let h = '';
    for (let i = 0; i < Math.round(W * alto / (ogni || 1500)); i++) { const x = rnd() * W, y = rnd() * alto, g = rnd(); if (W > 300 && !ogni && Math.hypot(x - W * .86, y - 46) < 30) continue; h += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${(g > .93 ? 1.7 : g > .6 ? 1.1 : .7) * (ogni ? .7 : 1)}" class="de-stella${i % 7 === 0 ? ' viva' : ''}"${i % 7 === 0 ? ` style="animation-delay:${-i % 9}s"` : ''}/>`; }
    return h;
  }
  // le dune: file di creste morbide con il lato in ombra. n: quale fila (0 lontana)
  function dune(W, y, H, n, rnd) {
    const passo = [150, 210, 290, 360][n], alto = [13, 20, 24, 30][n]; let x = -rnd() * passo * .6, d = `M0 ${H} V${r1(y)}`, om = '', cr = '';
    while (x < W) { const l = passo * (.8 + rnd() * .5), a = alto * (.7 + rnd() * .6), c = x + l * .58;
      d += ` L${r1(Math.max(0, x))} ${r1(y)} Q${r1(x + l * .34)} ${r1(y - a * .25)} ${r1(c)} ${r1(y - a)} Q${r1(c + l * .12)} ${r1(y - a * .25)} ${r1(x + l)} ${r1(y)}`;
      om += `M${r1(c)} ${r1(y - a)} Q${r1(c + l * .12)} ${r1(y - a * .25)} ${r1(x + l)} ${r1(y)} Q${r1(c + l * .1)} ${r1(y + a * .9)} ${r1(c - l * .2)} ${r1(y + a * 1.7)} Q${r1(c + l * .06)} ${r1(y + a * .4)} ${r1(c)} ${r1(y - a)} Z `;
      cr += `M${r1(c)} ${r1(y - a)} Q${r1(c + l * .06)} ${r1(y + a * .4)} ${r1(c - l * .2)} ${r1(y + a * 1.7)} `; x += l; }
    return `<path d="${d} L${W} ${r1(y)} V${H} Z" class="de-d${n}"/><path d="${om}" class="de-dombra"/><path d="${cr}" class="de-cresta l"/>`;
  }
  /* le impronte lungo una linea di punti: due file, che seguono la direzione. netta(s): quanto si vede a quella distanza (0-1) */
  function impronte(pts, netta, k, passo) {
    let h = '', s = 0, prox = 4, i = 0; passo = passo || 10;
    for (let j = 1; j < pts.length; j++) {
      const a = pts[j - 1], b = pts[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      while (prox <= s + l) { const t = (prox - s) / l, lato = i++ % 2 ? 3.1 : -3.1, x = a[0] + (b[0] - a[0]) * t - Math.sin(ang) * lato * k, y = a[1] + (b[1] - a[1]) * t + Math.cos(ang) * lato * k, v = netta(prox, x);
        if (v > 0) h += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(3 * k)}" ry="${r1(1.5 * k)}" transform="rotate(${Math.round(ang * 57.3)} ${r1(x)} ${r1(y)})" opacity="${r1(v)}"/>`;
        prox += passo; }
      s += l;
    }
    return `<g class="de-orme">${h}</g>`;
  }
  // una curva morbida che passa per i punti (per le piste): punti fitti
  function curva(P, n) {
    const out = []; n = n || 12;
    for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n, u = t * t, v = u * t, f = k => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * v); out.push([r1(f(0)), r1(f(1))]); } }
    return out;
  }
  return { r1, caso, palma, pozzo, lanterna, ciuffo, oasi, altezza, duna, citta, fuoco, tenda, TAPPE, stelle, dune, impronte, curva };
});
