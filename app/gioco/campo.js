/* Il campo (PLAN-12, punto 7; docs/GIOCO.md, 12). Un posto lungo il sentiero, dove finisce il ripasso di oggi.
   - Falò, tenda, il personaggio seduto, i Dubbi amici, i compagni, il draghetto (se l'uovo si è schiuso).
   - Si arreda con gli oggetti trovati, le bandierine degli esami superati e gli amici: si spostano con il mouse, con il dito
     e con la tastiera (frecce; Maiuscolo per passi lunghi). «Rimetti in ordine» torna all'ordine già pronto.
     Le posizioni stanno nello stato del gioco (campo { pos, mod }).
   - Un posto vuoto per una cosa propria: una riga, un nome o una foto. È privato: archivio dei testi privati
     (web/privato.js, raccolta «campo»), stesse regole delle lettere: mai in rete, IA, ricerca, log o piano.
   - Dal campo non si studia e nessuno invita a farlo. La baita del Rifugio resta un'altra cosa.
   Puro dove si può: pezzi, muovi, pulisci, unisci si provano con require. */
(function (root, f) { const C = f(); if (typeof module === 'object' && module.exports) module.exports = C; else root.GIOCO_CAMPO = C; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const W = 360, HH = 210;
  const FALO = { x: 180, y: 150 }, TENDA = { x: 62, y: 120 }, SEDUTO = { x: 222, y: 150 }, POSTO = { x: 288, y: 140 };
  const dentro = (x, y) => [Math.max(14, Math.min(W - 14, Math.round(+x || 0))), Math.max(36, Math.min(HH - 10, Math.round(+y || 0)))];
  /* d: { oggetti: [id], bandiere: [{ k, n, c }], amici: [{ key, specie, nome }], compagni: [{ id, nome }] }, pos: { id: [x, y] }
     → [{ id, tipo, nome, x, y }] nell'ordine già pronto, con le posizioni scelte dove ci sono */
  function pezzi(d, pos) {
    d = d || {}; pos = pos || {}; const out = [];
    (d.oggetti || []).filter(o => o !== 'uovo').slice(0, 20).forEach((o, i) => out.push({ id: 'o:' + o, tipo: 'oggetto', ogg: o, x: 26 + (i % 12) * 26, y: 192 - Math.floor(i / 12) * 22 }));
    (d.bandiere || []).slice(0, 40).forEach((b, i) => out.push({ id: 'b:' + b.k, tipo: 'bandiera', nome: b.n, c: b.c, x: 112 + (i % 14) * 17 + Math.floor(i / 14) * 8, y: 98 + Math.floor(i / 14) * 12 }));
    const giro = (d.amici || []).slice(0, 12).map(a => ({ id: 'a:' + a.key, tipo: 'amico', nome: a.nome, specie: a.specie })).concat((d.compagni || []).slice(0, 8).map(c => ({ id: 'c:' + c.id, tipo: 'compagno', nome: c.nome, pers: c.pers })));
    giro.forEach((p, i) => { const a = Math.PI * (0.95 + (i / Math.max(1, giro.length - 1)) * 0.8), r = 62 + (i % 2) * 14; out.push(Object.assign(p, { x: Math.round(FALO.x + Math.cos(a) * r), y: Math.round(FALO.y + Math.sin(a) * r * 0.45) })); });
    for (const p of out) { const q = pos[p.id]; if (Array.isArray(q)) { const [x, y] = dentro(q[0], q[1]); p.x = x; p.y = y; } }
    return out;
  }
  function muovi(pos, id, x, y) { const o = Object.assign({}, pos || {}); o[id] = dentro(x, y); return o; }
  function pulisci(c) {
    c = c && typeof c === 'object' && !Array.isArray(c) ? c : {};
    const pos = {};
    for (const [k, v] of Object.entries(c.pos && typeof c.pos === 'object' ? c.pos : {}).slice(0, 200)) if (/^[oabc]:[\w:.-]{1,120}$/.test(k) && Array.isArray(v)) pos[k] = dentro(v[0], v[1]);
    return { pos, mod: +c.mod > 0 ? +c.mod : 0 };
  }
  // due dispositivi: vale l'arredo più recente; niente torna indietro
  function unisci(a, b) { const A = pulisci(a), B = pulisci(b); return B.mod > A.mod ? B : A; }
  // il posto vuoto, nell'archivio privato: { id, tipo: riga|nome|foto, t, foto, mod }
  function pulisciPosto(x) {
    if (!x || typeof x !== 'object') return null;
    const tipo = ['riga', 'nome', 'foto'].includes(x.tipo) ? x.tipo : 'riga';
    const t = String(x.t == null ? '' : x.t).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, tipo === 'nome' ? 60 : 200);
    const foto = typeof x.foto === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.foto) && x.foto.length <= 480000 ? x.foto : '';
    if (!t && !foto) return null;
    const o = { tipo, t }; if (foto) o.foto = foto;
    return o;
  }
  return { W, HH, FALO, TENDA, SEDUTO, POSTO, pezzi, muovi, pulisci, unisci, pulisciPosto, dentro };
});
