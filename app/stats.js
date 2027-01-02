{
/* Analisi dati nel browser: parsing, test statistici, post-hoc, grafici SVG.
   Nessun dato esce dalla pagina. */
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ================= matematica ================= */
const LG = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
function lgamma(x) { let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const c of LG) s += c / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
function betacf(a, b, x) {
  const MAXIT = 300, EPS = 3e-14, FP = 1e-300;
  let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d;
    const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}
function ibeta(x, a, b) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
}
function gammp(a, x) {
  if (x <= 0) return 0;
  if (x < a + 1) { let ap = a, sum = 1 / a, del = sum; for (let n = 0; n < 500; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-15) break; } return sum * Math.exp(-x + a * Math.log(x) - lgamma(a)); }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; }
  return 1 - Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
}
function erf(x) { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.5 * x); const y = 1 - t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return s * y; }
const pnorm = z => 0.5 * (1 + erf(z / Math.SQRT2));
function qnorm(p) {
  if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425; let q, r;
  if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
const pt2 = (t, df) => ibeta(df / (df + t * t), df / 2, 0.5);           // p bilaterale
const pF = (F, d1, d2) => F <= 0 ? 1 : ibeta(d2 / (d2 + d1 * F), d2 / 2, d1 / 2);
const pChi = (x, k) => 1 - gammp(k / 2, x / 2);
function qt(p, df) { let lo = 0, hi = 1000; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (pt2(m, df) > 2 * (1 - p)) lo = m; else hi = m; } return (lo + hi) / 2; } // quantile p (una coda)
/* distribuzione del range studentizzato: P(Q < q) */
function prange(w, k) {
  if (w <= 0) return 0;
  const N = 160, lo = -8, hi = 8, h = (hi - lo) / N; let s = 0;
  for (let i = 0; i <= N; i++) { const z = lo + i * h, f = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * Math.pow(Math.max(0, pnorm(z) - pnorm(z - w)), k - 1); s += f * (i === 0 || i === N ? 1 : i % 2 ? 4 : 2); }
  return Math.min(1, k * s * h / 3);
}
function ptukey(q, k, df) {
  if (df > 2000) return prange(q, k);
  const sd = 1 / Math.sqrt(2 * df), smin = Math.max(1e-4, 1 - 9 * sd), smax = df < 6 ? 8 : 1 + 12 * sd;
  const N = 200, h = (smax - smin) / N, lc = (df / 2) * Math.log(df) - lgamma(df / 2) - (df / 2 - 1) * Math.LN2;
  let s = 0;
  for (let i = 0; i <= N; i++) { const x = smin + i * h, f = Math.exp(lc + (df - 1) * Math.log(x) - df * x * x / 2) * prange(q * x, k); s += f * (i === 0 || i === N ? 1 : i % 2 ? 4 : 2); }
  return Math.min(1, s * h / 3);
}

/* ================= descrittive ================= */
const sum = a => a.reduce((s, v) => s + v, 0);
const mean = a => sum(a) / a.length;
const vari = a => { const m = mean(a); return a.length > 1 ? sum(a.map(v => (v - m) ** 2)) / (a.length - 1) : NaN; };
const sd = a => Math.sqrt(vari(a));
const sem = a => sd(a) / Math.sqrt(a.length);
const sorted = a => a.slice().sort((x, y) => x - y);
function quant(a, p) { const s = sorted(a), i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); }
function shapiro(x) {
  const n = x.length; if (n < 3 || n > 5000) return null;
  const s = sorted(x), m = []; for (let i = 1; i <= n; i++) m.push(qnorm((i - 0.375) / (n + 0.25)));
  const mm = sum(m.map(v => v * v)), u = 1 / Math.sqrt(n), mu0 = mean(s), ss = sum(s.map(v => (v - mu0) ** 2));
  if (ss === 0) return null;
  let a = new Array(n);
  if (n === 3) { a = [-Math.SQRT1_2, 0, Math.SQRT1_2]; }
  else {
    const c = m.map(v => v / Math.sqrt(mm));
    const an = c[n - 1] + 0.221157 * u - 0.147981 * u ** 2 - 2.07119 * u ** 3 + 4.434685 * u ** 4 - 2.706056 * u ** 5;
    if (n > 5) {
      const an1 = c[n - 2] + 0.042981 * u - 0.293762 * u ** 2 - 1.752461 * u ** 3 + 5.682633 * u ** 4 - 3.582633 * u ** 5;
      const phi = (mm - 2 * m[n - 1] ** 2 - 2 * m[n - 2] ** 2) / (1 - 2 * an ** 2 - 2 * an1 ** 2);
      for (let i = 0; i < n; i++) a[i] = m[i] / Math.sqrt(phi);
      a[n - 1] = an; a[0] = -an; a[n - 2] = an1; a[1] = -an1;
    } else {
      const phi = (mm - 2 * m[n - 1] ** 2) / (1 - 2 * an ** 2);
      for (let i = 0; i < n; i++) a[i] = m[i] / Math.sqrt(phi);
      a[n - 1] = an; a[0] = -an;
    }
  }
  const W = Math.min(1, sum(a.map((v, i) => v * s[i])) ** 2 / ss);
  let p;
  if (n === 3) p = Math.max(0, Math.min(1, 6 / Math.PI * (Math.asin(Math.sqrt(W)) - Math.asin(Math.sqrt(0.75)))));
  else if (n <= 11) { const gm = 0.459 * n - 2.273, w1 = -Math.log(gm - Math.log(1 - W)), mu = 0.544 - 0.39978 * n + 0.025054 * n * n - 0.0006714 * n ** 3, sg = Math.exp(1.3822 - 0.77857 * n + 0.062767 * n * n - 0.0020322 * n ** 3); p = 1 - pnorm((w1 - mu) / sg); }
  else { const l = Math.log(n), mu = -1.5861 - 0.31082 * l - 0.083751 * l * l + 0.0038915 * l ** 3, sg = Math.exp(-0.4803 - 0.082676 * l + 0.0030302 * l * l); p = 1 - pnorm((Math.log(1 - W) - mu) / sg); }
  return { W, p: isFinite(p) ? p : 1 };
}
function ranks(a) { const idx = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = new Array(a.length); let i = 0, ties = 0; while (i < idx.length) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const rk = (i + j + 2) / 2; const t = j - i + 1; if (t > 1) ties += t ** 3 - t; for (let k = i; k <= j; k++) r[idx[k][1]] = rk; i = j + 1; } r.ties = ties; return r; }
function levene(groups) { // Brown-Forsythe (mediana)
  const z = groups.map(g => { const md = quant(g, 0.5); return g.map(v => Math.abs(v - md)); });
  const r = anova1(z); return r ? { F: r.F, p: r.p, df1: r.df1, df2: r.df2 } : null;
}

