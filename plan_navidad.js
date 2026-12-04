// ==UserScript==
// @name         GESI - Plan Navidad (ceros + totales + No)
// @namespace    GESI_Form
// @version      1.3
// @description  Plan Navidad (Id_Base 96): (1) 0 por defecto en los 7 campos de población de cada bloque; (2) suma en "Total Individuos Únicos"; (3) "No" por defecto en los selects de prevención. Respeta los cambios manuales.
// @match        https://gesiapps.saludcapital.gov.co/GESI_sistemas/GESI_Form/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const ID_BASE_NAVIDAD = '96';
  const VALOR_DEFECTO = '0';
  const VALOR_NO = '959';          // select Si/No: 958 = Si, 959 = No
  const BLOQUES = 8;
  const CAMPOS = 7;                // NNA, Adultos, P. Mayores, Comerciantes, Hombre, Mujer, Interxesual

  // Bloque b: select en 17215 + 8*b, textos de población en 17216 + 8*b + k
  const idSelect = b => 'valorControl' + (17215 + 8 * b);
  const idOrigen = (b, k) => 'valorControl' + (17216 + 8 * b + k);

  const IDS_POBLACION = [];
  for (let b = 0; b < BLOQUES; b++) for (let k = 0; k < CAMPOS; k++) IDS_POBLACION.push(idOrigen(b, k));
  const SET_ORIGEN = new Set(IDS_POBLACION);

  // Selects que van en "No": los 7 primeros bloques (el 8.º no se toca)
  const IDS_SELECT_NO = [];
  for (let b = 0; b < 7; b++) IDS_SELECT_NO.push(idSelect(b));

  // Total Individuos Únicos (17283 es el encabezado)
  const IDS_TOTAL = [17279, 17280, 17281, 17282, 17284, 17285, 17286].map(n => 'valorControl' + n);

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

  const num = el => {
    const n = parseInt(String(el.value).replace(/[^\d-]/g, ''), 10);
    return isNaN(n) ? 0 : n;
  };

  const engancharManual = el => {
    if (el.dataset.navListo) return;
    el.dataset.navListo = '1';
    el.addEventListener('input', marcarTocado, true);
    el.addEventListener('change', marcarTocado, true);
  };

  // ---------- 1) Ceros por defecto ----------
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

  // ---------- 2) Selects en "No" ----------
  function opcionNo(sel) {
    const porTexto = Array.from(sel.options).find(o => o.text.trim().toLowerCase() === 'no');
    if (porTexto) return porTexto.value;
    return Array.from(sel.options).some(o => o.value === VALOR_NO) ? VALOR_NO : null;
  }

  function ponerNo() {
    IDS_SELECT_NO.forEach(id => {
      document.querySelectorAll('[id="' + id + '"]').forEach(sel => {
        if (sel.disabled) return;
        engancharManual(sel);
        if (sel.dataset.navTocado === '1') return;   // respeta el cambio manual
        if (sel.value !== '') return;                 // solo si está en "Seleccione"
        const v = opcionNo(sel);
        if (v !== null) poner(sel, v);
      });
    });
  }

  // ---------- 3) Totales ----------
  let firma = null;
  const firmaActual = () =>
    IDS_POBLACION.map(id => { const e = document.getElementById(id); return e ? e.value : ''; }).join('|');

  function sumar(k) {
    let t = 0;
    for (let b = 0; b < BLOQUES; b++) {
      const el = document.getElementById(idOrigen(b, k));
      if (el) t += num(el);
    }
    return t;
  }

  function calcularTotales() {
    const f = firmaActual();
    const primera = firma === null;
    const cambio = f !== firma;
    firma = f;

    IDS_TOTAL.forEach((id, k) => {
      const el = document.getElementById(id);
      if (!el) return;
      engancharManual(el);
      if (primera && el.value !== '') return;   // ficha ya guardada: no se pisa al abrir
      const esperado = String(sumar(k));
      if (cambio) {                              // cambió un campo origen: se recalcula
        delete el.dataset.navTocado;
        poner(el, esperado);
      } else if (el.value === '' && el.dataset.navTocado !== '1') {
        poner(el, esperado);
      }
    });
  }

  function procesar() {
    if (!enNavidad()) return;
    ponerCeros();
    ponerNo();
    calcularTotales();
  }

  // Recalcular de inmediato al digitar en un campo origen
  document.addEventListener('input', e => {
    if (e.target && SET_ORIGEN.has(e.target.id) && enNavidad()) calcularTotales();
  }, true);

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

  // Diagnóstico en consola: navidadDiagnostico()
  window.navidadDiagnostico = () => {
    const base = document.getElementById('Id_Base');
    console.log('Id_Base =', base ? base.value : 'NO ENCONTRADO', '| enNavidad =', enNavidad());

    const textoCercano = el => {
      const cont = el.closest('div, td, li') || el.parentElement;
      return cont ? cont.textContent.replace(/\s+/g, ' ').trim().slice(0, 70) : '';
    };
    console.log('--- Selects (verifica que el orden coincida con las 7 acciones) ---');
    console.table(Array.from({ length: BLOQUES }, (_, b) => {
      const el = document.getElementById(idSelect(b));
      return {
        bloque: b + 1,
        id: idSelect(b),
        existe: !!el,
        va_en_No: b < 7,
        valor: el ? el.value : '',
        texto_cercano: el ? textoCercano(el) : ''
      };
    }));

    const nombres = ['NNA', 'Adultos', 'Personas Mayores', 'Comerciantes', 'Hombre', 'Mujer', 'Interxesual'];
    console.log('--- Totales ---');
    console.table(IDS_TOTAL.map((id, k) => {
      const el = document.getElementById(id);
      return {
        campo: nombres[k],
        id_total: id,
        existe: !!el,
        valor_actual: el ? el.value : '',
        suma_esperada: sumar(k)
      };
    }));
  };
})();
