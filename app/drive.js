/* Il «posto» su Google Drive (docs/STRUTTURA.md, «Sincronizzazione»): solo la cartella nascosta dell'app, mai il resto del Drive.
   DRIVE.crea({ fetch, permesso, base }) → { elenca, leggi, scrivi, elimina }. permesso(rifai) → il permesso breve di Google.
   Non sa che cosa c'è nei file: arrivano già cifrati. Gli errori hanno un «tipo»: rete, accesso, pieno, occupato, risposta, manca.
   Lo usano il server del computer (server/google.js) e l'app sul sito. Modulo puro. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.DRIVE = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const AMBITO = 'https://www.googleapis.com/auth/drive.appdata', BASE = 'https://www.googleapis.com', NOME = /^(k-[0-9a-f]{16}|[0-9a-f]{16}-\d)$/, UNICO = 5e6;
  const errore = (tipo, piu) => Object.assign(new Error(tipo), { tipo }, piu);
  function crea(o) {
    const F = o.fetch, base = o.base || BASE, aspetta = o.aspetta || (ms => new Promise(r => setTimeout(r, ms))), limite = o.limite || 90000; let id = {};
    async function una(url, opz) {
      const p = await o.permesso(), q = Object.assign({}, opz, { headers: Object.assign({ authorization: 'Bearer ' + p }, opz && opz.headers) }), C = typeof AbortController === 'function' ? new AbortController() : null, t = C && setTimeout(() => C.abort(), limite); if (C) q.signal = C.signal;
      try { const r = await F(url, q), b = new Uint8Array(await r.arrayBuffer()); return { s: r.status, b, h: r.headers }; } catch (e) { throw errore('rete'); } finally { clearTimeout(t); }
    }
    const testo = b => { try { return JSON.parse(new TextDecoder().decode(b)); } catch (e) { return null; } };
    // un errore di passaggio si riprova due volte; l'accesso scaduto una
    async function chiedi(url, opz) {
      for (let i = 0, rifatto = false; ; i++) {
        const r = await una(url, opz); if (r.s >= 200 && r.s < 300) return r;
        const e = (testo(r.b) || {}).error || {}, m = ((e.errors && e.errors[0] && e.errors[0].reason) || '') + ' ' + (e.status || '');
        if (r.s === 401) { if (rifatto) throw errore('accesso'); rifatto = true; await o.permesso(true); continue; }
        if (/storageQuota|quotaExceeded|teamDriveFileLimit/i.test(m)) throw errore('pieno');
        if (r.s === 404) throw errore('manca'); if (r.s === 429 || r.s >= 500 || /rateLimit/i.test(m)) { if (i < 2) { await aspetta(700 * (i + 1) * (i + 1)); continue; } throw errore('occupato'); }
        throw errore(r.s === 403 ? 'permesso' : 'risposta');
      }
    }
    const json = async (url, opz) => { const r = testo((await chiedi(url, opz)).b); if (!r || typeof r !== 'object') throw errore('risposta'); return r; };
    async function elenca() {
      const L = []; let pag = ''; for (let n = 0; n < 50; n++) { const r = await json(base + '/drive/v3/files?spaces=appDataFolder&pageSize=200&fields=' + encodeURIComponent('nextPageToken,files(id,name,size,md5Checksum,modifiedTime)') + (pag ? '&pageToken=' + encodeURIComponent(pag) : '')); if (!Array.isArray(r.files)) throw errore('risposta'); L.push(...r.files); pag = r.nextPageToken; if (!pag) break; }
      id = {}; const o2 = {}; for (const f of L.sort((a, b) => (String(a.modifiedTime) < String(b.modifiedTime) ? -1 : 1))) { if (!f || !NOME.test(f.name || '') || !f.id) continue; (id[f.name] = id[f.name] || []).unshift(f.id); o2[f.name] = { nome: f.name, rev: String(f.md5Checksum || '') + '|' + String(f.modifiedTime || ''), peso: +f.size || 0 }; } return Object.values(o2);
    }
    const di = async nome => { if (!NOME.test(nome)) throw errore('risposta'); if (!id[nome]) await elenca(); return id[nome] || []; };
    return {
      elenca,
      async leggi(nome) { const L = await di(nome); if (!L.length) throw errore('manca'); return (await chiedi(base + '/drive/v3/files/' + encodeURIComponent(L[0]) + '?alt=media')).b; },
      async scrivi(nome, byte) {
        const L = await di(nome), c = 'fields=' + encodeURIComponent('id,size,md5Checksum,modifiedTime'), meta = L.length ? {} : { name: nome, parents: ['appDataFolder'] }, dove = base + '/upload/drive/v3/files' + (L.length ? '/' + encodeURIComponent(L[0]) : ''), method = L.length ? 'PATCH' : 'POST'; let r;
        if (byte.length < UNICO) {
          const S = 'memoria' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2), e = s => new TextEncoder().encode(s), a = e(`--${S}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${S}\r\ncontent-type: application/octet-stream\r\n\r\n`), z = e(`\r\n--${S}--`), u = new Uint8Array(a.length + byte.length + z.length); u.set(a); u.set(byte, a.length); u.set(z, a.length + byte.length);
          r = await json(dove + '?uploadType=multipart&' + c, { method, headers: { 'content-type': 'multipart/related; boundary=' + S }, body: u });
        } else {
          const q = await chiedi(dove + '?uploadType=resumable&' + c, { method, headers: { 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': 'application/octet-stream' }, body: JSON.stringify(meta) }), dest = q.h.get('location'); if (!dest || !dest.startsWith(base + '/')) throw errore('risposta');
          r = await json(dest, { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: byte });
        }
        if (!r.id || (r.size !== undefined && +r.size !== byte.length)) throw errore('risposta'); id[nome] = [r.id].concat(L.filter(x => x !== r.id)); return { rev: String(r.md5Checksum || '') + '|' + String(r.modifiedTime || '') };
      },
      async elimina(nome) { for (const x of await di(nome)) try { await chiedi(base + '/drive/v3/files/' + encodeURIComponent(x), { method: 'DELETE' }); } catch (e) { if (e.tipo !== 'manca') throw e; } delete id[nome]; }
    };
  }
  return { AMBITO, NOME, crea, errore };
});
