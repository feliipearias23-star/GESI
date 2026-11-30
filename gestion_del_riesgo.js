// ==UserScript==
// @name         GESTION DEL RIESGO
// @namespace    http://tampermonkey.net/
// @version      3.4
// @description  Script GESI PRO FULL v3.4 — reset forzado al cambiar doc, protección manual, debounce, autocompletar por cédula (Comprobador + Supersalud) y género según edad
// @match        https://gesiapps.saludcapital.gov.co/GESI_sistemas/GESI_Form*
// @grant        GM_xmlhttpRequest
// @connect      appb.saludcapital.gov.co
// @connect      pqrdsuperargo.supersalud.gov.co
// @run-at       document-end
// ==/UserScript==

(function () {
'use strict';

// ⚠ PON AQUÍ EL ID DE LA FECHA DE NACIMIENTO (sin #), ej: 'valorControl22095'
const ID_FECHA = 'valorControl22115';

const BASE_COMPROBADOR = 'https://appb.saludcapital.gov.co/comprobadordederechos/';
const BASE_SUPERSALUD  = 'https://pqrdsuperargo.supersalud.gov.co/api/api/adres/';

const TIPO_DOC_GESI_A_SUPERSALUD = {
    '59': '0',    // Cédula de Ciudadanía
    '61': '1',    // Tarjeta de Identidad
    '60': '8',    // Registro Civil
    '62': '2',    // Cédula de Extranjería
    '2482': '13', // PPT
};

const SEXO_SUPERSALUD_A_GESI = { 1: '67', 2: '68' };
const CLASE_AVISO_SEXO  = 'aviso-sexo-revisar';
const CLASE_AVISO_FECHA = 'aviso-fecha-revisar';

const style = document.createElement('style');
style.innerHTML = `
@keyframes fadeIn {
    from {opacity:0; transform:translateY(-10px);}
    to {opacity:1; transform:translateY(0);}
}`;
document.head.appendChild(style);

const bgAuto  = 'rgba(100,180,255,0.3)';
let ultimoError = '';

const camposManual = new Set();

let timerDoc = null;
let timerTel = null;

let autocompletando = false;
let running = false;
let lastClave = '';
let timerAutofill = null;

// CAMPOS

function campos() {
    return {
        nombre1:          document.querySelector('#valorControl22086'),
        nombre2:          document.querySelector('#valorControl22087'),
        apellido1:        document.querySelector('#valorControl22088'),
        apellido2:        document.querySelector('#valorControl22089'),
        num_doc:          document.querySelector('#valorControl22091'),
        tipo_doc:         document.querySelector('#valorControl22090'),
        nacionalidad:     document.querySelector('#valorControl22098'),
        etnia:            document.querySelector('#valorControl22104'),
        sexo:             document.querySelector('#valorControl22100'),
        genero:           document.querySelector('#valorControl22102'),
        orientacion:      document.querySelector('#valorControl23735'),
        identidad_genero: document.querySelector('#valorControl23736'),
        pdi:              document.querySelector('#valorControl22112'),
        pio:              document.querySelector('#valorControl22114'),
        etapa_gestacion:  document.querySelector('#valorControl22131'),
        edad:             document.querySelector('#valorControl22690'),
        fecha_nacimiento: document.getElementById(ID_FECHA),
        conducta_suicida:    document.querySelector('#valorControl22220'),
        bullying:            document.querySelector('#valorControl22221'),
        violencia:           document.querySelector('#valorControl22222'),
        problemas_psico:     document.querySelector('#valorControl22223'),
        consumo_sustancias:  document.querySelector('#valorControl22224'),
        cutting:             document.querySelector('#valorControl22225'),
        otros_tipos:         document.querySelector('#valorControl22226'),
        prob_aprendizaje:    document.querySelector('#valorControl22227'),
        trastornos_infancia: document.querySelector('#valorControl22228'),
        antecedentes:        document.querySelector('#valorControl22230'),
    };
}

// ─────────────────────────────────────────────
// ALERTA
// ─────────────────────────────────────────────
function mostrarAvisoError(titulo, mensaje) {
    const claveError = titulo + mensaje;
    if (ultimoError === claveError) return;
    ultimoError = claveError;

    const prev = document.getElementById('noti-gesi');
    if (prev) prev.remove();

    const noti = document.createElement('div');
    noti.id = 'noti-gesi';
    noti.style.cssText = `
        position:fixed; top:20px; right:20px; z-index:99999;
        background:linear-gradient(135deg,#ff4d4d,#e53935);
        color:white; padding:16px 20px; border-radius:12px;
        max-width:320px; font-family:Arial;
        box-shadow:0 8px 25px rgba(0,0,0,0.25);
        animation:fadeIn 0.3s ease;
    `;
    noti.innerHTML = `
        <div style="font-weight:bold;font-size:14px;margin-bottom:6px;">⚠ ${titulo}</div>
        <div style="font-size:13px;line-height:1.4;">${mensaje}</div>
    `;
    document.body.appendChild(noti);

    setTimeout(() => {
        noti.style.opacity      = '0';
        noti.style.transform    = 'translateY(-10px)';
        noti.style.transition   = 'all 0.3s';
        setTimeout(() => { noti.remove(); ultimoError = ''; }, 300);
    }, 3000);
}

// ─────────────────────────────────────────────
// SETTERS
// ─────────────────────────────────────────────

// Solo si el campo está vacío Y el usuario NO lo tocó
function setAuto(c, v) {
    if (c && c.value === '' && !camposManual.has(c.id)) {
        c.value = v;
        c.style.backgroundColor = bgAuto;
    }
}

function setForzado(c, v) {
    if (c) {
        c.value = v;
        c.style.backgroundColor = bgAuto;
        camposManual.delete(c.id);  // resetear bandera manual
    }
}

function aplicarTipoDoc(v, forzar) {
    const c = campos();
    v = parseInt(v);
    const set = forzar ? setForzado : setAuto;

    if ([59, 60, 61].includes(v)) {
        set(c.nacionalidad, '50');
        set(c.pdi, '2620');
        setAuto(c.etnia, '84');
        setAuto(c.pio, '4048');
    }

    if ([62, 65, 66, 1640, 2482].includes(v)) {
        set(c.nacionalidad, '236');
        set(c.pdi, '4051');
        setAuto(c.etnia, '84');
        setAuto(c.pio, '4048');
    }
}

// Género / orientación / identidad según sexo y edad (>= 14 años o CC)
// fechaExtra: fecha obtenida por el autocompletado (por si el campo de fecha no existe)
function aplicarSexo(forzar, fechaExtra) {
    const c   = campos();
    const t   = parseInt(c.tipo_doc?.value);
    const s   = c.sexo?.value;
    const set = forzar ? setForzado : setAuto;

    let edad = fechaExtra ? calcEdad(fechaExtra) : null;
    if (edad === null || isNaN(edad)) edad = resolverEdad();
    const esMayor14 = (t === 59) || (edad !== null && !isNaN(edad) && edad >= 14);

    if (s === '68') {
        set(c.genero,           esMayor14 ? '71'   : '4513');
        set(c.orientacion,      esMayor14 ? '4024' : '4028');
        set(c.identidad_genero, esMayor14 ? '4514' : '4020');
    }

    if (s === '67') {
        set(c.genero,           esMayor14 ? '70'   : '4513');
        set(c.orientacion,      esMayor14 ? '4024' : '4028');
        set(c.identidad_genero, esMayor14 ? '4515' : '4020');
    }
}

function aplicarCamposAuto() {
    const c = campos();
    setAuto(c.conducta_suicida,    '2844');
    setAuto(c.bullying,            '2845');
    setAuto(c.violencia,           '2846');
    setAuto(c.problemas_psico,     '2831');
    setAuto(c.consumo_sustancias,  '2847');
    setAuto(c.cutting,             '2848');
    setAuto(c.otros_tipos,         '2843');
    setAuto(c.prob_aprendizaje,    '2849');
    setAuto(c.trastornos_infancia, '2842');
    setAuto(c.antecedentes,        '4257');
}

function validarNumDoc() {
    const c = campos();
    const v = c.num_doc?.value?.trim();
    if (!v) { if (c.num_doc) c.num_doc.style.border = ''; return; }

    const invalido = !/^\d+$/.test(v) || /^\d{9}$/.test(v) || /^\d{11,}$/.test(v);
    if (invalido) {
        c.num_doc.style.border = '2px solid red';
        mostrarAvisoError('Documento inválido', 'Verifique número de documento');
    } else {
        c.num_doc.style.border = '';
    }
}

function validarTelefono() {
    const t = document.querySelector('#valorControl22218');
    if (!t) return;
    const v = t.value.trim();
    if (v && !/^\d{10}$/.test(v)) {
        t.style.border = '2px solid red';
        mostrarAvisoError('Teléfono inválido', 'Debe tener 10 dígitos');
    } else {
        t.style.border = '';
    }
}

function calcEdad(f) {
    if (!f) return null;
    f = String(f).trim();
    let p = f.includes('/') ? f.split('/') : f.split('-');
    if (p.length !== 3) return null;
    let d = f.includes('/')
        ? new Date(p[2], p[1]-1, p[0])
        : new Date(p[0], p[1]-1, p[2]);
    if (isNaN(d.getTime())) return null;
    let h = new Date();
    let e = h.getFullYear() - d.getFullYear();
    if (h.getMonth() < d.getMonth() ||
       (h.getMonth() === d.getMonth() && h.getDate() < d.getDate())) e--;
    return e;
}

function resolverEdad() {
    const c = campos();
    let edad = calcEdad(c.fecha_nacimiento?.value);
    if ((edad === null || isNaN(edad)) && c.edad?.value) {
        edad = parseInt(c.edad.value);
    }
    return edad;
}

function validarFechaVsEdad() {
    const c    = campos();
    const real = calcEdad(c.fecha_nacimiento?.value);
    const sis  = parseInt(c.edad?.value);
    if (real && sis && Math.abs(real - sis) > 1) {
        c.edad.style.border = '2px solid red';
        mostrarAvisoError('Edad inconsistente', 'No coincide con fecha de nacimiento');
    } else if (c.edad) {
        c.edad.style.border = '';
    }
}

function validarEdadVsDocumento() {
    const c    = campos();
    const tipo = parseInt(c.tipo_doc?.value);
    const edad = resolverEdad();

    if (!tipo || edad === null || isNaN(edad)) return;

    let valido = true;
    if (tipo === 60 && (edad < 0  || edad > 6))  valido = false;
    if (tipo === 61 && (edad < 7  || edad > 17)) valido = false;
    if (tipo === 59 && (edad < 18 || edad > 99)) valido = false;

    if (!valido) {
        if (campos().edad) campos().edad.style.border = '2px solid red';
        mostrarAvisoError('Documento no corresponde', 'El tipo de documento no coincide con la edad');
    }
}

function controlarGestacion() {
    const c    = campos();
    const edad = resolverEdad();
    if (!c.etapa_gestacion) return;

    if (c.sexo?.value === '68' && edad >= 11) {
        c.etapa_gestacion.disabled = false;
        if (!c.etapa_gestacion.value) {
            c.etapa_gestacion.value = '3785';
            c.etapa_gestacion.style.backgroundColor = bgAuto;
            c.etapa_gestacion.dispatchEvent(new Event('change', {bubbles: true}));
        }
    } else {
        c.etapa_gestacion.disabled = true;
        c.etapa_gestacion.value   = '';
    }
}

function resaltarCamposObligatorios() {
    [
        '#valorControl22198','#valorControl22199','#valorControl22204',
        '#valorControl22208','#valorControl22218','#valorControl22143',
        '#valorControl22046','#valorControl22047','#valorControl22048',
        '#valorControl22058','#valorControl22060','#valorControl23730',
        '#valorControl23732','#valorControl23733','#valorControl23734',
        '#valorControl22086','#valorControl22088','#valorControl22116',
        '#valorControl22129','#valorControl22130','#valorControl22115',
        '#valorControl22138','#valorControl22140','#valorControl22144',
        '#valorControl22232','#valorControl22233','#valorControl22251',
        '#valorControl22252','#valorControl22253','#valorControl22061',
        '#valorControl22239'
    ].forEach(id => {
        const el = document.querySelector(id);
        if (el && !el.style.border.includes('red'))
            el.style.backgroundColor = 'rgba(100,180,255,0.15)';
    });
}

// ─────────────────────────────────────────────
// AUTOCOMPLETAR POR CÉDULA
// ─────────────────────────────────────────────

function setValue(el, value) {
    if (!el) return false;
    const v = value ?? '';
    el.focus();
    el.value = v;

    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));

    el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Tab' }));
    el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'Tab' }));

    el.dispatchEvent(new Event('blur', { bubbles: true }));
    return true;
}

