/* Il paesaggio della mappa «montagna» (SVG fatto a mano, nessuna immagine esterna): cielo, nuvole lente, tre file di
   monti, il monte del percorso diviso in zone (prato, bosco, canyon, neve: web/mappa.js zone), alberi di tre tipi,
   un fiume con il ponte e un paese ai piedi. Colori dalle variabili CSS (chiaro e scuro in web/lab.css).
   disegna(W, H, Z, piccolo, confini, geo) → stringa SVG (confini: y del bordo alto di ogni zona, da web/mappa.js montagna) da mettere sotto le tappe. Con «piccolo» (Home) meno dettagli.
   geo (PLAN-8, punto 1): fianchi, tratti del sentiero e tappe da web/mappa.js montagna: la sagoma segue i tornanti; sotto ogni tratto una terrazza,
   rocce sulle curve, alberi e sassi lungo la strada lontano dalle tappe. */
(function (root) {
  const r1 = n => Math.round(n * 10) / 10;
  // numeri finti ma sempre uguali (niente Math.random: la mappa non cambia a ogni apertura)
  const caso = s => () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const pino = (x, y, k) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k})"><rect x="-1.5" y="0" width="3" height="6" class="mp-tronco"/><path d="M0 -22 L-9 0 H9 Z" class="mp-pino"/><path d="M0 -26 L-6 -10 H6 Z" class="mp-pino2"/></g>`;
  const tondo = (x, y, k) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k})"><rect x="-1.5" y="-4" width="3" height="10" class="mp-tronco"/><circle cy="-11" r="9" class="mp-chioma"/><circle cx="-5" cy="-7" r="5" class="mp-chioma2"/></g>`;
  const betulla = (x, y, k) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k})"><rect x="-1" y="-12" width="2" height="18" class="mp-betulla"/><ellipse cy="-16" rx="5" ry="9" class="mp-chioma2"/></g>`;
  const casa = (x, y, k, c) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k})"><rect x="-7" y="-8" width="14" height="10" class="mp-casa${c ? ' alt' : ''}"/><path d="M-9 -8 L0 -16 L9 -8 Z" class="mp-tetto"/><rect x="-2" y="-4" width="4" height="6" class="mp-porta"/></g>`;
  // la sagoma del monte: dai fianchi del sentiero (geo) se ci sono, con piccole rocce sul bordo; altrimenti quella di prima
  function sagoma(W, H, picco, geo) {
    const cx = W / 2;
    if (!geo || !geo.fianchi || !geo.fianchi.length) return `M0 ${H} L0 ${r1(H * 0.82)} Q${r1(W * 0.06)} ${r1(H * 0.7)} ${r1(W * 0.12)} ${r1(H * 0.6)} L${r1(W * 0.2)} ${r1(H * 0.42)} Q${r1(W * 0.3)} ${r1(H * 0.22)} ${r1(cx - 70)} ${picco + 50} L${cx} ${picco} L${r1(cx + 70)} ${picco + 50} Q${r1(W * 0.7)} ${r1(H * 0.22)} ${r1(W * 0.8)} ${r1(H * 0.42)} L${r1(W * 0.88)} ${r1(H * 0.6)} Q${r1(W * 0.94)} ${r1(H * 0.7)} ${W} ${r1(H * 0.82)} L${W} ${H} Z`;
    const SB = [0, 16, -4, 22, 6, -8, 18, 2, 12, -6, 20, 4, 10], DB = [10, -6, 18, 0, 14, 24, -4, 16, 6, 20, -2, 12, 4];
    const F = geo.fianchi, sx = F.map(([y, w], i) => [cx - w - SB[i % SB.length], y]), dx = F.map(([y, w], i) => [cx + w + DB[i % DB.length], y]).reverse();
    return `M0 ${H} L0 ${r1(F[0][0] + 10)} ` + sx.map(([x, y]) => `L${r1(Math.max(0, x))} ${r1(y)}`).join(' ') + ` L${cx - 26} ${picco + 30} L${cx} ${picco} L${cx + 26} ${picco + 30} ` + dx.map(([x, y]) => `L${r1(Math.min(W, x))} ${r1(y)}`).join(' ') + ` L${W} ${r1(F[0][0] + 10)} L${W} ${H} Z`;
  }
  const roccia = (x, y, k) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k})"><path d="M-10 0 L-7 -7 L-1 -10 L6 -7 L10 0 Z" class="mp-roccia"/><path d="M-1 -10 L1 -4 L6 -7" class="mp-roccia2"/></g>`;
  const sasso = (x, y) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="3" ry="2" class="mp-roccia"/>`;
  let conta = 0; // ogni disegno ha nomi propri (Home e Profilo stanno nella stessa pagina)
  function disegna(W, H, Z, piccolo, confini, geo) {
    const rnd = caso(W * 7 + H), base = H - 4, picco = 24, cx = W / 2, id = 'mp' + (++conta);
    let h = `<defs><linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="mp-cielo-a"/><stop offset="1" class="mp-cielo-b"/></linearGradient>`
      + `<clipPath id="${id}k"><path d="${sagoma(W, H, picco, geo)}"/></clipPath></defs>`;
    h += `<rect width="${W}" height="${H}" fill="url(#${id}c)" class="mp-cielo"/>`;
    h += `<circle cx="${W * 0.86}" cy="46" r="16" class="mp-sole"/>`;
    // nuvole lente (si fermano con «Ferma le animazioni» o con il sistema che chiede meno movimento)
    if (!piccolo) for (let i = 0; i < 3; i++) { const y = 30 + i * 38, x = (i * 0.31 + 0.08) * W; h += `<g class="mp-nube" style="animation-delay:${-i * 23}s"><path d="M${r1(x)} ${y} a10 10 0 0 1 18 -6 a12 12 0 0 1 22 2 a8 8 0 0 1 4 14 h-40 a8 8 0 0 1 -4 -10 Z" class="mp-nubeb"/></g>`; }
    // tre file di monti: lontani, medi, poi il monte del percorso
    h += `<path d="M0 ${H * 0.55} L${W * 0.15} ${H * 0.3} L${W * 0.3} ${H * 0.48} L${W * 0.45} ${H * 0.26} L${W * 0.62} ${H * 0.45} L${W * 0.8} ${H * 0.22} L${W} ${H * 0.42} V${H} H0 Z" class="mp-m3"/>`;
    h += `<path d="M0 ${H * 0.7} L${W * 0.18} ${H * 0.46} L${W * 0.34} ${H * 0.62} L${W * 0.6} ${H * 0.5} L${W * 0.82} ${H * 0.64} L${W} ${H * 0.5} V${H} H0 Z" class="mp-m2"/>`;
    // il monte del percorso, a fasce per zona dal basso (prato) verso l'alto (neve)
    const n = Z.length, alto = H - picco;
    // ogni fascia ha il bordo in alto ondulato, così le zone sfumano una nell'altra
    const onda = y => { let d = `M0 ${r1(y)}`; for (let x = 0; x < W; x += 80) d += ` q20 -10 40 0 t40 0`; return d + ` V${H} H0 Z`; };
    // bordo alto di ogni fascia: dai confini fra le tappe (se ci sono), altrimenti fasce uguali; sempre in salita
    const cima = Z.map((z, i) => picco + alto * (n - 1 - i) / n);
    if (confini) { let lim = H - 30; for (let i = 0; i < n - 1; i++) { const c = confini[Z[i]]; if (c != null) cima[i] = Math.max(picco + 40, Math.min(lim, c)); lim = cima[i] - 30; } }
    h += `<g clip-path="url(#${id}k)">` + Z.map((z, i) => `<path d="${i === n - 1 ? `M0 0 H${W} V${H} H0 Z` : onda(cima[i])}" class="mp-z-${z}"/>`).reverse().join('');
    // dettagli per zona: crepe del canyon, rocce, neve in cima
    const fascia = z => { const i = Z.indexOf(z); return i < 0 ? null : [cima[i], i === 0 ? H : cima[i - 1]]; };
    const fc = fascia('canyon');
    if (fc) for (let i = 0; i < 4; i++) { const x = W * (0.3 + i * 0.13), y = fc[0] + (fc[1] - fc[0]) * 0.2; h += `<path d="M${r1(x)} ${r1(y)} l6 14 l-5 10 l7 12" class="mp-crepa"/>`; }
    // il lato in ombra (a destra della cima) e qualche cresta: la montagna ha volume
    if (geo && geo.fianchi) {
      h += `<path d="M${cx} ${picco} L${cx + 40} ${picco + 90} L${r1(cx + W * 0.16)} ${r1(H * 0.45)} L${r1(cx + W * 0.1)} ${H} L${W} ${H} L${W} 0 Z" class="mp-ombra"/>`;
      for (let i = 0; i < 6; i++) { const y = picco + 70 + i * (H - picco - 120) / 6, x = cx + (i % 2 ? -1 : 1) * (60 + rnd() * W * 0.22); h += `<path d="M${r1(x)} ${r1(y)} l${i % 2 ? -10 : 10} 16 l${i % 2 ? 4 : -4} 12" class="mp-cresta"/>`; }
      const fn = fascia('neve');
      if (fn) for (let i = 0; i < 9; i++) { const y = fn[0] + 30 + rnd() * Math.max(10, fn[1] - fn[0] - 60), x = cx + (rnd() - 0.5) * W * 0.55; h += `<path d="M${r1(x - 9)} ${r1(y)} q9 -6 18 0 Z" class="mp-mucchio"/>`; }
    }
    h += `</g>`;
    h += `<path d="M${cx - 62} 78 L${cx} ${picco} L${cx + 62} 78 L${cx + 34} 70 L${cx + 14} 84 L${cx - 8} 70 L${cx - 30} 82 Z" class="mp-neve"/>`;
    // terrazze sotto ogni tratto del sentiero, rocce sulle curve, alberi e sassi lungo la strada (lontano dalle tappe)
    if (geo && geo.gambe) {
      const lontano = (x, y) => !(geo.P || []).some(p => Math.abs(p.x - x) < 34 && Math.abs(p.y - y) < 50);
      geo.gambe.forEach((g, j) => {
        h += `<path d="M${r1(g.x0)} ${r1(g.y0 + 6)} L${r1(g.x1)} ${r1(g.y1 + 6)} L${r1(g.x1 + g.dx * 8)} ${r1(g.y1 + 13)} L${r1(g.x0 - g.dx * 8)} ${r1(g.y0 + 13)} Z" class="mp-terrazza"/>`;
        h += `<path d="M${r1(g.x0 - g.dx * 8)} ${r1(g.y0 + 13)} L${r1(g.x1 + g.dx * 8)} ${r1(g.y1 + 13)}" class="mp-terrazza-b"/>`;
        if (!piccolo) {
          h += roccia(g.x1 + g.dx * 34, g.y1 + 10, 1.1) + roccia(g.x1 + g.dx * 18, g.y1 + 24, 0.7);
          for (let i = 0; i < 5; i++) { const t = 0.12 + rnd() * 0.76, x = g.x0 + (g.x1 - g.x0) * t, y = g.y0 + (g.y1 - g.y0) * t - 30 - rnd() * 22; if (lontano(x, y + 20) && y > picco + 60) h += (j > 1 && i % 2 ? pino : i % 3 ? tondo : betulla)(x, y, 0.55 + rnd() * 0.25); }
          for (let i = 0; i < 4; i++) { const t = rnd(), x = g.x0 + (g.x1 - g.x0) * t, y = g.y0 + (g.y1 - g.y0) * t + 12 + rnd() * 6; if (lontano(x, y)) h += sasso(x, y); }
        }
      });
    }
    // alberi: pini e tondi nel bosco e ai piedi, betulle nel prato
    const fb = fascia('bosco'), fp = fascia('prato');
    if (!piccolo && !geo) {
      if (fb) for (let i = 0; i < 10; i++) { const y = fb[0] + (fb[1] - fb[0]) * (0.3 + rnd() * 0.6), x = W * (0.12 + rnd() * 0.76); h += (i % 3 ? pino : tondo)(x, y, 0.7 + rnd() * 0.3); }
      if (fp) for (let i = 0; i < 6; i++) { const y = fp[0] + (fp[1] - fp[0]) * (0.2 + rnd() * 0.5), x = W * (0.08 + rnd() * 0.84); h += (i % 2 ? betulla : tondo)(x, y, 0.6 + rnd() * 0.3); }
    }
    [0.04, 0.1, 0.9, 0.96].forEach((f, i) => { h += (i % 2 ? pino : tondo)(W * f, base - 6, piccolo ? 0.6 : 1); });
    // fiume con il ponte, e il paese a sinistra
    h += `<path d="M${W * 0.55} ${H} C ${W * 0.6} ${H - 20}, ${W * 0.75} ${H - 14}, ${W} ${H - 26} V${H} Z" class="mp-fiume"/>`;
    if (!piccolo) {
      const px = W * 0.7, py = H - 16;
      h += `<path d="M${r1(px - 22)} ${r1(py + 4)} Q ${r1(px)} ${r1(py - 10)} ${r1(px + 22)} ${r1(py + 2)}" class="mp-ponte"/><path d="M${r1(px - 16)} ${r1(py)} v6 M${r1(px)} ${r1(py - 3)} v8 M${r1(px + 16)} ${r1(py - 1)} v6" class="mp-ponte2"/>`;
      h += '<g class="mp-paese">'; [[0.16, 0], [0.21, 1], [0.255, 0], [0.19, 1]].forEach(([f, c], i) => { h += casa(W * f, base - (i === 3 ? 14 : 2), 0.9, c); }); h += '</g>';
    }
    return h;
  }
  root.MAPPA_PAESAGGIO = { disegna, casa };
})(typeof window !== 'undefined' ? window : globalThis);
