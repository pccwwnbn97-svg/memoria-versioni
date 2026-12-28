// Numeri di aiuto del Rifugio (PLAN-8, punto 8). Copia di docs/AIUTO.md: si cambiano insieme.
// Solo fonti ufficiali aperte davvero, con la data del controllo; quello che la pagina non dice resta vuoto ('').
// Un test avvisa se l'ultimo controllo ha più di 6 mesi.
(typeof window !== 'undefined' ? window : globalThis).AIUTO = {
  controllato: '2026-12-28',
  paesi: {
    IT: { nome: 'Italia', emergenza: '112 o 118', fonteEmergenza: 'https://www.telefonoamico.it/', voci: [
      { nome: 'Telefono Amico Italia', tel: '02 2327 2327', chat: 'WhatsApp 324 011 72 52 (ogni giorno dalle 18 alle 21)', chi: 'Chiunque si trovi in stato di crisi o emergenza emozionale.', orari: 'Tutti i giorni, 24 ore su 24.', costo: 'Gratuito.', url: 'https://www.telefonoamico.it/' },
    ] },
    UK: { nome: 'Regno Unito e Irlanda', emergenza: '', voci: [
      { nome: 'Samaritans', tel: '116 123', chat: '', chi: 'Chiunque, qualunque cosa stia passando.', orari: 'Giorno e notte, 365 giorni l\'anno.', costo: 'Gratuito da qualsiasi telefono.', url: 'https://www.samaritans.org/how-we-can-help/contact-samaritan/' },
    ] },
    US: { nome: 'Stati Uniti', emergenza: '', voci: [
      { nome: '988 Suicide & Crisis Lifeline', tel: '988', chat: 'SMS al 988, chat su chat.988lifeline.org', chi: 'Tutti: difficoltà di salute mentale, sofferenza emotiva, alcol o droghe.', orari: '24 ore su 24, tutti i giorni.', costo: 'Gratuito e riservato.', url: 'https://988lifeline.org/' },
    ] },
    DE: { nome: 'Germania', emergenza: '', voci: [
      { nome: 'TelefonSeelsorge', tel: '0800 111 0 111 · 0800 111 0 222 · 116 123', chat: 'Chat e mail sul sito', chi: 'Chiunque, nelle situazioni difficili della vita.', orari: 'Telefono e servizi online a tutte le ore.', costo: 'Gratuito e anonimo.', url: 'https://www.telefonseelsorge.de/' },
    ] },
    ES: { nome: 'Spagna', emergenza: '112', fonteEmergenza: 'https://www.sanidad.gob.es/linea024/home.htm', voci: [
      { nome: 'Línea 024', tel: '024', chat: 'Chat della Croce Rossa e video in lingua dei segni, dal sito', chi: 'Persone con pensieri o comportamenti suicidari, e i loro familiari o persone vicine.', orari: '24 ore su 24, 365 giorni l\'anno.', costo: 'Gratuito e riservato.', url: 'https://www.sanidad.gob.es/linea024/home.htm' },
    ] },
    PT: { nome: 'Portogallo', emergenza: '', voci: [
      { nome: 'Linha SNS 24', tel: '808 24 24 24', chat: '', chi: 'Consiglia le persone e le indirizza al servizio sanitario più adatto.', orari: '', costo: '', url: 'https://www.sns24.gov.pt/' },
    ] },
    FR: { nome: 'Francia', emergenza: '', voci: [
      { nome: '3114, numero nazionale di prevenzione del suicidio', tel: '3114', chat: '', chi: 'Chi è in difficoltà o ha pensieri suicidari, e chi vuole aiutare una persona che soffre.', orari: '24 ore su 24, 7 giorni su 7.', costo: 'Gratuito, in tutta la Francia.', url: 'https://3114.fr/' },
    ] },
  },
  // paese proposto per ogni lingua dell'app (si cambia con un menu)
  perLingua: { it: 'IT', en: 'UK', de: 'DE', es: 'ES', pt: 'PT', fr: 'FR' },
};