function setValueSiExiste(el, value) {
    if (!el || !value) return false;
    if (el.tagName === 'SELECT' && !Array.from(el.options).some((o) => o.value === String(value))) return false;
    return setValue(el, value);
}

function extraerCampo(html, name) {
    const regex = new RegExp('name="' + name + '"[^>]*value="([^"]*)"');
    const m = html.match(regex);
    return m ? m[1] : '';
}

function gmRequest(opts) {
    // En Tampermonkey: usa GM_xmlhttpRequest como siempre
    if (typeof GM_xmlhttpRequest === 'function') {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest(Object.assign({ timeout: 20000 }, opts, {
                onload: resolve,
                onerror: reject,
                ontimeout: () => reject(new Error('timeout')),
            }));
        });
    }
    // Dentro de la app (1.0.45 o superior): la consulta la hace Python
    const api = window.pywebview && window.pywebview.api;
    if (!api || typeof api.cd_http_request !== 'function') {
        return Promise.reject(new Error('puente de la app no disponible (¿app anterior a 1.0.45?)'));
    }
    return api.cd_http_request(Object.assign({ timeout: 20000 }, opts)).then((r) => {
        if (!r || !r.ok) throw new Error((r && r.error) || 'error de red');
        return r;
    });
}

function limpiar(s) {
    return String(s ?? '').trim();
}

