/* Il modulo di un esame: una sola forma in tutta l'app (docs/STRUTTURA.md, «I moduli»).
   Un riquadro chiuso con nome, CFU e stato; aperto mostra docente, cartella, appelli, voto e data. Con poco spazio va a capo.
   Qui c'è solo l'aspetto: ogni campo ha data-mo="<campo>" e il riquadro data-moi="<numero>"; chi lo usa (web/dati.js) salva.
   Le regole di stato, voto e CFU sono in web/statomoduli.js e web/moduli.js. */
(() => {
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const SM = window.STATOMOD, CF = window.CFU;
const dIt = d => String(d || '').split('-').reverse().join('/');
const oggi = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

// appelli: le date con ✕ e il calendario per aggiungerne (stesso pezzo per l'esame intero e per il modulo)
function appelli(L, attr, nome) {
  const t = oggi();
  return `<div class="mo-app">${(L || []).map(d => `<span class="nsob-chip${d < t ? ' old' : ''}">${H(dIt(d))}<button type="button" ${attr}="togli" data-d="${H(d)}" aria-label="${H(T('Togli l\'appello') + ' ' + dIt(d))}">✕</button></span>`).join('')}<input type="date" ${attr}="nuovo" aria-label="${H(T('Aggiungi un appello') + (nome ? ': ' + nome : ''))}" title="${H(T('Aggiungi un appello'))}"></div>`;
}
/* cartella: «Scegli…», «Crea», «Togli»; se dal nome o dal docente si capisce quale sottocartella è, la propone.
   x: { cartella, persa (non c'è più sul disco), proposta, crea: testo del pulsante, blocco: perché non si può creare } */
function cartella(x, attr, nome) {
  const c = x.cartella || '';
  return `<div class="mo-cart">${c ? `<code translate="no"${x.persa ? ' class="persa"' : ''}>${H(c)}</code>` : `<span class="small mut">${H(T('Nessuna cartella'))}</span>`}
    <span class="mo-az"><button type="button" class="btn sm" ${attr}="scegli" aria-label="${H(T('Scegli la cartella') + (nome ? ': ' + nome : ''))}">Scegli…</button>${c && !x.persa ? '' : `<button type="button" class="btn sm" ${attr}="crea"${x.blocco ? ` disabled title="${H(x.blocco)}"` : ''}>Crea</button>`}${c ? `<button type="button" class="btn sm" ${attr}="togli" title="${H(T('Stacca la cartella: i file restano dove sono'))}">Togli</button>` : ''}</span>
    ${x.persa ? '<span class="small w">Questa cartella non c\'è più sul computer: sceglila di nuovo o creala.</span>' : ''}
    ${!c && x.proposta ? `<span class="small">È questa? <code translate="no">${H(x.proposta)}</code> <button type="button" class="btn sm" ${attr}="usa" data-dir="${H(x.proposta)}">Sì, usala</button></span>` : ''}</div>`;
}
const campo = (t, html, largo) => `<div class="mo-f${largo ? ' largo' : ''}"><span class="small mut">${H(T(t))}</span>${html}</div>`;
/* m: modulo del profilo; i: numero; o: { tutti, aperto, appelli, cart, tornano: altri moduli per «Unisci con» } */
function riquadro(m, i, o) {
  const st = SM.statoModulo(m), n = m.n || '', voto = window.MODULI.votoStd(m.voto);
  const chi = T(st === 'sup' ? 'Superato' : st === 'no' ? 'Non ancora' : 'Da preparare') + (st === 'sup' && voto ? ' · ' + (voto === '30L' ? T('30 e lode') : voto) : '');
  return `<details class="mo mo-${st}" data-moi="${i}"${o.aperto ? ' open' : ''}><summary><span class="mo-n">${n ? `<b translate="no">${H(n)}</b>` : `<b class="mut">${H(T('Modulo senza nome'))}</b>`}</span><span class="mo-r"><span class="small mut">${m.cfu ? H(CF.mostra(m.cfu)) + ' CFU' : H(T('CFU da indicare'))}</span><span class="mo-st">${H(chi)}</span></span></summary>
    <div class="mo-g">
      ${campo('Nome del modulo', `<input data-mo="n" value="${H(n)}" maxlength="100" aria-label="${H(T('Nome del modulo'))}">`, true)}
      ${campo('CFU', SM.menuCfu(m.cfu, 'data-mo="cfu"', T('CFU del modulo') + ' ' + n))}
      ${campo('Stato', SM.menuStato(st, 'data-mo="stato"', T('Stato del modulo') + ' ' + n))}
      ${st === 'sup' ? campo('Voto', `<select data-mo="voto" aria-label="${H(T('Voto') + ' ' + n)}">${window.MODULI.opzioniVoto(m.voto)}</select>`) + campo('Data', `<input type="date" data-mo="d" value="${H(m.d || '')}" aria-label="${H(T('Data') + ' ' + n)}">`) + campo('Valido fino al (facoltativo)', `<input type="date" data-mo="scade" value="${H(m.scade || '')}" aria-label="${H(T('Valido fino al (facoltativo)') + ' ' + n)}">`) : ''}
      ${campo('Docente', `<input data-mo="docente" value="${H(m.docente || '')}" maxlength="120" aria-label="${H(T('Docente') + ' ' + n)}">`)}
      ${st === 'prep' ? campo('Appelli', appelli(o.appelli, 'data-moa', n), true) : ''}
      ${campo('Cartella', cartella(o.cart || {}, 'data-moc', n), true)}
    </div>
    <div class="mo-piede"><button type="button" class="btn sm" data-mox="su"${i ? '' : ' disabled'} aria-label="${H(T('Sposta su') + ': ' + n)}">↑</button><button type="button" class="btn sm" data-mox="giu"${i < o.tutti.length - 1 ? '' : ' disabled'} aria-label="${H(T('Sposta giù') + ': ' + n)}">↓</button>
      ${o.tutti.length > 1 ? `<select class="mo-uni" data-mo="unisci" aria-label="${H(T('Unisci con un altro modulo') + ': ' + n)}"><option value="">${H(T('Unisci con…'))}</option>${o.tutti.map((x, j) => (j === i ? '' : `<option value="${j}">${H(x.n)}</option>`)).join('')}</select>` : ''}
      <span class="sp"></span><button type="button" class="btn sm" data-mox="togli">Togli il modulo</button></div></details>`;
}
window.MODULOUI = { riquadro, appelli, cartella, campo, dIt, oggi };
})();