/* ================= test ================= */
function anova1(groups) {
  const k = groups.length, N = sum(groups.map(g => g.length)); if (k < 2 || N - k < 1) return null;
  const gm = mean(groups.flat()), ssb = sum(groups.map(g => g.length * (mean(g) - gm) ** 2)), ssw = sum(groups.map(g => { const m = mean(g); return sum(g.map(v => (v - m) ** 2)); }));
  const df1 = k - 1, df2 = N - k, msw = ssw / df2, F = (ssb / df1) / msw;
  return { F, df1, df2, p: msw === 0 ? (ssb > 0 ? 0 : 1) : pF(F, df1, df2), ssb, ssw, msw, eta2: ssb / (ssb + ssw) };
}
function holm(ps, sidak) { // p aggiustati Holm(-Šidák)
  const m = ps.length, o = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]), adj = new Array(m); let run = 0;
  o.forEach(([p, i], r) => { const a = sidak ? 1 - Math.pow(1 - p, m - r) : Math.min(1, p * (m - r)); run = Math.max(run, a); adj[i] = Math.min(1, run); });
  return adj;
}
function pairwise(groups, names, msw, df, method) {
  const out = [];
  for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
    const mi = mean(groups[i]), mj = mean(groups[j]), se = Math.sqrt(msw * (1 / groups[i].length + 1 / groups[j].length));
    const d = mi - mj, t = d / se;
    let p;
    if (method === 'tukey') p = 1 - ptukey(Math.abs(d) / Math.sqrt(msw / 2 * (1 / groups[i].length + 1 / groups[j].length)), groups.length, df);
    else p = pt2(t, df);
    out.push({ a: i, b: j, A: names[i], B: names[j], diff: d, se, raw: p });
  }
  const adj = method === 'tukey' ? out.map(o => o.raw) : method === 'bonf' ? out.map(o => Math.min(1, o.raw * out.length)) : holm(out.map(o => o.raw), true);
  out.forEach((o, i) => { o.p = Math.max(0, Math.min(1, adj[i])); });
  return out;
}
function dunn(groups, names) {
  const all = groups.flat(), r = ranks(all), N = all.length; let off = 0;
  const R = groups.map(g => { const rr = r.slice(off, off + g.length); off += g.length; return mean(rr); });
  const tc = 1 - r.ties / (N ** 3 - N), out = [];
  for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
    const se = Math.sqrt(N * (N + 1) / 12 * tc * (1 / groups[i].length + 1 / groups[j].length)), z = (R[i] - R[j]) / se;
    out.push({ a: i, b: j, A: names[i], B: names[j], diff: R[i] - R[j], raw: 2 * (1 - pnorm(Math.abs(z))), z });
  }
  const adj = holm(out.map(o => o.raw), false); out.forEach((o, i) => { o.p = adj[i]; });
  return out;
}
function kruskal(groups) {
  const all = groups.flat(), N = all.length, r = ranks(all); let off = 0, Hs = 0;
  for (const g of groups) { const rs = sum(r.slice(off, off + g.length)); off += g.length; Hs += rs * rs / g.length; }
  let Hst = 12 / (N * (N + 1)) * Hs - 3 * (N + 1); const c = 1 - r.ties / (N ** 3 - N); if (c > 0) Hst /= c;
  const df = groups.length - 1; return { H: Hst, df, p: pChi(Hst, df), eps2: Hst / ((N * N - 1) / (N + 1)) };
}
function mannwhitney(x, y) {
  const n1 = x.length, n2 = y.length, r = ranks(x.concat(y)), R1 = sum(r.slice(0, n1)), U1 = R1 - n1 * (n1 + 1) / 2, U = Math.min(U1, n1 * n2 - U1);
  const N = n1 + n2, sdU = Math.sqrt(n1 * n2 / 12 * ((N + 1) - r.ties / (N * (N - 1))));
  const z = (Math.abs(U1 - n1 * n2 / 2) - 0.5) / sdU;
  return { U, U1, z, p: Math.min(1, 2 * (1 - pnorm(z))), rrb: 1 - 2 * U1 / (n1 * n2) };
}
function wilcoxon(x, y) {
  const d = x.map((v, i) => v - y[i]).filter(v => v !== 0), n = d.length; if (n < 1) return null;
  const r = ranks(d.map(Math.abs)), Wp = sum(d.map((v, i) => v > 0 ? r[i] : 0)), Wm = n * (n + 1) / 2 - Wp;
  const sdW = Math.sqrt(n * (n + 1) * (2 * n + 1) / 24 - r.ties / 48), z = (Math.abs(Wp - n * (n + 1) / 4) - 0.5) / sdW;
  return { W: Math.min(Wp, Wm), Wp, n, z, p: Math.min(1, 2 * (1 - pnorm(z))), r: (Wp - Wm) / (n * (n + 1) / 2) };
}
function ttest(x, y, welch) {
  const n1 = x.length, n2 = y.length, m1 = mean(x), m2 = mean(y), v1 = vari(x), v2 = vari(y);
  let t, df, se;
  if (welch) { se = Math.sqrt(v1 / n1 + v2 / n2); t = (m1 - m2) / se; df = (v1 / n1 + v2 / n2) ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1)); }
  else { const sp = ((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2); se = Math.sqrt(sp * (1 / n1 + 1 / n2)); t = (m1 - m2) / se; df = n1 + n2 - 2; }
  const sp2 = Math.sqrt(((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2)), d = (m1 - m2) / sp2, g = d * (1 - 3 / (4 * (n1 + n2) - 9));
  const tc = qt(0.975, df);
  return { t, df, p: se === 0 ? (m1 === m2 ? 1 : 0) : pt2(t, df), diff: m1 - m2, lo: m1 - m2 - tc * se, hi: m1 - m2 + tc * se, d, g };
}
function tpaired(x, y) {
  const d = x.map((v, i) => v - y[i]), n = d.length, m = mean(d), s = sd(d), se = s / Math.sqrt(n), t = m / se, df = n - 1, tc = qt(0.975, df);
  return { t, df, p: se === 0 ? (m === 0 ? 1 : 0) : pt2(t, df), diff: m, lo: m - tc * se, hi: m + tc * se, dz: m / s, sh: shapiro(d) };
}
function pearson(x, y) {
  const n = x.length, mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
  const r = sxy / Math.sqrt(sxx * syy), df = n - 2, t = r * Math.sqrt(df / Math.max(1e-300, 1 - r * r));
  const zr = Math.atanh(Math.max(-0.999999, Math.min(0.999999, r))), se = 1 / Math.sqrt(n - 3);
  return { r, df, t, p: Math.abs(r) >= 1 ? 0 : pt2(t, df), lo: Math.tanh(zr - 1.96 * se), hi: Math.tanh(zr + 1.96 * se) };
}
function spearman(x, y) { const r = pearson(ranks(x), ranks(y)); return { rho: r.r, p: r.p, df: r.df }; }
function linreg(x, y) {
  const n = x.length, mx = mean(x), my = mean(y); let sxy = 0, sxx = 0;
  for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; }
  const b = sxy / sxx, a = my - b * mx, res = y.map((v, i) => v - (a + b * x[i])), sse = sum(res.map(v => v * v)), sst = sum(y.map(v => (v - my) ** 2));
  const df = n - 2, s2 = sse / df, seb = Math.sqrt(s2 / sxx), sea = Math.sqrt(s2 * (1 / n + mx * mx / sxx)), tc = qt(0.975, df), R2 = 1 - sse / sst;
  return { a, b, seb, sea, t: b / seb, df, p: pt2(b / seb, df), blo: b - tc * seb, bhi: b + tc * seb, R2, aR2: 1 - (1 - R2) * (n - 1) / (n - 2), s: Math.sqrt(s2), mx, sxx, tc, n, sh: shapiro(res) };
}
/* minimi quadrati e ANOVA a due vie (SS di tipo III, codifica a effetti) */
function solveLS(X, y) {
  const p = X[0].length, A = Array.from({ length: p }, () => new Array(p + 1).fill(0));
  for (let r = 0; r < X.length; r++) for (let i = 0; i < p; i++) { A[i][p] += X[r][i] * y[r]; for (let j = 0; j < p; j++) A[i][j] += X[r][i] * X[r][j]; }
  for (let c = 0; c < p; c++) {
    let mx = c; for (let r = c + 1; r < p; r++) if (Math.abs(A[r][c]) > Math.abs(A[mx][c])) mx = r;
    [A[c], A[mx]] = [A[mx], A[c]]; if (Math.abs(A[c][c]) < 1e-12) return null;
    for (let r = 0; r < p; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= p; k++) A[r][k] -= f * A[c][k]; }
  }
  const beta = A.map((row, i) => row[p] / row[i]);
  return sum(X.map((row, r) => (y[r] - sum(row.map((v, i) => v * beta[i]))) ** 2));
}
function anova2(y, fa, fb) {
  const LA = [...new Set(fa)], LB = [...new Set(fb)], a = LA.length, b = LB.length, n = y.length;
  if (a < 2 || b < 2) return { err: 'Ogni fattore deve avere almeno 2 livelli.' };
  const cells = {}; y.forEach((v, i) => { (cells[fa[i] + '\u0000' + fb[i]] = cells[fa[i] + '\u0000' + fb[i]] || []).push(v); });
  for (const A of LA) for (const B of LB) if (!cells[A + '\u0000' + B] || !cells[A + '\u0000' + B].length) return { err: `Manca la combinazione ${A} × ${B}: servono dati in ogni cella.` };
  const eff = (lv, L) => L.slice(0, -1).map(l => lv === l ? 1 : lv === L[L.length - 1] ? -1 : 0);
  const rows = y.map((_, i) => { const ea = eff(fa[i], LA), eb = eff(fb[i], LB), ab = []; for (const u of ea) for (const w of eb) ab.push(u * w); return { ea, eb, ab }; });
  const build = (A, B, AB) => rows.map(r => [1].concat(A ? r.ea : [], B ? r.eb : [], AB ? r.ab : []));
  const sseF = solveLS(build(1, 1, 1), y); if (sseF == null) return { err: 'Disegno non stimabile.' };
  const dfE = n - a * b; if (dfE < 1) return { err: 'Servono almeno 2 repliche in qualche cella.' };
  const mse = sseF / dfE;
  const term = (ss, df) => { const F = (ss / df) / mse; return { ss, df, F, p: pF(F, df, dfE), pe2: ss / (ss + sseF) }; };
  const A = term(solveLS(build(0, 1, 1), y) - sseF, a - 1), B = term(solveLS(build(1, 0, 1), y) - sseF, b - 1), AB = term(solveLS(build(1, 1, 0), y) - sseF, (a - 1) * (b - 1));
  return { A, B, AB, mse, dfE, sse: sseF, LA, LB, cells };
}