function formatearFechaISO(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '').trim());
    if (!m) return String(iso || '').trim();
    const el = campos().fecha_nacimiento;
    if (el && el.type === 'date') return m[1] + '-' + m[2] + '-' + m[3];
    return m[3] + '/' + m[2] + '/' + m[1];
}

function normalizarApellidos(s) {
    return String(s || '')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toUpperCase()
        .split(/\s+/).filter(Boolean)
        .sort().join(' ');
}

function numeroCoincide(d, documento) {
    const quitarCeros = (s) => String(s).replace(/\D/g, '').replace(/^0+/, '');
    const esperado = quitarCeros(documento);
    for (const [k, v] of Object.entries(d)) {
        if (!/(identific|documento|numero|nro|cedula|^id$)/i.test(k)) continue;
        if (typeof v !== 'string' && typeof v !== 'number') continue;
        const digitos = quitarCeros(v);
        if (digitos && digitos !== esperado) return false;
    }
    return true;
}

function mostrarAviso(campo, clase, texto) {
    if (!campo || !campo.parentNode) return;
    const div = document.createElement('div');
    div.className = clase;
    div.textContent = texto;
    Object.assign(div.style, {
        color: '#b30000', background: '#ffe6e6', padding: '6px',
        marginTop: '4px', border: '1px solid #ff9999', borderRadius: '4px', fontSize: '12px'
    });
    campo.parentNode.appendChild(div);
}

