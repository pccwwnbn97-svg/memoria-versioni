/* Il microfono, un componente solo: lo usano «Sono a lezione» (web/aulaui.js) e l'orale a voce (web/oraleui.js).
   - apri() chiede il permesso e prepara il registratore: voce, mono, 32 kbps. Se non parte lancia un errore con «detto», la frase da mostrare.
   - livello() dice quanto è forte la voce, circa otto volte al secondo; spegni() ferma tutto e lascia libero il microfono. */
(() => {
const TIPI = ['audio/webm;codecs=opus', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/ogg;codecs=opus'], KBPS = 32;
const NO = 'Qui non si può registrare.', FRASI = { NotFoundError: 'Non trovo nessun microfono. Puoi scrivere lo stesso e riprovare dopo.', NotAllowedError: 'Il microfono è bloccato. Dai il permesso a Memoria nelle impostazioni del dispositivo, poi riprova. Intanto puoi scrivere.' };
const detto = t => Object.assign(new Error(t), { detto: t }), c = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof window.MediaRecorder !== 'undefined');
const libera = f => f && f.getTracks().forEach(t => { t.onended = null; t.stop(); });
async function apri() {
  if (!c()) throw detto(NO); let f; try { f = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); } catch (e) { throw detto(FRASI[e && e.name] || 'Il microfono non parte: forse lo usa un\'altra app. Intanto puoi scrivere.'); }
  const mt = TIPI.find(t => { try { return window.MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }); let rec; try { rec = new window.MediaRecorder(f, Object.assign({ audioBitsPerSecond: KBPS * 1000 }, mt ? { mimeType: mt } : {})); } catch (e) { try { rec = new window.MediaRecorder(f); } catch (x) { libera(f); throw detto(NO); } }
  return { rec, flusso: f, mime: (rec.mimeType || mt || 'audio/webm').split(';')[0] };
}
// dice(0…1) finché vivo() è vero; restituisce come chiudere
function livello(f, dice, vivo) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; try { const ac = new AC(), an = ac.createAnalyser(), v = new Uint8Array(an.fftSize = 512); let fuori = false; ac.createMediaStreamSource(f).connect(an); const g = () => { if (fuori || !vivo()) return; an.getByteTimeDomainData(v); let m = 0; for (const x of v) m = Math.max(m, Math.abs(x - 128)); dice(Math.min(1, m / 70)); setTimeout(g, 120); }; g(); return () => { fuori = true; try { ac.close(); } catch (e) { /* già chiuso */ } }; } catch (e) { return null; } }
const spegni = (r, f) => new Promise(ok => { if (!r || r.state === 'inactive') { libera(f); return ok(); } const via = () => { clearTimeout(k); libera(f); ok(); }, k = setTimeout(via, 3000); r.onstop = via; try { r.stop(); } catch (e) { via(); } });
window.REGISTRA = { c, apri, livello, spegni, libera };
})();
