/* Lingua dell'interfaccia: italiano (originale), inglese, tedesco, spagnolo, portoghese, francese.
   I testi dell'app sono scritti in italiano; qui li traduco nel DOM mentre compaiono (testi, segnaposto, titoli, etichette).
   Flashcard, materiali e risposte dell'IA non si traducono. Dizionari: lingue/chiavi.js (frasi italiane) + lingue/<codice>.js
   (traduzioni nello stesso ordine). Nelle chiavi «#» sta per una parte variabile (numero, nome, data). */
(function () {
  'use strict';
  var LINGUE = { it: 'Italiano', en: 'English', de: 'Deutsch', es: 'Español', pt: 'Português', fr: 'Français' };
  var K = 'memoria-lingua';
  var lang = 'it';
  try { var s = localStorage.getItem(K); if (LINGUE[s]) lang = s; } catch (e) {}
  var esatte = null, perParola = null, iniziali = [], pezzi = null, fatte = new WeakMap();
  var api = {
    lingue: LINGUE,
    lang: lang,
    // cambia lingua e ricarica: ogni testo riparte dall'originale
    set: function (l, noReload) {
      if (!LINGUE[l]) return;
      try { localStorage.setItem(K, l); } catch (e) {}
      if (!noReload && l !== api.lang) location.reload();
    },
    t: function (s) { return tr(String(s)); },
    // menu a tendina con le lingue (per la configurazione iniziale e il profilo)
    select: function (attr) {
      return '<select translate="no" ' + (attr || '') + '>' + Object.keys(LINGUE).map(function (c) {
        return '<option value="' + c + '"' + (c === api.lang ? ' selected' : '') + '>' + LINGUE[c] + '</option>';
      }).join('') + '</select>';
    }
  };
  window.I18N = api;
  try { document.documentElement.lang = lang; } catch (e) {}
  if (lang === 'it') return;

  var base = (function () { var c = document.currentScript; return c && c.src ? c.src.replace(/[^/]*$/, '') : ''; })();
  // dizionari caricati in ordine; la traduzione parte quando ci sono sia loro sia la pagina
  var mancano = 2, pronta = document.readyState !== 'loading';
  ['lingue/chiavi.js', 'lingue/' + lang + '.js'].forEach(function (f) {
    var sc = document.createElement('script');
    sc.src = base + f; sc.async = false;
    sc.onload = sc.onerror = function () { if (--mancano === 0 && pronta) avvia(); };
    (document.head || document.documentElement).appendChild(sc);
  });

  var parole = function (s) { return (s.toLowerCase().match(/[a-zà-ÿ']{2,}/g) || []); };
  var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  function prepara() {
    if (esatte) return true;
    var C = window.I18N_CHIAVI, V = window.I18N_VALORI && window.I18N_VALORI[lang];
    if (!C || !V) return false;
    esatte = new Map(); perParola = new Map(); pezzi = new Map();
    for (var i = 0; i < C.length; i++) {
      var k = C[i], v = V[i];
      if (!v || v === k) continue;
      if (k.indexOf('#') < 0) {
        esatte.set(k, v);
        // pezzi di frase che il codice unisce ad altro testo («Buonasera» + «, ecco il tuo studio»)
        var w0 = k.length >= 12 && / /.test(k.trim()) && parole(k)[0];
        if (w0) { if (!pezzi.has(w0)) pezzi.set(w0, []); pezzi.get(w0).push([k.trim(), v.trim()]); }
        continue;
      }
      var re;
      try { re = new RegExp('^' + k.split('#').map(esc).join('([\\s\\S]*?)') + '$'); } catch (e) { continue; }
      var m = { re: re, v: v, n: k.replace(/#/g, '').length };
      var w = parole(k.replace(/#/g, ' '))[0];
      if (!w) { iniziali.push(m); continue; }
      if (!perParola.has(w)) perParola.set(w, []);
      perParola.get(w).push(m);
    }
    var ord = function (a, b) { return b.n - a.n; };
    perParola.forEach(function (l) { l.sort(ord); }); iniziali.sort(ord);
    pezzi.forEach(function (l) { l.sort(function (a, b) { return b[0].length - a[0].length; }); });
    return true;
  }
  var lettera = /[A-Za-zÀ-ÿ0-9]/;
  // mesi e giorni che l'app scrive in italiano («martedì 16 febbraio», «9 feb»)
  var DATE = {
    en: ['January February March April May June July August September October November December', 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'],
    de: ['Januar Februar März April Mai Juni Juli August September Oktober November Dezember', 'Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag'],
    es: ['enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre', 'lunes martes miércoles jueves viernes sábado domingo'],
    pt: ['janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro', 'segunda-feira terça-feira quarta-feira quinta-feira sexta-feira sábado domingo'],
    fr: ['janvier février mars avril mai juin juillet août septembre octobre novembre décembre', 'lundi mardi mercredi jeudi vendredi samedi dimanche']
  };
  var MESI_IT = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');
  var GIORNI_IT = 'lunedì martedì mercoledì giovedì venerdì sabato domenica'.split(' ');
  var reMese = new RegExp('(^|[^A-Za-zÀ-ÿ])(' + MESI_IT.join('|') + '|' + GIORNI_IT.join('|') + ')(?![A-Za-zÀ-ÿ])', 'gi');
  var reBreve = /(\d{1,2}) (gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)(?![A-Za-zÀ-ÿ])/g;
  function date(t) {
    var D = DATE[lang]; if (!D) return t;
    var mesi = D[0].split(' '), giorni = D[1].split(' ');
    var su = function (w, x) { return w.charAt(0) === w.charAt(0).toUpperCase() ? x.charAt(0).toUpperCase() + x.slice(1) : (lang === 'de' || lang === 'en' ? x : x.toLowerCase()); };
    t = t.replace(reMese, function (m, a, w) {
      var lw = w.toLowerCase(), i = MESI_IT.indexOf(lw);
      return a + su(w, i >= 0 ? mesi[i] : giorni[GIORNI_IT.indexOf(lw)]);
    });
    return t.replace(reBreve, function (m, n, w) {
      var x = mesi[MESI_IT.map(function (y) { return y.slice(0, 3); }).indexOf(w)];
      return n + ' ' + (lang === 'de' || lang === 'en' ? x.slice(0, 3) : x.slice(0, 3).toLowerCase()) + (lang === 'de' ? '.' : '');
    });
  }
  function aPezzi(t) {
    var o = t, cambiato = false, viste = new Set(), cand = [];
    parole(t).forEach(function (w) { if (!viste.has(w) && pezzi.has(w)) { viste.add(w); cand = cand.concat(pezzi.get(w)); } });
    cand.sort(function (a, b) { return b[0].length - a[0].length; });
    for (var i = 0; i < cand.length; i++) {
      var k = cand[i][0], j = o.indexOf(k);
      if (j < 0) continue;
      var pr = o.charAt(j - 1), dp = o.charAt(j + k.length);
      if ((pr && lettera.test(pr) && lettera.test(k.charAt(0))) || (dp && lettera.test(dp) && lettera.test(k.charAt(k.length - 1)))) continue;
      o = o.slice(0, j) + cand[i][1] + o.slice(j + k.length); cambiato = true;
    }
    if (!cambiato) return null;
    // le parole brevi rimaste tra i pezzi («Buonasera», «giorni») si cercano da sole
    return o.replace(/(^|[\s·(])([A-ZÀ-Úa-zà-ú][a-zà-ú']+)(?=[\s,.:·)]|$)/g, function (m, a, w) { var x = esatte.get(w); return x ? a + x : m; });
  }
  function tr(s) {
    if (!prepara()) return s;
    var t = s.trim();
    if (!t || !/[A-Za-zÀ-ÿ]/.test(t)) return s;
    var v = esatte.get(t);
    if (v == null) {
      var viste = new Set(), cand = [];
      parole(t).forEach(function (w) { if (!viste.has(w) && perParola.has(w)) { viste.add(w); cand = cand.concat(perParola.get(w)); } });
      cand = cand.concat(iniziali).sort(function (a, b) { return b.n - a.n; });
      for (var i = 0; i < cand.length; i++) {
        var m = cand[i].re.exec(t);
        if (!m) continue;
        var g = 1;
        // le parti variabili possono essere a loro volta frasi del dizionario («Esame: Fisiologia»)
        v = cand[i].v.replace(/#/g, function () { var x = m[g++]; return x == null ? '' : (esatte.get(x.trim()) || x); });
        break;
      }
    }
    if (v == null && t.length < 800) v = aPezzi(t);
    if (v == null) { var dt = date(t); if (dt === t) return s; v = dt; }
    else v = date(v);
    var a = s.match(/^\s*/)[0], b = s.match(/\s*$/)[0];
    return a + v + b;
  }
  var SALTA = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, PRE: 1, NOSCRIPT: 1 };
  function escluso(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentNode) {
      if (SALTA[e.nodeName] || e.isContentEditable || (e.getAttribute && e.getAttribute('translate') === 'no')) return true;
      if (e.classList && (e.classList.contains('notranslate'))) return true;
    }
    return false;
  }
  function testo(n) {
    var cur = n.nodeValue;
    if (fatte.get(n) === cur) return;
    if (!n.parentNode || escluso(n.parentNode)) return;
    var o = tr(cur);
    if (o !== cur) n.nodeValue = o;
    fatte.set(n, o);
  }
  var ATTR = ['placeholder', 'title', 'aria-label', 'alt'];
  function attributi(el) {
    if (escluso(el)) return;
    for (var i = 0; i < ATTR.length; i++) {
      var a = el.getAttribute(ATTR[i]);
      if (a) { var o = tr(a); if (o !== a) el.setAttribute(ATTR[i], o); }
    }
    if (el.nodeName === 'INPUT' && /^(button|submit|reset)$/i.test(el.type) && el.value) { var w = tr(el.value); if (w !== el.value) el.value = w; }
    if (el.nodeName === 'OPTGROUP' && el.label) { var l = tr(el.label); if (l !== el.label) el.label = l; }
  }
  function giro(root) {
    if (!root) return;
    if (root.nodeType === 3) { testo(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (escluso(root)) return; attributi(root); }
    var w = document.createTreeWalker(root, 5, null), n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) testo(n);
      else if (SALTA[n.nodeName]) { continue; }
      else attributi(n);
    }
  }
  var lavoro = false;
  function avvia() {
    if (!prepara()) return;
    if (document.title) document.title = tr(document.title);
    giro(document.body);
    try { document.dispatchEvent(new Event('memoria-lingua')); } catch (e) {}
    new MutationObserver(function (lista) {
      if (lavoro) return;
      lavoro = true;
      try {
        for (var i = 0; i < lista.length; i++) {
          var m = lista[i];
          if (m.type === 'characterData') testo(m.target);
          else if (m.type === 'attributes') { if (m.target.nodeType === 1) attributi(m.target); }
          else for (var j = 0; j < m.addedNodes.length; j++) giro(m.addedNodes[j]);
        }
      } finally { lavoro = false; }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR.concat(['value']) });
  }
  // avvisi e conferme scritti dall'app
  ['alert', 'confirm', 'prompt'].forEach(function (f) {
    var o = window[f];
    if (typeof o !== 'function') return;
    window[f] = function (msg) { var a = [].slice.call(arguments); if (a.length) a[0] = tr(String(msg)); return o.apply(window, a); };
  });
  if (!pronta) document.addEventListener('DOMContentLoaded', function () { pronta = true; if (mancano === 0) avvia(); });
  else if (mancano === 0) avvia();
})();
