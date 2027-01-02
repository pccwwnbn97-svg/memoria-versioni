/* La finestra per scegliere una cartella del computer, una sola in tutta l'app (configurazione, Dati dell'esame, moduli).
   SCEGLICARTELLA(da) → il percorso scelto («~/Documenti/…») oppure null. Il server mostra solo i nomi delle cartelle dentro
   quella personale (setup/browse). SCEGLICARTELLA.relativa e .assoluta: percorso rispetto alla cartella principale. */
(() => {
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
let aperta = null;
const dentro = {};   // percorso scelto → percorso dentro la cartella principale, come lo dice il server
// con { file: 1 } si può scegliere anche un file: torna { abs, file }
function apri(da, o) {
  const conFile = !!(o && o.file);
  if (aperta) aperta.chiudi(null);
  return new Promise(ok => {
    const prima = document.activeElement, w = document.createElement('div');
    let p = { path: '', dirs: [], parent: null };
    w.className = 'nsob-pick'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', T('Scegli una cartella'));
    const chiudi = v => { document.removeEventListener('keydown', tasto, true); w.remove(); aperta = null; if (prima && prima.isConnected) prima.focus({ preventScroll: true }); ok(v); };
    const disegna = errore => {
      w.innerHTML = `<div class="nsob-card sm"><header><b>Scegli una cartella</b><span class="sp"></span><button type="button" class="nsob-x" data-pk="cancel" aria-label="Chiudi">✕</button></header>
        <div class="nsob-body"><p class="nsob-cwd"><code translate="no">${H(p.path || '…')}</code>${p.files != null ? ` <span class="small mut">${p.files} file qui</span>` : ''}</p>${errore ? `<p class="small nsob-msg bad" role="alert">${H(errore)}</p>` : ''}
        <ul class="nsob-dirs">${p.parent != null ? '<li><button type="button" data-pk="up">↰ Cartella superiore</button></li>' : ''}${(p.dirs || []).map((d, i) => `<li><button type="button" data-pk="in" data-i="${i}" translate="no">📁 ${H(d)}</button></li>`).join('') || (conFile && (p.nomi || []).length ? '' : '<li class="mut small">Nessuna sottocartella.</li>')}${conFile ? (p.nomi || []).map((n, i) => `<li><button type="button" data-pk="file" data-i="${i}" translate="no">📄 ${H(n)}</button></li>`).join('') : ''}</ul></div>
        <footer><span class="sp"></span><button type="button" class="btn" data-pk="cancel">Annulla</button><button type="button" class="btn pri" data-pk="ok"${p.path ? '' : ' disabled'}>Usa questa cartella</button></footer></div>`;
      const f = w.querySelector('.nsob-dirs button') || w.querySelector('[data-pk=ok]'); if (f) f.focus({ preventScroll: true });
    };
    const vai = async path => { try { p = await window.NS.api('setup/browse', Object.assign({ path }, conFile ? { file: 1 } : {})); if (aperta) disegna(); } catch (e) { if (aperta) disegna(e.message || 'Cartella non leggibile'); } };
    const tasto = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudi(null); return; }
      if (e.key !== 'Tab') return;
      const L = [...w.querySelectorAll('button:not([disabled])')], i = L.indexOf(document.activeElement);
      if (e.shiftKey ? i <= 0 : i === L.length - 1) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); }
    };
    w.addEventListener('click', e => {
      e.stopPropagation();
      const b = e.target.closest('[data-pk]'); if (!b) return;
      if (b.dataset.pk === 'cancel') chiudi(null);
      else if (b.dataset.pk === 'up') vai(p.parent);
      else if (b.dataset.pk === 'in') vai(p.path.replace(/\/+$/, '') + '/' + p.dirs[+b.dataset.i]);
      else if (b.dataset.pk === 'file') chiudi({ abs: p.abs.replace(/[\\/]+$/, '') + '/' + p.nomi[+b.dataset.i], file: 1 });
      else { if (p.dentro) dentro[p.path] = p.dentro; chiudi(conFile ? { abs: p.abs } : p.path); }
    });
    document.addEventListener('keydown', tasto, true);
    aperta = { chiudi };
    (document.querySelector('.nsob') || document.body).appendChild(w); disegna(); vai(da || '~');
  });
}
const pul = r => String(r || '').replace(/\/+$/, '');
// dentro la cartella principale si salva solo la parte dopo; fuori, il percorso intero
apri.relativa = (abs, radice) => { if (radice && dentro[abs]) return dentro[abs]; const r = pul(radice); return r && (abs === r || abs.startsWith(r + '/')) ? abs.slice(r.length + 1) : abs; };
apri.assoluta = (rel, radice) => { const r = pul(radice); if (!rel) return r || '~'; if (/^[/~]/.test(rel)) return rel; return r ? r + '/' + rel : '~/' + rel; };
window.SCEGLICARTELLA = apri;
})();
