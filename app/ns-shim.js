/* Memoria: ponte locale.
   L'app è nata come artifact di claude.ai e chiede le sue funzioni con window.claude.use(nome).
   Fuori da claude.ai questo file fornisce le stesse funzioni usando il server locale (npm start):
   sample (IA: Claude, Gemini o ChatGPT/Codex), mcp (PubMed, bioRxiv, ChEMBL, ClinicalTrials),
   db (salvataggi in private/db), desktop (file e cartelle consentite), tts, dictation, downloads. */
(() => {
'use strict';
if (window.claude && window.claude.use) return; // dentro claude.ai: usa le funzioni originali

const TOKEN = window.NS_TOKEN || '';
const INFO = window.NS_INFO || { limits: {} };
const LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
const E = (code, message, extra) => Object.assign({ code, message: message || code }, extra || {});

async function api(name, body, signal) {
  let r;
  try {
    r = await fetch('/api/' + name, { method: 'POST', headers: { 'content-type': 'application/json', 'x-ns-token': TOKEN }, body: JSON.stringify(body || {}), signal });
  } catch (e) {
    if (signal && signal.aborted) throw E('cancelled', 'Interrotto');
    throw E('server_unavailable', 'Memoria non risponde: chiudi e riapri l\'app.');
  }
  if (r.status === 401) throw E('session_expired', 'Sessione scaduta: ricarica la pagina.');
  const j = await r.json().catch(() => ({ ok: false, error: E('bad_response') }));
  if (!j.ok) throw Object.assign(E('error'), j.error || {});
  return j.result;
}

async function* ndjson(name, body, signal) {
  let r;
  try { r = await fetch('/api/' + name, { method: 'POST', headers: { 'content-type': 'application/json', 'x-ns-token': TOKEN }, body: JSON.stringify(body), signal }); }
  catch (e) { if (signal && signal.aborted) throw E('cancelled', 'Interrotto'); throw E('server_unavailable', 'Memoria non risponde: chiudi e riapri l\'app.'); }
  if (r.status === 401) throw E('session_expired', 'Sessione scaduta: ricarica la pagina.');
  const ct = r.headers.get('content-type') || '';
  if (!ct.includes('ndjson')) { const j = await r.json().catch(() => ({})); throw Object.assign(E('error'), j.error || {}); }
  const rd = r.body.getReader(), dec = new TextDecoder();
  let buf = '';
  try {
    for (;;) {
      const { value, done } = await rd.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); if (l.trim()) yield JSON.parse(l); }
    }
  } catch (e) { if (signal && signal.aborted) throw E('cancelled', 'Interrotto'); throw e; }
  if (buf.trim()) yield JSON.parse(buf);
}

// ---------- piccola cache con scadenza (per le opzioni cache:{staleTime,gcTime} dell'app)
const cacheKey = (k, x) => 'ns-cache:' + k + ':' + JSON.stringify(x);
function cacheGet(key) {
  if (!LS) return null;
  try { const v = JSON.parse(LS.getItem(key) || 'null'); if (!v) return null; if (Date.now() - v.at > v.gc) { LS.removeItem(key); return null; } return v; } catch (e) { return null; }
}
function cachePut(key, val, gc) {
  if (!LS) return;
  const s = JSON.stringify({ at: Date.now(), gc, val });
  if (s.length > 1.5e6) return;
  try { LS.setItem(key, s); } catch (e) { // spazio finito: svuota la cache vecchia
    try { Object.keys(LS).filter(k => k.startsWith('ns-cache:')).forEach(k => LS.removeItem(k)); LS.setItem(key, s); } catch (e2) { /* niente cache */ }
  }
}

// ---------- IA
const blobB64 = b => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => ko(r.error); r.readAsDataURL(b); });

async function runLlm(req, opt) {
  const signal = opt && opt.signal;
  const stream = !!(opt && opt.onText);
  let result = null;
  for await (const ev of ndjson('llm', { req, stream }, signal)) {
    if (ev.t === 'text' && opt.onText) opt.onText({ text: ev.text });
    else if (ev.t === 'done') result = ev.result;
    else if (ev.t === 'error') { const x = Object.assign(E('error'), ev.error); if (x.code === 'not_granted') x.code = 'auth_failed'; throw x; }
  }
  if (!result) throw E('cancelled', 'Interrotto');
  return result;
}