function quitarAviso(clase) {
    document.querySelectorAll('.' + clase).forEach((a) => a.remove());
}

function mostrarAvisoSexo(motivo) {
    quitarAviso(CLASE_AVISO_SEXO);
    mostrarAviso(
        campos().sexo, CLASE_AVISO_SEXO,
        '⚠ No se pudo obtener el sexo automáticamente (' + motivo + '). Revíselo a mano: puede tener un valor anterior.'
    );
}

function mostrarAvisoFecha() {
    quitarAviso(CLASE_AVISO_FECHA);
    mostrarAviso(
        campos().fecha_nacimiento, CLASE_AVISO_FECHA,
        '⚠ No se obtuvo la fecha de nacimiento (Supersalud no está disponible). Digítela a mano.'
    );
}

function parseTablasComprobador(doc) {
    const TABLAS_IDS = [
        'MainContent_grdContributivo',
        'MainContent_grdBUDA',
        'MainContent_grdSisben',
        'MainContent_grdPoblacionEspecial',
        'MainContent_grdSubsidiado',
    ];

    const registros = [];
    TABLAS_IDS.forEach((id) => {
        const tabla = doc.getElementById(id);
        if (!tabla) return;

        const filas = Array.from(tabla.querySelectorAll('tr'));
        const headerRow = filas.find((f) => f.querySelector('th'));
        if (!headerRow) return;

        const headers = Array.from(headerRow.querySelectorAll('th')).map((th) => th.textContent.trim());

        filas.forEach((fila) => {
            if (fila === headerRow || fila.classList.contains('RowEmpty')) return;
            const celdas = Array.from(fila.querySelectorAll('td')).map((td) => td.textContent.trim());
            if (!celdas.length) return;

            const registro = {};
            headers.forEach((h, i) => (registro[h] = celdas[i] || ''));
            registro._fuente = id;
            registros.push(registro);
        });
    });
    return registros;
}

