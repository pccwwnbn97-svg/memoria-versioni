/* App del telefono allineata a quella del computer: stesso numero di versione (web/versione.js, scritto da
   mobile/copia-web.js) e, quando esce una versione nuova, un avviso con «Aggiorna» che scarica il file per Android.
   Android non permette di installare da soli fuori dal Play Store: il file si apre e si conferma. Grazie alla firma
   fissa si installa sopra quella vecchia e i dati restano. Sul computer (c'è NS.api) non fa niente.
   Controlla al massimo una volta ogni 12 ore. */
(function () {
  const app = window.MEMORIA_APP;
  const piuNuova = (a, b) => { const x = String(a).replace(/^v/, '').split('.').map(Number), y = String(b).replace(/^v/, '').split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
  const LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const K = 'memoria.aggiornaTelefono';
  function mostra(ver, url) {
    if (document.getElementById('aggTel')) return;
    const d = document.createElement('div');
    d.id = 'aggTel'; d.setAttribute('role', 'status');
    d.innerHTML = '<span></span> <a class="btn pri" rel="noopener"></a> <button class="btn" type="button"></button>';
    d.querySelector('span').textContent = 'È uscita la versione ' + ver + ' di Memoria, la stessa del computer.';
    const a = d.querySelector('a'); a.href = url; a.textContent = 'Aggiorna';
    const b = d.querySelector('button'); b.textContent = 'Più tardi';
    b.onclick = () => { d.remove(); if (LS) LS.setItem(K, JSON.stringify({ at: Date.now(), ver: '' })); };
    document.body.prepend(d);
  }
  async function controlla(forza) {
    if (!app || !app.versione || !app.owner || (window.NS && window.NS.api)) return null;
    const v = document.getElementById('telVer'); if (v) v.textContent = 'Versione dell\'app: ' + app.versione;
    let c = null; try { c = JSON.parse(LS && LS.getItem(K) || 'null'); } catch (e) { /* niente */ }
    if (!forza && c && Date.now() - c.at < 12 * 3600e3) { if (c.ver && c.url && piuNuova(c.ver, app.versione)) mostra(c.ver, c.url); return c; }
    try {
      const r = await fetch('https://api.github.com/repos/' + encodeURIComponent(app.owner) + '/' + encodeURIComponent(app.repo || 'memoria-versioni') + '/releases/latest', { headers: { accept: 'application/vnd.github+json' } });
      if (!r.ok) return null;
      const j = await r.json(), ver = String(j.tag_name || '').replace(/^v/, '');
      const apk = (j.assets || []).find(x => /\.apk$/i.test(x.name || ''));
      const res = { at: Date.now(), ver, url: apk ? apk.browser_download_url : '' };
      if (LS) LS.setItem(K, JSON.stringify(res));
      if (res.url && /^https:\/\//.test(res.url) && piuNuova(ver, app.versione)) mostra(ver, res.url);
      return res;
    } catch (e) { return null; }   // senza internet: si riprova al prossimo avvio
  }
  window.AGGIORNA_TEL = { controlla, piuNuova };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => controlla(false)); else controlla(false);
})();