async function sample(turns, opt) {
  opt = opt || {};
  const msgs = (Array.isArray(turns) ? turns : [{ role: 'user', content: String(turns) }]).map(t => ({ role: t.role === 'assistant' ? 'assistant' : 'user', content: t.content }));
  if (opt.images && opt.images.length && INFO.limits.images) {
    const last = msgs[msgs.length - 1];
    const parts = typeof last.content === 'string' ? [{ type: 'text', text: last.content }] : last.content.slice();
    for (const b of opt.images) parts.unshift({ type: 'image', mime: b.type || 'image/png', data: await blobB64(b) });
    last.content = parts;
  }
  const tools = INFO.limits.tools ? (opt.tools || []) : [];
  // i testi privati non partono mai, da nessuna strada (web/guardia.js)
  const GU = window.GUARDIA; if (GU && GU.privato([opt.system || '', GU.testoDi(msgs)].join('\n'))) throw E('privato', GU.PERCHE);
  const req = { system: opt.system, messages: msgs, tools: tools.map(t => ({ name: t.name, description: t.description, inputSchema: t.inputSchema })), webSearch: !!(opt.webSearch && INFO.limits.webSearch), maxTokens: opt.maxTokens };
  let text = '', sources = [];
  for (let round = 0; round < 6; round++) {
    const r = await runLlm(req, opt);
    sources = sources.concat(r.sources || []);
    if (!r.toolCalls || !r.toolCalls.length) return { text: (text ? text + '\n\n' : '') + (r.text || ''), sources, truncated: !!r.truncated };
    if (r.text) text += r.text;
    req.messages.push({ role: 'assistant', content: [].concat(r.text ? [{ type: 'text', text: r.text }] : [], r.toolCalls.map(c => ({ type: 'tool_call', id: c.id, name: c.name, input: c.input }))), raw: r.raw, provider: r.provider });
    const results = [];
    for (const c of r.toolCalls) {
      const t = tools.find(x => x.name === c.name);
      let out;
      try { out = t ? await t.execute(c.input || {}) : 'Strumento sconosciuto: ' + c.name; }
      catch (e) { out = 'Errore: ' + (e && e.message || e); }
      results.push({ type: 'tool_result', id: c.id, name: c.name, content: typeof out === 'string' ? out : JSON.stringify(out) });
    }
    req.messages.push({ role: 'user', content: results });
  }
  return { text, sources, truncated: true };
}