async function consultarComprobador(documento) {
    const r1 = await gmRequest({ method: 'GET', url: BASE_COMPROBADOR + 'Consulta.aspx' });
    const html1 = r1.responseText || '';

    const body = new URLSearchParams({
        __EVENTTARGET: '',
        __EVENTARGUMENT: '',
        __LASTFOCUS: '',
        __VIEWSTATE: extraerCampo(html1, '__VIEWSTATE'),
        __VIEWSTATEGENERATOR: extraerCampo(html1, '__VIEWSTATEGENERATOR'),
        __PREVIOUSPAGE: extraerCampo(html1, '__PREVIOUSPAGE'),
        __EVENTVALIDATION: extraerCampo(html1, '__EVENTVALIDATION'),
        'ctl00$MainContent$txtConsecutivo': '',
        'ctl00$MainContent$txtNoId': documento,
        'ctl00$MainContent$txtFichaSisben': '',
        'ctl00$MainContent$txtPriApellido': '',
        'ctl00$MainContent$txtSegApellido': '',
        'ctl00$MainContent$txtPriNombre': '',
        'ctl00$MainContent$txtSegNombre': '',
        'ctl00$ctl12': 'ctl00$MainContent$cmdConsultar',
        __ASYNCPOST: 'true',
        'ctl00$MainContent$cmdConsultar': 'Consultar',
    }).toString();

    const r2 = await gmRequest({
        method: 'POST',
        url: BASE_COMPROBADOR + 'Consulta.aspx',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'X-MicrosoftAjax': 'Delta=true',
            'X-Requested-With': 'XMLHttpRequest',
        },
        data: body,
    });

    if ((r2.responseText || '').indexOf('No se encontr') !== -1) return null;

    const r3 = await gmRequest({ method: 'GET', url: BASE_COMPROBADOR + 'Resultados.aspx' });
    const doc = new DOMParser().parseFromString(r3.responseText || '', 'text/html');
    const r = parseTablasComprobador(doc)[0];
    if (!r) return null;

    return {
        nombre1:   limpiar(r['Primer Nombre']),
        nombre2:   limpiar(r['Segundo Nombre']),
        apellido1: limpiar(r['Primer Apellido']),
        apellido2: limpiar(r['Segundo Apellido']),
        fecha:     limpiar(r['Fecha Nacimiento']),
    };
}

async function consultarSupersalud(documento, codigoTipo) {
    const r = await gmRequest({
        method: 'GET',
        url: BASE_SUPERSALUD + codigoTipo + '/' + encodeURIComponent(documento),
        headers: { Accept: 'application/json' },
    });
    // status 0 o 5xx = Supersalud caído (se distingue de "no encontrado")
    if (typeof r.status === 'number' && (r.status === 0 || r.status >= 500)) {
        throw new Error('Supersalud caído (status ' + r.status + ')');
    }
    if (r.status < 200 || r.status >= 300) return null;

    let d;
    try { d = JSON.parse(r.responseText || ''); } catch (e) { return null; }
    if (!d || typeof d !== 'object') return null;

    return {
        nombre1:   limpiar(d.nombre),
        nombre2:   limpiar(d.s_nombre),
        apellido1: limpiar(d.apellido),
        apellido2: limpiar(d.s_apellido),
        fecha:     formatearFechaISO(d.fecha_nacimiento),
        sexo:      SEXO_SUPERSALUD_A_GESI[d.sexo] || '',
        numeroOk:  numeroCoincide(d, documento),
    };
}

