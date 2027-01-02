/* Suoni del gioco (PLAN-7, punto 13). Spenti di partenza (Impostazioni › Aspetto › Suoni del gioco). Fatti nel codice
   (Web Audio), nessun file. Pochi e bassi: un tocco di legno per ogni asse del ponte (due se traballa), un passo quando
   ci si sposta sulla mappa, un verso per ogni specie di Dubbio, una melodia breve per un esame superato.
   Tacciono: con la scheda nascosta, mentre il microfono è acceso (dettatura, orale: evento «memoria-microfono» e
   dettatura attiva), mentre l'app legge ad alta voce, e sempre con il gioco o i suoni spenti. */
(function () {
  'use strict';
  const G = window.GIOCO;
  if (!G) return;
  let ctx = null, mic = false, dett = null, voce = null;
  if (window.claude && window.claude.use) {
    Promise.resolve(window.claude.use('dictation')).then(x => { dett = x; }).catch(() => {});
    Promise.resolve(window.claude.use('tts')).then(x => { voce = x; }).catch(() => {});
  }
  const attivo = o => { try { return !!(o && o.active && o.active()); } catch (e) { return false; } };
  function puo() {
    if (!G.acceso() || !G.stato().suoni) return false;
    if (window.GIOCO_SCENE && window.GIOCO_SCENE.quieto && window.GIOCO_SCENE.quieto()) return false;   // i giorni che vogliono silenzio
    if (document.hidden || mic || attivo(dett) || attivo(voce)) return false;
    try { if (window.speechSynthesis && window.speechSynthesis.speaking) return false; } catch (e) { /* niente */ }
    return true;
  }
  function audio() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    if (!ctx) { try { ctx = new AC(); } catch (e) { return null; } }
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    return ctx;
  }
  // una nota: frequenza, inizio (s), durata (s), forma, volume, frequenza finale (scivolata)
  function nota(f, t0, dur, tipo, vol, f2) {
    const c = audio(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.06, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const SUONI = {
    asse: () => nota(190, 0, 0.09, 'triangle', 0.07, 120),
    traballa: () => { nota(190, 0, 0.08, 'triangle', 0.06, 120); nota(150, 0.11, 0.1, 'triangle', 0.05, 100); },
    passo: () => nota(90, 0, 0.07, 'sine', 0.05, 60),
    nebbiolo: () => nota(330, 0, 0.35, 'sine', 0.04, 260),
    gemello: () => { nota(520, 0, 0.08, 'square', 0.025); nota(560, 0.1, 0.08, 'square', 0.025); },
    sbadato: () => nota(700, 0, 0.12, 'triangle', 0.04, 350),
    girotondo: () => nota(300, 0, 0.3, 'sine', 0.04, 600),
    melodia: () => [523, 587, 659, 784, 880].forEach((f, i) => nota(f, i * 0.16, 0.3, 'sine', 0.05))
  };
  const suona = k => { if (puo() && SUONI[k]) { try { SUONI[k](); } catch (e) { /* niente suono, niente errore */ } return true; } return false; };
  window.addEventListener('memoria-microfono', e => { mic = !!(e.detail && e.detail.on); if (mic && ctx && ctx.suspend) ctx.suspend(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && ctx && ctx.suspend) ctx.suspend(); });
  window.addEventListener('memoria-risposta', e => { const d = e.detail || {}; suona(d.g === 1 || d.ok === false ? 'traballa' : 'asse'); });
  document.addEventListener('click', e => {
    const t = e.target.closest ? e.target : null; if (!t) return;
    const du = t.closest('[data-gidubbio]'); if (du && window.GIOCO_DUBBIARIO) { const d = window.GIOCO_DUBBIARIO.tutti().find(x => x.key === du.dataset.gidubbio); if (d) suona(d.specie); return; }
    if (t.closest('#pfMappa .mp-tappa, #pfMappa [data-mpi]')) suona('passo');
  });
  // un esame superato mentre l'app è aperta: la melodia, una volta
  let superati = null;
  window.addEventListener('piano-update', () => {
    const n = window.MAPPAUI && window.MAPPAUI.dati ? (window.MAPPAUI.dati().superati || []).length : 0;
    if (superati !== null && n > superati) suona('melodia');
    superati = n;
  });
  window.GIOCO_SUONI = { suona, puo, SUONI };
})();