/* ================= dati ================= */
let D = null; // {cols:[{name, raw:[], num:[], isNum}]}
function parse(text) {
  const lines = text.replace(/\r/g, '').split('\n').filter(l => l.trim() !== '');
  if (lines.length < 2) return null;
  const cand = ['\t', ';', ','], cnt = c => lines.slice(0, 10).map(l => l.split(c).length);
  let del = '\t', best = -1;
  for (const c of cand) { const k = cnt(c), mn = Math.min(...k), ok = k.every(v => v === k[0]); const score = (ok ? 1000 : 0) + mn; if (mn > 1 && score > best) { best = score; del = c; } }
  if (best < 0) del = /\s{2,}|\t/.test(lines[0]) ? /\s{2,}/ : ' ';
  const rows = lines.map(l => (typeof del === 'string' ? l.split(del) : l.split(del)).map(s => s.trim().replace(/^"(.*)"$/, '$1')));
  const head = rows[0], body = rows.slice(1), nc = Math.max(...rows.map(r => r.length));
  const comma = del !== ',';
  const toNum = s => { if (s == null || s === '') return NaN; let t = s.replace(/\s/g, ''); if (comma) t = t.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? +t : NaN; };
  const cols = [];
  for (let c = 0; c < nc; c++) {
    const raw = body.map(r => r[c] == null ? '' : r[c]), num = raw.map(toNum), filled = raw.filter(v => v !== '');
    cols.push({ name: head[c] && head[c] !== '' ? head[c] : 'Colonna ' + (c + 1), raw, num, isNum: filled.length > 0 && num.filter(v => !isNaN(v)).length >= filled.length * 0.9 });
  }
  const headIsNum = head.every(h => !isNaN(toNum(h)));
  if (headIsNum) return parse('\t' === del ? head.map((_, i) => 'Colonna ' + (i + 1)).join('\t') + '\n' + text : head.map((_, i) => 'Colonna ' + (i + 1)).join(typeof del === 'string' ? del : '\t') + '\n' + text);
  return { cols, n: body.length };
}
const fmt = (v, d) => v == null || isNaN(v) ? '–' : Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0) ? v.toExponential(2).replace('.', ',') : (+v).toLocaleString('it-IT', { maximumFractionDigits: d == null ? 3 : d, minimumFractionDigits: 0 });
const fpe = p => { const t = fp(p); return t[0] === '<' ? t : '= ' + t; };
const fp = p => p == null || isNaN(p) ? '–' : p < 0.0001 ? '< 0,0001' : p.toLocaleString('it-IT', { maximumFractionDigits: 4, minimumFractionDigits: 4 });
const stars = p => p < 0.0001 ? '****' : p < 0.001 ? '***' : p < 0.01 ? '**' : p < 0.05 ? '*' : 'ns';

/* ================= interfaccia ================= */
const TESTS = [
  ['desc', 'Statistiche descrittive e normalità', 'grp'],
  ['tw', 't test non appaiato (Welch)', 'grp2'],
  ['ts', 't test non appaiato (Student, varianze uguali)', 'grp2'],
  ['tp', 't test appaiato', 'pair'],
  ['mw', 'Mann-Whitney (non parametrico, 2 gruppi)', 'grp2'],
  ['wx', 'Wilcoxon a ranghi con segno (appaiato, non parametrico)', 'pair'],
  ['a1', 'ANOVA a una via + post-hoc', 'grpk'],
  ['kw', 'Kruskal-Wallis + Dunn (non parametrico)', 'grpk'],
  ['a2', 'ANOVA a due vie con interazione', 'two'],
  ['pe', 'Correlazione di Pearson', 'xy'],
  ['sp', 'Correlazione di Spearman', 'xy'],
  ['lr', 'Regressione lineare', 'xy']
];
const WIDE = '__wide';
$('aT').innerHTML = TESTS.map(([v, l]) => `<option value="${v}">${H(l)}</option>`).join('');
function opts(sel, list, keep) { const old = keep && sel.value; sel.innerHTML = list.map(([v, l]) => `<option value="${H(v)}">${H(l)}</option>`).join(''); if (old && list.some(x => x[0] === old)) sel.value = old; }
function setupVars() {
  const kind = TESTS.find(t => t[0] === $('aT').value)[2];
  const cols = D ? D.cols : [], num = cols.map((c, i) => [String(i), c.name]).filter((_, i) => cols[i].isNum), any = cols.map((c, i) => [String(i), c.name]);
  const cat = cols.map((c, i) => [String(i), c.name + (c.isNum ? ' (numerica)' : '')]);
  $('aV1w').hidden = $('aV2w').hidden = $('aV3w').hidden = false; $('aPhw').hidden = kind !== 'grpk' || $('aT').value === 'kw';
  if (kind === 'grp' || kind === 'grp2' || kind === 'grpk') {
    $('aV1l').textContent = 'Valori'; $('aV2l').textContent = 'Gruppo';
    opts($('aV1'), num, true); opts($('aV2'), [[WIDE, 'Ogni colonna numerica è un gruppo']].concat(cat.filter(([i]) => !cols[+i].isNum || new Set(cols[+i].raw.filter(Boolean)).size <= 12)), true);
    if (!$('aV2').dataset.touched) { const g = cols.findIndex(c => !c.isNum); $('aV2').value = g >= 0 ? String(g) : WIDE; }
    $('aV3w').hidden = true;
  } else if (kind === 'pair') { $('aV1l').textContent = 'Prima (colonna A)'; $('aV2l').textContent = 'Dopo (colonna B)'; opts($('aV1'), num, true); opts($('aV2'), num, true); if ($('aV2').value === $('aV1').value && num[1]) $('aV2').value = num[1][0]; $('aV3w').hidden = true; }
  else if (kind === 'two') { $('aV1l').textContent = 'Valori'; $('aV2l').textContent = 'Fattore A (asse x)'; $('aV3l').textContent = 'Fattore B (colori)'; opts($('aV1'), num, true); opts($('aV2'), any, true); opts($('aV3'), any, true); const f = cols.map((c, i) => i).filter(i => !cols[i].isNum); if (f.length >= 2 && !$('aV3').dataset.touched) { $('aV2').value = String(f[0]); $('aV3').value = String(f[1]); } }
  else { $('aV1l').textContent = 'X'; $('aV2l').textContent = 'Y'; opts($('aV1'), num, true); opts($('aV2'), num, true); if ($('aV2').value === $('aV1').value && num[1]) $('aV2').value = num[1][0]; $('aV3w').hidden = true; }
  $('aV2w').hidden = false;
}
['aV2', 'aV3'].forEach(id => $(id).addEventListener('change', () => { $(id).dataset.touched = '1'; }));
$('aT').onchange = setupVars;
function load(text) {
  D = parse(text);
  if (!D) { $('dInfo').textContent = text.trim() ? 'Servono almeno una riga di intestazione e una di dati.' : ''; setupVars(); return; }
  $('dInfo').textContent = `${D.n} righe · ${D.cols.length} colonne: ` + D.cols.map(c => `${c.name} (${c.isNum ? 'numeri' : 'testo'})`).join(', ');
  $('aV2').dataset.touched = ''; $('aV3').dataset.touched = '';
  setupVars();
}
let tmr = 0;
$('dIn').addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => load($('dIn').value), 250); });
$('dFile').addEventListener('change', async () => {
  const f = $('dFile').files[0]; if (!f) return;
  if (f.size > 5e6) { $('dInfo').textContent = 'File troppo grande (massimo 5 MB).'; return; }
  const t = await f.text(); $('dIn').value = t; load(t); $('dFile').value = '';
});
const EX = {
  dEx1: 'Gruppo\tLatenza_s\nControllo\t42,1\nControllo\t38,5\nControllo\t45,2\nControllo\t40,8\nControllo\t36,9\nControllo\t44,0\nTrattato\t30,2\nTrattato\t27,8\nTrattato\t33,5\nTrattato\t29,1\nTrattato\t25,4\nTrattato\t31,7\nTrattato+Ant\t39,6\nTrattato+Ant\t41,2\nTrattato+Ant\t36,0\nTrattato+Ant\t43,1\nTrattato+Ant\t38,4\nTrattato+Ant\t35,7',
  dEx2: 'Genotipo\tTrattamento\tSpine_per_10um\nWT\tVeicolo\t12,1\nWT\tVeicolo\t11,4\nWT\tVeicolo\t12,8\nWT\tVeicolo\t11,9\nWT\tFarmaco\t12,5\nWT\tFarmaco\t13,0\nWT\tFarmaco\t12,2\nWT\tFarmaco\t12,9\nKO\tVeicolo\t8,2\nKO\tVeicolo\t7,6\nKO\tVeicolo\t8,9\nKO\tVeicolo\t7,9\nKO\tFarmaco\t11,3\nKO\tFarmaco\t10,8\nKO\tFarmaco\t11,9\nKO\tFarmaco\t11,1',
  dEx3: 'Eta_mesi\tNeuroni_DG_x1000\n2\t412\n4\t398\n6\t371\n8\t366\n10\t349\n12\t330\n14\t318\n16\t309\n18\t287\n20\t281\n22\t262\n24\t255'
};
const EXT = { dEx1: 'a1', dEx2: 'a2', dEx3: 'lr' };
for (const id of Object.keys(EX)) $(id).onclick = () => { $('dIn').value = EX[id]; load(EX[id]); $('aT').value = EXT[id]; setupVars(); $('aRun').click(); };