async function buscarPersona(documento, tipoDoc) {
    let base = null;
    try {
        base = await consultarComprobador(documento);
    } catch (e) {
        console.warn('[Autocompletar cédula] Falló Comprobador de Derechos:', e);
    }

    const codigoTipo = TIPO_DOC_GESI_A_SUPERSALUD[tipoDoc];
    let sup = null;
    let motivoSexo = '';
    let supCaido = false;

    if (codigoTipo === undefined) {
        motivoSexo = 'este tipo de documento no está configurado para Supersalud';
    } else {
        try {
            sup = await consultarSupersalud(documento, codigoTipo);
            if (!sup) motivoSexo = 'Supersalud no encontró a la persona con este tipo de documento';
        } catch (e) {
            console.warn('[Autocompletar cédula] Falló Supersalud:', e);
            motivoSexo = 'falló la consulta a Supersalud';
            supCaido = true;
        }
    }

    // Los nombres y los apellidos se toman completos de UNA sola fuente (Comprobador primero)
    const persona = {};
    [base, sup].forEach((fuente) => {
        if (!fuente) return;
        if (!persona.nombre1 && fuente.nombre1) {
            persona.nombre1 = fuente.nombre1;
            persona.nombre2 = fuente.nombre2;
        }
        if (!persona.apellido1 && fuente.apellido1) {
            persona.apellido1 = fuente.apellido1;
            persona.apellido2 = fuente.apellido2;
        }
        if (!persona.fecha && fuente.fecha) persona.fecha = fuente.fecha;
    });

    if (sup && !motivoSexo) {
        const apBase = base ? (base.apellido1 + ' ' + base.apellido2) : '';
        const apSup  = sup.apellido1 + ' ' + sup.apellido2;
        if (!sup.sexo) {
            motivoSexo = 'Supersalud no entregó un sexo válido';
        } else if (!base) {
            motivoSexo = 'no se pudo verificar la persona con el Comprobador de Derechos';
        } else if (!sup.numeroOk) {
            motivoSexo = 'el número de documento de Supersalud no coincide';
        } else if (!base.apellido1 || normalizarApellidos(apBase) !== normalizarApellidos(apSup)) {
            motivoSexo = 'los apellidos de Supersalud no coinciden con los del Comprobador';
        } else {
            persona.sexo = sup.sexo;
        }
    }

    // Solo si Supersalud está caído se acepta sin fecha
    const completa  = persona.nombre1 && persona.apellido1 && persona.fecha;
    const aceptable = supCaido ? (persona.nombre1 && persona.apellido1) : completa;
    return { persona: aceptable ? persona : null, motivoSexo };
}

function showManualAlert() {
    alert('No se encontró la cédula o hubo un error. Por favor, llena los campos manualmente.');
}

async function tryAutofill() {
    const c = campos();
    if (!c.num_doc) return;

    const cedula = (c.num_doc.value || '').trim();
    if (!cedula || !/^\d+$/.test(cedula)) return;
    if (running) { scheduleAutofill(); return; }

    const tipoDoc = c.tipo_doc ? String(c.tipo_doc.value || '') : '';

    const clave = tipoDoc + '|' + cedula;
    if (clave === lastClave) return;

    lastClave = clave;
    running = true;
    quitarAviso(CLASE_AVISO_SEXO);
    quitarAviso(CLASE_AVISO_FECHA);

    try {
        const { persona, motivoSexo } = await buscarPersona(cedula, tipoDoc);
        if (!persona) {
            showManualAlert();
            return;
        }

        autocompletando = true;
        try {
            const f = campos();
            setValue(f.nombre1,   persona.nombre1   || '');
            setValue(f.nombre2,   persona.nombre2   || '');
            setValue(f.apellido1, persona.apellido1 || '');
            setValue(f.apellido2, persona.apellido2 || '');

            if (persona.fecha) {
                setValue(f.fecha_nacimiento, persona.fecha);
            } else {
                mostrarAvisoFecha();
            }

            const sexoLleno = setValueSiExiste(f.sexo, persona.sexo);
            if (sexoLleno) {
                aplicarSexo(true, persona.fecha);
            } else {
                mostrarAvisoSexo(motivoSexo || 'la opción de sexo no existe en el formulario');
            }
        } finally {
            autocompletando = false;
        }
    } catch (e) {
        console.warn('[Autocompletar cédula] Error:', e);
        showManualAlert();
    } finally {
        running = false;
    }
}

