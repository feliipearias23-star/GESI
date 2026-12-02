// ==UserScript==
// @name         SESIONES COMUNITARIO full
// @namespace    https://gesiapps.saludcapital.gov.co/GESI_sistemas/GESI_Form*
// @version      2.1
// @description  Autocompleta campos de Comunitario y marca automáticamente las sesiones de asistencia (multi-persona)
// @author       You
// @match        https://gesiapps.saludcapital.gov.co/GESI_sistemas/GESI_Form*
// @icon         data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function() {
    'use strict';

    let bgSuccess = "rgba(50, 200, 150, 0.2)";

    function setValueAndNotify(campo, valor) {
        if (!campo) return;
        campo.value = valor;
        campo.style.backgroundColor = bgSuccess;
        campo.dispatchEvent(new Event('input', { bubbles: true }));
        campo.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // ===================== BLOQUE 1: Autocompletado de campos =====================
    try{
        let tipo_doc = document.querySelector('#valorControl19387');
        let sexo = document.querySelector('#valorControl19389');
        let genero = document.querySelector('#valorControl19390');
        let orientacion = document.querySelector('#valorControl19391');
        let identidad_genero = document.querySelector('#valorControl19392');
        let etnia = document.querySelector('#valorControl19395');
        let pais = document.querySelector('#valorControl19394');
        let pob_dif = document.querySelector('#valorControl19397');
        let Pob_inclusion = document.querySelector('#valorControl19398');
        let categoria_discapacidad = document.querySelector('#valorControl19399');
        let etapa_gestacion = document.querySelector('#valorControl19400');
        let canalizacion = document.querySelector('#valorControl19404');
        let porquenosecanalizo = document.querySelector('#valorControl19405');
        let ocupacion = document.querySelector('#valorControl19401');
        // TODO: reemplazar el selector por el ID real del control "rol" cuando lo tengas.
        let rol = document.querySelector('#valorControlROL_PENDIENTE');

            const DEBOUNCE_TIPO_DOC = 700;

            let ultimoValorVistoTipoDoc = tipo_doc ? tipo_doc.value : '';
            let timeoutTipoDoc = null;
            let ultimoTipoDocAplicado = tipo_doc ? tipo_doc.value : '';
            let ultimoSexo    = sexo ? sexo.value : '';

            function aplicarLogicaTipoDoc(docActual) {
                if (docActual === ultimoTipoDocAplicado) return;
                ultimoTipoDocAplicado = docActual;
                const v = parseInt(docActual, 10);
                if ([59, 60, 61].includes(v)) {
                    tipo_doc.style.backgroundColor = bgSuccess;
                    setValueAndNotify(etnia, '84');
                    setValueAndNotify(pais, '50');
                    setValueAndNotify(pob_dif, '2620');
                    setValueAndNotify(Pob_inclusion, '4048');
                    setValueAndNotify(categoria_discapacidad, '3822');
                    setValueAndNotify(etapa_gestacion, '3785');
                    setValueAndNotify(canalizacion, '959');
                    setValueAndNotify(porquenosecanalizo, '4517');
                    setValueAndNotify(ocupacion, '1063');
                    if (rol) setValueAndNotify(rol, '');
                }
                if ([62, 63, 64, 65, 66, 2482, 1640, 1639].includes(v)) {
                    setValueAndNotify(etnia, '84');
                    setValueAndNotify(pais, '236');
                    setValueAndNotify(pob_dif, '4051');
                    setValueAndNotify(Pob_inclusion, '4048');
                    setValueAndNotify(categoria_discapacidad, '3822');
                    setValueAndNotify(etapa_gestacion, '3785');
                    setValueAndNotify(canalizacion, '959');
                    setValueAndNotify(porquenosecanalizo, '4517');
                    setValueAndNotify(ocupacion, '1063');
                    if (rol) setValueAndNotify(rol, '');
                }
            }

            setInterval(function() {
                if (!tipo_doc || !sexo) return;

                const docActual  = tipo_doc.value;
                const sexoActual = sexo.value;

                if (docActual !== ultimoValorVistoTipoDoc) {
                    ultimoValorVistoTipoDoc = docActual;

                    if (timeoutTipoDoc) clearTimeout(timeoutTipoDoc);
                    timeoutTipoDoc = setTimeout(() => aplicarLogicaTipoDoc(tipo_doc.value), DEBOUNCE_TIPO_DOC);
                }

                if (sexoActual !== ultimoSexo) {
                    ultimoSexo = sexoActual;
                    const docValue = tipo_doc.value;
                    if (docValue === '59') {
                        if (sexoActual === '67') {
                            sexo.style.backgroundColor = bgSuccess;
                            setValueAndNotify(genero, '70');
                            setValueAndNotify(orientacion, '4024');
                            setValueAndNotify(identidad_genero, '4515');
                        } else if (sexoActual === '68') {
                            sexo.style.backgroundColor = bgSuccess;
                            setValueAndNotify(genero, '71');
                            setValueAndNotify(orientacion, '4024');
                            setValueAndNotify(identidad_genero, '4514');
                        }
                    } else if (sexoActual === '67' || sexoActual === '68') {
                        setValueAndNotify(genero, '4513');
                        sexo.style.backgroundColor = bgSuccess;
                        setValueAndNotify(orientacion, '4028');
                        setValueAndNotify(identidad_genero, '4020');
                    }
                }

            }, 400);

        } catch (error) {
            console.error(error);
        }

    // ===================== BLOQUE 2: Auto Sesión Asistencia =====================
    (function autoSesion() {
        'use strict';

        const camposSesion = [
            { id: 'valorControl19264' },
            { id: 'valorControl19285' },
            { id: 'valorControl19305' },
            { id: 'valorControl19325' },
        ];
        const IDS_SESION = ['19264', '19285', '19305', '19325'];

        const mapaAsistencia = {
            '1':  '4307', '2':  '4422', '3':  '4424', '4':  '4426',
            '5':  '4428', '6':  '4430', '7':  '4432', '8':  '4434',
            '9':  '4462', '10': '4464', '11': '4466', '12': '4468',
            '13': '4470', '14': '4472', '15': '4474', '16': '4476',
            '17': '4478', '18': '4480', '19': '4482', '20': '4484',
            '21': '4486', '22': '4488', '23': '4490', '24': '4492',
            '25': '4494', '26': '4496', '27': '4498', '28': '4500',
            '29': '4502', '30': '4504', '31': '4836', '32': '4838',
            '33': '4840', '34': '4842', '35': '4844', '36': '4846',
            '37': '4848', '38': '4850', '39': '4852', '40': '4854',
            '41': '4856', '42': '4858', '43': '4860', '44': '4862',
            '45': '4864', '46': '4866', '47': '4868', '48': '4870',
            '49': '4901', '50': '4903',
        };

        const ID_LISTBOX_BASE = 'valorControl19403';
        const KEY_HISTORIAL   = 'auto_sesion_historial';
        const KEY_CONSECUTIVO = 'auto_sesion_consecutivo';
        const KEY_PUSO_SCRIPT = 'auto_sesion_puso_script';
        const KEY_QUITADOS    = 'auto_sesion_quitados';
        const ID_BOTON_ACTUALIZAR = 'botonActualizarInformacion';

        function obtenerHistorial() {
            try { return JSON.parse(localStorage.getItem(KEY_HISTORIAL) || '[]'); } catch { return []; }
        }
        function obtenerPuestoScript() {
            try { return JSON.parse(localStorage.getItem(KEY_PUSO_SCRIPT) || '[]'); } catch { return []; }
        }
        function obtenerQuitados() {
            try { return JSON.parse(localStorage.getItem(KEY_QUITADOS) || '[]'); } catch { return []; }
        }

        function guardarHistorial(sesionesNuevas) {
            const historialActual = obtenerHistorial();
            const combinado = [...new Set([...historialActual, ...sesionesNuevas])];
            combinado.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
            localStorage.setItem(KEY_HISTORIAL, JSON.stringify(combinado));
            console.log('Sesiones guardadas al actualizar:', combinado);
        }

        function limpiarHistorial() {
            [KEY_HISTORIAL, KEY_CONSECUTIVO, KEY_PUSO_SCRIPT, KEY_QUITADOS].forEach(k => localStorage.removeItem(k));
        }

        function verificarFichaNueva() {
            const consecutivo = document.querySelector('[id*="Consecutivo"], [name*="consecutivo"], [id*="consecutivo"]');
            if (!consecutivo) return;
            const valorActual   = (consecutivo.value || consecutivo.textContent || '').trim();
            const valorGuardado = localStorage.getItem(KEY_CONSECUTIVO);
            if (valorGuardado && valorActual !== valorGuardado) limpiarHistorial();
            if (valorActual) localStorage.setItem(KEY_CONSECUTIVO, valorActual);
        }

        function leerSesionesActuales() {
            const sesiones = [];
            camposSesion.forEach(({ id }) => {
                const campo = document.getElementById(id);
                if (!campo) return;
                const val = String(campo.value || '').trim();
                if (val && mapaAsistencia[val] && !sesiones.includes(val)) sesiones.push(val);
            });
            document.querySelectorAll('input').forEach(input => {
                const val = String(input.value || '').trim();
                const esIdSesion = IDS_SESION.some(idPart => input.id.includes(idPart));
                if (esIdSesion && val && mapaAsistencia[val] && !sesiones.includes(val)) sesiones.push(val);
            });
            sesiones.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
            return sesiones;
        }

        function modoInstitucion() {
            verificarFichaNueva();

            // Solo guarda cuando se hace clic en el botón de guardar/actualizar
            const boton = document.getElementById(ID_BOTON_ACTUALIZAR) || document.querySelector('[id*="Actualizar"], [id*="Guardar"]');
            if (boton && !boton.dataset.listenerSesiones) {
                boton.dataset.listenerSesiones = '1';
                boton.addEventListener('click', () => {
                    guardarHistorial(leerSesionesActuales());
                });
            }

            const campos = [];
            camposSesion.forEach(({ id }) => { const c = document.getElementById(id); if (c) campos.push(c); });
            document.querySelectorAll('input').forEach(input => {
                const esIdSesion = IDS_SESION.some(idPart => input.id.includes(idPart));
                if (esIdSesion && !campos.includes(input)) campos.push(input);
            });

            campos.forEach(campo => {
                ['input', 'change', 'keyup'].forEach(ev => {
                    campo.addEventListener(ev, () => {
                        console.log('Sesiones detectadas (sin guardar aún):', leerSesionesActuales());
                    });
                });
            });
        }

        function modoPersonas() {
            const historial = obtenerHistorial();
            if (historial.length === 0) return;

            const valoresAMarcar = historial.map(s => mapaAsistencia[String(s)]).filter(Boolean);
            const puestoScript   = obtenerPuestoScript();

            const listboxes = Array.from(document.querySelectorAll('select'))
                .filter(el => el.id && el.id.includes(ID_LISTBOX_BASE));

            listboxes.forEach(listbox => {
                const yaSeleccionados = Array.from(listbox.options)
                    .filter(opt => opt.selected).map(opt => opt.value);
                const noAsistioMarcados = Array.from(listbox.options)
                    .filter(opt => opt.selected && opt.text.includes('No asistió'))
                    .map(opt => opt.value);

                let huboCambio = false;
                listbox.querySelectorAll('option').forEach(op => {
                    if (yaSeleccionados.includes(op.value)) { op.selected = true; }
                    if (valoresAMarcar.includes(op.value) && !yaSeleccionados.includes(op.value)) {
                        const numSesion = op.text.match(/S(\d+)/i)?.[1];
                        const noAsistioEstaSesion = noAsistioMarcados.some(v => {
                            const opNo = listbox.querySelector(`option[value="${v}"]`);
                            return opNo?.text.match(/S(\d+)/i)?.[1] === numSesion;
                        });
                        if (!noAsistioEstaSesion) {
                            op.selected = true;
                            puestoScript.push(op.value);
                            huboCambio = true;
                        }
                    }
                });
                if (huboCambio) listbox.dispatchEvent(new Event('change', { bubbles: true }));
            });

            localStorage.setItem(KEY_PUSO_SCRIPT, JSON.stringify(puestoScript));
        }

        function detectar() {
            const enInstitucion = camposSesion.some(({ id }) => document.getElementById(id));
            const enPersonas    = Array.from(document.querySelectorAll('select'))
                .some(el => el.id && el.id.includes(ID_LISTBOX_BASE));

            if (enInstitucion) modoInstitucion();

            if (enPersonas) {
                function intentar(reintentos) {
                    const hayListbox = Array.from(document.querySelectorAll('select'))
                        .some(el => el.id && el.id.includes(ID_LISTBOX_BASE) && el.options.length > 1);
                    if (hayListbox) {
                        modoPersonas();
                    } else if (reintentos > 0) {
                        setTimeout(() => intentar(reintentos - 1), 600);
                    }
                }
                setTimeout(() => intentar(10), 500);
            }
        }

        if (document.readyState === 'complete') detectar();
        else window.addEventListener('load', detectar);

    })();
    // ===================== BLOQUE 3: VALIDACIONES NOMBRES / DOC =====================
    (function addValidations() {
        const $  = s => document.querySelector(s);
        const $$ = s => document.querySelectorAll(s);

        const NAME_SELECTORS = ['#valorControl19385', '#valorControl19386'];
        const DOC_SELECTOR = '#valorControl19388';
        const TIPO_DOC_SELECTOR = '#valorControl19387';
        const nameSanitizeRegex = /[^\p{L}\s'-]/gu;

        function attachNameFilters(selector) {
            Array.from($$(selector)).forEach(input => {
                if (!input) return;
                input.addEventListener('input', () => {
                    const old = input.value, cleaned = old.replace(nameSanitizeRegex, '');
                    if (old !== cleaned) {
                        input.value = cleaned;
                        input.style.border = '2px solid #e6a0a0';
                        input.style.background = '#fff5f5';
                        clearTimeout(input._nameValidTimer);
                        input._nameValidTimer = setTimeout(() => {
                            input.style.border = '';
                            input.style.background = '';
                        }, 1200);
                    }
                });
                input.addEventListener('keypress', ev => {
                    const ch = ev.key;
                    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
                    if (ch.length === 1 && !ch.match(/[\p{L}\s'-]/u)) ev.preventDefault();
                });
                input.addEventListener('paste', ev => {
                    ev.preventDefault();
                    const text = (ev.clipboardData || window.clipboardData).getData('text') || '';
                    const cleaned = text.replace(nameSanitizeRegex, '');
                    input.setRangeText(cleaned, input.selectionStart || 0, input.selectionEnd || 0, 'end');
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                });
            });
        }

        function attachDocFilter(selector, tipoDocSelector) {
            const input = $(selector);
            if (!input) return;

            const esAlfanumerico = () => {
                const tipoDoc = $(tipoDocSelector);
                return tipoDoc && ['65', '66'].includes(String(tipoDoc.value).trim());
            };

            input.addEventListener('input', () => {
                const regex = esAlfanumerico() ? /[^\p{L}\p{N}]/gu : /[^\p{N}]/gu;
                const old = input.value, cleaned = old.replace(regex, '');
                if (old !== cleaned) input.value = cleaned;
                input.style.border = '';
                input.style.background = '';
                const prev = input.parentNode ? input.parentNode.querySelector('.mensaje-doc') : null;
                if (prev) prev.remove();
            });

            input.addEventListener('paste', ev => {
                ev.preventDefault();
                const regex = esAlfanumerico() ? /[^\p{L}\p{N}]/gu : /[^\p{N}]/gu;
                const text = (ev.clipboardData || window.clipboardData).getData('text') || '';
                const cleaned = text.replace(regex, '');
                input.setRangeText(cleaned, input.selectionStart || 0, input.selectionEnd || 0, 'end');
                input.dispatchEvent(new Event('input', { bubbles: true }));
            });

            input.addEventListener('blur', () => {
                const val = (input.value || '').trim();
                const esAlfa = esAlfanumerico();
                const min = 6, max = esAlfa ? 11 : 10;
                const prev = input.parentNode ? input.parentNode.querySelector('.mensaje-doc') : null;
                if (prev) prev.remove();
                if (val.length === 0) return;
                if (val.length < min || val.length > max) {
                    input.style.border = '2px solid red';
                    input.style.background = '#fff0f0';
                    const div = document.createElement('div');
                    div.className = 'mensaje-doc';
                    div.textContent = `⚠ El documento debe tener entre ${min} y ${max} ${esAlfa ? 'caracteres' : 'números'} (actual: ${val.length}).`;
                    Object.assign(div.style, {
                        color: '#b30000',
                        background: '#ffe6e6',
                        padding: '6px',
                        marginTop: '4px',
                        border: '1px solid #ff9999',
                        borderRadius: '4px',
                        fontSize: '12px'
                    });
                    if (input.parentNode) input.parentNode.appendChild(div);
                }
            });

            const tipoDoc = $(tipoDocSelector);
            if (tipoDoc) {
                tipoDoc.addEventListener('change', () => {
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                });
            }
        }

        const EDAD_SELECTOR = '#valorControl19956';

        function attachDocAgeValidation(tipoDocSelector, edadSelector) {
            // RC: 60 (0-6 años) | TI: 61 (7-17 años) | CC: 59 (18+ años)
            // Cualquier otro valor de tipo_doc (extranjeros, etc.) no se valida.
            const RANGOS = {
                '59': { min: 18, max: Infinity, nombre: 'Cédula de Ciudadanía' },
                '60': { min: 0,  max: 6,        nombre: 'Registro Civil' },
                '61': { min: 7,  max: 17,       nombre: 'Tarjeta de Identidad' },
            };

            let ultimoTipoDoc = '';
            let ultimaEdad = '';

            function limpiarMensaje(input) {
                input.style.border = '';
                input.style.background = '';
                const prev = input.parentNode ? input.parentNode.querySelector('.mensaje-doc-edad') : null;
                if (prev) prev.remove();
            }

            function marcarCampo(input) {
                input.style.border = '2px solid red';
                input.style.background = '#fff0f0';
            }

            function mostrarMensaje(inputMensaje, otroInput, texto) {
                limpiarMensaje(inputMensaje);
                if (otroInput) limpiarMensaje(otroInput);
                marcarCampo(inputMensaje);
                if (otroInput) marcarCampo(otroInput);
                const div = document.createElement('div');
                div.className = 'mensaje-doc-edad';
                div.textContent = texto;
                Object.assign(div.style, {
                    color: '#b30000',
                    background: '#ffe6e6',
                    padding: '6px',
                    marginTop: '4px',
                    border: '1px solid #ff9999',
                    borderRadius: '4px',
                    fontSize: '12px'
                });
                if (inputMensaje.parentNode) inputMensaje.parentNode.appendChild(div);
            }

            function validar() {
                const tipoDocEl = document.querySelector(tipoDocSelector);
                const edadEl = document.querySelector(edadSelector);
                if (!tipoDocEl || !edadEl) return;

                const tipoDocVal = String(tipoDocEl.value || '').trim();
                const rango = RANGOS[tipoDocVal];

                if (!rango) { limpiarMensaje(tipoDocEl); limpiarMensaje(edadEl); return; } // extranjeros/otros: no se valida

                const edadVal = parseInt(edadEl.value, 10);
                if (isNaN(edadVal)) { limpiarMensaje(tipoDocEl); limpiarMensaje(edadEl); return; } // edad aún no calculada

                if (edadVal < rango.min || edadVal > rango.max) {
                    mostrarMensaje(edadEl, tipoDocEl, `⚠ ${rango.nombre} no corresponde con la edad (${edadVal} años).`);
                } else {
                    limpiarMensaje(tipoDocEl);
                    limpiarMensaje(edadEl);
                }
            }

            // La edad se llena sola (readonly) cuando se digita la fecha de nacimiento,
            // así que se vigila por polling en vez de depender de un solo evento.
            setInterval(() => {
                const tipoDocEl = document.querySelector(tipoDocSelector);
                const edadEl = document.querySelector(edadSelector);
                if (!tipoDocEl || !edadEl) return;

                const tipoDocActual = tipoDocEl.value;
                const edadActual = edadEl.value;

                if (tipoDocActual !== ultimoTipoDoc || edadActual !== ultimaEdad) {
                    ultimoTipoDoc = tipoDocActual;
                    ultimaEdad = edadActual;
                    validar();
                }
            }, 400);
        }

        function start() {
            NAME_SELECTORS.forEach(selector => attachNameFilters(selector));
            attachDocFilter(DOC_SELECTOR, TIPO_DOC_SELECTOR);
            attachDocAgeValidation(TIPO_DOC_SELECTOR, EDAD_SELECTOR);
        }

        if (document.readyState === 'complete') start();
        else window.addEventListener('load', start);
// ===================== BLOQUE 4: Sincronización institucional =====================
(function sincronizarCamposInstitucion() {
   const IDS_COPIAR = [
    'valorControl19228',
    'valorControl19231',
    'valorControl19232',
    'valorControl19233',
    'valorControl19234',
    'valorControl19235',
    'valorControl19236',
    'valorControl19237',
    'valorControl19239',
    'valorControl19240',
    'valorControl19241',
    'valorControl19242',
    'valorControl19243',
    'valorControl19244',
    'valorControl19245',
    'valorControl19246',
    'valorControl19247',
    'valorControl19249',
    'valorControl19255',
    'valorControl19256'
];
    // IMPORTANTE: el orden importa. Los selects "padre" deben ir antes que los "hijos".

    const ID_OCUPACION = 'valorControl19401';
    const VALOR_NO_APLICA = '1063';
    const ID_BOTON_GUARDAR = 'botonActualizarInformacion';
    const PREFIJO = 'sesiones_comunitario_institucion:';
    const VIGENCIA_DIAS = 10;               // los registros más viejos se borran solos
    const POLL_MS = 800;
    const ATTR_SUCIO = 'data-sinc-sucio';   // campo editado por el usuario y todavía sin guardar

    const WIN = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
    const SET_IDS = new Set(IDS_COPIAR);

    let fichaAnterior = '';
    let ocupacionCorrigiendo = false;
    const avisados = new Set();

    const obtenerFicha = () => {
        const campo = document.getElementById('Ficha_fic');
        return campo ? String(campo.value || '').trim() : '';
    };

    const nodos = id => Array.from(document.querySelectorAll('[id="' + id + '"]'));

    function leerDatos(ficha) {
        try { return JSON.parse(localStorage.getItem(PREFIJO + ficha) || '{}') || {}; }
        catch (e) { return {}; }
    }

    function guardarDatos(ficha, datos) {
        try {
            datos._t = Date.now();          // fecha del último guardado, para la limpieza
            localStorage.setItem(PREFIJO + ficha, JSON.stringify(datos));
        } catch (e) {}
    }

    // Borra los registros de fichas con más de VIGENCIA_DIAS días sin guardarse.
    // Los registros anteriores a esta versión (sin fecha) se marcan con la fecha de hoy
    // en lugar de borrarse. La ficha abierta nunca se borra.
    function limpiarRegistrosViejos() {
        try {
            const ahora = Date.now();
            const limite = ahora - VIGENCIA_DIAS * 86400000;
            const abierta = obtenerFicha();

            Object.keys(localStorage)
                .filter(k => k.indexOf(PREFIJO) === 0)
                .forEach(k => {
                    if (abierta && k === PREFIJO + abierta) return;

                    let d = null;
                    try { d = JSON.parse(localStorage.getItem(k)); } catch (e) { /* registro dañado */ }

                    if (!d || typeof d !== 'object') {
                        localStorage.removeItem(k);
                    } else if (!d._t) {
                        d._t = ahora;
                        localStorage.setItem(k, JSON.stringify(d));
                    } else if (d._t < limite) {
                        localStorage.removeItem(k);
                    }
                });
        } catch (e) { /* sin almacenamiento disponible */ }
    }

    function valorCampo(campo) {
        if (campo.multiple) {
            return Array.from(campo.options).filter(op => op.selected).map(op => op.value);
        }
        return campo.value;
    }

    const estaVacioValor = v => Array.isArray(v) ? v.length === 0 : v === '';

    function refrescarSelect2(el) {
        try {
            const c = document.getElementById('select2-' + el.id + '-container');
            if (c && !el.multiple && el.selectedIndex >= 0) {
                const op = el.options[el.selectedIndex];
                c.textContent = op ? op.text : '';
                c.title = op ? op.text : '';
            }
            const $ = WIN.jQuery;
            if ($ && $(el).data && $(el).data('select2')) $(el).trigger('change.select2');
        } catch (e) { /* sin Select2 */ }
    }

    // Devuelve true si el valor quedó aplicado; false si todavía no se puede
    // (por ejemplo, un select hijo cuyas opciones aún no han cargado).
    function asignarValor(campo, valor) {
        if (campo.tagName === 'SELECT') {
            const ops = Array.from(campo.options);
            if (campo.multiple) {
                const lista = Array.isArray(valor) ? valor : (valor ? [valor] : []);
                if (lista.some(v => !ops.some(o => o.value === v))) return false;
                ops.forEach(o => { o.selected = lista.includes(o.value); });
            } else {
                const v = valor == null ? '' : String(valor);
                if (v !== '' && !ops.some(o => o.value === v)) return false;   // la opción aún no existe
                campo.value = v;
            }
            refrescarSelect2(campo);
        } else {
            campo.value = valor == null ? '' : String(valor);
        }

        campo.dispatchEvent(new Event('input', { bubbles: true }));
        campo.dispatchEvent(new Event('change', { bubbles: true }));
        if (campo.tagName !== 'SELECT') {
            campo.dispatchEvent(new Event('keyup', { bubbles: true }));
            campo.dispatchEvent(new Event('blur', { bubbles: true }));
        }
        return true;
    }

    const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

    // Aplica lo guardado a las páginas, en el orden de IDS_COPIAR (padres primero).
    // Los campos que el usuario editó y aún no ha guardado NO se tocan.
    function aplicarDatos(datos) {
        IDS_COPIAR.forEach(id => {
            if (!Object.prototype.hasOwnProperty.call(datos, id)) return;
            const esperado = datos[id];

            nodos(id).forEach(campo => {
                if (campo.getAttribute(ATTR_SUCIO) === '1') return;   // edición sin guardar
                if (campo === document.activeElement) return;
                if (igual(valorCampo(campo), esperado)) return;

                const ok = asignarValor(campo, esperado);
                if (!ok && !avisados.has(id)) {
                    avisados.add(id);
                    console.log('[Sinc. institución] ' + id + ': la opción "' + esperado +
                        '" aún no existe en este select (depende de otro). Se reintenta en cada ciclo.');
                }
            });
        });
    }

    // Marca como "sin guardar" lo que cambia el usuario (no se copia a nada todavía)
    function marcarSucio(campo) {
        campo.setAttribute(ATTR_SUCIO, '1');
    }

    // Botón de guardar: lo de esta página pasa a ser el valor vigente y se copia a las demás
    function guardarAlActualizar(boton) {
        const ficha = obtenerFicha();
        if (!ficha) return;

        const datos = leerDatos(ficha);
        const formulario = boton.closest('form');

        IDS_COPIAR.forEach(id => {
            const campos = formulario
                ? Array.from(formulario.querySelectorAll('[id="' + id + '"]'))
                : nodos(id);

            // 1) un campo editado por el usuario (aunque lo haya dejado vacío)
            let campo = campos.find(c => c.getAttribute(ATTR_SUCIO) === '1');
            // 2) si no, uno visible con algo diligenciado
            if (!campo) {
                const conDato = campos.filter(c => !estaVacioValor(valorCampo(c)));
                campo = conDato.find(c => c.offsetParent !== null) || conDato[0];
            }
            if (campo) datos[id] = valorCampo(campo);

            // Lo de este formulario ya quedó guardado: deja de estar "sin guardar"
            campos.forEach(c => c.removeAttribute(ATTR_SUCIO));
        });

        guardarDatos(ficha, datos);
        setTimeout(() => aplicarDatos(datos), 100);
    }

    function fijarOcupacion() {
        nodos(ID_OCUPACION).forEach(campo => {
            if (campo.value !== VALOR_NO_APLICA) {
                ocupacionCorrigiendo = true;
                asignarValor(campo, VALOR_NO_APLICA);
                ocupacionCorrigiendo = false;
            }

            campo.style.pointerEvents = 'none';
            campo.setAttribute('tabindex', '-1');
            campo.setAttribute('aria-readonly', 'true');
        });
    }

    // ---- Eventos ----
    document.addEventListener('click', e => {
        const boton = e.target.closest && e.target.closest('#' + ID_BOTON_GUARDAR);
        if (boton) guardarAlActualizar(boton);
    }, true);

    // Cambios reales del usuario (isTrusted): solo se marcan, no se guardan
    ['input', 'change'].forEach(ev => document.addEventListener(ev, e => {
        const t = e.target;
        if (!t || !t.id || !e.isTrusted) return;
        if (SET_IDS.has(t.id)) marcarSucio(t);
    }, true));

    document.addEventListener('change', e => {
        if (ocupacionCorrigiendo) return;
        if (e.target && e.target.id === ID_OCUPACION) fijarOcupacion();
    }, true);

    document.addEventListener('mousedown', e => {
        if (e.target && e.target.id === ID_OCUPACION) e.preventDefault();
    }, true);

    document.addEventListener('keydown', e => {
        if (e.target && e.target.id === ID_OCUPACION) e.preventDefault();
    }, true);

    // ---- Ciclo ----
    function procesar() {
        const ficha = obtenerFicha();

        if (!ficha) {
            fijarOcupacion();
            return;
        }

        if (fichaAnterior && ficha !== fichaAnterior) {
            IDS_COPIAR.forEach(id => {
                nodos(id).forEach(campo => {
                    campo.removeAttribute(ATTR_SUCIO);
                    asignarValor(campo, campo.multiple ? [] : '');
                });
            });
            avisados.clear();
        }
        fichaAnterior = ficha;

        // Se aplica en cada ciclo: cubre páginas nuevas y selects hijos que cargan después
        aplicarDatos(leerDatos(ficha));
        fijarOcupacion();
    }

    // Diagnóstico: en la consola escribir  sincInstitucionDiagnostico()
    WIN.sincInstitucionDiagnostico = function () {
        const ficha = obtenerFicha();
        const datos = leerDatos(ficha);
        console.table(IDS_COPIAR.map(id => {
            const l = nodos(id);
            return {
                id: id,
                nodos: l.length,
                guardado: JSON.stringify(datos[id]),
                actual: l[0] ? JSON.stringify(valorCampo(l[0])) : '(no existe)',
                sinGuardar: l.some(n => n.getAttribute(ATTR_SUCIO) === '1')
            };
        }));
        console.log('Ficha:', ficha, '| Último guardado:', datos._t ? new Date(datos._t).toLocaleString() : '(sin fecha)');
    };

    limpiarRegistrosViejos();
    setInterval(procesar, POLL_MS);
    procesar();
})();
    })();
})();