function parseJsonLoose(t) {
  const s = String(t || '').trim();
  const tries = [s];
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(s); if (fence) tries.push(fence[1]);
  const a = s.search(/[\[{]/); const b = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']'));
  if (a >= 0 && b > a) tries.push(s.slice(a, b + 1));
  // una formula scritta con una barra sola, «\(x\)» o «\alpha», rende il JSON non valido: si raddoppia la barra e si riprova
  const fm = v => (window.MATEFUORI ? window.MATEFUORI.daIA(v) : v);
  for (const x of tries) { try { return fm(JSON.parse(x)); } catch (e) { /* prova il prossimo */ } }
  for (const x of tries) { try { return fm(JSON.parse(x.replace(/\\(["\\\/bfnrtu])|\\/g, (m, c) => (c ? m : '\\\\')))); } catch (e) { /* prova il prossimo */ } }
  throw E('invalid_json', 'La risposta non era JSON valido.');
}

sample.json = async (prompt, opt) => {
  opt = opt || {};
  const c = opt.cache, gc = c && typeof c === 'object' ? (c.gcTime || c.staleTime || 36e5) : 0;
  const key = gc ? cacheKey('json', [INFO.provider, prompt]) : '';
  if (key) { const hit = cacheGet(key); if (hit) return hit.val; }
  const sys = 'Rispondi esclusivamente con JSON valido, senza testo prima o dopo e senza blocchi di codice.';
  let r = await sample([{ role: 'user', content: String(prompt) }], { signal: opt.signal, system: sys });
  let v;
  try { v = parseJsonLoose(r.text); }
  catch (e) { r = await sample([{ role: 'user', content: String(prompt) + '\n\nIMPORTANTE: rispondi solo con il JSON richiesto.' }], { signal: opt.signal, system: sys }); v = parseJsonLoose(r.text); }
  if (key) cachePut(key, v, gc);
  return v;
};
sample.limits = async () => Object.assign({}, INFO.limits);
sample.provider = () => ({ provider: INFO.provider, label: INFO.label, model: INFO.model });

// ---------- banche dati (stessa interfaccia dei connettori MCP)
const mcp = {
  async callTool(server, tool, input, opt) {
    const c = opt && opt.cache, gc = c && typeof c === 'object' ? (c.gcTime || c.staleTime || 36e5) : 0, stale = c && typeof c === 'object' ? (c.staleTime || gc) : 0;
    const key = gc ? cacheKey('mcp', [server, tool, input]) : '';
    if (key) { const hit = cacheGet(key); if (hit && Date.now() - hit.at < stale) return { payload: hit.val, cache: { storedAt: hit.at } }; }
    let r;
    try { r = await api('mcp', { server, tool, input }, opt && opt.signal); }
    catch (e) { if (key) { const hit = cacheGet(key); if (hit) return { payload: hit.val, cache: { storedAt: hit.at } }; } throw Object.assign(e, { server }); }
    if (key) cachePut(key, r.payload, gc);
    return { payload: r.payload, cache: key ? { storedAt: Date.now() } : undefined };
  },
  watchTool(server, tool, input, cb, opt) {
    let off = false;
    const c = opt && opt.cache, gc = c && typeof c === 'object' ? (c.gcTime || 36e5) : 0;
    const key = gc ? cacheKey('mcp', [server, tool, input]) : '';
    const hit = key ? cacheGet(key) : null;
    if (hit) setTimeout(() => { if (!off) cb({ type: 'result', result: { payload: hit.val, cache: { storedAt: hit.at } } }); }, 0);
    const stale = c && typeof c === 'object' ? (c.staleTime || gc) : 0;
    if (!hit || Date.now() - hit.at >= stale) {
      api('mcp', { server, tool, input }).then(r => { if (key) cachePut(key, r.payload, gc); if (!off) cb({ type: 'result', result: { payload: r.payload, cache: { storedAt: Date.now() } } }); },
        e => { if (!off) cb({ type: 'error', error: Object.assign(e, { server }) }); });
    }
    return () => { off = true; };
  }
};

// ---------- salvataggi (come db.doc di claude.ai, su file JSON in private/db)
const bc = 'BroadcastChannel' in window ? new BroadcastChannel('memoria-db') : null;
const subs = new Map();
const snap = (exists, data, pending) => ({ exists, data: () => (data == null ? undefined : JSON.parse(JSON.stringify(data))), metadata: { hasPendingWrites: !!pending, fromCache: false } });
async function pull(path) {
  const r = await api('db/get', { path });
  for (const s of subs.get(path) || []) try { s.cb(snap(r.exists, r.data, false)); } catch (e) { console.warn(e); }
}
if (bc) bc.onmessage = ev => { if (ev.data && subs.has(ev.data)) pull(ev.data).catch(() => {}); };
const db = {
  doc(path) {
    path = String(path);
    return {
      onSnapshot(cb, onErr) {
        const s = { cb, onErr };
        if (!subs.has(path)) subs.set(path, new Set());
        subs.get(path).add(s);
        api('db/get', { path }).then(r => cb(snap(r.exists, r.data, false)), e => onErr && onErr(e));
        return () => subs.get(path).delete(s);
      },
      async get() { const r = await api('db/get', { path }); return snap(r.exists, r.data, false); },
      async set(data) {
        await api('db/set', { path, data });
        for (const s of subs.get(path) || []) try { s.cb(snap(true, data, true)); } catch (e) { /* ok */ }
        if (bc) bc.postMessage(path);
      }
    };
  }
};

// ---------- computer (file nelle cartelle consentite, notifiche, programmi se attivati)
const permKey = 'ns-perm-full-access';
const notifState = () => !('Notification' in window) ? 'denied' : Notification.permission === 'default' ? 'prompt' : Notification.permission;
const listeners = () => { const m = {}; return { on(ev, f) { (m[ev] = m[ev] || []).push(f); return this; }, emit(ev, ...a) { for (const f of m[ev] || []) try { f(...a); } catch (e) { console.warn(e); } } }; };
const u8b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const b64u8 = b => { const s = atob(b); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const fsErr = e => { const x = new Error(e.message || e.code); x.code = e.code; if (/ENOENT|no such file/i.test(e.message || '')) x.message = 'ENOENT: ' + x.message; return x; };
const wrapFs = fn => async (...a) => { try { return await fn(...a); } catch (e) { throw fsErr(e); } };

const desktop = {
  fs: {
    readdir: wrapFs(p => api('fs/readdir', { path: p })),
    stat: wrapFs(p => api('fs/stat', { path: p })),
    exists: wrapFs(p => api('fs/exists', { path: p })),
    readFile: wrapFs(async (p, enc) => { const r = await api('fs/readFile', { path: p, encoding: typeof enc === 'string' ? enc : enc && enc.encoding }); return r.text != null ? r.text : b64u8(r.b64); }),
    writeFile: wrapFs((p, data) => api('fs/writeFile', typeof data === 'string' ? { path: p, text: data } : { path: p, b64: u8b64(data instanceof Uint8Array ? data : new Uint8Array(data)) })),
    mkdir: wrapFs(p => api('fs/mkdir', { path: p }))
  },
  shell: {
    openPath: p => api('shell/open', { path: p }),
    showItemInFolder: p => api('shell/open', { path: p, reveal: true })
  },
  os: {
    homedir: async () => (await api('os')).homedir,
    tmpdir: async () => (await api('os')).tmpdir
  },
  permissions: {
    async state(name) {
      if (name === 'notifications') return notifState();
      if (name === 'full-access') return LS && LS.getItem(permKey) === 'granted' ? 'granted' : 'prompt';
      return 'denied';
    },
    async request(names) {
      const out = {};
      for (const n of [].concat(names)) {
        if (n === 'notifications') out[n] = 'Notification' in window ? (await Notification.requestPermission()) : 'denied';
        else if (n === 'full-access') {
          const ok = window.confirm('Memoria potrà leggere i file nelle cartelle del tuo profilo e scrivere solo nelle cartelle «APPUNTI SESSIONI».' + (INFO.allowExec ? '\nPotrà anche avviare le analisi della sezione Bioinformatica (attivato nelle Impostazioni).' : '') + '\n\nConsenti?');
          out[n] = ok ? 'granted' : 'denied';
          if (LS) LS.setItem(permKey, out[n]);
        } else out[n] = 'denied';
        if (out[n] === 'default') out[n] = 'prompt';
      }
      return out;
    },
    async manage() { window.alert('Notifiche: si attivano dalle impostazioni del browser.\nCartelle: si cambiano in Impostazioni (menu a sinistra).'); }
  },
  notification: {
    async show(o) {
      if (notifState() !== 'granted') return;
      if (document.documentElement.classList.contains('in-prova') || document.documentElement.classList.contains('in-aula')) return;   // simulazione d'esame in corso: niente notifiche
      const n = new Notification((o && o.title) || 'Memoria', { body: window.MATEFUORI ? window.MATEFUORI.inRiga((o && o.body) || '') : (o && o.body) || '' });
      n.onclick = () => { window.focus(); n.close(); if (o && typeof o.onClick === 'function') o.onClick(); };
    }
  },
  app: { dock: {
    async setBadge(v) { const base = document.title.replace(/^\(\d+\)\s*/, ''); document.title = v ? '(' + v + ') ' + base : base; },
    async setIcon(img) { // icona della scheda del browser al posto di quella del Dock
      let href = '';
      if (typeof img === 'string') href = img;
      else if (img && img.toDataURL) href = img.toDataURL('image/png');
      else if (img instanceof Blob) href = URL.createObjectURL(img);
      if (!href) return;
      let l = document.querySelector('link[rel="icon"]');
      if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l); }
      l.href = href;
    }
  } },
  install: { async state() { return 'installed'; }, async request() { return 'installed'; }, async open() { return true; } }
};
if (INFO.allowExec) {
  desktop.childProcess = {
    exec: (command, opt) => api('exec', { command, cwd: opt && opt.cwd, timeout: opt && opt.timeout }),
    spawn(cmd, args, opt) {
      const ctl = new AbortController();
      const child = listeners(); child.stdout = listeners(); child.stderr = listeners();
      child.kill = () => ctl.abort();
      (async () => {
        try {
          for await (const ev of ndjson('spawn', { cmd, args, cwd: opt && opt.cwd }, ctl.signal)) {
            if (ev.t === 'out') child.stdout.emit('data', ev.d);
            else if (ev.t === 'err') child.stderr.emit('data', ev.d);
            else if (ev.t === 'error') child.emit('error', new Error(ev.message));
            else if (ev.t === 'exit') child.emit('exit', ev.code, ev.sig);
          }
        } catch (e) { if (e.code === 'cancelled') child.emit('exit', null, 'SIGTERM'); else child.emit('error', e); }
      })();
      return child;
    }
  };
}

else {
  const off = 'Avviare le analisi è disattivato: attivalo in Impostazioni › IA.';
  desktop.childProcess = {
    exec: async () => { throw Object.assign(new Error(off), { code: 'exec_disabled' }); },
    spawn() { const c = listeners(); c.stdout = listeners(); c.stderr = listeners(); c.kill = () => {}; setTimeout(() => c.emit('error', new Error(off)), 0); return c; }
  };
}

// ---------- voce
function makeTts() {
  if (!('speechSynthesis' in window)) return null;
  const subs2 = new Set();
  const emit = state => subs2.forEach(f => { try { f({ state }); } catch (e) { /* ok */ } });
  return {
    speak(text, o) {
      return new Promise(res => {
        speechSynthesis.cancel();
        // le carte arrivano come elenco di { text }: una frase dopo l'altra; le formule si leggono in parole
        const L = (Array.isArray(text) ? text.map(x => (x && x.text != null ? x.text : x)) : [text]).map(t => (window.MATEFUORI ? window.MATEFUORI.daLeggere(String(t), ((o && o.language) || 'it').slice(0, 2)) : String(t)));
        const lang = (o && o.language) || 'it';
        L.forEach((t, i) => {
        const u = new SpeechSynthesisUtterance(t);
        u.lang = lang.length === 2 ? lang + '-' + lang.toUpperCase() : lang;
        const v = speechSynthesis.getVoices().find(x => x.lang && x.lang.toLowerCase().startsWith(lang.slice(0, 2)));
        if (v) u.voice = v;
        u.onstart = () => emit('speaking');
        u.onend = () => { if (i === L.length - 1) { emit('idle'); res(); } }; u.onerror = () => { emit('idle'); res(); };
        speechSynthesis.speak(u);
        });
      });
    },
    async stop() { speechSynthesis.cancel(); emit('idle'); },
    active: () => speechSynthesis.speaking,
    onState(f) { subs2.add(f); return () => subs2.delete(f); }
  };
}
function makeDictation() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  let rec = null;
  const S = { state: new Set(), partial: new Set(), final: new Set() };
  const emit = (k, v) => S[k].forEach(f => { try { f(v); } catch (e) { /* ok */ } });
  return {
    start(o) {
      return new Promise((ok, ko) => {
        if (rec) { ok(); return; }
        rec = new SR();
        const lang = (o && o.language) || 'it';
        rec.lang = lang.length === 2 ? lang + '-' + lang.toUpperCase() : lang;
        rec.continuous = true; rec.interimResults = true;
        rec.onstart = () => { emit('state', { state: 'listening' }); ok(); };
        rec.onresult = ev => {
          let part = '';
          for (let i = ev.resultIndex; i < ev.results.length; i++) {
            const r = ev.results[i];
            if (r.isFinal) emit('final', { text: ' ' + r[0].transcript.trim() }); else part += r[0].transcript;
          }
          emit('partial', { text: part });
        };
        rec.onerror = e => { const code = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'not_granted' : e.error; emit('state', { state: 'idle', reason: code }); rec = null; ko(E(code)); };
        rec.onend = () => { emit('state', { state: 'idle' }); rec = null; };
        try { rec.start(); } catch (e) { rec = null; ko(E('unavailable', e.message)); }
      });
    },
    stop() { if (rec) rec.stop(); },
    active: () => !!rec,
    onState(f) { S.state.add(f); return () => S.state.delete(f); },
    onPartial(f) { S.partial.add(f); return () => S.partial.delete(f); },
    onFinal(f) { S.final.add(f); return () => S.final.delete(f); }
  };
}

const downloads = {
  async save(o) {
    const data = o.data instanceof Blob ? o.data : new Blob([o.data], { type: o.mimeType || 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(data); a.download = o.filename || 'file';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return { saved: true };
  }
};

const tts = makeTts(), dictation = makeDictation();
// «nessuna IA»: l'app riceve sample = null e mostra le sue funzioni senza IA, con l'invito a collegarla
const CAPS = { sample: INFO.provider === 'nessuna' ? null : sample, mcp, db, desktop, tts, dictation, downloads };
window.claude = {
  local: true,
  use: name => Promise.resolve(Object.prototype.hasOwnProperty.call(CAPS, name) ? CAPS[name] : null)
};
window.NS = { api, info: INFO, parseJsonLoose };
})();