function scheduleAutofill() {
    clearTimeout(timerAutofill);
    timerAutofill = setTimeout(tryAutofill, 2500);
}

// ─────────────────────────────────────────────
// LISTENERS
// ─────────────────────────────────────────────
function iniciarListeners() {

    // Cambio de tipo_doc → reset forzado de nacionalidad y PDI
    const tipoDoc = document.querySelector('#valorControl22090');
    if (tipoDoc) {
        tipoDoc.addEventListener('change', () => {
            aplicarTipoDoc(tipoDoc.value, true);
        });
    }

    // Cambio de sexo → reset forzado de género/orientación/identidad
    const sexo = document.querySelector('#valorControl22100');
    if (sexo) {
        sexo.addEventListener('change', () => {
            if (!autocompletando) quitarAviso(CLASE_AVISO_SEXO);
            aplicarSexo(true);
        });
    }

    // Marcar como "manual" los campos auto cuando el usuario los cambia
    const idsAutoProtegidos = [
        '#valorControl22098', // nacionalidad
        '#valorControl22104', // etnia
        '#valorControl22102', // genero
        '#valorControl23735', // orientacion
        '#valorControl23736', // identidad_genero
        '#valorControl22112', // pdi
        '#valorControl22114', // pio
        '#valorControl22220','#valorControl22221','#valorControl22222',
        '#valorControl22223','#valorControl22224','#valorControl22225',
        '#valorControl22226','#valorControl22227','#valorControl22228',
        '#valorControl22230'
    ];

    idsAutoProtegidos.forEach(id => {
        const el = document.querySelector(id);
        if (el) {
            el.addEventListener('change', () => {
                camposManual.add(el.id);
                el.style.backgroundColor = '';
            });
        }
    });

    // Debounce 900ms para número de documento
    const numDoc = document.querySelector('#valorControl22091');
    if (numDoc) {
        numDoc.addEventListener('input', () => {
            clearTimeout(timerDoc);
            numDoc.style.border = '';
            ultimoError = '';
            timerDoc = setTimeout(validarNumDoc, 900);
        });
    }

    // Debounce 900ms para teléfono
    const tel = document.querySelector('#valorControl22218');
    if (tel) {
        tel.addEventListener('input', () => {
            clearTimeout(timerTel);
            tel.style.border = '';
            ultimoError = '';
            timerTel = setTimeout(validarTelefono, 900);
        });
    }

    // Autocompletar: al escribir el documento o cambiar el tipo de documento
    ['blur', 'change', 'keyup'].forEach((ev) => {
        document.addEventListener(ev, (e) => {
            const id = e.target && e.target.id;
            if (!id) return;
            if (id === 'valorControl22091') {
                scheduleAutofill();
            } else if (id === 'valorControl22090' && ev === 'change') {
                scheduleAutofill();
            }
        }, true);
    });
}

// ─────────────────────────────────────────────
// LOOP — solo lógica que no depende de escritura activa
// ─────────────────────────────────────────────
setInterval(() => {
    const c = campos();
    if (!c.tipo_doc) return;

    aplicarTipoDoc(c.tipo_doc.value, false);
    aplicarSexo(false);
    aplicarCamposAuto();
    setTimeout(controlarGestacion, 200);
    validarFechaVsEdad();
    validarEdadVsDocumento();
    resaltarCamposObligatorios();

}, 400);

iniciarListeners();

})();
