/* La voce dell'app: legge ad alta voce con le voci già sul dispositivo (localService), mai con quelle che mandano il testo in rete.
   La voce e la velocità si scelgono e restano su questo dispositivo. Se non c'è una voce adatta non parla: il testo basta. */
(() => {
const K = 'memoria.voce', S = () => window.speechSynthesis, lin = () => (window.I18N && window.I18N.lang) || 'it';
const leggi = () => { try { const o = JSON.parse(localStorage.getItem(K)) || {}; return { v: typeof o.v === 'string' ? o.v : '', r: [0.8, 1, 1.2, 1.4].includes(o.r) ? o.r : 1, no: !!o.no }; } catch (e) { return { v: '', r: 1, no: false }; } }, salva = o => { const x = Object.assign(leggi(), o); try { localStorage.setItem(K, JSON.stringify(x)); } catch (e) { /* vale per adesso */ } return x; };
const voci = () => { try { return S() ? S().getVoices().filter(v => v && v.localService === true && v.lang) : []; } catch (e) { return []; } }, lang = v => v.lang.toLowerCase().replace('_', '-');
const scegli = l => { const L = voci(), q = leggi().v, mia = L.find(v => v.voiceURI === q); return mia || L.find(v => lang(v).startsWith(l || lin()) && v.default) || L.find(v => lang(v).startsWith(l || lin())) || null; };
let giro = 0, sta = false;
function ferma() { giro++; sta = false; try { if (S()) S().cancel(); } catch (e) { /* niente voce */ } }
// true se ha letto fino in fondo, false se non c'è una voce o è stata fermata
function parla(t, l) { ferma(); const v = scegli(l), U = window.SpeechSynthesisUtterance, q = ++giro; if (!v || !U || leggi().no || !String(t || '').trim()) return Promise.resolve(false); return new Promise(ok => { const u = new U(window.MATEFUORI ? window.MATEFUORI.daLeggere(String(t), lang(v).slice(0, 2)) : String(t)); u.voice = v; u.lang = v.lang; u.rate = leggi().r; const fine = x => { if (q === giro) sta = false; ok(x && q === giro); }; u.onend = () => fine(true); u.onerror = () => fine(false); sta = true; try { S().speak(u); } catch (e) { fine(false); } }); }
window.addEventListener('pagehide', ferma);
window.VOCEAPP = { voci, scegli, parla, ferma, leggi, salva, parlo: () => sta };
})();
