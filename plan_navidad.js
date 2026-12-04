// ==UserScript==
// @name         GESI - Plan Navidad (ceros)
// @namespace    GESI_Form
// @version      1.4
// @description  Plan Navidad (Id_Base 96): pone 0 por defecto en los 7 campos de población de cada bloque. Respeta los cambios manuales.
// @match        https://gesiapps.saludcapital.gov.co/GESI_sistemas/GESI_Form/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const ID_BASE_NAVIDAD = '96';
  const VALOR_DEFECTO = '0';
  const BLOQUES = 8;
  const CAMPOS = 7;   // NNA, Adultos, P. Mayores, Comerciantes, Hombre, Mujer, Interxesual

  // Bloque b: textos de población en 17216 + 8*b + k
  const idOrigen = (b, k) => 'valorControl' + (17216 + 8 * b + k);

  const IDS_POBLACION = [];
  for (let b = 0; b < BLOQUES; b++) for (let k = 0; k < CAMPOS; k++) IDS_POBLACION.push(idOrigen(b, k));

  const enNavidad = () => {
    const base = document.getElementById('Id_Base');
    return !!base && String(base.value) === ID_BASE_NAVIDAD;
  };

  const marcarTocado = e => { if (e.isTrusted) e.target.dataset.navTocado = '1'; };

  const poner = (el, v) => {
    if (el.value === v) return;
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };

  const engancharManual = el => {
    if (el.dataset.navListo) return;
    el.dataset.navListo = '1';
    el.addEventListener('input', marcarTocado, true);
    el.addEventListener('change', marcarTocado, true);
  };

  function ponerCeros() {
    IDS_POBLACION.forEach(id => {
      document.querySelectorAll('[id="' + id + '"]').forEach(el => {
        if (el.disabled || el.readOnly) return;
        engancharManual(el);
        if (el.dataset.navTocado === '1') return;   // respeta el cambio manual
        if (el.value !== '') return;                 // solo si está vacío
        poner(el, VALOR_DEFECTO);
      });
    });
  }

  function procesar() {
    if (!enNavidad()) return;
    ponerCeros();
  }

  // Observer con throttle + respaldo por intervalo (GESI cambia valores sin mutar el DOM)
  let pendiente = false;
  const programar = () => {
    if (pendiente) return;
    pendiente = true;
    setTimeout(() => { pendiente = false; procesar(); }, 300);
  };
    new MutationObserver(programar).observe(document.body, { childList: true, subtree: true });
  setInterval(procesar, 800);
  procesar();
})();

