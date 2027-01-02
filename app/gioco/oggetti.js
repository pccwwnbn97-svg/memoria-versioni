/* Gli oggetti nello zaino (PLAN-7, punto 10; docs/GIOCO.md, 6). Ognuno ha un disegno e una o due righe.
   Le righe descrivono, non spiegano (i simboli non si spiegano mai). Quelli non trovati non si vedono. */
(function () {
  'use strict';
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  // disegni piccoli (viewBox -12 -12 24 24), originali
  const D = {
    sasso: '<path d="M-9 4 Q-10 -4 -2 -6 Q8 -7 9 1 Q9 7 0 7 Q-8 7 -9 4 Z" class="go-sasso"/>',
    scarponi: L => `<path d="M-9 -6 h6 v8 h7 q3 0 3 4 h-16 Z" class="go-scarponi${L >= 50 ? ' consumati' : ''}"/><path d="M-6 -3 h3 M-6 0 h3" class="go-cinghia"/>${L >= 10 ? '<path d="M-4 4 l2 -1 M1 5 l2 -1" class="go-graffio"/>' : ''}${L >= 50 ? '<rect x="-8" y="-1" width="3" height="3" class="go-toppa"/>' : ''}`,
    sciarpa: L => `<path d="M-10 -4 Q0 2 10 -4 L10 0 Q0 6 -10 0 Z" class="go-sciarpa"/>${Array.from({ length: Math.min(8, L) }, (_, i) => `<path d="M${-8 + i * 2.3} ${-2 + Math.abs(i - 3.5) * 0.4} v3" class="go-riga r${i % 4}"/>`).join('')}<path d="M5 0 l2 9 h3 l-2 -9" class="go-sciarpa"/>`,
    zaino: '<rect x="-8" y="-8" width="16" height="17" rx="4" class="go-zaino"/><rect x="-5" y="1" width="10" height="6" rx="2" class="go-tasca"/><path d="M-3 -8 q3 -4 6 0" class="go-cinghia"/>',
    borraccia: L => '<rect x="-5" y="-6" width="10" height="15" rx="4" class="go-borraccia"/><rect x="-2" y="-10" width="4" height="4" class="go-cinghia"/>' + (L ? '<path d="M-3.4 -1 q1.7 -1.4 3.4 0 t3.4 0 V5.4 Q3.4 7.4 1.4 7.4 H-1.4 Q-3.4 7.4 -3.4 5.4 Z" class="go-acqua"/><path d="M8 -7 q2.4 3.2 0 4.6 q-2.4 -1.4 0 -4.6 Z" class="go-acqua"/>' : ''),
    sabbia: '<path d="M-10 6 Q-4 3 -2 -3 Q0 -7 2 -3 Q4 3 10 6 Q0 10 -10 6 Z" class="go-sabbia"/><path d="M-4 3 h.1 M0 0 h.1 M3 4 h.1 M-1 5 h.1 M1 -3 h.1" class="go-grano"/>',
    lanterna: L => `<path d="M-4 -10 h8 M0 -10 v2" class="go-cinghia"/><rect x="-6" y="-8" width="12" height="15" rx="2" class="go-lanterna"/><circle cy="0" r="${2 + L}" class="go-fiamma"/>`,
    occhiali: '<circle cx="-5" cy="0" r="4.5" class="go-occhiali"/><circle cx="5" cy="0" r="4.5" class="go-occhiali"/><path d="M-0.5 0 h1" class="go-occhiali"/>',
    taccuino: L => `<rect x="-7" y="-9" width="14" height="18" rx="2" class="go-taccuino"/><path d="M-4 -4 h8 M-4 0 h8 M-4 4 h5" class="go-cinghia"/>${L ? '<path d="M3 -9 v6 l2 -2 l2 2 v-6" class="go-segno"/>' : ''}`,
    bussola: '<circle r="9" class="go-bussola"/><path d="M0 -7 L2.5 0 L0 7 L-2.5 0 Z" class="go-ago"/>',
    flauto: L => `<path d="M-10 4 L10 -4" class="go-flauto"/>${Array.from({ length: Math.min(5, Math.max(1, L)) }, (_, i) => `<circle cx="${-5 + i * 3}" cy="${2 - i * 1.2}" r=".9" class="go-occhio"/>`).join('')}`,
    barca: '<path d="M-10 2 h20 l-4 6 h-12 Z" class="go-barca"/><path d="M0 2 V-9 L7 0 Z" class="go-vela"/>',
    corda: '<path d="M-8 -6 q8 -6 8 2 q0 8 8 2 M-8 -6 q-4 6 2 8" class="go-corda"/>',
    mantello: L => `<path d="M-6 -8 h12 l4 17 h-20 Z" class="go-mantello"/>${Array.from({ length: Math.min(4, L) }, (_, i) => `<rect x="${-5 + i * 3}" y="${2 - (i % 2) * 5}" width="3" height="3" class="go-toppa"/>`).join('')}`,
    uovo: L => L ? '<g transform="scale(' + (0.8 + 0.05 * Math.min(L, 4)) + ')"><path d="M-7 4 Q-7 -8 0 -9 Q7 -8 7 4 Q7 9 0 9 Q-7 9 -7 4 Z" class="go-draghetto"/><circle cx="-2.5" cy="-2" r="1.2" class="go-occhio"/><circle cx="2.5" cy="-2" r="1.2" class="go-occhio"/><path d="M-7 -1 l-4 -3 l3 5 M7 -1 l4 -3 l-3 5" class="go-ala"/></g>'
      : '<ellipse rx="7" ry="9" class="go-uovo"/><path d="M-4 -2 l2 2 l2 -2 l2 2" class="go-cinghia"/>',
    chiave: '<circle cx="-5" cy="0" r="4" class="go-chiave"/><path d="M-1 0 h10 M6 0 v3 M9 0 v3" class="go-chiave-l"/>',
    guanti: '<path d="M-9 6 v-8 q0 -3 2 -3 v-3 q1.5 -1.5 3 0 v3 h1 v7 Z" class="go-guanto"/><path d="M2 6 v-8 q0 -3 2 -3 v-3 q1.5 -1.5 3 0 v3 h1 v7 Z" class="go-guanto b"/>',
    tocco: '<path d="M-11 -3 L0 -8 L11 -3 L0 2 Z" class="go-tocco"/><path d="M-6 0 v4 q6 3 12 0 v-4" class="go-tocco"/><path d="M8 -2 v6" class="go-cinghia"/>'
  };
  const disegno = (id, liv) => { const f = D[id]; return `<svg viewBox="-12 -12 24 24" width="40" height="40" aria-hidden="true" class="go">${typeof f === 'function' ? f(liv || 0) : f || ''}</svg>`; };
  // nome e righe (al massimo due)
  const NOMI = { sasso: 'Sasso', scarponi: 'Scarponi', sciarpa: 'Sciarpa', zaino: 'Zaino più grande', borraccia: 'Borraccia', lanterna: 'Lanterna', occhiali: 'Occhiali', taccuino: 'Taccuino', bussola: 'Bussola', flauto: 'Flauto', barca: 'Barca', corda: 'Corda', mantello: 'Mantello della rivincita', uovo: 'Uovo', chiave: 'Chiave arrugginita', tocco: 'Tocco', guanti: 'Guanti spaiati', sabbia: 'Manciata di sabbia' };
  function righe(id, liv) {
    switch (id) {
      case 'sasso': return 'Liscio, piccolo. C\'era già.';
      case 'scarponi': return liv >= 50 ? 'Consumati al punto giusto.' : liv >= 10 ? 'Hanno già un po\' di strada addosso.' : 'Nuovi. Ancora un po\' rigidi.';
      case 'sciarpa': return 'Ogni riga ha il suo colore.';
      case 'zaino': return 'Dalle tasche spunta qualcosa.';
      case 'borraccia': return liv ? 'Piena. L\'acqua sa di pozzo.' : 'Fresca, anche nei giorni lunghi.';
      case 'sabbia': return 'Era davanti alla porta. È ancora calda.';
      case 'lanterna': return liv >= 3 ? 'Illumina tutto il sentiero.' : liv >= 2 ? 'Fa più luce di prima.' : 'Una piccola fiamma, ferma.';
      case 'occhiali': return 'Adesso certe cose si vedono nitide.';
      case 'taccuino': return 'Pieno della tua calligrafia.';
      case 'bussola': return 'L\'ago trema, poi si ferma.';
      case 'flauto': return liv >= 2 ? 'Ha imparato un\'altra nota.' : 'Suona una nota sola, bene.';
      case 'barca': return 'Da qualche parte c\'è un\'isola.';
      case 'corda': return 'Robusta. Serve per tornare.';
      case 'mantello': return 'Pieno di toppe. Ognuna tiene caldo.';
      case 'uovo': return liv >= 3 ? 'È cresciuto. Ti segue ovunque.' : liv ? 'Si è schiuso. Ti segue.' : 'Tiepido. Aspetta.';
      case 'chiave': return 'Arrugginita. Apre qualcosa nella roccia.';
      case 'tocco': return 'Un cappello quadrato, con il suo filo.';
      case 'guanti': return 'Uno è tuo, l\'altro no.';
      default: return '';
    }
  }
  window.GIOCO_OGGETTI = { disegno, NOMI, righe: (id, liv) => T(righe(id, liv)), nome: id => T(NOMI[id] || id) };
})();