/* ---------- raccolta dei gruppi ---------- */
function groupsOf() {
  const g = $('aV2').value, cols = D.cols;
  if (g === WIDE) { const nc = cols.filter(c => c.isNum); return { names: nc.map(c => c.name), groups: nc.map(c => c.num.filter(v => !isNaN(v))), yname: 'Valore' }; }
  const v = cols[+$('aV1').value], gc = cols[+g], map = new Map();
  v.num.forEach((x, i) => { const k = gc.raw[i]; if (isNaN(x) || k === '' || k == null) return; if (!map.has(k)) map.set(k, []); map.get(k).push(x); });
  return { names: [...map.keys()], groups: [...map.values()], yname: v.name };
}
function pairOf() { const a = D.cols[+$('aV1').value], b = D.cols[+$('aV2').value], x = [], y = []; a.num.forEach((v, i) => { if (!isNaN(v) && !isNaN(b.num[i])) { x.push(v); y.push(b.num[i]); } }); return { x, y, an: a.name, bn: b.name }; }

/* ---------- grafici ---------- */
const PAL = { light: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'], dark: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'] };
const dark = () => document.documentElement.dataset.theme === 'dark';
const theme = forFile => { const d = !forFile && dark(), V = forFile ? null : getComputedStyle(document.documentElement), v = (k, o) => (V && V.getPropertyValue('--' + k).trim()) || o; return { s: d ? PAL.dark : PAL.light, ink: v('ink', '#1d1533'), mut: v('mut', '#5f5675'), grid: v('line', '#e4def0'), bg: v('card', '#ffffff') }; };
function niceTicks(lo, hi, n) {
  if (lo === hi) { lo -= 1; hi += 1; }
  const span = hi - lo, step0 = span / (n || 5), mag = Math.pow(10, Math.floor(Math.log10(step0))), r = step0 / mag, step = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
  const t = []; const end = Math.ceil(hi / step - 1e-9) * step; for (let v = Math.floor(lo / step) * step; v <= end + step * 1e-9; v += step) t.push(+v.toFixed(10));
  return t;
}
const tf = v => (+v).toLocaleString('it-IT', { maximumFractionDigits: 3 });
function frame(T, W, Hh, m, ylo, yhi, ylab, xlab, xticks) {
  const yt = niceTicks(ylo, yhi, 5), y0 = yt[0], y1 = yt[yt.length - 1], Y = v => m.t + (Hh - m.t - m.b) * (1 - (v - y0) / (y1 - y0));
  let s = `<rect width="${W}" height="${Hh}" fill="${T.bg}"/>`;
  for (const v of yt) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${T.grid}" stroke-width="1"/><text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="12" fill="${T.mut}">${H(tf(v))}</text>`;
  s += `<line x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${Hh - m.b}" stroke="${T.mut}" stroke-width="1"/><line x1="${m.l}" x2="${W - m.r}" y1="${Hh - m.b}" y2="${Hh - m.b}" stroke="${T.mut}" stroke-width="1"/>`;
  s += `<text transform="translate(16 ${(m.t + Hh - m.b) / 2}) rotate(-90)" text-anchor="middle" font-size="13" fill="${T.ink}">${H(ylab)}</text>`;
  if (xlab) s += `<text x="${(m.l + W - m.r) / 2}" y="${Hh - 8}" text-anchor="middle" font-size="13" fill="${T.ink}">${H(xlab)}</text>`;
  return { s, Y, y0, y1 };
}
const tip = (t) => `data-tip="${H(t)}"`;
function jit(i) { const x = Math.sin(i * 12.9898) * 43758.5453; return (x - Math.floor(x)) - 0.5; }
function barChart(names, groups, ylab, comps, forFile, paired) {
  const T = theme(forFile), W = 680, n = names.length, show = (comps || []).filter(c => c.p < 0.05).slice(0, 6);
  const Hh = 420 + show.length * 26;
  const all = groups.flat(), hi0 = Math.max(...all, ...groups.map(g => mean(g) + (g.length > 1 ? sem(g) : 0))), lo0 = Math.min(0, ...all);
  const extra = (hi0 - lo0) * 0.05;
  const m = { l: 70, r: 20, t: 24 + 26 * show.length, b: 60 };
  const fr = frame(T, W, Hh, m, lo0, hi0 + extra, ylab, '', null), Y = fr.Y;
  const bw = Math.min(90, (W - m.l - m.r) / n * 0.6), X = i => m.l + (W - m.l - m.r) * (i + 0.5) / n;
  let s = fr.s;
  if (paired) { for (let k = 0; k < groups[0].length; k++) s += `<line x1="${X(0)}" y1="${Y(groups[0][k])}" x2="${X(1)}" y2="${Y(groups[1][k])}" stroke="${T.mut}" stroke-width="1.2" opacity=".6"/>`; }
  groups.forEach((g, i) => {
    const mu = mean(g), se = g.length > 1 ? sem(g) : 0, c = T.s[i % 8], x = X(i), yb = Y(Math.max(fr.y0, 0));
    if (!paired) s += `<path d="M${x - bw / 2},${yb} L${x - bw / 2},${Y(mu) + 4} Q${x - bw / 2},${Y(mu)} ${x - bw / 2 + 4},${Y(mu)} L${x + bw / 2 - 4},${Y(mu)} Q${x + bw / 2},${Y(mu)} ${x + bw / 2},${Y(mu) + 4} L${x + bw / 2},${yb} Z" fill="${c}" fill-opacity=".85" ${tip(`${names[i]}: media ${fmt(mu)} ± ${fmt(se)} SEM (n = ${g.length})`)}/>`;
    s += `<line x1="${x}" x2="${x}" y1="${Y(mu - se)}" y2="${Y(mu + se)}" stroke="${T.ink}" stroke-width="2"/><line x1="${x - 10}" x2="${x + 10}" y1="${Y(mu + se)}" y2="${Y(mu + se)}" stroke="${T.ink}" stroke-width="2"/><line x1="${x - 10}" x2="${x + 10}" y1="${Y(mu - se)}" y2="${Y(mu - se)}" stroke="${T.ink}" stroke-width="2"/>`;
    if (paired) s += `<line x1="${x - bw / 2}" x2="${x + bw / 2}" y1="${Y(mu)}" y2="${Y(mu)}" stroke="${c}" stroke-width="4" ${tip(`${names[i]}: media ${fmt(mu)} ± ${fmt(se)} SEM`)}/>`;
    g.forEach((v, k) => { s += `<circle cx="${x + (paired ? 0 : jit(k + i * 31) * bw * 0.55)}" cy="${Y(v)}" r="4.5" fill="${paired ? c : T.bg}" stroke="${paired ? T.bg : T.ink}" stroke-width="${paired ? 2 : 1.3}" ${tip(`${names[i]}: ${fmt(v)}`)}/>`; });
    s += `<text x="${x}" y="${Hh - m.b + 20}" text-anchor="middle" font-size="13" fill="${T.ink}">${H(names[i].length > 16 ? names[i].slice(0, 15) + '…' : names[i])}</text>`;
  });
  const yTop = Math.min(Y(hi0), m.t + 6);
  show.sort((a, b) => (Math.abs(a.a - a.b) - Math.abs(b.a - b.b))).forEach((c, k) => {
    const y = yTop - 14 - k * 26, x1 = X(c.a) + 4, x2 = X(c.b) - 4;
    s += `<path d="M${x1},${y + 8} L${x1},${y} L${x2},${y} L${x2},${y + 8}" fill="none" stroke="${T.ink}" stroke-width="1.4"/><text x="${(x1 + x2) / 2}" y="${y - 4}" text-anchor="middle" font-size="14" font-weight="700" fill="${T.ink}" ${tip(`${c.A} vs ${c.B}: p ${fp(c.p)}`)}>${stars(c.p)}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${Hh}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Arial, sans-serif" role="img" aria-label="Grafico a barre: media ± SEM con i singoli punti">${s}</svg>`;
}
function boxChart(names, groups, ylab, forFile) {
  const T = theme(forFile), W = 680, Hh = 400, m = { l: 70, r: 20, t: 20, b: 50 }, all = groups.flat();
  const fr = frame(T, W, Hh, m, Math.min(...all), Math.max(...all), ylab), Y = fr.Y, n = names.length, X = i => m.l + (W - m.l - m.r) * (i + 0.5) / n, bw = Math.min(70, (W - m.l - m.r) / n * 0.5);
  let s = fr.s;
  groups.forEach((g, i) => {
    const q1 = quant(g, .25), md = quant(g, .5), q3 = quant(g, .75), iq = q3 - q1, lo = Math.min(...g.filter(v => v >= q1 - 1.5 * iq)), hi = Math.max(...g.filter(v => v <= q3 + 1.5 * iq)), x = X(i), c = T.s[i % 8];
    s += `<line x1="${x}" x2="${x}" y1="${Y(lo)}" y2="${Y(q1)}" stroke="${T.ink}" stroke-width="1.5"/><line x1="${x}" x2="${x}" y1="${Y(q3)}" y2="${Y(hi)}" stroke="${T.ink}" stroke-width="1.5"/><line x1="${x - 12}" x2="${x + 12}" y1="${Y(lo)}" y2="${Y(lo)}" stroke="${T.ink}" stroke-width="1.5"/><line x1="${x - 12}" x2="${x + 12}" y1="${Y(hi)}" y2="${Y(hi)}" stroke="${T.ink}" stroke-width="1.5"/>`;
    s += `<rect x="${x - bw / 2}" y="${Y(q3)}" width="${bw}" height="${Math.max(1, Y(q1) - Y(q3))}" rx="4" fill="${c}" fill-opacity=".35" stroke="${c}" stroke-width="2" ${tip(`${names[i]}: mediana ${fmt(md)}, IQR ${fmt(q1)}–${fmt(q3)}, n = ${g.length}`)}/><line x1="${x - bw / 2}" x2="${x + bw / 2}" y1="${Y(md)}" y2="${Y(md)}" stroke="${T.ink}" stroke-width="2.5"/>`;
    g.filter(v => v < lo || v > hi).forEach(v => { s += `<circle cx="${x}" cy="${Y(v)}" r="4.5" fill="${T.bg}" stroke="${T.ink}" stroke-width="1.5" ${tip(`${names[i]}: valore anomalo ${fmt(v)}`)}/>`; });
    s += `<text x="${x}" y="${Hh - m.b + 20}" text-anchor="middle" font-size="13" fill="${T.ink}">${H(names[i].length > 16 ? names[i].slice(0, 15) + '…' : names[i])}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${Hh}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Arial, sans-serif" role="img" aria-label="Box plot: mediana, quartili, baffi a 1,5 IQR">${s}</svg>`;
}
function scatterChart(x, y, xn, yn, fit, forFile) {
  const T = theme(forFile), W = 680, Hh = 420, m = { l: 70, r: 24, t: 20, b: 56 };
  const fr = frame(T, W, Hh, m, Math.min(...y), Math.max(...y), yn, xn), Y = fr.Y;
  const xt = niceTicks(Math.min(...x), Math.max(...x), 6), x0 = xt[0], x1 = xt[xt.length - 1], X = v => m.l + (W - m.l - m.r) * (v - x0) / (x1 - x0);
  let s = fr.s;
  for (const v of xt) s += `<text x="${X(v)}" y="${Hh - m.b + 18}" text-anchor="middle" font-size="12" fill="${T.mut}">${H(tf(v))}</text>`;
  if (fit) {
    let band = '', up = [], dn = [];
    for (let i = 0; i <= 40; i++) { const xv = x0 + (x1 - x0) * i / 40, yh = fit.a + fit.b * xv, h = fit.tc * fit.s * Math.sqrt(1 / fit.n + (xv - fit.mx) ** 2 / fit.sxx); up.push(`${X(xv)},${Y(Math.min(fr.y1, Math.max(fr.y0, yh + h)))}`); dn.unshift(`${X(xv)},${Y(Math.min(fr.y1, Math.max(fr.y0, yh - h)))}`); }
    band = `<polygon points="${up.concat(dn).join(' ')}" fill="${T.s[0]}" fill-opacity=".14"/>`;
    const ya = fit.a + fit.b * x0, yb = fit.a + fit.b * x1;
    s += band + `<line x1="${X(x0)}" y1="${Y(Math.min(fr.y1, Math.max(fr.y0, ya)))}" x2="${X(x1)}" y2="${Y(Math.min(fr.y1, Math.max(fr.y0, yb)))}" stroke="${T.s[0]}" stroke-width="2"/>`;
  }
  x.forEach((v, i) => { s += `<circle cx="${X(v)}" cy="${Y(y[i])}" r="5" fill="${T.s[0]}" stroke="${T.bg}" stroke-width="2" ${tip(`${xn} ${fmt(v)} · ${yn} ${fmt(y[i])}`)}/>`; });
  return `<svg viewBox="0 0 ${W} ${Hh}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Arial, sans-serif" role="img" aria-label="Grafico a dispersione${fit ? ' con retta di regressione e intervallo di confidenza al 95%' : ''}">${s}</svg>`;
}
function groupedChart(r, yname, forFile, comps) {
  const T = theme(forFile), W = 680, Hh = 430, m = { l: 70, r: 20, t: 46, b: 56 }, all = Object.values(r.cells).flat();
  const hi0 = Math.max(...all), lo0 = Math.min(0, ...all), fr = frame(T, W, Hh, m, lo0, hi0 + (hi0 - lo0) * 0.18, yname, ''), Y = fr.Y;
  const a = r.LA.length, b = r.LB.length, gw = (W - m.l - m.r) / a, bw = Math.min(60, gw * 0.75 / b);
  let s = fr.s;
  r.LB.forEach((B, j) => { s += `<rect x="${m.l + j * 130}" y="12" width="14" height="14" rx="3" fill="${T.s[j % 8]}"/><text x="${m.l + j * 130 + 20}" y="24" font-size="13" fill="${T.ink}">${H(B.length > 14 ? B.slice(0, 13) + '…' : B)}</text>`; });
  r.LA.forEach((A, i) => {
    const cx = m.l + gw * (i + 0.5);
    r.LB.forEach((B, j) => {
      const g = r.cells[A + '\u0000' + B], mu = mean(g), se = g.length > 1 ? sem(g) : 0, x = cx + (j - (b - 1) / 2) * (bw + 2), c = T.s[j % 8], yb = Y(Math.max(fr.y0, 0));
      s += `<path d="M${x - bw / 2},${yb} L${x - bw / 2},${Y(mu) + 4} Q${x - bw / 2},${Y(mu)} ${x - bw / 2 + 4},${Y(mu)} L${x + bw / 2 - 4},${Y(mu)} Q${x + bw / 2},${Y(mu)} ${x + bw / 2},${Y(mu) + 4} L${x + bw / 2},${yb} Z" fill="${c}" fill-opacity=".85" ${tip(`${A} · ${B}: media ${fmt(mu)} ± ${fmt(se)} SEM (n = ${g.length})`)}/>`;
      s += `<line x1="${x}" x2="${x}" y1="${Y(mu - se)}" y2="${Y(mu + se)}" stroke="${T.ink}" stroke-width="2"/><line x1="${x - 7}" x2="${x + 7}" y1="${Y(mu + se)}" y2="${Y(mu + se)}" stroke="${T.ink}" stroke-width="2"/>`;
      g.forEach((v, k) => { s += `<circle cx="${x + jit(k + j * 17 + i * 53) * bw * 0.5}" cy="${Y(v)}" r="3.8" fill="${T.bg}" stroke="${T.ink}" stroke-width="1.2" ${tip(`${A} · ${B}: ${fmt(v)}`)}/>`; });
    });
    const sig = (comps || []).filter(c => c.lv === A && c.p < 0.05);
    sig.slice(0, 3).forEach((c, k) => { const x1 = cx + (c.a - (b - 1) / 2) * (bw + 2), x2 = cx + (c.b - (b - 1) / 2) * (bw + 2), y = Y(hi0 + (hi0 - lo0) * (0.05 + 0.06 * k)); s += `<path d="M${x1},${y + 6} L${x1},${y} L${x2},${y} L${x2},${y + 6}" fill="none" stroke="${T.ink}" stroke-width="1.4"/><text x="${(x1 + x2) / 2}" y="${y - 3}" text-anchor="middle" font-size="13" font-weight="700" fill="${T.ink}">${stars(c.p)}</text>`; });
    s += `<text x="${cx}" y="${Hh - m.b + 20}" text-anchor="middle" font-size="13" fill="${T.ink}">${H(A)}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${Hh}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Arial, sans-serif" role="img" aria-label="Barre raggruppate: media ± SEM per combinazione dei due fattori">${s}</svg>`;
}

/* ---------- tooltip ---------- */
const tipEl = document.createElement('div'); tipEl.className = 'ctip'; tipEl.hidden = true; document.body.append(tipEl);
$('aRes').addEventListener('pointermove', e => { const t = e.target.closest('[data-tip]'); if (!t) { tipEl.hidden = true; return; } tipEl.textContent = t.getAttribute('data-tip'); tipEl.hidden = false; tipEl.style.left = Math.min(innerWidth - 260, e.clientX + 14) + 'px'; tipEl.style.top = (e.clientY + 14) + 'px'; });
$('aRes').addEventListener('pointerleave', () => { tipEl.hidden = true; });

/* ---------- esecuzione ---------- */
let lastChart = null, lastCsv = '';
const table = (head, rows, numFrom) => `<div class="tw"><table class="tbl"><thead><tr>${head.map((h, i) => `<th${i >= (numFrom || 1) ? ' class="num"' : ''}>${H(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${i >= (numFrom || 1) ? ' class="num"' : ''}>${H(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const csvOf = (head, rows) => [head].concat(rows).map(r => r.map(c => /[";\n]/.test(String(c)) ? '"' + String(c).replace(/"/g, '""') + '"' : c).join(';')).join('\n');
function descRows(names, groups) {
  return groups.map((g, i) => { const sh = shapiro(g); return [names[i], g.length, fmt(mean(g)), fmt(sd(g)), fmt(sem(g)), fmt(quant(g, .5)), fmt(quant(g, .25)) + ' – ' + fmt(quant(g, .75)), fmt(Math.min(...g)) + ' – ' + fmt(Math.max(...g)), sh ? fmt(sh.W) : '–', sh ? fp(sh.p) : 'n < 3']; });
}
const DH = ['Gruppo', 'n', 'Media', 'DS', 'SEM', 'Mediana', 'IQR', 'Min – max', 'W (Shapiro)', 'p normalità'];
function chartBox(svgFn, title) { lastChart = svgFn; return `<div><h4>${H(title)}</h4><div class="chart">${svgFn(false)}</div></div>`; }
function run() {
  $('aErr').textContent = ''; $('aRes').innerHTML = ''; $('aSvgDl').hidden = $('aCsvDl').hidden = true; lastChart = null; lastCsv = '';
  if (!D) { $('aErr').textContent = 'Incolla prima i dati o carica un CSV.'; return; }
  const T = $('aT').value, kind = TESTS.find(t => t[0] === T)[2], alpha = +$('aAl').value;
  const sig = p => p < alpha;
  let out = '';
  try {
    if (kind === 'grp' || kind === 'grp2' || kind === 'grpk') {
      const { names, groups, yname } = groupsOf();
      const ok = groups.map((g, i) => [names[i], g]).filter(([, g]) => g.length > 0);
      const N = ok.map(x => x[0]), G = ok.map(x => x[1]);
      if (!G.length) throw 'Non trovo valori numerici nella colonna scelta.';
      if (kind === 'grp2' && G.length !== 2) throw `Questo test confronta 2 gruppi: ne ho trovati ${G.length} (${N.join(', ')}). Usa l'ANOVA o il Kruskal-Wallis per più gruppi.`;
      if (kind === 'grpk' && G.length < 2) throw 'Servono almeno 2 gruppi.';
      if (G.some(g => g.length < 2) && T !== 'desc') throw 'Ogni gruppo deve avere almeno 2 valori.';
      const dr = descRows(N, G); lastCsv = csvOf(DH, dr);
      out += `<div><h4>Statistiche descrittive</h4>${table(DH, dr)}</div>`;
      const nonN = G.map(shapiro).some(s => s && s.p < 0.05), lev = G.length >= 2 && G.every(g => g.length >= 2) ? levene(G) : null;
      let comps = null, verdict = '';
      if (T === 'desc') {
        verdict = `${G.length} ${G.length === 1 ? 'gruppo' : 'gruppi'}. ${nonN ? 'In almeno un gruppo il test di Shapiro-Wilk rifiuta la normalità (p < 0,05): valuta un test non parametrico.' : 'Nessun gruppo si discosta in modo significativo dalla normalità (Shapiro-Wilk).'}` + (lev ? ` Omogeneità delle varianze (Brown-Forsythe): F(${lev.df1}, ${lev.df2}) = ${fmt(lev.F, 2)}, p ${fpe(lev.p)}.` : '');
      } else if (T === 'tw' || T === 'ts') {
        const r = ttest(G[0], G[1], T === 'tw'); comps = [{ a: 0, b: 1, A: N[0], B: N[1], p: r.p }];
        verdict = `${N[0]} vs ${N[1]}: t(${fmt(r.df, 2)}) = ${fmt(r.t, 3)}, p ${fpe(r.p)} ${stars(r.p)}. Differenza tra le medie ${fmt(r.diff)} (IC 95% ${fmt(r.lo)} – ${fmt(r.hi)}). Effetto: d di Cohen = ${fmt(r.d, 2)}, g di Hedges = ${fmt(r.g, 2)}. ` + (sig(r.p) ? 'La differenza è statisticamente significativa.' : 'La differenza non è statisticamente significativa.') + (nonN ? ' Attenzione: i dati non sembrano normali, controlla con Mann-Whitney.' : '') + (T === 'ts' && lev && lev.p < 0.05 ? ' Le varianze sembrano diverse: meglio il t di Welch.' : '');
        out += `<div>${table(['Test', 't', 'gl', 'p', 'Differenza', 'IC 95%', 'd di Cohen'], [[T === 'tw' ? 't di Welch' : 't di Student', fmt(r.t), fmt(r.df, 2), fp(r.p), fmt(r.diff), fmt(r.lo) + ' – ' + fmt(r.hi), fmt(r.d, 2)]])}</div>`;
      } else if (T === 'mw') {
        const r = mannwhitney(G[0], G[1]); comps = [{ a: 0, b: 1, A: N[0], B: N[1], p: r.p }];
        verdict = `${N[0]} vs ${N[1]}: U = ${fmt(r.U, 1)}, z = ${fmt(r.z, 2)}, p ${fpe(r.p)} ${stars(r.p)} (approssimazione normale con correzione per la continuità e per i ranghi uguali). Correlazione rank-biserial = ${fmt(r.rrb, 2)}. ` + (sig(r.p) ? 'Le distribuzioni differiscono in modo significativo.' : 'Nessuna differenza significativa.') + (G[0].length + G[1].length < 20 ? ' Con campioni così piccoli il p esatto può differire leggermente.' : '');
        out += `<div>${table(['Test', 'U', 'z', 'p', 'r rank-biserial'], [['Mann-Whitney', fmt(r.U, 1), fmt(r.z, 2), fp(r.p), fmt(r.rrb, 2)]])}</div>`;
      } else if (T === 'a1') {
        const r = anova1(G), ph = $('aPh').value; comps = pairwise(G, N, r.msw, r.df2, ph);
        verdict = `ANOVA a una via: F(${r.df1}, ${r.df2}) = ${fmt(r.F, 3)}, p ${fpe(r.p)} ${stars(r.p)}, η² = ${fmt(r.eta2, 3)}. ` + (sig(r.p) ? 'Almeno un gruppo differisce: guarda i confronti post-hoc.' : 'Nessuna differenza significativa tra i gruppi: i post-hoc vanno letti con cautela.') + (nonN ? ' Attenzione: dati non normali in almeno un gruppo, controlla con Kruskal-Wallis.' : '') + (lev && lev.p < 0.05 ? ` Le varianze non sono omogenee (Brown-Forsythe p ${fpe(lev.p)}).` : '');
        out += `<div><h4>Tabella ANOVA</h4>${table(['Fonte', 'SS', 'gl', 'MS', 'F', 'p'], [['Tra gruppi', fmt(r.ssb), r.df1, fmt(r.ssb / r.df1), fmt(r.F), fp(r.p)], ['Entro i gruppi (errore)', fmt(r.ssw), r.df2, fmt(r.msw), '', ''], ['Totale', fmt(r.ssb + r.ssw), r.df1 + r.df2, '', '', '']])}</div>`;
        out += `<div><h4>Confronti multipli (${ph === 'tukey' ? 'Tukey HSD' : ph === 'holm' ? 'Holm–Šidák' : 'Bonferroni'})</h4>${table(['Confronto', 'Differenza', 'p aggiustato', ''], comps.map(c => [c.A + ' vs ' + c.B, fmt(c.diff), fp(c.p), stars(c.p)]))}</div>`;
        lastCsv += '\n\n' + csvOf(['Confronto', 'Differenza', 'p aggiustato'], comps.map(c => [c.A + ' vs ' + c.B, c.diff, c.p]));
      } else if (T === 'kw') {
        const r = kruskal(G); comps = dunn(G, N);
        verdict = `Kruskal-Wallis: H(${r.df}) = ${fmt(r.H, 3)}, p ${fpe(r.p)} ${stars(r.p)}, ε² = ${fmt(r.eps2, 3)}. ` + (sig(r.p) ? 'Almeno un gruppo differisce: guarda il test di Dunn.' : 'Nessuna differenza significativa.');
        out += `<div><h4>Confronti multipli (Dunn, correzione di Holm)</h4>${table(['Confronto', 'Differenza dei ranghi medi', 'z', 'p aggiustato', ''], comps.map(c => [c.A + ' vs ' + c.B, fmt(c.diff, 2), fmt(c.z, 2), fp(c.p), stars(c.p)]))}</div>`;
      }
      out = `<div class="verdict">${H(verdict)}</div>` + out;
      if (T === 'mw' || T === 'kw') out += chartBox(f => boxChart(N, G, yname, f), 'Box plot');
      else out += chartBox(f => barChart(N, G, yname, comps, f), 'Media ± SEM con i singoli valori');
      if (T === 'desc' && G.length > 1) out += `<div><h4>Box plot</h4><div class="chart">${boxChart(N, G, yname, false)}</div></div>`;
    } else if (kind === 'pair') {
      const { x, y, an, bn } = pairOf(); if (x.length < 3) throw 'Servono almeno 3 coppie complete.';
      if ($('aV1').value === $('aV2').value) throw 'Scegli due colonne diverse.';
      const dr = descRows([an, bn], [x, y]); lastCsv = csvOf(DH, dr);
      let verdict, comps;
      if (T === 'tp') {
        const r = tpaired(x, y); comps = [{ a: 0, b: 1, A: an, B: bn, p: r.p }];
        verdict = `${an} vs ${bn} (${x.length} coppie): t(${r.df}) = ${fmt(r.t, 3)}, p ${fpe(r.p)} ${stars(r.p)}. Differenza media ${fmt(r.diff)} (IC 95% ${fmt(r.lo)} – ${fmt(r.hi)}), dz = ${fmt(r.dz, 2)}. ` + (sig(r.p) ? 'La differenza è significativa.' : 'La differenza non è significativa.') + (r.sh && r.sh.p < 0.05 ? ' Le differenze non sembrano normali: controlla con Wilcoxon.' : '');
      } else {
        const r = wilcoxon(x, y); if (!r) throw 'Tutte le differenze sono zero.'; comps = [{ a: 0, b: 1, A: an, B: bn, p: r.p }];
        verdict = `Wilcoxon (${r.n} coppie con differenza non nulla): W = ${fmt(r.W, 1)}, z = ${fmt(r.z, 2)}, p ${fpe(r.p)} ${stars(r.p)}, r rank-biserial = ${fmt(r.r, 2)}. ` + (sig(r.p) ? 'Differenza significativa.' : 'Nessuna differenza significativa.');
      }
      out = `<div class="verdict">${H(verdict)}</div><div><h4>Statistiche descrittive</h4>${table(DH, dr)}</div>` + chartBox(f => barChart([an, bn], [x, y], 'Valore', comps, f, true), 'Valori appaiati (ogni linea è un soggetto) con media ± SEM');
    } else if (kind === 'two') {
      const yc = D.cols[+$('aV1').value], fa = D.cols[+$('aV2').value], fb = D.cols[+$('aV3').value];
      if ($('aV2').value === $('aV3').value) throw 'Scegli due fattori diversi.';
      const Y = [], A = [], B = []; yc.num.forEach((v, i) => { if (!isNaN(v) && fa.raw[i] !== '' && fb.raw[i] !== '') { Y.push(v); A.push(fa.raw[i]); B.push(fb.raw[i]); } });
      const r = anova2(Y, A, B); if (r.err) throw r.err;
      const comps = [];
      for (const lv of r.LA) {
        const gs = r.LB.map(b => r.cells[lv + '\u0000' + b]);
        for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) { const d = mean(gs[i]) - mean(gs[j]), se = Math.sqrt(r.mse * (1 / gs[i].length + 1 / gs[j].length)); comps.push({ lv, a: i, b: j, A: r.LB[i], B: r.LB[j], diff: d, raw: pt2(d / se, r.dfE) }); }
      }
      const adj = holm(comps.map(c => c.raw), true); comps.forEach((c, i) => { c.p = adj[i]; });
      const verdict = `ANOVA a due vie (SS di tipo III). ${fa.name}: F(${r.A.df}, ${r.dfE}) = ${fmt(r.A.F, 2)}, p ${fpe(r.A.p)} ${stars(r.A.p)}. ${fb.name}: F(${r.B.df}, ${r.dfE}) = ${fmt(r.B.F, 2)}, p ${fpe(r.B.p)} ${stars(r.B.p)}. Interazione: F(${r.AB.df}, ${r.dfE}) = ${fmt(r.AB.F, 2)}, p ${fpe(r.AB.p)} ${stars(r.AB.p)}. ` + (sig(r.AB.p) ? `L'interazione è significativa: l'effetto di ${fb.name} cambia a seconda di ${fa.name}, quindi interpreta gli effetti semplici qui sotto più che gli effetti principali.` : `Interazione non significativa: puoi leggere gli effetti principali.`);
      const cellRows = []; for (const a of r.LA) for (const b of r.LB) { const g = r.cells[a + '\u0000' + b]; cellRows.push([a + ' · ' + b, g.length, fmt(mean(g)), fmt(g.length > 1 ? sd(g) : NaN), fmt(g.length > 1 ? sem(g) : NaN)]); }
      lastCsv = csvOf(['Cella', 'n', 'Media', 'DS', 'SEM'], cellRows);
      out = `<div class="verdict">${H(verdict)}</div><div><h4>Tabella ANOVA</h4>${table(['Fonte', 'SS', 'gl', 'F', 'p', 'η² parziale'], [[fa.name, fmt(r.A.ss), r.A.df, fmt(r.A.F), fp(r.A.p), fmt(r.A.pe2, 3)], [fb.name, fmt(r.B.ss), r.B.df, fmt(r.B.F), fp(r.B.p), fmt(r.B.pe2, 3)], [fa.name + ' × ' + fb.name, fmt(r.AB.ss), r.AB.df, fmt(r.AB.F), fp(r.AB.p), fmt(r.AB.pe2, 3)], ['Residuo', fmt(r.sse), r.dfE, '', '', '']])}</div>` +
        `<div><h4>Medie per cella</h4>${table(['Cella', 'n', 'Media', 'DS', 'SEM'], cellRows)}</div>` +
        `<div><h4>Effetti semplici: ${H(fb.name)} dentro ogni livello di ${H(fa.name)} (Holm–Šidák)</h4>${table(['Livello', 'Confronto', 'Differenza', 'p aggiustato', ''], comps.map(c => [c.lv, c.A + ' vs ' + c.B, fmt(c.diff), fp(c.p), stars(c.p)]))}</div>` +
        chartBox(f => groupedChart(r, yc.name, f, comps), 'Media ± SEM per combinazione');
    } else {
      const { x, y, an, bn } = pairOf(); if (x.length < 3) throw 'Servono almeno 3 coppie di valori.';
      if ($('aV1').value === $('aV2').value) throw 'Scegli due colonne diverse.';
      let verdict;
      if (T === 'pe') { const r = pearson(x, y); verdict = `Pearson: r = ${fmt(r.r, 3)} (IC 95% ${fmt(r.lo, 3)} – ${fmt(r.hi, 3)}), r² = ${fmt(r.r * r.r, 3)}, t(${r.df}) = ${fmt(r.t, 2)}, p ${fpe(r.p)} ${stars(r.p)}, n = ${x.length}. ` + (sig(r.p) ? `Correlazione ${r.r > 0 ? 'positiva' : 'negativa'} significativa.` : 'Nessuna correlazione lineare significativa.') + ' Ricorda: correlazione non vuol dire causalità.'; out = `<div class="verdict">${H(verdict)}</div>` + chartBox(f => scatterChart(x, y, an, bn, null, f), 'Dispersione'); lastCsv = csvOf(['r', 'IC basso', 'IC alto', 'p', 'n'], [[r.r, r.lo, r.hi, r.p, x.length]]); }
      else if (T === 'sp') { const r = spearman(x, y); verdict = `Spearman: ρ = ${fmt(r.rho, 3)}, p ${fpe(r.p)} ${stars(r.p)}, n = ${x.length}. ` + (sig(r.p) ? `Relazione monotona ${r.rho > 0 ? 'crescente' : 'decrescente'} significativa.` : 'Nessuna relazione monotona significativa.'); out = `<div class="verdict">${H(verdict)}</div>` + chartBox(f => scatterChart(x, y, an, bn, null, f), 'Dispersione'); lastCsv = csvOf(['rho', 'p', 'n'], [[r.rho, r.p, x.length]]); }
      else {
        const r = linreg(x, y);
        verdict = `Regressione lineare: ${bn} = ${fmt(r.a)} ${r.b < 0 ? '−' : '+'} ${fmt(Math.abs(r.b))} × ${an}. Pendenza ${fmt(r.b)} (IC 95% ${fmt(r.blo)} – ${fmt(r.bhi)}), t(${r.df}) = ${fmt(r.t, 2)}, p ${fpe(r.p)} ${stars(r.p)}. R² = ${fmt(r.R2, 3)} (aggiustato ${fmt(r.aR2, 3)}): il modello spiega il ${fmt(r.R2 * 100, 1)}% della variabilità. ` + (sig(r.p) ? 'La pendenza è diversa da zero.' : 'La pendenza non è significativamente diversa da zero.') + (r.sh && r.sh.p < 0.05 ? ' I residui non sembrano normali (Shapiro-Wilk): interpreta con cautela.' : '');
        out = `<div class="verdict">${H(verdict)}</div><div>${table(['Parametro', 'Stima', 'Errore standard', 'IC 95%'], [['Intercetta', fmt(r.a), fmt(r.sea), fmt(r.a - r.tc * r.sea) + ' – ' + fmt(r.a + r.tc * r.sea)], ['Pendenza', fmt(r.b), fmt(r.seb), fmt(r.blo) + ' – ' + fmt(r.bhi)]])}</div>` + chartBox(f => scatterChart(x, y, an, bn, r, f), 'Retta di regressione con banda di confidenza al 95%');
        lastCsv = csvOf(['Parametro', 'Stima', 'ES', 'IC basso', 'IC alto'], [['Intercetta', r.a, r.sea, r.a - r.tc * r.sea, r.a + r.tc * r.sea], ['Pendenza', r.b, r.seb, r.blo, r.bhi], ['R2', r.R2, '', '', ''], ['p', r.p, '', '', '']]);
      }
    }
  } catch (e) { console.warn(e); $('aErr').textContent = typeof e === 'string' ? e : 'Calcolo non riuscito: controlla i dati.'; return; }
  $('aRes').innerHTML = out + `<p class="small mut">* p < 0,05 · ** p < 0,01 · *** p < 0,001 · **** p < 0,0001 · ns non significativo. Barre d'errore = SEM. Passa sopra un punto o una barra per il valore.</p>`;
  $('aSvgDl').hidden = !lastChart; $('aCsvDl').hidden = !lastCsv;
}
$('aRun').onclick = run;
async function save(name, data, type) {
  const L = window.LAB, dl = L && L.dl;
  if (dl && dl.save) { try { await dl.save({ filename: name, data, mimeType: type }); $('aErr').textContent = 'File scaricato.'; return; } catch (e) { console.warn(e); } }
  $('aErr').textContent = 'Il download non è disponibile in questa vista.';
}
$('aSvgDl').onclick = () => { if (lastChart) save('grafico.svg', '<?xml version="1.0" encoding="UTF-8"?>\n' + lastChart(true), 'image/svg+xml'); };
$('aCsvDl').onclick = () => { if (lastCsv) save('risultati.csv', '\ufeff' + lastCsv, 'text/csv'); };

/* ---------- quale test usare ---------- */
const WZ = {
  q0: ['Cosa vuoi fare?', [['Confrontare gruppi o condizioni', 'q1'], ['Vedere se due variabili vanno insieme', 'qc'], ['Prevedere una variabile da un\'altra', 'r:lr'], ['Solo descrivere i dati', 'r:desc']]],
  q1: ['Quanti fattori hai?', [['Uno (es. trattamento)', 'q2'], ['Due (es. genotipo e trattamento)', 'r:a2']]],
  q2: ['Quanti gruppi?', [['Due', 'q3'], ['Tre o più', 'q5']]],
  q3: ['Le misure sono sugli stessi soggetti (prima/dopo, appaiate)?', [['Sì, appaiate', 'q4'], ['No, soggetti diversi', 'q6']]],
  q4: ['Le differenze sono più o meno normali (o n ≥ 30)?', [['Sì o non so', 'r:tp'], ['No, chiaramente asimmetriche o con outlier', 'r:wx']]],
  q6: ['I dati di ogni gruppo sono più o meno normali (o n ≥ 30 per gruppo)?', [['Sì o non so', 'r:tw'], ['No, asimmetrici o ordinali', 'r:mw']]],
  q5: ['I dati di ogni gruppo sono più o meno normali?', [['Sì o non so', 'r:a1'], ['No, asimmetrici o ordinali', 'r:kw']]],
  qc: ['Che tipo di relazione ti aspetti?', [['Lineare, dati continui e normali', 'r:pe'], ['Monotona, oppure dati ordinali o con outlier', 'r:sp']]]
};
const WHY = {
  lr: 'La regressione stima di quanto cambia Y per ogni unità di X e quanta variabilità spiega (R²).',
  desc: 'Media, DS, SEM, mediana e test di normalità di Shapiro-Wilk per ogni gruppo.',
  a2: 'L\'ANOVA a due vie stima l\'effetto di ciascun fattore e la loro interazione: per esempio se il farmaco funziona diversamente nei KO e nei WT.',
  tp: 'Il t appaiato confronta le differenze dentro ogni soggetto: è più potente del t non appaiato perché toglie la variabilità tra soggetti.',
  wx: 'Wilcoxon è l\'alternativa non parametrica al t appaiato: usa i ranghi delle differenze.',
  tw: 'Il t di Welch non richiede varianze uguali ed è la scelta più sicura per due gruppi indipendenti.',
  mw: 'Mann-Whitney confronta i ranghi: robusto con dati asimmetrici, ordinali o con outlier.',
  a1: 'L\'ANOVA a una via dice se almeno un gruppo differisce; i post-hoc (Tukey) dicono quali. Non fare tanti t test: aumenta i falsi positivi.',
  kw: 'Kruskal-Wallis è l\'ANOVA sui ranghi; il test di Dunn indica quali gruppi differiscono.',
  pe: 'Pearson misura la forza della relazione lineare (r da −1 a 1).',
  sp: 'Spearman usa i ranghi: coglie relazioni monotone anche non lineari ed è robusto agli outlier.'
};
let path = [];
function wiz(step) {
  const box = $('wiz');
  if (step.startsWith('r:')) {
    const t = step.slice(2), name = TESTS.find(x => x[0] === t)[1];
    box.innerHTML = `<div class="rec"><b>Usa: ${H(name)}</b><p>${H(WHY[t])}</p></div><div class="row"><button class="btn pri" type="button" id="wzUse">Imposta questo test</button><button class="btn" type="button" id="wzRe">Ricomincia</button></div>`;
    $('wzUse').onclick = () => { $('aT').value = t; setupVars(); $('aT').focus(); };
    $('wzRe').onclick = () => { path = []; wiz('q0'); };
    return;
  }
  const [q, an] = WZ[step];
  box.innerHTML = `<div class="wq"><p>${H(q)}</p><div class="row">${an.map(([l, n]) => `<button class="btn" type="button" data-n="${n}">${H(l)}</button>`).join('')}</div>${path.length ? '<button class="btn" type="button" data-back style="align-self:flex-start">Indietro</button>' : ''}</div>`;
  box.querySelectorAll('[data-n]').forEach(b => { b.onclick = () => { path.push(step); wiz(b.dataset.n); }; });
  const bk = box.querySelector('[data-back]'); if (bk) bk.onclick = () => wiz(path.pop());
}
wiz('q0');
load('');
window.STATS = { parse, ttest, tpaired, anova1, anova2, pairwise, kruskal, dunn, mannwhitney, wilcoxon, pearson, spearman, linreg, shapiro, ptukey, pt2, pF, pChi, qt };
}
