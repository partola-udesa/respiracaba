/* =====================================================================
   RESPIRA — Comportamiento de la app
   Todo lo que PASA cuando el runner toca algo (= el modo Prototype de Figma,
   pero con memoria y lógica). Está ordenado como el recorrido del usuario.

   Dónde entra la IA: buscá "[API IA]" en este archivo. Las que dicen
   FUERA DE ALCANCE son ideas que se decidió no hacer por ahora (ver decisiones.md).
   ===================================================================== */

/* ---------- 1. ESTADO: la memoria de la app ----------
   Tip: en la consola de Chrome (Cmd + Opción + J) escribí  estado  y Enter para verla. */
const estado = {
  pantalla: 'splash',
  historial: [],
  perfil:   { nombre: '', apellido: '', foto: null, nivel: null, nivelPuntaje: null, nivelExplicacion: null, nivelFuente: null, respuestasNivel: {}, objetivo: null, alergias: [] },
  busqueda: { partida: null, llegada: null, circular: false, km: null, programar: false, fecha: null, hora: null },
  condiciones: new Set(CONDICIONES.filter(c => c.elegida).map(c => c.id)),
  origen: {},              // v11: de dónde vino cada condición: 'base' | 'perfil' | 'contanos' | 'manual'
  condicionesTocadas: false,   // si el runner o el "Contanos" ya eligieron, el perfil no las pisa
  clima: undefined,        // la hora del pronóstico de la salida (Open-Meteo); null = se pidió y no vino
  recorridos: [],          // las tres opciones calculadas
  elegido: 0,              // índice de la opción elegida en el mapa / la lista
  corrida:  { sensacion: null, cumplio: null, ambiente: [], comentario: '' }
};
window.estado = estado;

let perfilGuardado = null;
try { perfilGuardado = JSON.parse(localStorage.getItem('respira-perfil')); } catch (e) { perfilGuardado = null; }
if (perfilGuardado) Object.assign(estado.perfil, perfilGuardado);
function guardarPerfil() { try { localStorage.setItem('respira-perfil', JSON.stringify(estado.perfil)); } catch (e) { /* modo privado */ } }

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const conComa = (n, d = 1) => Number(n).toFixed(d).replace('.', ',');   // 5 → "5,0"
const pantallaActual = () => document.getElementById(estado.pantalla);
const icono = (id, clase = '') => `<svg class="icono ${clase}"><use href="#i-${id}"/></svg>`;
const escapar = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- 2. ENCABEZADO flotante (volver · RESPIRA · menú) ---------- */
$$('.pantalla[data-encabezado]').forEach(p => p.insertAdjacentHTML('afterbegin', `
  <header class="header">
    <button class="circulo vidrio" data-volver aria-label="Volver">${icono('volver')}</button>
    <span class="header__marca">RESPIRA</span>
    <button class="circulo vidrio" data-abrir-menu aria-label="Abrir menú" aria-controls="menu" aria-expanded="false">${icono('menu')}</button>
  </header>`));
function dibujarAvatares() {
  const p = estado.perfil;
  $('#menu-avatar').innerHTML = p.foto ? `<img src="${p.foto}" alt="">` : icono('perfil');   // v15: la foto va en la tarjeta del menú
}

/* ---------- 3. NAVEGACIÓN ----------
   irA('inicio') = "Navigate to". volver() = "Back" (también con el gesto atrás del celular y con Esc). */
const selectores = [];   // ruedas y balanza: se acomodan cuando aparece su pantalla
const alMostrar = {};    // cosas que hay que hacer cuando aparece una pantalla (p. ej. ajustar el mapa)

function mostrar(id, { atras = false } = {}) {
  if (typeof cerrarAyuda === 'function') cerrarAyuda();   // el globo ⓘ no queda abierto al cambiar de pantalla
  if (globalThis.cerrarPin) cerrarPin();                    // ni el mapa de "marcá en el mapa" 
  if (globalThis.cerrarMenu) cerrarMenu();                  // ni el menú (v15)
  $$('.pantalla').forEach(p => { p.hidden = (p.id !== id); });
  estado.pantalla = id;
  const pantalla = pantallaActual();
  pantalla.classList.toggle('saliendo-atras', atras);
  const sinVolver = pantalla.hasAttribute('data-sin-volver') || estado.historial.length === 0;
  pantalla.querySelectorAll('[data-volver]').forEach(b => b.classList.toggle('invisible', sinVolver));
  pantalla.querySelectorAll('.contenido').forEach(c => { c.scrollTop = 0; });
  const propios = selectores.filter(r => pantalla.contains(r.lugar));
  propios.forEach(r => r.control.sincronizar());
  requestAnimationFrame(() => propios.forEach(r => r.control.sincronizar()));   // otra vez cuando ya tienen ancho
  if (alMostrar[id]) alMostrar[id]();
}

function irA(id, { reemplazar = false } = {}) {
  if (!document.getElementById(id)) { console.warn(`La pantalla "${id}" todavía no existe.`); return; }
  if (id === estado.pantalla) return;
  if (!reemplazar && estado.historial[estado.historial.length - 1] === id) return volver();   // ir a la anterior = volver
  if (reemplazar) history.replaceState({ pantalla: id }, '');
  else { estado.historial.push(estado.pantalla); history.pushState({ pantalla: id }, ''); }
  mostrar(id);
}

function volver() {
  cerrarFlotantes();
  if (estado.historial.length) history.back();  // dispara "popstate"
}
window.addEventListener('popstate', () => { if (estado.historial.length) mostrar(estado.historial.pop(), { atras: true }); });

function irAlInicio() {
  estado.historial = [];
  history.replaceState({ pantalla: 'inicio' }, '');
  mostrar('inicio');
}

document.addEventListener('click', e => {
  const ir = e.target.closest('[data-ir]');
  if (ir) return irA(ir.dataset.ir);
  if (e.target.closest('[data-volver]')) return volver();
});

/* ---------- 4. TECLADO (compu) ----------
   Enter = acción principal de la pantalla (botón con data-enter). Esc = cerrar lo abierto o volver. */
document.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    if (estado.pantalla === 'splash') { e.preventDefault(); return salirDelSplash(); }
    if (e.defaultPrevented) return;
    const etiqueta = e.target.tagName;
    if (['BUTTON', 'SELECT', 'TEXTAREA', 'A'].includes(etiqueta) || e.target.getAttribute('role') === 'button') return;
    const principal = globalThis.pinAbierto && pinAbierto() ? $('#pin-usar') : pantallaActual().querySelector('[data-enter]');
    if (principal && !principal.disabled) { e.preventDefault(); principal.click(); }
  }
  if (e.key === 'Escape') { e.preventDefault(); if (!cerrarFlotantes()) volver(); }
});

/* ---------- 5. PIEZAS QUE SE REPITEN ---------- */

// 5·0. Dictado por voz. Se usa en el comentario al terminar la corrida.
// v18: primero el reconocimiento del navegador (Chrome y Safari, en la compu y en Android). Si el navegador no lo tiene
// (Chrome en iPhone, navegadores dentro de otras apps) o el servicio no está disponible (por ejemplo, el dictado de iOS
// apagado), se graba el audio y se pasa a texto con Whisper en Groq ([API IA] tarea "transcribir").
const Reconocimiento = window.SpeechRecognition || window.webkitSpeechRecognition;
const puedeGrabar = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
const MAX_GRABACION_S = 120;
const UMBRAL_VOZ = 0.01;   // v20: volumen (RMS) por debajo del cual se considera que no se habló
function conectarDictado(boton, texto, aviso, alTerminar) {
  let dictado = null, dijo = false, fallo = false, usarWhisper = !Reconocimiento, grabacion = null;
  const avisar = t => { aviso.hidden = !t; aviso.textContent = t || ''; };
  const sumar = t => { if (t) texto.value = (texto.value ? texto.value.trim() + ' ' : '') + t; };

  // Con Whisper: grabar, y al tocar de nuevo (o a los 2 minutos) mandar el audio a transcribir
  async function grabar() {
    if (!puedeGrabar()) return avisar('Tu navegador no permite dictar. Escribilo, por favor.');
    // v20: el medidor de volumen se crea en el mismo toque (si no, el iPhone lo deja en pausa)
    const Contexto = window.AudioContext || window.webkitAudioContext;
    let medidor = null;
    try { if (Contexto) { medidor = { ctx: new Contexto(), max: 0 }; medidor.ctx.resume && medidor.ctx.resume(); } } catch (_) { medidor = null; }
    let flujo;
    try { flujo = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { if (medidor) medidor.ctx.close(); return avisar(e.name === 'NotAllowedError' ? 'Para dictar, permití el uso del micrófono.' : 'No se pudo usar el micrófono. Probá de nuevo.'); }
    // Mientras graba, se guarda el volumen más alto (RMS de 0 a 1): si nunca pasa del umbral, no hubo voz
    if (medidor) {
      try {
        const an = medidor.ctx.createAnalyser(); an.fftSize = 1024;
        medidor.ctx.createMediaStreamSource(flujo).connect(an);
        const buf = new Float32Array(an.fftSize);
        medidor.intervalo = setInterval(() => {
          an.getFloatTimeDomainData(buf);
          let suma = 0; for (const v of buf) suma += v * v;
          medidor.max = Math.max(medidor.max, Math.sqrt(suma / buf.length));
        }, 100);
      } catch (_) { medidor = null; }
    }
    const tipo = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    const rec = new MediaRecorder(flujo, tipo ? { mimeType: tipo } : undefined), partes = [];
    grabacion = { rec, flujo, inicio: Date.now(), tope: setTimeout(() => terminar(), MAX_GRABACION_S * 1000) };
    rec.ondataavailable = e => { if (e.data && e.data.size) partes.push(e.data); };
    rec.onstop = async () => {
      flujo.getTracks().forEach(t => t.stop());
      boton.setAttribute('aria-pressed', 'false');
      const audio = new Blob(partes, { type: (rec.mimeType || tipo || 'audio/webm') });
      // v20: sin voz, no se manda (Whisper inventa frases como "Gracias." en el silencio). Solo si el medidor
      // anduvo de verdad: si quedó en pausa (max = 0), se manda igual y decide el servidor.
      const nivel = medidor ? medidor.max : null;
      if (medidor) { clearInterval(medidor.intervalo); medidor.ctx.close(); }
      if (audio.size < 1000 || (nivel !== null && nivel > 0 && nivel < UMBRAL_VOZ)) return avisar('No escuchamos tu voz. Probá de nuevo, más cerca del micrófono.');
      avisar('Pasando tu voz a texto…');
      boton.disabled = true;
      try {
        const t = await RespiraIA.transcribir(audio);
        sumar(t); avisar(t ? '' : 'No entendimos lo que dijiste. Probá de nuevo, más cerca del micrófono.');
        if (t && alTerminar) alTerminar();
      } catch (e) { avisar(e.message); }
      boton.disabled = false;
    };
    rec.start();
    boton.setAttribute('aria-pressed', 'true');
    avisar('Grabando… tocá de nuevo para terminar.');
  }
  function terminar() {
    if (!grabacion) return;
    clearTimeout(grabacion.tope);
    const { rec } = grabacion; grabacion = null;
    if (rec.state !== 'inactive') rec.stop();
  }

  boton.addEventListener('click', () => {
    if (grabacion) return terminar();
    if (usarWhisper) return grabar();
    if (dictado) { dictado.stop(); return; }
    dictado = new Reconocimiento();
    dictado.lang = 'es-AR'; dictado.interimResults = false; dijo = false; fallo = false;
    const base = texto.value;
    dictado.onresult = e => { dijo = true; texto.value = (base ? base + ' ' : '') + [...e.results].map(r => r[0].transcript).join(' '); };
    dictado.onerror = e => {
      fallo = true;
      if (e.error === 'not-allowed') return avisar('Para dictar, permití el uso del micrófono.');
      // El dictado del navegador no está disponible acá: de ahora en más se usa Whisper (hace falta otro toque para grabar)
      if (['service-not-allowed', 'network', 'language-not-supported', 'audio-capture'].includes(e.error) && puedeGrabar()) {
        usarWhisper = true; return avisar('Tocá de nuevo el micrófono para dictar.');
      }
      avisar('No se pudo usar el micrófono. Probá de nuevo.');
    };
    dictado.onend = () => { dictado = null; boton.setAttribute('aria-pressed', 'false'); if (!fallo) avisar(''); if (dijo && alTerminar) alTerminar(); };
    boton.setAttribute('aria-pressed', 'true'); avisar('Te escuchamos… tocá de nuevo para terminar.');
    dictado.start();
  });
}

// 5a. Chips: data-tipo="uno" (una opción) o "varios" (varias). Guardan en el estado según data-grupo.
const DESTINO_CHIPS = { alergias: () => estado.perfil, sensacion: () => estado.corrida, cumplio: () => estado.corrida };
$$('[data-grupo]').forEach(grupo => grupo.addEventListener('click', e => {
  const chip = e.target.closest('[data-valor]');
  if (!chip) return;
  const nombre = grupo.dataset.grupo, destino = DESTINO_CHIPS[nombre]();
  const estaba = chip.getAttribute('aria-pressed') === 'true';
  if (grupo.dataset.tipo === 'uno') {
    grupo.querySelectorAll('[data-valor]').forEach(c => c.setAttribute('aria-pressed', 'false'));
    chip.setAttribute('aria-pressed', String(!estaba));
    destino[nombre] = estaba ? null : chip.dataset.valor;
  } else {
    chip.setAttribute('aria-pressed', String(!estaba));
    // "Ninguna" (alergias) no se puede combinar con las demás
    if (chip.dataset.valor === 'ninguna' && !estaba) grupo.querySelectorAll('[data-valor]:not([data-valor="ninguna"])').forEach(c => c.setAttribute('aria-pressed', 'false'));
    else if (chip.dataset.valor !== 'ninguna' && !estaba) grupo.querySelector('[data-valor="ninguna"]')?.setAttribute('aria-pressed', 'false');
    destino[nombre] = [...grupo.querySelectorAll('[aria-pressed="true"]')].map(c => c.dataset.valor);
  }
}));
function marcarChips(grupo, valores) {
  const lista = [].concat(valores || []);
  $$(`[data-grupo="${grupo}"] [data-valor]`).forEach(c => c.setAttribute('aria-pressed', String(lista.includes(c.dataset.valor))));
}

// 5b. Globos de información (ícono "i").
$$('.info__boton').forEach(b => b.addEventListener('click', e => {
  e.stopPropagation();
  const globo = document.getElementById(b.getAttribute('aria-controls'));
  globo.hidden = !globo.hidden;
  b.setAttribute('aria-expanded', String(!globo.hidden));
}));

// 5c. Ruedas de números y balanza.
function crearSelector(tipo, nombre, opciones) {
  const lugar = document.querySelector(`[data-${tipo}="${nombre}"]`);
  const control = tipo === 'balanza' ? RespiraSelectores.balanza(lugar, opciones) : RespiraSelectores.ruedaHorizontal(lugar, opciones);
  selectores.push({ lugar, control });
  return control;
}
const rango = (desde, hasta, paso = 1) => Array.from({ length: Math.round((hasta - desde) / paso) + 1 }, (_, i) => Math.round((desde + i * paso) * 100) / 100);

// 5d. Cerrar todo lo flotante (sugerencias, globos, hoja abierta). Devuelve true si cerró algo.
function cerrarFlotantes() {
  let cerro = false;
  if (globalThis.cerrarMenu && cerrarMenu()) return true;   // v15: si el menú está abierto, Esc solo cierra el menú
  $$('.sugerencias:not([hidden]), .info__globo:not([hidden])').forEach(el => { el.hidden = true; cerro = true; });
  if (cerrarAyuda()) cerro = true;
  if (globalThis.cerrarPin && cerrarPin()) cerro = true;
  $$('.info__boton').forEach(b => b.setAttribute('aria-expanded', 'false'));
  $$('[role="combobox"]').forEach(i => i.setAttribute('aria-expanded', 'false'));
  if (estado.pantalla === 'detalle' && hojaDetalle.abierta) { hojaDetalle.alternar(false); cerro = true; }
  return cerro;
}
document.addEventListener('click', e => {
  if (!e.target.closest('.info__boton, .info__globo')) $$('.info__globo').forEach(g => g.hidden = true);
  if (!e.target.closest('.ayuda, #globo-ayuda')) cerrarAyuda();
});

/* 5·1. ⓘ AYUDA (devolución de la Entrega 3): las variables de respirabilidad se muestran interpretadas
   ("Tranquilo", "Muy verde") y el dato duro queda a un toque, en un globo que no le quita lugar al runner.
   Uso: ayuda('texto del globo') → devuelve el botón ⓘ. */
const ayuda = (texto, etiqueta = 'Ver el dato') => `<button class="ayuda" type="button" data-ayuda="${escapar(texto)}" aria-label="${escapar(etiqueta)}" aria-expanded="false">${icono('info')}</button>`;
document.body.insertAdjacentHTML('beforeend', '<div class="globo-ayuda" id="globo-ayuda" role="tooltip" hidden></div>');
function cerrarAyuda() { const g = $('#globo-ayuda'); if (!g || g.hidden) return false; g.hidden = true; $$('.ayuda[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false')); return true; }
document.addEventListener('click', e => {
  const b = e.target.closest('.ayuda'); if (!b) return;
  e.stopPropagation();
  const g = $('#globo-ayuda'), abierto = b.getAttribute('aria-expanded') === 'true';
  cerrarAyuda(); if (abierto) return;
  g.textContent = b.dataset.ayuda; g.hidden = false; b.setAttribute('aria-expanded', 'true');
  const app = $('#app').getBoundingClientRect(), r = b.getBoundingClientRect();
  const ancho = Math.min(260, app.width - 32);
  g.style.width = ancho + 'px';
  g.style.left = Math.max(app.left + 16, Math.min(r.left + r.width / 2 - ancho / 2, app.right - 16 - ancho)) + 'px';
  const arriba = r.top - g.offsetHeight - 8;
  g.style.top = (arriba > app.top + 60 ? arriba : r.bottom + 8) + 'px';
}, true);

/* ---------- 6. COMPLETÁ TU PERFIL: foto + nombre y apellido ---------- */
// La foto se achica a 256 px y se guarda en el teléfono (no se sube a ningún lado).
$('#foto-archivo').addEventListener('change', e => {
  const archivo = e.target.files && e.target.files[0];
  if (!archivo) return;
  const img = new Image();
  img.onload = () => {
    const lado = 256, c = document.createElement('canvas'); c.width = c.height = lado;
    const m = Math.min(img.width, img.height);
    c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, lado, lado);
    estado.perfil.foto = c.toDataURL('image/jpeg', 0.82);
    URL.revokeObjectURL(img.src);
    dibujarFoto(); dibujarAvatares();
  };
  img.src = URL.createObjectURL(archivo);
});
function dibujarFoto() {
  const p = estado.perfil;
  $('#foto-vista').innerHTML = p.foto ? `<img src="${p.foto}" alt="Tu foto">` : icono('camara');
  $('#foto-texto').textContent = p.foto ? 'Cambiar foto' : 'Agregar foto';
}
['nombre', 'apellido'].forEach(c => $('#' + c).addEventListener('input', e => {
  estado.perfil[c] = e.target.value.trim(); $('#error-datos').hidden = true; $('#campo-' + c).classList.remove('campo--error');
}));
$('#continuar-datos').addEventListener('click', () => {
  const faltan = ['nombre', 'apellido'].filter(c => !estado.perfil[c]);
  faltan.forEach(c => $('#campo-' + c).classList.add('campo--error'));
  if (faltan.length) { $('#error-datos').hidden = false; $('#' + faltan[0]).focus(); return; }
  guardarPerfil(); dibujarSaludo();
  irA('perfil');
});

/* ---------- 7. TU PERFIL CORREDOR ----------
   Es una pantalla larga: "Guardar perfil" se habilita recién cuando se llegó al final
   (las alergias), para que nadie se las saltee. Mientras tanto hay una pista que invita a deslizar
   y una barrita arriba que muestra cuánto falta.
   v16: ya no se piden edad, altura ni peso (no cambiaban el recorrido; ver readme.md del prototipo). */
$('#objetivo').addEventListener('change', e => { estado.perfil.objetivo = e.target.value || null; });

/* 7b. TU NIVEL (v16): el runner responde cómo se mueve hoy y la IA le asigna un nivel de 1 a 10.
   [API IA] tarea "nivel". La app traduce el número a principiante / intermedio / avanzado (categoriaNivel,
   en datos.js), que es lo que usan los km sugeridos y el ritmo. Si la IA no responde, cuenta nivelLocal. */
$('#preguntas-nivel').innerHTML = PREGUNTAS_NIVEL.map((q, k) => `
  <fieldset class="pregunta-nivel" data-pregunta-id="${q.id}">
    <legend class="pregunta-nivel__texto"><span class="pregunta-nivel__num" aria-hidden="true">${k + 1}</span><span class="pregunta-nivel__pregunta">${q.pregunta}</span>
      <button class="pregunta-nivel__nose" type="button" data-pregunta="${q.id}" data-valor="nose" aria-pressed="false" aria-label="${NO_SE[3]}">No sé</button></legend>
    <div class="opciones-nivel" style="--n:${q.opciones.length}">${q.opciones.map(([valor, corto, , completo]) =>
      `<button class="opcion-nivel" type="button" data-pregunta="${q.id}" data-valor="${valor}" aria-pressed="false" aria-label="${completo}">${corto}</button>`).join('')}</div>
  </fieldset>`).join('');
function marcarRespuestasNivel() {
  const r = estado.perfil.respuestasNivel;
  $$('#preguntas-nivel [data-pregunta]').forEach(c => c.setAttribute('aria-pressed', String(r[c.dataset.pregunta] === c.dataset.valor)));
  $$('#preguntas-nivel [data-pregunta-id]').forEach(f => {
    f.classList.toggle('pregunta-nivel--hecha', !!r[f.dataset.preguntaId]);
    f.classList.toggle('pregunta-nivel--nose', r[f.dataset.preguntaId] === 'nose');
  });
  $('#cuenta-nivel').textContent = `${PREGUNTAS_NIVEL.filter(q => r[q.id]).length}/${PREGUNTAS_NIVEL.length}`;
}
$('#preguntas-nivel').addEventListener('click', e => {
  const chip = e.target.closest('[data-pregunta]'); if (!chip) return;
  const id = chip.dataset.pregunta, actual = estado.perfil.respuestasNivel[id];
  // "No sé" se puede destildar: la pregunta vuelve a quedar sin responder
  const valor = chip.dataset.valor === 'nose' && actual === 'nose' ? undefined : chip.dataset.valor;
  estado.perfil.respuestasNivel = { ...estado.perfil.respuestasNivel, [id]: valor };
  marcarRespuestasNivel();
  calcularNivel();
});

let pedidoNivel = 0, esperaNivel = null;
function calcularNivel() {
  clearTimeout(esperaNivel);
  const p = estado.perfil;
  if (!PREGUNTAS_NIVEL.every(q => p.respuestasNivel[q.id])) return;
  const yo = ++pedidoNivel;
  dibujarNivel(true);
  esperaNivel = setTimeout(async () => {   // si el runner cambia una respuesta enseguida, se pregunta una sola vez
    const respuestas = Object.fromEntries(PREGUNTAS_NIVEL.map(q => [q.pregunta, respuestaNivel(q, p.respuestasNivel[q.id])[3]]));
    let lectura = null;
    try { lectura = await RespiraIA.inferirNivel(respuestas); } catch (e) { lectura = null; }
    if (yo !== pedidoNivel) return;
    // Los topes por "No sé" valen también para la IA: si se pasa, manda el tope (el nivel decide el terreno)
    const local = nivelLocal(p.respuestasNivel), tope = topeNivel(p.respuestasNivel);
    const puntaje = Math.min(tope, (lectura && lectura.puntaje) || local);
    Object.assign(p, { nivelPuntaje: puntaje, nivel: categoriaNivel(puntaje), nivelExplicacion: lectura && lectura.explicacion || null, nivelFuente: lectura ? 'ia' : 'app' });
    guardarPerfil();
    dibujarNivel();
  }, 500);
}
// Si respondió "No sé", se lo decimos y le explicamos que elegimos lo más prudente (y que puede completarlo después)
function avisoNoSe(r) {
  const n = PREGUNTAS_NIVEL.filter(q => r[q.id] === 'nose').length;
  if (!n) return '';
  const tope = topeNivel(r);
  return `<p class="nivel-resultado__nose">${n === 1 ? 'Con 1 «No sé»' : `Con ${n} «No sé»`}${tope < 10 ? `, no pasamos de ${tope}` : ', lo estimamos con el resto'}. Podés cambiarlo cuando lo sepas.</p>`;
}
function topeNivel(r) {
  const sinClave = PREGUNTAS_CLAVE.filter(id => r[id] === 'nose').length;
  return r.frecuencia === '0' || sinClave === 2 ? 3 : sinClave === 1 ? 7 : 10;
}
const mayuscula = t => t[0].toUpperCase() + t.slice(1);
function dibujarNivel(cargando = false) {
  const p = estado.perfil, caja = $('#nivel-resultado');
  if (!cargando && !p.nivelPuntaje) { caja.hidden = true; return; }
  caja.hidden = false;
  if (cargando) {
    caja.innerHTML = `<div class="ia__etiqueta">${icono('ia')}Estimando tu nivel…</div>${reglaNivel(null)}`;
    return;
  }
  caja.innerHTML = `
    <div class="ia__etiqueta">${icono('ia')}${p.nivelFuente === 'ia' ? 'Estimado por la IA' : 'Estimado por la app'}</div>
    <span class="nivel-resultado__categoria">Nivel ${categoriaNivel(p.nivelPuntaje)}</span>
    ${reglaNivel(p.nivelPuntaje)}
    ${p.nivelExplicacion ? `<p>${escapar(p.nivelExplicacion)}</p>` : ''}
    ${avisoNoSe(p.respuestasNivel)}`;
}

/* El gráfico del nivel (perfil y menú): una línea plana que se eleva en el nivel, con los números del 1 al 10
   abajo y el del nivel resaltado. Con n = null es el estado "estimando": el pico va y viene por la línea. */
function reglaNivel(n) {
  const x = v => 10 + (v - 1) * 20, base = 40, cima = 10, xv = x(n || 5.5);
  const linea = `M-40,${base} L${xv - 22},${base} C${xv - 10},${base} ${xv - 9},${cima} ${xv},${cima} C${xv + 9},${cima} ${xv + 10},${base} ${xv + 22},${base} L240,${base}`;
  const numeros = n ? Array.from({ length: 10 }, (_, k) => `<text x="${x(k + 1)}" y="56"${k + 1 === n ? ' class="es-nivel"' : ''}>${k + 1}</text>`).join('') : '';
  return `
    <svg class="regla-nivel${n ? '' : ' regla-nivel--cargando'}" viewBox="0 0 200 60" role="img" aria-label="${n ? `Nivel ${n} de 10, ${categoriaNivel(n)}` : 'Estimando tu nivel'}">
      <path class="regla-nivel__linea" d="${linea}" pathLength="1"/>
      ${n ? `<circle class="regla-nivel__punto" cx="${xv}" cy="${cima}" r="3.5"/>` : ''}
      <g class="regla-nivel__numeros">${numeros}</g>
    </svg>`;
}
const nivelParaIA = (p = estado.perfil) => p.nivelPuntaje ? `${p.nivelPuntaje} de 10 (${p.nivel})` : p.nivel;

const scrollPerfil = $('#contenido-perfil');
let perfilLeido = false;
function habilitarGuardar() {
  perfilLeido = true;
  $('#guardar-perfil').setAttribute('aria-disabled', 'false');
  $('#pista-perfil').hidden = true;
}
function progresoPerfil() {
  const max = scrollPerfil.scrollHeight - scrollPerfil.clientHeight;
  const f = max <= 4 ? 1 : scrollPerfil.scrollTop / max;
  $('#progreso-perfil').style.width = Math.round(f * 100) + '%';
  if (f > 0.97 && !perfilLeido) habilitarGuardar();
}
scrollPerfil.addEventListener('scroll', () => requestAnimationFrame(progresoPerfil), { passive: true });
$('#pista-perfil').addEventListener('click', () => scrollPerfil.scrollBy({ top: scrollPerfil.clientHeight * 0.7, behavior: 'smooth' }));
alMostrar.perfil = () => {
  $('#progreso-perfil').style.width = '0%';
  if (!perfilLeido) { $('#guardar-perfil').setAttribute('aria-disabled', 'true'); $('#pista-perfil').hidden = false; }
  requestAnimationFrame(progresoPerfil);   // si todo entra sin scroll, se habilita enseguida
};
$('#guardar-perfil').addEventListener('click', () => {
  if (!perfilLeido) {
    // Todavía no llegó al final: lo llevamos a las alergias y las resaltamos.
    $('#grupo-alergias').scrollIntoView({ behavior: 'smooth', block: 'center' });
    const g = $('#grupo-alergias'); g.classList.remove('resaltar'); void g.offsetWidth; g.classList.add('resaltar');
    return;
  }
  guardarPerfil();
  if (estado.historial.includes('datos')) irAlInicio(); else volver();
});
$('#perfil-ahora-no').addEventListener('click', () => { if (estado.historial.includes('datos')) irAlInicio(); else volver(); });

/* ---------- 8. INICIO ---------- */
function dibujarSaludo() {
  $('#saludo').textContent = estado.perfil.nombre ? `Hola, ${estado.perfil.nombre}` : 'Hola';
}

/* 8b. Las corridas guardadas en este teléfono. Se ven y se repiten en "Tus recorridas" (archivo.js). */
function leerCorridas() { try { return JSON.parse(localStorage.getItem('respira-corridas') || '[]'); } catch (e) { return []; } }

/* ---------- 9. DEFINÍ TU RECORRIDO ---------- */

// Buscador de partida y llegada: datasets (al instante) + esquinas + direcciones de OpenStreetMap.
function autocompletar(nombre) {
  const input = $('#' + nombre), lista = $('#sugerencias-' + nombre), borrar = $(`[data-borrar="${nombre}"]`);
  let opciones = [], marcada = 0, espera = null, pedido = null, buscandoRemoto = false, fueraDeCABA = false;

  const limpiarError = () => { $('#error-' + nombre).hidden = true; $('#campo-' + nombre).classList.remove('campo--error'); };
  function elegir(lugar) {
    if (!lugar) return;
    if (lugar.accion === 'ubicacion') {
      lista.innerHTML = '<li class="sugerencias__estado">Buscando tu ubicación…</li>';
      RespiraBuscador.miUbicacion().then(elegir).catch(err => { lista.innerHTML = `<li class="sugerencias__estado">${escapar(err.message)}</li>`; });
      return;
    }
    if (!dentroDeCABA(lugar.lon, lugar.lat)) { lista.innerHTML = `<li class="sugerencias__estado">${ZONA_NO_DISPONIBLE}</li>`; return; }
    input.value = lugar.nombre; estado.busqueda[nombre] = lugar; borrar.hidden = false;
    lista.hidden = true; input.setAttribute('aria-expanded', 'false');
    limpiarError();
  }
  function dibujar() {
    const filas = opciones.map((l, i) => `<li role="option" id="op-${nombre}-${i}" aria-selected="${i === marcada}" data-i="${i}">
        ${icono(l.accion === 'ubicacion' ? 'mi-ubicacion' : l.tipo === 'Calle' || l.tipo === 'Esquina' ? 'buscar' : 'partida', 'icono--chico')}
        <span class="sugerencia__textos"><span class="sugerencia__nombre">${escapar(l.nombre)}</span><span class="sugerencia__tipo">${escapar(l.tipo || '')}</span></span></li>`);
    if (buscandoRemoto) filas.push('<li class="sugerencias__estado">Buscando direcciones…</li>');
    else if (!opciones.length && fueraDeCABA) filas.push(`<li class="sugerencias__estado">${ZONA_NO_DISPONIBLE} Elegí un punto dentro de la Ciudad de Buenos Aires.</li>`);
    else if (!opciones.length && input.value.trim().length >= 3) filas.push('<li class="sugerencias__estado">No encontramos ese lugar en la Ciudad. Probá con calle y altura, o con una esquina (ej: Corrientes y Callao).</li>');
    lista.innerHTML = filas.join('');
    lista.hidden = !filas.length; input.setAttribute('aria-expanded', String(!!filas.length));
    input.setAttribute('aria-activedescendant', opciones.length ? `op-${nombre}-${marcada}` : '');
  }
  async function buscar() {
    const q = input.value.trim();
    if (!q) { opciones = [{ accion: 'ubicacion', nombre: 'Usar mi ubicación', tipo: 'Ubicación actual' }]; buscandoRemoto = false; marcada = 0; return dibujar(); }
    opciones = RespiraBuscador.local(q); marcada = 0; fueraDeCABA = false;
    buscandoRemoto = q.length >= 3; dibujar();
    if (!buscandoRemoto) return;
    clearTimeout(espera);
    espera = setTimeout(async () => {
      if (pedido) pedido.abort();
      pedido = new AbortController();
      const [esq, dirs] = await Promise.all([
        RespiraBuscador.esquina(q).catch(() => null),
        RespiraBuscador.direcciones(q, pedido.signal).catch(e => e.name === 'AbortError' ? null : { lugares: [], fuera: false })
      ]);
      if (dirs === null || input.value.trim() !== q) return;   // ya se escribió otra cosa
      const vistos = new Set(opciones.map(o => o.nombre.toLowerCase()));
      const nuevas = [esq, ...dirs.lugares].filter(o => o && !vistos.has(o.nombre.toLowerCase()) && vistos.add(o.nombre.toLowerCase()));
      opciones = [...(esq ? [esq] : []), ...opciones, ...nuevas.filter(o => o !== esq)].slice(0, 8);
      fueraDeCABA = !opciones.length && dirs.fuera;
      buscandoRemoto = false; dibujar();
    }, 350);
  }
  input.addEventListener('input', () => { estado.busqueda[nombre] = null; borrar.hidden = !input.value; limpiarError(); buscar(); });
  input.addEventListener('focus', () => { if (!estado.busqueda[nombre]) buscar(); });
  input.addEventListener('keydown', e => {
    if (lista.hidden || !opciones.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); marcada = (marcada + 1) % opciones.length; dibujar(); }
    if (e.key === 'ArrowUp')   { e.preventDefault(); marcada = (marcada - 1 + opciones.length) % opciones.length; dibujar(); }
    if (e.key === 'Enter')     { e.preventDefault(); elegir(opciones[marcada]); }   // Enter elige la sugerencia (no avanza)
  });
  lista.addEventListener('mousedown', e => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); elegir(opciones[+li.dataset.i]); } });
  input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) { lista.hidden = true; input.setAttribute('aria-expanded', 'false'); } }, 150));
  borrar.addEventListener('click', () => { input.value = ''; estado.busqueda[nombre] = null; borrar.hidden = true; input.focus(); buscar(); });
  return {
    poner(lugar) { input.value = lugar ? lugar.nombre : ''; estado.busqueda[nombre] = lugar || null; borrar.hidden = !lugar; lista.hidden = true; limpiarError(); },
    // Escribe el texto y abre las sugerencias, para que el runner elija (cuando no hay un lugar claro)
    sugerir(texto) { input.value = texto; estado.busqueda[nombre] = null; borrar.hidden = !texto; input.focus(); buscar(); }
  };
}
const campoPartida = autocompletar('partida');
const campoLlegada = autocompletar('llegada');

$('#circular').addEventListener('click', e => {
  estado.busqueda.circular = !estado.busqueda.circular;
  e.currentTarget.setAttribute('aria-checked', String(estado.busqueda.circular));
  $('#bloque-llegada').hidden = estado.busqueda.circular;
  $('#error-llegada').hidden = true;
  sugerirDistancia();
});

/* 9b. MARCÁ EN EL MAPA ("drop your pin", v14)
   El botón del pin de cada campo abre un mapa a pantalla completa con un pin fijo en el centro: el runner mueve
   el mapa (o toca un punto) y abajo aparece qué hay ahí: el espacio verde más cercano (datasets) o la esquina
   de la red de calles. "Usar este punto" completa el campo. Fuera de la Ciudad no se puede elegir. */
const pin = { campo: null, mapa: null, punto: null, pedido: 0 };
const CENTRO_CIUDAD = { lon: -58.4370, lat: -34.6075 };
function pinAbierto() { return !$('#elegir-punto').hidden; }
function cerrarPin() {
  if (!pinAbierto()) return false;
  $('#elegir-punto').hidden = true;
  const boton = $(`[data-pin="${pin.campo}"]`); if (boton) boton.focus();
  return true;
}
function abrirPin(campo) {
  pin.campo = campo; pin.punto = null;
  const esPartida = campo === 'partida', b = estado.busqueda;
  $('#pin-rotulo').textContent = esPartida ? 'Punto de partida' : 'Punto de llegada';
  $('#pin-pista').textContent = esPartida ? 'Mové el mapa hasta tu punto de partida' : 'Mové el mapa hasta donde terminás';
  $('#elegir-punto').hidden = false;
  // Arranca en el punto que ya estaba, en el otro punto del recorrido o en el centro de la Ciudad
  const inicio = b[campo] || (esPartida ? b.llegada : b.partida);
  if (!pin.mapa) {
    pin.mapa = L.map($('#mapa-pin'), { zoomControl: false, attributionControl: true, zoomSnap: 0.25, minZoom: 11 });
    RespiraMapa.capaBase(pin.mapa);
    pin.mapa.attributionControl.setPrefix(false);
    RespiraMapa.botonesZoom(pin.mapa);
    // Afuera de la Ciudad queda velado (igual que en el challenge)
    const contorno = CABA_CONTORNO.map(([lon, lat]) => [lat, lon]);
    L.polygon([[[-35.2, -59.2], [-35.2, -57.6], [-34.0, -57.6], [-34.0, -59.2]], contorno], { stroke: false, fillColor: '#F7F5EE', fillOpacity: 0.62, interactive: false }).addTo(pin.mapa);
    L.polygon(contorno, { color: getComputedStyle(document.documentElement).getPropertyValue('--acento-tinta').trim(), weight: 1.5, opacity: 0.7, fill: false, dashArray: '4 5', interactive: false }).addTo(pin.mapa);
    pin.mapa.on('movestart', () => { $('#pin-central').classList.add('pin-central--arriba'); $('#pin-usar').disabled = true; });
    pin.mapa.on('moveend', () => { $('#pin-central').classList.remove('pin-central--arriba'); nombrarPunto(); });
    pin.mapa.on('click', e => pin.mapa.panTo(e.latlng));   // tocar un punto lo lleva abajo del pin
  }
  pin.mapa.setMaxBounds([[CABA.sur - 0.05, CABA.oeste - 0.07], [CABA.norte + 0.05, CABA.este + 0.07]]);
  requestAnimationFrame(() => {
    pin.mapa.invalidateSize();
    pin.mapa.setView(inicio ? [inicio.lat, inicio.lon] : [CENTRO_CIUDAD.lat, CENTRO_CIUDAD.lon], inicio ? 16.5 : 13, { animate: false });
    nombrarPunto();
    $('#pin-cerrar').focus();
  });
}
// Qué hay debajo del pin: espacio verde cercano (datasets) o la esquina de la red de calles
async function nombrarPunto() {
  const yo = ++pin.pedido, c = pin.mapa.getCenter(), lon = c.lng, lat = c.lat;
  pin.punto = null;
  $('#pin-usar').disabled = true;
  if (!dentroDeCABA(lon, lat)) {
    $('#pin-nombre').textContent = ZONA_NO_DISPONIBLE;
    $('#pin-detalle').textContent = 'Mové el pin a un punto dentro de la Ciudad de Buenos Aires.';
    $('#elegir-punto').classList.add('elegir-punto--fuera');
    return;
  }
  $('#elegir-punto').classList.remove('elegir-punto--fuera');
  $('#pin-nombre').textContent = 'Buscando dónde estás…'; $('#pin-detalle').textContent = '';
  const [lugar, esquina] = await Promise.all([RespiraBuscador.cercano(lon, lat).catch(() => null), RespiraRed.esquinaConNombre(lon, lat).catch(() => null)]);
  if (yo !== pin.pedido) return;   // el mapa se movió mientras buscaba
  const cruce = esquina && esquina.calles.length ? esquina.calles.join(' y ') : null;
  const nombre = lugar ? lugar.nombre : cruce ? (esquina.distancia > 60 ? `Cerca de ${cruce}` : cruce) : 'Punto en el mapa';
  $('#pin-nombre').textContent = nombre;
  $('#pin-detalle').textContent = lugar && cruce ? `${lugar.tipo || 'Espacio verde'} · cerca de ${cruce}` : lugar ? lugar.tipo || '' : esquina && esquina.calles.length === 1 ? 'Calle de la red peatonal' : '';
  pin.punto = { nombre, tipo: 'Marcado en el mapa', lon, lat };
  $('#pin-usar').disabled = false;
}
$('#definir').addEventListener('click', e => { const b = e.target.closest('[data-pin]'); if (b) abrirPin(b.dataset.pin); });
$('#pin-cerrar').addEventListener('click', cerrarPin);
$('#pin-usar').addEventListener('click', () => {
  if (!pin.punto) return;
  (pin.campo === 'partida' ? campoPartida : campoLlegada).poner(pin.punto);
  cerrarPin();
});
$('#pin-ubicacion').addEventListener('click', async () => {
  $('#pin-nombre').textContent = 'Buscando tu ubicación…'; $('#pin-detalle').textContent = '';
  try { const l = await RespiraBuscador.miUbicacion(); pin.mapa.setView([l.lat, l.lon], 17); }
  catch (err) { $('#pin-nombre').textContent = err.message; $('#pin-detalle').textContent = 'Mové el mapa hasta tu punto.'; }
});

/* 9c. DISTANCIA (v13: como en el frame 06): un campo escrito, entre 1 y 42 km.
   Obligatorio en el trayecto circular; de un punto a otro es opcional (si es más largo que el camino
   directo, red.js da una vuelta). La sugerencia del campo sale del nivel y el objetivo del perfil. */
function sugerirDistancia() {
  const s = sugerenciaKm();
  $('#distancia').placeholder = s ? 'Ej: ' + conComa(s.km, 0) : 'Ej: 5';
}
alMostrar.definir = () => sugerirDistancia();

// Distancia: campo escrito. Acepta "5", "5,5" o "5.5".
function leerKm() {
  const t = $('#distancia').value.trim().replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}
$('#distancia').addEventListener('input', () => { $('#error-distancia').hidden = true; $('#campo-distancia').classList.remove('campo--error'); });

const ahora = new Date();
const dosDigitos = n => String(n).padStart(2, '0');
const diaISO = d => `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`;
// v18: se puede programar desde hoy hasta dentro de 15 días, lo que cubre el pronóstico hora por hora de Open-Meteo (16 días)
const DIAS_PROGRAMAR = 15;
$('#fecha').value = diaISO(ahora);
$('#fecha').min = diaISO(ahora);
$('#fecha').max = diaISO(new Date(ahora.getTime() + DIAS_PROGRAMAR * 864e5));
$('#fecha').addEventListener('input', () => { $('#error-cuando').hidden = true; $('#cuando').classList.remove('campo--error'); });
$('#hora').value = `${dosDigitos(ahora.getHours())}:${dosDigitos(ahora.getMinutes())}`;
$('#programar').addEventListener('change', e => {
  estado.busqueda.programar = e.target.checked;
  $('#fecha').disabled = $('#hora').disabled = !e.target.checked;
  $('#cuando').classList.toggle('fila--activa', e.target.checked);
  if (e.target.checked) $('#hora').focus();
});

$('#continuar-definir').addEventListener('click', () => {
  const b = estado.busqueda, error = (id, texto) => { const m = $('#error-' + id); m.dataset.base ??= m.textContent; m.textContent = texto || m.dataset.base; m.hidden = false; $('#campo-' + id).classList.add('campo--error'); };
  let ok = true;
  if (!b.partida) { ok = false; error('partida'); }
  else if (!dentroDeCABA(b.partida.lon, b.partida.lat)) { ok = false; error('partida', ZONA_NO_DISPONIBLE); }
  if (!b.circular && !b.llegada) { ok = false; error('llegada'); }
  else if (!b.circular && !dentroDeCABA(b.llegada.lon, b.llegada.lat)) { ok = false; error('llegada', ZONA_NO_DISPONIBLE); }
  const km = leerKm();
  if (Number.isNaN(km) || (km !== null && (km < 1 || km > 42))) { ok = false; error('distancia', 'Escribí una distancia entre 1 y 42 km.'); }
  else if (b.circular && km === null) { ok = false; error('distancia', 'Para un trayecto circular, contanos cuántos km querés correr.'); }
  // v18: la fecha programada tiene que estar dentro del rango (el calendario lo limita, pero se puede escribir a mano)
  const f = $('#fecha').value;
  if (b.programar && (!f || f < $('#fecha').min || f > $('#fecha').max)) { ok = false; $('#error-cuando').hidden = false; $('#cuando').classList.add('campo--error'); }
  if (!ok) return;
  b.km = km;
  b.fecha = f; b.hora = $('#hora').value;
  irA('condiciones');
});

// Fecha y hora de la salida (para el clima y la época de polen)
function fechaSalida() {
  const b = estado.busqueda;
  if (b.programar && b.fecha && b.hora) { const d = new Date(`${b.fecha}T${b.hora}:00-03:00`); if (!isNaN(d)) return d; }
  return new Date();
}
function esDeNoche() { const h = fechaSalida().getHours(); return h < 7 || h >= 20; }

/* ---------- 10. PERSONALIZÁ TUS CONDICIONES ----------
   Cada tarjeta muestra de qué dataset sale. "Más seguridad" y "Menos gente" se sacaron (sin dataset);
   "Cerca del agua" también se sacó: no es algo que el runner pueda accionar. */
function tarjetaCondicion(c) {
  return `<button class="condicion" data-condicion="${c.id}" aria-pressed="${estado.condiciones.has(c.id)}">
    ${icono(c.icono)}
    <span>${estado.origen[c.id] === 'perfil' && estado.condiciones.has(c.id) ? '<span class="condicion__origen">Por tu objetivo</span>' : estado.origen[c.id] === 'nivel' && estado.condiciones.has(c.id) ? '<span class="condicion__origen">Por tu nivel</span>' : ''}<span class="condicion__titulo">${c.titulo}</span><span class="condicion__fuente">${c.fuente}</span></span>
    <span class="condicion__check">${icono('check')}</span></button>`;
}
function dibujarCondiciones() {
  $('#condiciones-principales').innerHTML = CONDICIONES.filter(c => c.principal).map(tarjetaCondicion).join('');
  $('#condiciones-otras').innerHTML = CONDICIONES.filter(c => !c.principal).map(tarjetaCondicion).join('');
}
$('#condiciones').addEventListener('click', e => {
  const b = e.target.closest('[data-condicion]');
  if (!b) return;
  const id = b.dataset.condicion;
  estado.condiciones.has(id) ? estado.condiciones.delete(id) : estado.condiciones.add(id);
  estado.origen[id] = 'manual'; estado.condicionesTocadas = true;
  b.setAttribute('aria-pressed', String(estado.condiciones.has(id)));
  b.querySelector('.condicion__origen')?.remove();
});

/* 10b. DEL PERFIL A LOS FILTROS (v11). La tabla está en datos.js (PERFIL_A_FILTROS).
   Todo esto es cálculo de la app, no de la IA: marca condiciones, ajusta pesos, sugiere km y elige
   cuál de las 3 opciones recomendar. La IA después explica la recomendación en palabras. */
const reglaPerfil = () => PERFIL_A_FILTROS[estado.perfil.objetivo] || null;
const nivelARecorrido = () => NIVEL_A_RECORRIDO[estado.perfil.nivel] || null;   // v16: el patrón nivel → terreno (datos.js)
function sugerenciaKm() {
  const rango = KM_POR_NIVEL[estado.perfil.nivel];
  if (!rango) return null;
  const r = reglaPerfil(), f = r ? r.km : 1;
  const [a, b] = rango.map(x => Math.round(x * f));
  return { km: Math.round((a + b) / 2), texto: `Para tu nivel (${estado.perfil.nivelPuntaje ? `${estado.perfil.nivelPuntaje}/10, ${estado.perfil.nivel}` : estado.perfil.nivel}) sugerimos ${a} a ${b} km${f > 1 ? ', un poco más por tu objetivo de resistencia' : ''}.` };
}
function aplicarPerfil() {
  if (estado.condicionesTocadas) return;
  const base = CONDICIONES.filter(c => c.elegida).map(c => c.id);
  estado.condiciones = new Set(base);
  estado.origen = Object.fromEntries(base.map(id => [id, 'base']));
  const r = reglaPerfil();
  if (r) r.condiciones.forEach(id => { estado.condiciones.add(id); estado.origen[id] = 'perfil'; });
  const n = nivelARecorrido();
  if (n) n.marcar.forEach(id => { if (!estado.condiciones.has(id)) { estado.condiciones.add(id); estado.origen[id] = 'nivel'; } });
}
function pesosDelRecorrido() {
  const aprendidos = leerAprendizaje().pesos, perfil = (reglaPerfil() || {}).pesos || {}, pesos = { ...aprendidos };
  for (const [f, w] of Object.entries(perfil)) pesos[f] = (pesos[f] ?? 1) * w;
  const n = nivelARecorrido();
  if (n) { pesos.terreno = (pesos.terreno ?? 1) * n.pesoTerreno; if (n.pesoCircuito) pesos.circuito = n.pesoCircuito; }
  return pesos;
}
function recomendadoPorPerfil(opciones) {
  // v16: para el principiante manda el nivel (lo más parejo y cerca de los circuitos), antes que el objetivo
  const n = nivelARecorrido();
  if (n && n.recomendar === 'parejo' && opciones.length) {
    const parejo = o => o.factores.terreno * 2 + o.factores.circuito - o.datos.subida_m / 4;   // cada 100 m de subida resta 25: para el principiante pesa más que estar cerca de un circuito
    return opciones.reduce((a, o) => (parejo(o) > parejo(a) ? o : a)).numero;
  }
  const r = reglaPerfil();
  if (!r || !opciones.length) return null;
  if (r.recomendar === 'directo') return opciones.reduce((a, o) => (o.km < a.km ? o : a)).numero;
  if (r.recomendar === 'tranquilo') return opciones.reduce((a, o) => (o.factores.ruido > a.factores.ruido ? o : a)).numero;
  return opciones[0].numero;   // 'preferencias': la que más cumple las condiciones (ya están ordenadas así)
}
// Al empezar una búsqueda nueva desde el inicio, el perfil vuelve a decidir las condiciones de partida.
$('#inicio').addEventListener('click', e => { if (e.target.closest('[data-ir="definir"]')) estado.condicionesTocadas = false; }, true);
// v16: sin aviso del perfil arriba de las condiciones: cada una marcada por el perfil lleva su etiqueta ("Por tu objetivo" / "Por tu nivel").
// Aviso de alergias: se ve solo si alguna especie marcada está en época en la fecha de la salida.
const alergiasActivas = () => (estado.perfil.alergias || []).filter(a => ALERGIAS[a]);
alMostrar.condiciones = () => {
  aplicarPerfil();
  dibujarCondiciones();
  // Objetivo "cuidar mi salud": si a la hora de salir el UV está alto, se suma "Más sombra" (clima de Open-Meteo).
  const r = reglaPerfil();
  if (r && r.sombraConUV && !estado.condicionesTocadas && estado.busqueda.partida) climaDeLaSalida().then(h => {
    if (!h || estado.condicionesTocadas || estado.pantalla !== 'condiciones') return;
    if (h.uv_index >= RespiraClima.UMBRALES.uvAlto && h.is_day === 1 && !estado.condiciones.has('sombra')) {
      estado.condiciones.add('sombra'); estado.origen.sombra = 'perfil'; dibujarCondiciones();
    }
  });
  const mes = fechaSalida().getMonth();
  const enEpoca = alergiasActivas().filter(a => ESTACION_POLEN[a][mes] >= 0.3).map(a => ALERGIAS[a].nombre.toLowerCase());
  const aviso = $('#aviso-alergia');
  aviso.hidden = !enEpoca.length;
  if (enEpoca.length) aviso.innerHTML = `${icono('polen')}<span>Es época de polen de <b>${enEpoca.join(' y ')}</b>: evitamos calles con muchos de esos árboles.</span>`;
};
$('#buscar-recorridos').addEventListener('click', () => { irA('recorridos'); calcularRecorridos(); });

/* ---------- 11. TUS RECORRIDOS IDEALES: cálculo + clima + IA + mapa interactivo ---------- */
let mapaRecorridos = null, calculo = 0;
const altoHojaLista = () => ($('#hoja-recorridos').offsetHeight || 330);
alMostrar.recorridos = () => {
  if (!mapaRecorridos) return;
  setTimeout(() => { mapaRecorridos.ponerMargenes({ abajo: altoHojaLista(), arriba: 150 }); mapaRecorridos.encuadrar(); }, 0);
};

const factoresElegidos = () => CONDICIONES.filter(c => estado.condiciones.has(c.id)).map(c => c.factor);
// Ritmo (min/km) según el nivel; v16: con el objetivo "correr más rápido", medio minuto menos por km
const ritmo = () => (RITMO[estado.perfil.nivel] || 6) - (estado.perfil.objetivo === 'velocidad' ? 0.5 : 0);
const minutos = r => Math.round(r.km * ritmo());
// El ritmo como se lee en running: minutos y segundos por km (4,5 → "4:30")
const ritmoTexto = () => { const s = Math.round(ritmo() * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// Clima de la hora de salida en el punto de partida (Open-Meteo, sin clave). Si no responde en 4 s, se sigue sin clima.
async function climaDeLaSalida() {
  const p = estado.busqueda.partida;
  try {
    // v18: se piden los días de pronóstico necesarios para llegar a la salida (antes siempre 3: una salida programada
    // para dentro de 4 días o más quedaba sin clima ni viento, sin aviso). Open-Meteo da hasta 16.
    const dias = Math.min(16, Math.max(1, Math.ceil((fechaSalida() - new Date()) / 864e5) + 1));
    const horas = await Promise.race([RespiraClima.obtenerClimaPorHora(p.lat, p.lon, dias), new Promise((_, no) => setTimeout(() => no(new Error('tiempo')), 4000))]);
    return RespiraClima.climaALaHora(horas, fechaSalida());
  } catch (e) { return null; }
}

async function calcularRecorridos() {
  const yo = ++calculo;
  estado.challengeLetra = null; estado.challengeDibujo = false;
  const b = estado.busqueda, factores = factoresElegidos();
  if (!mapaRecorridos) mapaRecorridos = RespiraMapa.crear($('#mapa-recorridos'), { margenAbajo: altoHojaLista(), margenArriba: 150 });
  const aviso = $('#mapa-estado');
  aviso.hidden = false; aviso.className = 'mapa__estado cargando'; aviso.textContent = 'Mirando el viento de esa hora…';
  $('#opciones-recorridos').innerHTML = '<div class="cargando">Cruzando cada tramo de calle con tus condiciones…</div>';
  $('#ver-recorrido').disabled = true;

  // Solo se arman recorridos dentro de la Ciudad (también para corridas guardadas antes de este control)
  if ([b.partida, b.circular ? null : b.llegada].some(l => l && !dentroDeCABA(l.lon, l.lat))) {
    aviso.className = 'mapa__estado'; aviso.textContent = ZONA_NO_DISPONIBLE;
    $('#opciones-recorridos').innerHTML = `<p class="chico">${ZONA_NO_DISPONIBLE} Volvé y elegí puntos dentro de la Ciudad de Buenos Aires.</p>`;
    return;
  }

  estado.clima = await climaDeLaSalida();
  if (yo !== calculo) return;
  aviso.textContent = 'Calculando recorridos con los datasets…';
  const viento = estado.clima && { direccion: estado.clima.wind_direction_10m, kmh: estado.clima.wind_speed_10m };

  let opciones;
  try {
    // v16: el nivel suma la cercanía a circuitos de runners como un criterio más y pone un piso de terreno
    const n = nivelARecorrido();
    opciones = await RespiraRed.armarRecorridos({ desde: b.partida, hasta: b.llegada, circular: b.circular, km: b.km,
      factores: n && n.pesoCircuito ? [...factores, 'circuito'] : factores, minimoTerreno: n ? n.terrenoMinimo : 0, castigoSubida: n ? n.subida : 1,
      pesos: pesosDelRecorrido(), nocturno: esDeNoche(), alergias: alergiasActivas(), fecha: fechaSalida(), viento });
  } catch (err) {
    if (yo !== calculo) return;
    aviso.className = 'mapa__estado'; aviso.textContent = err.message;
    $('#opciones-recorridos').innerHTML = `<p class="chico">${escapar(err.message)} Volvé y probá con otro punto.</p>`;
    return;
  }
  if (yo !== calculo) return;
  if (!opciones.length) { aviso.className = 'mapa__estado'; aviso.textContent = 'No encontramos recorridos. Probá con otros puntos.'; $('#opciones-recorridos').innerHTML = ''; return; }

  // Orden: cuánto cumplen las preferencias, menos el riesgo de polen si el runner es alérgico.
  // El índice que se muestra es siempre el mismo (dato duro): las preferencias solo cambian el orden.
  // Si el runner avisó que un recorrido tuvo más polen del esperado, el polen pesa más (aprendizaje, sección 14b).
  const pesoPolen = 0.6 * (leerAprendizaje().pesos.polen ?? 1);
  const puntaje = r => r.preferencias - (r.polen ? pesoPolen * r.polen.riesgo : 0);
  opciones.sort((x, y) => puntaje(y) - puntaje(x));
  opciones.forEach((r, i) => { r.numero = i + 1; });
  // v11: si el perfil tiene objetivo, la app elige cuál recomendar (regla fija, ver datos.js). La IA lo explica.
  // v16: sin etiqueta "recomendado". El orden ES la recomendación: el recomendado pasa a ser el 1 y queda
  // elegido de entrada; el 2 y el 3 siguen en el orden de las preferencias.
  const porPerfil = huboFallas(factores, alergiasActivas().length > 0) ? 1 : recomendadoPorPerfil(opciones);
  if (porPerfil > 1) opciones.unshift(...opciones.splice(porPerfil - 1, 1));
  // v16: sin nombres ("Más verde", "Mejor aire"…): prometían diferencias que a veces eran de 1 punto. Cada opción es su número.
  opciones.forEach((r, i) => { r.numero = i + 1; r.titulo = porDonde(r); r.minutos = minutos(r); r.explicacion = explicacionLocal(r, i, opciones); r.fuenteTexto = 'Resumen automático a partir de los datasets'; });
  estado.recorridos = opciones; estado.elegido = 0;

  aviso.hidden = true;
  mapaRecorridos.ponerMargenes({ abajo: altoHojaLista(), arriba: 150 });
  mapaRecorridos.orientar(null);
  mapaRecorridos.mostrarRecorridos(opciones, { circular: b.circular, alElegir: i => seleccionar(i, { desdeElMapa: true }) });
  dibujarOpciones();
  $('#ver-recorrido').disabled = false;

  // [API IA] La IA interpreta los números (no los cambia): título, explicación y cuál recomienda.
  // Llama a /api/ia con tarea "recorridos". Si no está disponible, queda el resumen automático.
  interpretarConIA(opciones, factores, 1).then(lectura => {
    if (yo !== calculo || !lectura) return;
    for (const l of lectura.recorridos || []) {
      const r = opciones.find(o => o.numero === l.numero);
      if (!r) continue;
      if (l.explicacion) { r.explicacion = l.explicacion; r.fuenteTexto = 'Interpretación de la IA (Groq) a partir de los datasets'; }
    }
    // El orden (y por lo tanto la recomendación) lo decide siempre el algoritmo: el 1 es el recomendado.
    // La IA solo escribe los textos; su "recomendado" no reordena la lista que el runner ya está mirando.
    dibujarOpciones();
    if (estado.pantalla === 'detalle') dibujarDetalle();
  }).catch(() => {});
}

/* v16 · VOLVER A HACER UN RECORRIDO (desde "Tus recorridas"): sin pasar por las tres opciones, directo al recorrido
   elegido con "Empezar a correr". Una corrida propia se rehace siguiendo su trazo; un ejemplo (sin trazo) arma la vuelta
   desde ese lugar y toma la opción 1 (la recomendada). En los dos casos, con el clima, el polen y el nivel de hoy. */
function leerRutasEjemplo() { try { return JSON.parse(localStorage.getItem('respira-rutas-ejemplo') || '{}'); } catch (e) { return {}; } }
function guardarRutaEjemplo(clave, dato) {
  try { const t = leerRutasEjemplo(); t[clave] = dato; localStorage.setItem('respira-rutas-ejemplo', JSON.stringify(t)); } catch (e) { /* modo privado */ }
}
async function repetirDirecto({ corrida, lugar, alEmpezar = () => {}, alFallar = () => {} }) {
  const yo = ++calculo;
  estado.challengeLetra = null; estado.challengeDibujo = false;
  if (corrida) {
    Object.assign(estado.busqueda, corrida.busqueda, { programar: false });
    estado.condiciones = new Set(corrida.condiciones || []); estado.origen = corrida.origen || {}; estado.condicionesTocadas = true;
  } else {
    Object.assign(estado.busqueda, { partida: { nombre: lugar.nombre, lat: lugar.lat, lon: lugar.lon }, llegada: null, circular: true, km: lugar.km, programar: false });
    estado.condicionesTocadas = false; aplicarPerfil();
  }
  alEmpezar();
  try {
    estado.clima = await climaDeLaSalida();
    const viento = estado.clima && { direccion: estado.clima.wind_direction_10m, kmh: estado.clima.wind_speed_10m };
    const comunes = { factores: factoresElegidos(), pesos: pesosDelRecorrido(), nocturno: esDeNoche(), alergias: alergiasActivas(), fecha: fechaSalida(), viento };
    let r;
    // v17: primero el trayecto exacto guardado; si es una corrida vieja (o de otra red de calles), se sigue el trazo
    if (corrida && corrida.ruta) r = await RespiraRed.recorridoGuardado({ ruta: corrida.ruta, firma: corrida.red, ...comunes });
    if (!r && corrida && corrida.trazo && corrida.trazo.length > 1) r = await RespiraRed.rehacerRecorrido({ trazo: corrida.trazo, ...comunes });
    // Un ejemplo del archivo: la primera vez se arma la vuelta y se toma la opción 1; ese trayecto queda guardado en el
    // teléfono ("respira-rutas-ejemplo") y las veces siguientes se repite igual.
    const guardados = leerRutasEjemplo(), clave = !corrida && lugar ? lugar.id || lugar.nombre : null;
    if (!r && clave && guardados[clave]) r = await RespiraRed.recorridoGuardado({ ...guardados[clave], ...comunes });
    if (!r) {
      const n = nivelARecorrido(), b = estado.busqueda;
      const opciones = await RespiraRed.armarRecorridos({ desde: b.partida, hasta: b.llegada, circular: b.circular, km: b.km, ...comunes,
        factores: n && n.pesoCircuito ? [...comunes.factores, 'circuito'] : comunes.factores, minimoTerreno: n ? n.terrenoMinimo : 0, castigoSubida: n ? n.subida : 1 });
      const pesoPolen = 0.6 * (leerAprendizaje().pesos.polen ?? 1);
      opciones.sort((x, y) => (y.preferencias - (y.polen ? pesoPolen * y.polen.riesgo : 0)) - (x.preferencias - (x.polen ? pesoPolen * x.polen.riesgo : 0)));
      const porPerfil = recomendadoPorPerfil(opciones.map((o, i) => Object.assign(o, { numero: i + 1 })));
      r = opciones[(porPerfil || 1) - 1];
      if (!r) throw new Error('No encontramos el recorrido. Probá de nuevo.');
      if (clave) guardarRutaEjemplo(clave, { ruta: r.ruta, firma: RespiraRed.firma });
    }
    if (yo !== calculo) return;
    const cuando = corrida ? new Date(corrida.fecha).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }).replace('.', '') : null;
    Object.assign(r, { numero: 1, titulo: corrida ? `Tu recorrido del ${cuando}` : `Vuelta por ${lugar.nombre}` });
    r.minutos = minutos(r); r.explicacion = explicacionLocal(r, 0, [r]); r.fuenteTexto = 'Resumen automático a partir de los datasets';
    estado.recorridos = [r]; estado.elegido = 0;
    irA('detalle');
  } catch (err) {
    if (yo === calculo) alFallar(err);
  }
}
globalThis.repetirDirecto = repetirDirecto;

function explicacionLocal(r, i, opciones) {
  const partes = [];
  if (r.calles.length) partes.push(`Pasa por ${r.calles.slice(0, 2).join(' y ')}.`);
  partes.push(`Tiene en promedio ${conComa(r.datos.arboles_100m, 0)} árboles cada 100 m y unos ${r.datos.db} dB de ruido de día.`);
  if (r.polen && r.polen.nivel !== 'bajo') partes.push(`Ojo: pasa junto a árboles a los que sos alérgico en su época.`);
  if (r.datos.subida_m >= 20) partes.push(`Tiene unos ${r.datos.subida_m} m de subida.`);   // v16
  if (opciones.length > 1 && opciones.every(o => r.preferencias >= o.preferencias)) partes.push('Es el que mejor cumple las condiciones que elegiste.');
  return partes.join(' ');
}

const recorridoParaIA = r => ({ numero: r.numero, titulo: r.titulo, km: r.km, minutos: r.minutos, indice_respirabilidad: r.indice,
  cumplimiento_preferencias: r.preferencias, puntajes: nombresFavorables(r.factores),
  datos: { arboles_cada_100m: r.datos.arboles_100m, ruido_dia_db: r.datos.db, no2_umol_m2: r.datos.no2, metros_de_subida: r.datos.subida_m },
  polen: r.polen ? { riesgo: r.polen.riesgo, nivel: r.polen.nivel, especies: r.polen.especies.map(e => ({ especie: ALERGIAS[e.especie].nombre, epoca: e.estacion, arboles_al_lado: e.arboles_al_lado })) } : null,
  calles: r.calles });
function climaParaIA() {
  const h = estado.clima;
  return h ? { temperatura: h.temperature_2m, sensacion: h.apparent_temperature, viento_kmh: h.wind_speed_10m, viento_desde_grados: h.wind_direction_10m,
    lluvia_prob: h.precipitation_probability, uv: h.uv_index, fuente: 'Open-Meteo' } : null;
}
async function interpretarConIA(opciones, factores, porPerfil = null) {
  const clima = climaParaIA();
  const nombres = Object.fromEntries(CONDICIONES.map(c => [c.factor, c.titulo]));
  return RespiraIA.interpretarRecorridos({
    preferencias: factores.map(f => nombres[f]),
    horario: estado.busqueda.programar ? `${estado.busqueda.fecha} ${estado.busqueda.hora}` : 'ahora',
    alergias: alergiasActivas().map(a => ALERGIAS[a].nombre),
    nivel: nivelParaIA(), circular: estado.busqueda.circular, clima,
    recorridos: opciones.map(recorridoParaIA),
    aprendizaje: resumenAprendizaje(factores, alergiasActivas().length > 0),
    objetivo: estado.perfil.objetivo ? NOMBRE_OBJETIVO[estado.perfil.objetivo] : null,
    recomendado_por_la_app: porPerfil,
    regla_de_nivel: nivelARecorrido() ? { nivel: estado.perfil.nivel, regla: nivelARecorrido().porque, terreno_minimo: nivelARecorrido().terrenoMinimo, castigo_subidas: nivelARecorrido().subida } : null,
    motivo_de_la_app: reglaPerfil() ? reglaPerfil().porque : null
  });
}

// Los puntajes son "qué tan bien está" (más alto = mejor). Con la clave "ruido" la IA leía 78 como mucho ruido:
// se mandan con un nombre que dice lo que mide el número.
const FAVORABLES = { ruido: 'silencio', transito: 'poco_transito', aire: 'aire_limpio', terreno: 'terreno_parejo', circuito: 'cerca_de_circuitos_runner' };
const nombresFavorables = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [FAVORABLES[k] || k, v]));

const etiquetaPolen = r => r.polen ? `<span class="etiqueta-polen etiqueta-polen--${r.polen.nivel}">${icono('polen')}polen ${r.polen.nivel}</span>` : '';
/* v16: cada opción muestra datos, no un nombre: km y tiempo, subida y terreno, el índice y una barrita por cada
   condición elegida (todas en la misma escala 0–100, para comparar de un vistazo entre las tres). */
/* v16 (formato de Google Maps): el título dice por dónde pasa, como "por Av. Cabildo y Av. Balbín". Sale de las calles
   más largas del propio recorrido, así que no promete nada que no tenga. */
const abreviar = c => c.replace(/^Avenida\b/, 'Av.').replace(/\bDoctor\b/, 'Dr.').replace(/\bGeneral\b/, 'Gral.').replace(/\bPresidente\b/, 'Pres.');
const porDonde = r => r.calles && r.calles.length ? `Por ${r.calles.slice(0, 2).map(abreviar).join(' y ')}` : 'Por calles internas';
// Hora de llegada (o de vuelta, si es una vuelta) según la hora de salida y el tiempo estimado
const horaLlegada = r => new Date(fechaSalida().getTime() + r.minutos * 60000).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const textoSubida = r => r.datos.subida_m >= 20 ? `↗ ${r.datos.subida_m} m de subida` : 'Sin subidas';

/* v16 · Cada opción, como en Google Maps. La elegida (al entrar, la primera: la recomendada) se ve completa: km en grande,
   tiempo según tu nivel y objetivo, hora de llegada, por dónde pasa y, en chico, subida (con la pendiente máxima), terreno
   y polen; el índice sobre fondo lima. Las otras quedan compactas (km, tiempo, por dónde pasa e índice) y se abren al tocarlas. */
const pendienteMax = r => Math.max(0, ...(r.zonasSubida || []).map(z => z.pendiente || 0));
function dibujarOpciones() {
  const vuelta = estado.busqueda.circular;
  $('#opciones-recorridos').innerHTML = estado.recorridos.map((r, i) => {
    const abierta = i === estado.elegido, pmax = pendienteMax(r);
    const etiqueta = `${conComa(r.km)} km, ${r.minutos} minutos, ${escapar(porDonde(r))}, índice ${r.indice} %`;
    if (!abierta) return `
    <button class="opcion-mapa opcion-mapa--compacta" role="radio" aria-checked="false" data-elegir="${i}" aria-label="${etiqueta}">
      <span class="opcion-mapa__km"><b>${conComa(r.km)}</b><small>km</small></span>
      <span class="opcion-mapa__textos">
        <span class="opcion-mapa__tiempo"><b>≈ ${r.minutos} min</b></span>
        <span class="opcion-mapa__por">${escapar(porDonde(r))}</span>
      </span>
      <span class="opcion-mapa__indice"><b>${r.indice}<small>%</small></b></span>
    </button>`;
    return `
    <button class="opcion-mapa" role="radio" aria-checked="true" data-elegir="${i}" aria-label="${etiqueta}">
      <span class="opcion-mapa__km"><b>${conComa(r.km)}</b><small>km</small></span>
      <span class="opcion-mapa__textos">
        <span class="opcion-mapa__tiempo"><b>≈ ${r.minutos} min</b> · ${vuelta ? 'volvés' : 'llegás'} ${horaLlegada(r)}</span>
        <span class="opcion-mapa__por">${escapar(porDonde(r))}</span>
        <span class="opcion-mapa__datos"><span>${textoSubida(r)}${pmax ? ` (hasta ${pmax} %)` : ''} ·</span><span>Terreno ${lectura('terreno', r.factores.terreno).toLowerCase()}</span>${etiquetaPolen(r)}</span>
      </span>
      <span class="opcion-mapa__indice"><b>${r.indice}<small>%</small></b><small>índice</small></span>
    </button>`;
  }).join('');
  $('#ver-recorrido').innerHTML = `Ver recorrido ${icono('derecha')}`;
}

function seleccionar(i, { desdeElMapa = false } = {}) {
  if (i !== estado.elegido) {
    estado.elegido = i;
    if (!desdeElMapa) mapaRecorridos.elegir(i);
    dibujarOpciones();
  }
  $('#pista-mapa').hidden = true;   // ya entendió que se puede tocar
}
$('#opciones-recorridos').addEventListener('click', e => {
  const b = e.target.closest('[data-elegir]');
  if (b) seleccionar(+b.dataset.elegir);
});
$('#ver-recorrido').addEventListener('click', () => { if (estado.recorridos.length) irA('detalle'); });

/* ---------- 12. RECORRIDO ELEGIDO: mapa + hoja que se levanta ----------
   La hoja tiene dos alturas: plegada (lo esencial + "Empezar a correr") y abierta (todo el detalle).
   Se abre tocando la barrita/la flecha, o deslizándola hacia arriba con el dedo. */
let mapaDetalle = null;
const hojaDetalle = (() => {
  const hoja = $('#hoja-detalle'), agarre = $('#agarre-detalle'), contenido = $('#contenido-detalle');
  let abierta = false, arrastre = null, ultimoArrastre = 0;
  function alternar(abrir = !abierta) {
    abierta = abrir;
    hoja.style.transform = '';
    hoja.classList.toggle('abierta', abierta);
    agarre.setAttribute('aria-expanded', String(abierta));
    $('#texto-agarre').textContent = abierta ? 'Deslizá hacia abajo para ver el mapa' : 'Deslizá hacia arriba para ver el detalle';
    if (!abierta) contenido.scrollTop = 0;
    if (abierta) $$('#detalle-componentes .barra i').forEach(i => { i.style.width = i.dataset.v + '%'; });   // las barras se llenan al abrir
  }
  const plegadaY = () => hoja.offsetHeight - parseFloat(getComputedStyle(pantallaActual()).getPropertyValue('--alto-hoja') || 360);
  // Arrastrar con el dedo o el mouse: la hoja sigue al puntero y al soltar se acomoda en la altura más cercana.
  function empezar(e) {
    if (abierta && e.currentTarget === contenido && contenido.scrollTop > 0) return;   // en la hoja abierta, primero se scrollea el contenido
    arrastre = { y0: e.clientY, base: abierta ? 0 : plegadaY(), movio: false, t0: Date.now() };
    hoja.style.transition = 'none';
  }
  function mover(e) {
    if (!arrastre) return;
    const dy = e.clientY - arrastre.y0;
    if (Math.abs(dy) > 6) arrastre.movio = true;
    if (!arrastre.movio) return;
    if (abierta && dy < 0) return;                     // abierta: solo se puede bajar
    hoja.style.transform = `translateY(${Math.max(0, Math.min(plegadaY(), arrastre.base + dy))}px)`;
  }
  function soltar(e) {
    if (!arrastre) return;
    const dy = e.clientY - arrastre.y0, rapido = Math.abs(dy) / Math.max(1, Date.now() - arrastre.t0) > 0.5, movio = arrastre.movio;
    arrastre = null; hoja.style.transition = '';
    if (!movio) { hoja.style.transform = ''; return; }
    ultimoArrastre = Date.now();
    alternar(abierta ? !(dy > 80 || (rapido && dy > 0)) : (dy < -80 || (rapido && dy < 0)));
  }
  agarre.addEventListener('pointerdown', empezar);
  contenido.addEventListener('pointerdown', e => { if (!e.target.closest('button, a, input, textarea')) empezar(e); });
  window.addEventListener('pointermove', mover);
  window.addEventListener('pointerup', soltar);
  agarre.addEventListener('click', () => { if (Date.now() - ultimoArrastre > 350) alternar(); });   // un toque abre/cierra (no después de arrastrar)
  // La ruedita del mouse sobre la hoja plegada también la abre (en la compu).
  hoja.addEventListener('wheel', e => { if (!abierta && e.deltaY > 8) alternar(true); else if (abierta && contenido.scrollTop <= 0 && e.deltaY < -8) alternar(false); }, { passive: true });
  return { alternar, get abierta() { return abierta; } };
})();

alMostrar.detalle = () => {
  hojaDetalle.alternar(false);
  const hoja = $('#hoja-detalle');
  hoja.classList.add('oculta');          // arranca abajo de todo y sube hasta la altura plegada
  dibujarDetalle();
  // Altura de la hoja plegada = hasta el botón "Empezar a correr" (así se ve siempre entero).
  requestAnimationFrame(() => {
    const boton = $('#empezar'), alto = boton.getBoundingClientRect().bottom - hoja.getBoundingClientRect().top + 20;
    $('#detalle').style.setProperty('--alto-hoja', Math.round(alto) + 'px');
    requestAnimationFrame(() => hoja.classList.remove('oculta'));
    if (!mapaDetalle) mapaDetalle = RespiraMapa.crear($('#mapa-detalle'), { interactivo: true });
    mapaDetalle.ponerMargenes({ abajo: alto + 70, arriba: 110 });
    const r = estado.recorridos[estado.elegido];
    mapaDetalle.orientar(r.giro ?? null);   // una letra del challenge se ve derecha
    mapaDetalle.mostrarUno(r, { circular: estado.busqueda.circular, polen: !!r.polen });
  });
};

// "Hoy", "Mañana" o el día de la semana de la salida (chip del frame 09: "Hoy · 19:00")
function diaDeSalida() {
  const d = fechaSalida(), hoy = new Date(), dias = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(hoy).setHours(0, 0, 0, 0)) / 864e5);
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  return d.toLocaleDateString('es-AR', { weekday: 'long' }).replace(/^./, c => c.toUpperCase());
}
function textoViento(h) {
  if (!h || !Number.isFinite(h.wind_direction_10m)) return null;
  const desde = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'][Math.round(h.wind_direction_10m / 45) % 8];
  return `Viento del ${desde} · ${Math.round(h.wind_speed_10m)} km/h`;
}

function dibujarDetalle() {
  const r = estado.recorridos[estado.elegido]; if (!r) return;
  const b = estado.busqueda, h = estado.clima, factores = factoresElegidos();
  // Chips flotantes: hora, clima, viento y polen
  const hora = fechaSalida().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  const chips = [`<span class="chip-dato chip-dato--acento">${icono('reloj')}${diaDeSalida()} · ${hora}</span>`];
  if (h && Number.isFinite(h.temperature_2m)) chips.push(`<span class="chip-dato">${icono('sol')}${Math.round(h.temperature_2m)}° · ST ${Math.round(h.apparent_temperature)}°</span>`);
  if (textoViento(h)) chips.push(`<span class="chip-dato">${icono('viento')}${textoViento(h)}</span>`);
  if (h === null) chips.push(`<span class="chip-dato">${icono('sol')}Sin pronóstico para esa hora</span>`);   // v18: se pidió y no vino (antes no se avisaba)
  if (r.polen) chips.push(`<span class="chip-dato chip-dato--${r.polen.nivel}">${icono('polen')}Polen ${r.polen.nivel}</span>`);
  else if (alergiasActivas().length) chips.push(`<span class="chip-dato">${icono('polen')}Sin polen para vos</span>`);
  $('#chips-detalle').innerHTML = chips.join('');

  $('#detalle-indice').innerHTML = `${r.indice}<small>%</small>`;
  $('#detalle-titulo').textContent = r.titulo;
  $('#detalle-sub').textContent = b.circular ? `Vuelta desde ${b.partida.nombre}` : `${b.partida.nombre} → ${b.llegada.nombre}`;
  $('#detalle-km').innerHTML = `${conComa(r.km)}<small>km</small>`;
  // v13 (frame 09a): tres datos duros, sin lecturas
  $('#detalle-datos').innerHTML = `
    <div class="dato"><b>${r.minutos} min</b><span>a ${ritmoTexto()} min/km</span></div>
    <div class="dato"><b>${conComa(r.datos.arboles_100m, 0)}</b><span>árboles / 100 m</span></div>
    <div class="dato"><b>${r.datos.db} dB</b><span>ruido de día</span></div>`;

  // Componentes del índice (frame 09b): nombre, dato duro a la derecha y barra con el puntaje 0–100.
  // Los elegidos por el runner van en verde marca; los demás, más suaves.
  const mostrar = [...new Set(['vegetacion', 'aire', 'ruido', 'transito', ...factores])];
  $('#detalle-componentes').innerHTML = mostrar.map(f => `
    <div class="componente${factores.includes(f) ? ' componente--elegido' : ''}"><span>${FACTORES[f].nombre}</span><span class="componente__dato">${FACTORES[f].dato(r) || `${r.factores[f]} / 100`}</span>
      <div class="barra" role="img" aria-label="${FACTORES[f].nombre}: ${r.factores[f]} de 100"><i data-v="${r.factores[f]}"${hojaDetalle.abierta ? ` style="width:${r.factores[f]}%"` : ''}></i></div></div>`).join('');
  $('#detalle-fuentes').textContent = 'Índice 0–100 por tramo: vegetación, aire, ruido y tránsito. Fuentes: BA Data, Sentinel-5P, OSM y GTFS.';

  // Polen (solo si el runner tiene alergias en época)
  const sp = $('#seccion-polen');
  sp.hidden = !r.polen;
  if (r.polen) {
    // Frame 09b: tarjeta verde con el riesgo, el viento y una fila por especie (barra + árboles al lado + época)
    const p = r.polen, maxArb = Math.max(1, ...p.especies.map(e => e.arboles_al_lado));
    const plural = { platano: 'plátanos', fresno: 'fresnos', ligustro: 'ligustros' };
    const especiesTexto = p.especies.map(e => plural[e.especie]).join(' y ');
    const viento = p.viento ? `El viento viene del ${p.viento.desde} a ${Math.round(p.viento.kmh)} km/h: suma el polen de los ${especiesTexto} de ese lado.` : 'Sin dato de viento: contamos solo los árboles cercanos.';
    sp.innerHTML = `<span class="seccion__titulo seccion__titulo--oscuro">Polen para vos · ${MESES[p.mes]}</span>
      <div class="tarjeta-polen tarjeta-polen--${p.nivel}">${icono('polen')}<div class="tarjeta-polen__textos">
        <p>Riesgo ${p.nivel} en este recorrido. ${viento}</p>
        ${p.especies.map(e => `<div class="especie"><span>${ALERGIAS[e.especie].nombre}</span>
          <span class="especie__barra"><i style="width:${Math.max(8, Math.round(e.arboles_al_lado / maxArb * 100))}%"></i></span><span class="especie__dato">${e.arboles_al_lado} al lado · época ${Math.round(e.estacion * 100)} %</span></div>`).join('')}
        ${r.tramosPolen.length ? '<p class="nota">Los tramos punteados en rojo del mapa son los de más polen.</p>' : ''}
      </div></div>
      <p class="nota">No es una medición de polen ni una evaluación médica.</p>`;
  }

  // El clima va solo en los chips de arriba (frame 09b): el bloque "Clima a la hora de salida" se sacó en v13.

  // IA (inferencia: siempre con su estilo propio)
  $('#detalle-ia').innerHTML = `<div class="ia__etiqueta">${icono('ia')}Interpretación</div><p>${escapar(r.explicacion)}</p><p class="nota">${r.fuenteTexto}</p>`;
  prepararChat(r);
}

/* 12b. Preguntale a RESPIRA: chat sobre el recorrido elegido.
   [API IA] Tarea "chat" de app/api/ia.js. Recibe como contexto los datos duros de este recorrido y de los otros dos,
   el clima, las preferencias y lo aprendido de corridas anteriores. Cada recorrido tiene su propia conversación. */
const PREGUNTAS_SUGERIDAS = ['¿Por qué me conviene este recorrido?', '¿En qué es mejor que los otros?', '¿Es buena hora para salir?'];
let chat = null, chatDe = null, chatEsperando = false;
function prepararChat(r) {
  if (chatDe === r) return;               // mismo recorrido: se mantiene la conversación
  chat = RespiraIA.nuevoChat(); chatDe = r;
  $('#chat-mensajes').innerHTML = '';
  $('#chat-sugerencias').hidden = false;
  $('#chat-sugerencias').innerHTML = PREGUNTAS_SUGERIDAS.map(p => `<button class="chip" type="button" data-pregunta="${escapar(p)}">${escapar(p)}</button>`).join('');
}
function contextoChat() {
  const r = estado.recorridos[estado.elegido], factores = factoresElegidos(), b = estado.busqueda;
  return {
    recorrido_elegido: recorridoParaIA(r),
    otros_recorridos: estado.recorridos.filter(o => o !== r).map(o => ({ ...recorridoParaIA(o), calles: undefined })),   // sin calles: menos tokens
    preferencias: CONDICIONES.filter(c => estado.condiciones.has(c.id)).map(c => c.titulo),
    salida: b.circular ? `vuelta desde ${b.partida.nombre}` : `${b.partida.nombre} → ${b.llegada.nombre}`,
    horario: fechaSalida().toLocaleString('es-AR', { weekday: 'long', hour: '2-digit', minute: '2-digit' }),
    clima: climaParaIA(), alergias: alergiasActivas().map(a => ALERGIAS[a].nombre), nivel: nivelParaIA(),
    objetivo: estado.perfil.objetivo ? NOMBRE_OBJETIVO[estado.perfil.objetivo] : null,
    aprendizaje: resumenAprendizaje(factores, alergiasActivas().length > 0)
  };
}
function burbuja(quien, texto) {
  const el = document.createElement('div');
  el.className = `chat__mensaje chat__mensaje--${quien}`;
  el.innerHTML = quien === 'ia' ? `<div class="ia__etiqueta">${icono('ia')}RESPIRA</div><p>${escapar(texto)}</p>` : `<p>${escapar(texto)}</p>`;
  $('#chat-mensajes').appendChild(el);
  // Solo se desplaza el contenido de la hoja (scrollIntoView también movía la pantalla entera)
  const contenido = $('#contenido-detalle');
  contenido.scrollTo({ top: contenido.scrollHeight, behavior: 'smooth' });
  return el;
}
async function preguntarAlChat(texto) {
  texto = texto.trim();
  if (!texto || chatEsperando) return;
  chatEsperando = true; $('#chat-enviar').disabled = true; $('#chat-sugerencias').hidden = true;
  if (!hojaDetalle.abierta) hojaDetalle.alternar(true);
  burbuja('yo', texto);
  const pensando = burbuja('ia', 'Pensando…'); pensando.classList.add('chat__mensaje--cargando');
  const yo = chat;
  try {
    const respuesta = await chat.preguntar(texto, contextoChat());
    if (yo !== chat) return pensando.remove();          // cambió de recorrido mientras esperaba
    pensando.classList.remove('chat__mensaje--cargando'); pensando.querySelector('p').textContent = respuesta;
  } catch (err) {
    pensando.classList.remove('chat__mensaje--cargando'); pensando.classList.add('chat__mensaje--error');
    pensando.querySelector('p').textContent = err.message;
  } finally {
    chatEsperando = false; $('#chat-enviar').disabled = false;
  }
}
$('#chat-form').addEventListener('submit', e => { e.preventDefault(); const t = $('#chat-texto'); preguntarAlChat(t.value); t.value = ''; });
$('#chat-texto').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#chat-form').requestSubmit(); } });
$('#chat-sugerencias').addEventListener('click', e => { const b = e.target.closest('[data-pregunta]'); if (b) preguntarAlChat(b.dataset.pregunta); });

$('#empezar').addEventListener('click', () => empezarCorrida(estado.recorridos[estado.elegido]));

/* ---------- 13. EN RECORRIDO (simulación) ----------
   Todavía no hay seguimiento con GPS: un punto avanza sobre la ruta, 1 minuto real = 1 segundo. */
let mapaCorriendo = null, reloj = null;
function empezarCorrida(r) {
  estado.corrida = { sensacion: null, cumplio: null, ambiente: [], comentario: '', inicio: Date.now(), fraccion: 0, foto: null };
  $$('#experiencia [data-valor]').forEach(c => c.setAttribute('aria-pressed', 'false'));
  $('#texto-comentario').value = '';
  irA('corriendo');
}
alMostrar.corriendo = () => {
  const r = estado.recorridos[estado.elegido];
  if (!mapaCorriendo) mapaCorriendo = RespiraMapa.crear($('#mapa-corriendo'), { interactivo: true });
  mapaCorriendo.ponerMargenes({ abajo: 240, arriba: 110 });
  mapaCorriendo.orientar(r.giro ?? null);
  mapaCorriendo.mostrarUno(r, { circular: estado.busqueda.circular });
  // índice de cada punto de la ruta (para mostrar el del tramo en el que va)
  const indicePorPunto = r.tramos.flatMap(t => Array(t.coords.length - 1).fill(Math.round(t.suma / t.n)));
  const totalSeg = r.minutos;   // simulación: r.minutos segundos
  clearInterval(reloj);
  const t0 = Date.now();
  reloj = setInterval(() => {
    if (estado.pantalla !== 'corriendo') { clearInterval(reloj); return; }
    const f = Math.min(1, (Date.now() - t0) / 1000 / totalSeg);
    estado.corrida.fraccion = f;
    mapaCorriendo.moverCorredor(f);
    const km = r.km * f, seg = Math.round(f * r.minutos * 60);
    const tiempo = `${dosDigitos(Math.floor(seg / 60))}:${dosDigitos(seg % 60)}`;
    $('#corriendo-km').textContent = conComa(km);
    $('#corriendo-tiempo').textContent = tiempo;
    $('#corriendo-indice').textContent = indicePorPunto[Math.min(indicePorPunto.length - 1, Math.floor(f * indicePorPunto.length))] ?? r.indice;
    $('#corriendo-resumen').textContent = `${conComa(km)} km · ${tiempo}`;
    if (f >= 1) { clearInterval(reloj); $('#terminar').classList.add('resaltar'); }
  }, 250);
};
$('#terminar').addEventListener('click', async e => {
  clearInterval(reloj);
  e.currentTarget.classList.remove('resaltar');
  if (mapaCorriendo) mapaCorriendo.quitarCorredor();
  const r = estado.recorridos[estado.elegido], f = Math.max(0.05, estado.corrida.fraccion || 1);
  $('#completado-km').textContent = conComa(r.km * f);
  $('#completado-min').textContent = Math.round(r.minutos * f);
  $('#completado-ritmo').textContent = ritmoTexto();
  $('#completado-indice').innerHTML = `${r.indice}<small>%</small>`;
  $('#completado-barra').style.width = '0';
  estado.corrida.km = Math.round(r.km * f * 10) / 10; estado.corrida.min = Math.round(r.minutos * f);
  await RespiraCelebracion.logro(e.currentTarget);   // sonido + luz: el logro (celebracion.js)
  irA('completado', { reemplazar: true });
});

/* ---------- 14. COMPLETADO ---------- */
let mapaCompletado = null;
alMostrar.completado = () => {
  const r = estado.recorridos[estado.elegido];
  if (!mapaCompletado) mapaCompletado = RespiraMapa.crear($('#mapa-completado'), { interactivo: false });
  setTimeout(() => { mapaCompletado.orientar(r.giro ?? null); mapaCompletado.mostrarUno(r, { circular: estado.busqueda.circular }); $('#completado-barra').style.width = r.indice + '%'; contarHasta($('#completado-indice'), r.indice); }, 60);
};
// El número sube junto con la barra (de 0 al índice del recorrido)
function contarHasta(el, final, ms = 1400) {
  const t0 = performance.now();
  const paso = t => {
    // el reloj del cuadro puede venir apenas antes de t0: sin el Math.max, el número arrancaba en "-2 %"
    const f = Math.max(0, Math.min(1, (t - t0) / ms)), suave = 1 - Math.pow(1 - f, 3);
    el.innerHTML = `${Math.round(final * suave)}<small>%</small>`;
    if (f < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

/* ---------- 14b. TU EXPERIENCIA: lo que la app aprende de cada corrida ----------
   v13 (frame 12 de "RESPIRA FINAL?"): dos preguntas en la misma pantalla.
   - "¿El recorrido cumplió con lo que buscabas?" Sí / No.
   - "¿Cómo describirías el ambiente?" chips: cada uno confirma ("si") o marca como fallida ("no") una condición
     (tabla AMBIENTE). Lo que dicen los chips pisa la respuesta general.
   Con "Sí", las preferencias elegidas quedan confirmadas; con "No", las que los chips no aclaran quedan "a medias".
   Cada preferencia tiene un peso (1 = normal) guardado en el teléfono ("respira-aprendizaje"):
   lo que falla pesa más la próxima vez y lo confirmado se refuerza un poco. Los pesos cambian
   el armado de recorridos (red.js) y la IA recibe el historial para no prometer de más. */
const AJUSTE_PESO = { si: 0.05, medias: 0.15, no: 0.3 };
const PESO_MIN = 0.5, PESO_MAX = 2.5;
const AMBIENTE = [
  { id: 'tranquilo', texto: 'Tranquilo', factor: 'ruido', valor: 'si', opuesto: 'ruidoso' },
  { id: 'verde', texto: 'Verde', factor: 'vegetacion', valor: 'si' },
  { id: 'ruidoso', texto: 'Ruidoso', factor: 'ruido', valor: 'no', opuesto: 'tranquilo' },
  { id: 'transito', texto: 'Con tránsito', factor: 'transito', valor: 'no' },
  { id: 'polen', texto: 'Con polen', factor: 'polen', valor: 'no' },
  { id: 'otro', texto: 'Otro', factor: null }
];

function leerAprendizaje() {
  try {
    const a = JSON.parse(localStorage.getItem('respira-aprendizaje'));
    if (a && a.pesos && a.historial) return a;
  } catch (e) { /* modo privado */ }
  return { pesos: {}, historial: {} };
}
function aprender(evaluacion) {
  const a = leerAprendizaje();
  for (const [f, v] of Object.entries(evaluacion || {})) {
    if (!AJUSTE_PESO[v]) continue;
    a.pesos[f] = Math.round(Math.min(PESO_MAX, Math.max(PESO_MIN, (a.pesos[f] ?? 1) + AJUSTE_PESO[v])) * 100) / 100;
    const h = a.historial[f] || (a.historial[f] = { si: 0, medias: 0, no: 0 });
    h[v]++;
  }
  try { localStorage.setItem('respira-aprendizaje', JSON.stringify(a)); } catch (e) { /* modo privado */ }
}
// Para la IA: cómo le fue a cada preferencia de esta búsqueda en corridas anteriores.
function huboFallas(factores, conPolen) {
  const { historial } = leerAprendizaje();
  return (conPolen ? [...factores, 'polen'] : factores).some(f => historial[f] && (historial[f].no || historial[f].medias));
}
function resumenAprendizaje(factores, conPolen) {
  const { historial } = leerAprendizaje(), nombres = Object.fromEntries(CONDICIONES.map(c => [c.factor, c.titulo]));
  const lista = conPolen ? [...factores, 'polen'] : factores;
  const resumen = Object.fromEntries(lista.filter(f => historial[f])
    .map(f => [nombres[f] || 'Menos polen', { se_cumplio: historial[f].si, a_medias: historial[f].medias, no_se_cumplio: historial[f].no }]));
  return Object.keys(resumen).length ? resumen : null;
}

// Las preferencias de la corrida que se acaba de hacer: las condiciones de la búsqueda y el polen si había riesgo.
function preferenciasDeLaCorrida() {
  const r = estado.recorridos[estado.elegido];
  const lista = CONDICIONES.filter(c => estado.condiciones.has(c.id)).map(c => ({ factor: c.factor, titulo: c.titulo, icono: c.icono }));
  if (r && r.polen) lista.push({ factor: 'polen', titulo: 'Menos polen', icono: 'polen' });
  return lista;
}
// Lo que se guarda y se aprende: la respuesta general para cada preferencia elegida, corregida por los chips del ambiente.
function evaluacionFinal() {
  const cumplio = estado.corrida.cumplio, ev = {};
  if (cumplio) preferenciasDeLaCorrida().forEach(p => { ev[p.factor] = cumplio === 'si' ? 'si' : 'medias'; });
  (estado.corrida.ambiente || []).forEach(id => { const a = AMBIENTE.find(x => x.id === id); if (a && a.factor) ev[a.factor] = a.valor; });
  return ev;
}

function dibujarExperiencia() {
  const elegidos = estado.corrida.ambiente || (estado.corrida.ambiente = []);
  $('#ambiente').innerHTML = AMBIENTE.map(a => `<button class="chip" type="button" data-ambiente="${a.id}" aria-pressed="${elegidos.includes(a.id)}">${a.texto}</button>`).join('');
  // Qué va a aprender la app, en una línea (así el runner ve para qué sirve responder)
  const ev = evaluacionFinal(), nombres = { ...Object.fromEntries(CONDICIONES.map(c => [c.factor, c.titulo.toLowerCase()])), polen: 'menos polen' };
  const mejor = Object.keys(ev).filter(f => ev[f] !== 'si').map(f => nombres[f]);
  const sigue = Object.keys(ev).filter(f => ev[f] === 'si').map(f => nombres[f]);
  $('#resumen-experiencia').textContent = !estado.corrida.cumplio && !elegidos.length ? ''
    : [sigue.length ? `Vamos a seguir priorizando ${sigue.join(', ')}.` : '', mejor.length ? `La próxima vez le damos más peso a: ${mejor.join(', ')}.` : ''].join(' ').trim();
  $('#experiencia-siguiente').disabled = !estado.corrida.cumplio;
}
alMostrar.experiencia = dibujarExperiencia;
$('[data-grupo="cumplio"]').addEventListener('click', dibujarExperiencia);   // corre después del manejo general de chips
$('#ambiente').addEventListener('click', e => {
  const b = e.target.closest('[data-ambiente]'); if (!b) return;
  const a = AMBIENTE.find(x => x.id === b.dataset.ambiente), lista = estado.corrida.ambiente;
  const i = lista.indexOf(a.id);
  if (i >= 0) lista.splice(i, 1);
  else { lista.push(a.id); if (a.opuesto) { const j = lista.indexOf(a.opuesto); if (j >= 0) lista.splice(j, 1); } }   // tranquilo y ruidoso se excluyen
  dibujarExperiencia();
});

/* ---------- 15. COMENTARIO con dictado por voz ----------
   El reconocimiento de voz del navegador y, si no está disponible, Whisper en Groq (v18, ver conectarDictado). */
conectarDictado($('#microfono'), $('#texto-comentario'), $('#aviso-microfono'));

/* ---------- 16. RESPIRA CHALLENGE (la pirueta) ----------
   Escribí una palabra corriendo: cada letra es un recorrido real por la red de calles (red.js → armarLetra),
   con las mismas condiciones y el mismo índice que el resto de la app. Una letra por día.
   v13: la letra se busca en TODA la Ciudad (o cerca del runner, o alrededor de un lugar que elige): la app prueba
   cientos de lugares y se queda con el que mejor dibuja la letra y, entre esos, con mejor respirabilidad.
   Cada tarjeta muestra la letra sobre el mapa real de OpenStreetMap, girado para que se lea derecha, y abajo
   un mapa de la Ciudad con dónde cae cada letra.
   Se guarda en el teléfono ("respira-challenge"): la palabra, la zona, el día en que empezó, las letras hechas
   y el lugar de cada letra (así la letra de mañana no cambia de lugar). */
const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const PALABRAS_SUGERIDAS = ['CORRÉ', 'META', 'TIEMPO', 'GANÁ'];
const RADIO_ZONA = 1800;   // "Cerca de mí" y "un lugar": la letra cae a menos de 1,8 km
let challenge;
try { challenge = JSON.parse(localStorage.getItem('respira-challenge')); } catch (e) { challenge = null; }
// v19: sin palabra de ejemplo. Arranca vacío, con el campo listo para escribir. "LOVE" sin letras hechas era la palabra
// de ejemplo de versiones anteriores (quedaba guardada al calcular sus letras): se toma como "todavía no eligió".
if (!challenge || typeof challenge.palabra !== 'string' || (challenge.palabra === 'LOVE' && !(challenge.hechas || []).length)) challenge = { palabra: '', hechas: [], inicio: null };
challenge.zona ??= null;          // null = toda la Ciudad · { nombre, lon, lat } = alrededor de ese punto
challenge.lugares ??= {};         // índice de la letra → { lon, lat, giro, alto } (dónde quedó dibujada)
delete challenge.centro;          // v12 guardaba un centro fijo (Primera Junta)
const guardarChallenge = () => { try { localStorage.setItem('respira-challenge', JSON.stringify(challenge)); } catch (e) { /* modo privado */ } };
// Se muestran las tildes ("CORRÉ"), pero cada letra se dibuja con su forma base (É → E, Ñ → N)
const limpiarPalabra = t => t.toUpperCase().replace(/[^A-ZÁÉÍÓÚÜÑ]/g, '').slice(0, 8);
const letraBase = L => L.normalize('NFD').replace(/[̀-ͯ]/g, '');
const letrasCalculadas = {};   // "L|zona|factores|i" → recorrido
let dibujoChallenge = 0, mapasLetras = [], mapaPalabra = null;

function proximaLetra() { return [...challenge.palabra].findIndex((_, i) => !challenge.hechas.includes(i)); }
function etiquetaDia(i) {
  const proxima = proximaLetra();
  if (challenge.hechas.includes(i)) return 'Hecha';
  const d = new Date(); d.setDate(d.getDate() + (i - proxima));
  return i === proxima ? `Hoy · ${DIAS[d.getDay()]}` : DIAS[d.getDay()];
}
function cambiarPalabra(palabra) {
  if (palabra === challenge.palabra) return;   // v19: borrar todo deja el challenge vacío otra vez
  challenge = { ...challenge, palabra, hechas: [], inicio: null, lugares: {} }; guardarChallenge(); dibujarChallenge();
}
function cambiarZona(zona) {
  challenge = { ...challenge, zona, lugares: Object.fromEntries(Object.entries(challenge.lugares).filter(([i]) => challenge.hechas.includes(+i))) };
  guardarChallenge();
  if (modoChallenge === 'dibujo') { dibujarZona(); olvidarRuta(); } else dibujarChallenge();
}
const claveLetra = i => `${challenge.palabra[i]}|${challenge.zona ? challenge.zona.lon + ',' + challenge.zona.lat : 'ciudad'}|${factoresElegidos().join()}|${i}`;
async function letraCalculada(i) {
  const clave = claveLetra(i);
  if (!letrasCalculadas[clave]) {
    const forma = LETRAS[letraBase(challenge.palabra[i])];
    const zona = challenge.zona ? { lon: challenge.zona.lon, lat: challenge.zona.lat, radio: RADIO_ZONA } : null;
    const r = await RespiraRed.armarLetra({ trazos: forma.trazos, proporcion: forma.proporcion || 0.7, zona, fijo: challenge.lugares[i] || null,
      factores: factoresElegidos(), nocturno: esDeNoche(), pesos: pesosDelRecorrido(),
      evitar: Object.entries(challenge.lugares).filter(([j]) => +j !== i).map(([, l]) => l) });
    challenge.lugares[i] = r.lugar; guardarChallenge();
    letrasCalculadas[clave] = r;
  }
  return letrasCalculadas[clave];
}

function dibujarZona() {
  const z = challenge.zona;
  $$('[data-zona]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.zona === (z ? (z.propia ? 'cerca' : 'lugar') : 'ciudad'))));
  $('#zona-texto').textContent = z ? `Alrededor de ${z.nombre} (hasta ${conComa(RADIO_ZONA / 1000)} km)` : 'En toda la Ciudad.';
}

async function dibujarChallenge() {
  const yo = ++dibujoChallenge, palabra = challenge.palabra, proxima = proximaLetra();
  if (document.activeElement !== $('#palabra')) $('#palabra').value = palabra;
  $('#cuenta-letras').textContent = `${palabra.length}/8`;
  dibujarZona();
  mapasLetras.forEach(m => m && m.leaflet.remove()); mapasLetras = [];
  $('#letras').innerHTML = [...palabra].map((L, i) => `
    <button class="letra${i === proxima ? ' letra--proxima' : ''}${challenge.hechas.includes(i) ? ' letra--hecha' : ''}" data-letra="${i}" type="button" aria-label="Letra ${L}, ${etiquetaDia(i)}">
      <span class="letra__mapa" id="letra-mapa-${i}"><span class="letra__cargando">Buscando dónde dibujar la ${L}…</span></span>
      <span class="letra__badge">${challenge.hechas.includes(i) ? icono('check', 'icono--chico') : L}</span>
      <span class="letra__dia">${etiquetaDia(i)}</span>
      <span class="letra__km" id="letra-km-${i}">– km</span>
    </button>`).join('');
  const boton = $('#empezar-letra');
  boton.disabled = true;
  $('#palabra-ciudad').hidden = true;
  // v19: sin palabra no se calcula nada: el campo queda para completar
  if (!palabra) { boton.textContent = 'Escribí tu palabra para empezar'; return; }
  boton.innerHTML = proxima < 0 ? `¡Palabra completa! ${icono('check')}` : 'Buscando en la Ciudad…';
  const listas = [];
  for (let i = 0; i < palabra.length; i++) {
    try {
      await new Promise(ok => setTimeout(ok, 0));   // deja dibujar la pantalla entre letra y letra
      const r = await letraCalculada(i);
      if (yo !== dibujoChallenge) return;
      const lugar = $('#letra-mapa-' + i);
      lugar.innerHTML = '';
      mapasLetras[i] = RespiraMapa.miniatura(lugar, r, r.giro);
      $('#letra-km-' + i).textContent = `${conComa(r.km)} km`;
      listas[i] = r;
    } catch (err) {
      if (yo !== dibujoChallenge) return;
      $('#letra-mapa-' + i).innerHTML = `<span class="letra__cargando">${escapar(err.message)}</span>`;
    }
  }
  dibujarPalabraEnLaCiudad(listas);
  if (proxima >= 0 && listas[proxima]) { boton.disabled = false; boton.innerHTML = `Empezar con la ${palabra[proxima]} ${icono('derecha')}`; }
  else if (proxima >= 0) boton.innerHTML = 'No pudimos dibujar esa letra';
}

// "Tu palabra en la Ciudad": el contorno de CABA con cada letra en su lugar (se toca una letra para correrla)
function dibujarPalabraEnLaCiudad(listas) {
  const hay = listas.filter(Boolean);
  $('#palabra-ciudad').hidden = !hay.length;
  if (!hay.length) return;
  if (!mapaPalabra) {
    mapaPalabra = L.map($('#mapa-palabra'), { zoomControl: false, attributionControl: true, dragging: true, scrollWheelZoom: false, doubleClickZoom: true, touchZoom: true, zoomSnap: 0.25 });
    RespiraMapa.capaBase(mapaPalabra);
    mapaPalabra.attributionControl.setPrefix(false);
    RespiraMapa.botonesZoom(mapaPalabra);
    // Afuera de la Ciudad queda velado: el challenge es solo en CABA
    const contorno = CABA_CONTORNO.map(([lon, lat]) => [lat, lon]);
    L.polygon([[[-35.2, -59.2], [-35.2, -57.6], [-34.0, -57.6], [-34.0, -59.2]], contorno], { stroke: false, fillColor: '#F7F5EE', fillOpacity: 0.62, interactive: false }).addTo(mapaPalabra);
    L.polygon(contorno, { color: getComputedStyle(document.documentElement).getPropertyValue('--acento-tinta').trim(), weight: 1.5, opacity: 0.7, fill: false, dashArray: '4 5', interactive: false }).addTo(mapaPalabra);
    mapaPalabra.capas = L.layerGroup().addTo(mapaPalabra);
  }
  mapaPalabra.capas.clearLayers();
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  listas.forEach((r, i) => {
    if (!r) return;
    L.polyline(r.coords, { color: css('--acento'), weight: 7, opacity: 0.9, interactive: false }).addTo(mapaPalabra.capas);
    L.polyline(r.coords, { color: css('--acento-tinta'), weight: 2.5, interactive: false }).addTo(mapaPalabra.capas);
    const hecha = challenge.hechas.includes(i);
    L.marker([r.lugar.lat, r.lugar.lon], { keyboard: true, title: `Letra ${challenge.palabra[i]}`,
      icon: L.divIcon({ className: '', iconSize: [0, 0], html: `<div class="letra-pin${i === proximaLetra() ? ' letra-pin--proxima' : ''}${hecha ? ' letra-pin--hecha' : ''}">${challenge.palabra[i]}</div>` }) })
      .on('click', () => correrLetra(i)).addTo(mapaPalabra.capas);
  });
  requestAnimationFrame(() => {
    mapaPalabra.invalidateSize();
    const caja = L.latLngBounds(hay.flatMap(r => r.coords));
    // Con toda la Ciudad se ve el contorno entero; con una zona, se acerca a las letras
    mapaPalabra.fitBounds(challenge.zona ? caja : caja.extend([[CABA.sur, CABA.oeste], [CABA.norte, CABA.este]]), { padding: [10, 10], animate: false });
  });
}
alMostrar.challenge = () => mostrarModo(modoChallenge);

let esperaPalabra = null;
$('#palabra').addEventListener('input', e => {
  const limpia = limpiarPalabra(e.target.value);
  e.target.value = limpia;
  $('#cuenta-letras').textContent = `${limpia.length}/8`;
  clearTimeout(esperaPalabra);
  esperaPalabra = setTimeout(() => cambiarPalabra(limpia), 700);
});
$('#palabras-sugeridas').innerHTML = PALABRAS_SUGERIDAS.map(p => `<button class="chip chip--palabra" type="button" data-palabra="${p}">${p}</button>`).join('');
$('#palabras-sugeridas').addEventListener('click', e => { const b = e.target.closest('[data-palabra]'); if (b) cambiarPalabra(b.dataset.palabra); });

// Dónde: toda la Ciudad · cerca de mí · un lugar (con el buscador de lugares de los datasets)
$('#zonas').addEventListener('click', async e => {
  const b = e.target.closest('[data-zona]'); if (!b) return;
  $('#buscar-zona').hidden = b.dataset.zona !== 'lugar';
  if (b.dataset.zona === 'ciudad') return cambiarZona(null);
  if (b.dataset.zona === 'lugar') { $('#zona-lugar').focus(); return; }
  $('#zona-texto').textContent = 'Buscando tu ubicación…';
  try {
    const l = await RespiraBuscador.miUbicacion();
    cambiarZona({ nombre: 'tu ubicación', lon: l.lon, lat: l.lat, propia: true });
  } catch (err) { $('#zona-texto').textContent = err.message; }
});
$('#zona-lugar').addEventListener('input', async e => {
  await RespiraBuscador.cargarLugares();
  const lista = RespiraBuscador.local(e.target.value, 5);
  $('#zona-sugerencias').hidden = !lista.length;
  $('#zona-sugerencias').innerHTML = lista.map((l, i) => `<li role="option" data-i="${i}">${icono(l.tipo === 'Calle' ? 'buscar' : 'partida', 'icono--chico')}<span class="sugerencia__textos"><span class="sugerencia__nombre">${escapar(l.nombre)}</span><span class="sugerencia__tipo">${escapar(l.tipo || '')}</span></span></li>`).join('');
  $('#zona-sugerencias').onclick = ev => {
    const li = ev.target.closest('[data-i]'); if (!li) return;
    const l = lista[+li.dataset.i];
    $('#zona-sugerencias').hidden = true; $('#buscar-zona').hidden = true; e.target.value = '';
    cambiarZona({ nombre: l.nombre, lon: l.lon, lat: l.lat });
  };
});

// Tocar una letra (o su pin) o "Empezar con la …": se abre como un recorrido más (mapa, detalle, correr, experiencia).
async function correrLetra(i) {
  if (challenge.hechas.includes(i)) return;
  const r = letrasCalculadas[claveLetra(i)];
  if (!r) return;
  const L = challenge.palabra[i];
  abrirFigura(r, { titulo: `Letra ${L} · Respira challenge`, nombre: `la ${L}`,
    explicacion: `Dibujás la ${L} con ${conComa(r.km)} km de calles reales. La app probó cientos de lugares de la Ciudad y eligió este porque la letra se lee bien${r.parecido ? ` (se parece un ${r.parecido} % a la letra ideal)` : ''} y tiene buena respirabilidad: en promedio ${conComa(r.datos.arboles_100m, 0)} árboles cada 100 m y unos ${r.datos.db} dB de ruido de día.` });
  estado.challengeLetra = i;
}
// Una figura del challenge (letra o dibujo) se abre como un recorrido más: mapa, detalle, correr, experiencia.
function abrirFigura(r, { titulo, nombre, explicacion, dibujo = false }) {
  calculo++;   // cancela un cálculo de recorridos que haya quedado en curso
  Object.assign(r, { numero: 1, titulo, minutos: minutos(r), explicacion, fuenteTexto: 'Calculado por la app con los datasets (no es una interpretación de la IA)' });
  const [ini, fin] = [r.coords[0], r.coords[r.coords.length - 1]];
  Object.assign(estado.busqueda, { partida: { nombre: `Inicio de ${nombre}`, lat: ini[0], lon: ini[1] }, llegada: { nombre: `Fin de ${nombre}`, lat: fin[0], lon: fin[1] }, circular: false, km: r.km, programar: false });
  estado.challengeLetra = null; estado.challengeDibujo = dibujo; estado.clima = undefined;   // undefined = no se pidió pronóstico (null = se pidió y no vino)
  estado.recorridos = [r]; estado.elegido = 0;
  irA('recorridos');
  if (!mapaRecorridos) mapaRecorridos = RespiraMapa.crear($('#mapa-recorridos'), { margenAbajo: altoHojaLista(), margenArriba: 150 });
  $('#mapa-estado').hidden = true;
  dibujarOpciones();
  requestAnimationFrame(() => {
    mapaRecorridos.ponerMargenes({ abajo: altoHojaLista(), arriba: 150 });
    mapaRecorridos.orientar(r.giro);
    mapaRecorridos.mostrarRecorridos([r], { circular: false, alElegir: () => {} });
  });
  $('#ver-recorrido').disabled = false;
}
$('#letras').addEventListener('click', e => { const b = e.target.closest('[data-letra]'); if (b) correrLetra(+b.dataset.letra); });
$('#empezar-letra').addEventListener('click', () => { const i = proximaLetra(); if (i >= 0) correrLetra(i); });
/* 16b. v17 · DIBUJÁ UNA FIGURA
   El runner dibuja con el dedo en un lienzo; el dibujo se simplifica a pocos puntos (Ramer-Douglas-Peucker) y se pasa
   a armarLetra (red.js), el mismo algoritmo de las letras: prueba cientos de lugares y giros y se queda con el que
   mejor dibuja la figura con calles reales. El tamaño sale de los km elegidos. El último dibujo queda en el teléfono
   ("respira-dibujo"). */
let modoChallenge = 'palabra';
const dibujo = (() => { try { return JSON.parse(localStorage.getItem('respira-dibujo')) || {}; } catch (e) { return {}; } })();
dibujo.trazos ??= []; dibujo.km ??= 3;
let rutaDibujo = null, mapaDibujo = null, armandoDibujo = 0;
const guardarDibujo = () => { try { localStorage.setItem('respira-dibujo', JSON.stringify({ trazos: dibujo.trazos, km: dibujo.km })); } catch (e) { /* modo privado */ } };
const lienzo = $('#lienzo'), pincel = lienzo.getContext('2d');

function mostrarModo(modo) {
  modoChallenge = modo;
  $('#challenge').classList.toggle('modo-dibujo', modo === 'dibujo');
  $$('#challenge-modos [data-modo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === modo)));
  $('#challenge-titulo').textContent = modo === 'dibujo' ? 'Dibujá una figura corriendo' : 'Escribí una palabra corriendo';
  $('#challenge-bajada').textContent = modo === 'dibujo' ? 'La armamos con calles reales, del tamaño que elijas.' : 'Un recorrido por cada letra, una por día.';
  if (modo === 'dibujo') { dibujarZona(); requestAnimationFrame(ajustarLienzo); actualizarDibujo(); }
  else dibujarChallenge();
}
$('#challenge-modos').addEventListener('click', e => { const b = e.target.closest('[data-modo]'); if (b && b.dataset.modo !== modoChallenge) mostrarModo(b.dataset.modo); });

// El lienzo: los trazos se guardan en coordenadas del lienzo (px de CSS) y se vuelven a pintar al cambiar el tamaño
function ajustarLienzo() {
  const caja = lienzo.getBoundingClientRect(), dpr = devicePixelRatio || 1;
  if (!caja.width) return;
  lienzo.width = Math.round(caja.width * dpr); lienzo.height = Math.round(caja.height * dpr);
  pincel.setTransform(dpr, 0, 0, dpr, 0, 0);
  pintarLienzo();
}
function pintarLienzo() {
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  pincel.clearRect(0, 0, lienzo.width, lienzo.height);
  pincel.lineWidth = 5; pincel.lineCap = 'round'; pincel.lineJoin = 'round'; pincel.strokeStyle = css('--acento-tinta');
  for (const t of dibujo.trazos) {
    pincel.beginPath(); t.forEach(([x, y], i) => i ? pincel.lineTo(x, y) : pincel.moveTo(x, y));
    if (t.length === 1) pincel.lineTo(t[0][0] + 0.1, t[0][1]);
    pincel.stroke();
  }
  $('#lienzo-pista').hidden = dibujo.trazos.length > 0;
}
let trazando = null;
lienzo.addEventListener('pointerdown', e => {
  const c = lienzo.getBoundingClientRect();
  trazando = { id: e.pointerId, trazo: [[e.clientX - c.left, e.clientY - c.top]] };
  dibujo.trazos.push(trazando.trazo);
  try { lienzo.setPointerCapture(e.pointerId); } catch (_) { /* algunos punteros no se pueden capturar */ }
  pintarLienzo();
});
lienzo.addEventListener('pointermove', e => {
  if (!trazando || e.pointerId !== trazando.id) return;
  const c = lienzo.getBoundingClientRect(), p = [e.clientX - c.left, e.clientY - c.top], u = trazando.trazo[trazando.trazo.length - 1];
  if (Math.hypot(p[0] - u[0], p[1] - u[1]) < 3) return;
  trazando.trazo.push(p); pintarLienzo();
});
const terminarTrazo = () => {
  if (!trazando) return;
  if (trazando.trazo.length < 3) dibujo.trazos.pop();   // un toque suelto no es un trazo
  trazando = null; guardarDibujo(); olvidarRuta(); pintarLienzo();
};
lienzo.addEventListener('pointerup', terminarTrazo);
lienzo.addEventListener('pointercancel', terminarTrazo);
$('#dibujo-deshacer').addEventListener('click', () => { dibujo.trazos.pop(); guardarDibujo(); olvidarRuta(); pintarLienzo(); });
$('#dibujo-borrar').addEventListener('click', () => { dibujo.trazos = []; guardarDibujo(); olvidarRuta(); pintarLienzo(); });
$('#dibujo-km').addEventListener('click', e => {
  const b = e.target.closest('[data-km]'); if (!b) return;
  dibujo.km = +b.dataset.km; guardarDibujo(); olvidarRuta();
});
window.addEventListener('resize', () => { if (modoChallenge === 'dibujo' && estado.pantalla === 'challenge') ajustarLienzo(); });

// Simplificar: de cientos de puntos con temblores a pocos vértices (Ramer-Douglas-Peucker)
function simplificar(pts, tol) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  let maxD = 0, k = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = L > 1e-9 ? Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L : Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]);
    if (d > maxD) { maxD = d; k = i; }
  }
  return maxD > tol ? [...simplificar(pts.slice(0, k + 1), tol).slice(0, -1), ...simplificar(pts.slice(k), tol)] : [a, b];
}
// El dibujo como figura para armarLetra: x e y de 0 a 1 (y hacia arriba), la proporción ancho/alto y los tamaños a probar
function formaDelDibujo() {
  const todos = dibujo.trazos.flat();
  if (!todos.length) return null;
  const xs = todos.map(p => p[0]), ys = todos.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), lado = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
  if (lado < 40) return null;   // demasiado chico para leerse con calles
  const w = Math.max(Math.max(...xs) - x0, lado * 0.25), h = Math.max(Math.max(...ys) - y0, lado * 0.25);   // una línea sola igual tiene un ancho mínimo
  const trazos = dibujo.trazos.map(t => simplificar(t, lado * 0.035).map(([x, y]) => [(x - x0) / w, 1 - (y - y0) / h])).filter(t => t.length > 1);
  const proporcion = w / h;
  // largo de la figura si mide 1 de alto → alto en metros para los km pedidos (las calles agregan ~15 % al seguirla)
  const porUnidad = trazos.reduce((s, t) => s + t.slice(1).reduce((a, p, i) => a + Math.hypot((p[0] - t[i][0]) * proporcion, p[1] - t[i][1]), 0), 0);
  const alto = Math.max(300, Math.min(3500, dibujo.km * 1000 / (porUnidad * 1.15)));
  return { trazos, proporcion, altos: [alto, alto * 1.15] };
}

function olvidarRuta() {
  armandoDibujo++; rutaDibujo = null;
  $('#dibujo-resultado').hidden = true;
  actualizarDibujo();
}
function actualizarDibujo() {
  $$('#dibujo-km [data-km]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.km === dibujo.km)));
  const boton = $('#armar-dibujo');
  boton.disabled = !dibujo.trazos.length;
  boton.innerHTML = rutaDibujo ? `Correr mi dibujo ${icono('derecha')}` : `Armar mi recorrido ${icono('ruta')}`;
}
async function armarDibujo() {
  const forma = formaDelDibujo(), boton = $('#armar-dibujo');
  if (!forma) { $('#zona-texto').textContent = 'Dibujá una figura un poco más grande.'; return; }
  const yo = ++armandoDibujo;
  boton.disabled = true; boton.textContent = 'Buscando dónde dibujarla…';
  try {
    const zona = challenge.zona ? { lon: challenge.zona.lon, lat: challenge.zona.lat, radio: RADIO_ZONA } : null;
    const r = await RespiraRed.armarLetra({ ...forma, zona, factores: factoresElegidos(), nocturno: esDeNoche(), pesos: pesosDelRecorrido() });
    if (yo !== armandoDibujo) return;
    rutaDibujo = r; mostrarResultadoDibujo(r, forma);
  } catch (err) {
    if (yo !== armandoDibujo) return;
    $('#zona-texto').textContent = err.message.replace('esa letra', 'esa figura');
  }
  actualizarDibujo();
}
function mostrarResultadoDibujo(r, forma) {
  const W = 100 * forma.proporcion, linea = t => t.map(([x, y]) => `${(x * W).toFixed(1)},${((1 - y) * 100).toFixed(1)}`).join(' ');
  $('#dibujo-tuyo').innerHTML = `<svg viewBox="-8 -8 ${W + 16} 116" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${forma.trazos.map(t => `<polyline points="${linea(t)}"/>`).join('')}</svg>`;
  $('#dibujo-resultado').hidden = false;
  if (mapaDibujo) mapaDibujo.leaflet.remove();
  requestAnimationFrame(() => { mapaDibujo = RespiraMapa.miniatura($('#dibujo-mapa'), r, r.giro); });
  $('#dibujo-datos').innerHTML = `<b>${conComa(r.km)} km</b> · se parece un ${r.parecido} % · ${r.indice} % respirable${r.enlaceKm >= 0.1 ? ` · ${conComa(r.enlaceKm)} km para unir los trazos` : ''}`;
}
$('#armar-dibujo').addEventListener('click', () => {
  if (!rutaDibujo) return armarDibujo();
  abrirFigura(rutaDibujo, { titulo: 'Tu dibujo · Respira challenge', nombre: 'tu dibujo', dibujo: true,
    explicacion: `Tu dibujo con ${conComa(rutaDibujo.km)} km de calles reales. La app probó cientos de lugares y giros y eligió este porque se parece un ${rutaDibujo.parecido} % a lo que dibujaste y tiene buena respirabilidad: en promedio ${conComa(rutaDibujo.datos.arboles_100m, 0)} árboles cada 100 m y unos ${rutaDibujo.datos.db} dB de ruido de día.` });
});

// Devuelve true si con esta letra se completó la palabra (v18: para mostrar "¡Terminaste el challenge!")
function marcarLetraHecha() {
  if (estado.challengeLetra == null) return false;
  if (!challenge.hechas.includes(estado.challengeLetra)) challenge.hechas.push(estado.challengeLetra);
  challenge.inicio ??= new Date().toISOString();
  guardarChallenge(); estado.challengeLetra = null;
  if (challenge.hechas.length < challenge.palabra.length) return false;
  challenge.terminada = new Date().toISOString(); guardarChallenge();
  return true;
}

$('#guardar-corrida').addEventListener('click', async e => {
  const palabraCompleta = marcarLetraHecha(), fueDibujo = estado.challengeDibujo;
  estado.challengeDibujo = false;
  estado.corrida.comentario = $('#texto-comentario').value.trim();
  const r = estado.recorridos[estado.elegido], b = estado.busqueda;
  const registro = { fecha: new Date().toISOString(), busqueda: { partida: b.partida, llegada: b.circular ? null : b.llegada, circular: b.circular, km: b.km },
    recorrido: r.titulo, km: estado.corrida.km ?? r.km, min: estado.corrida.min ?? r.minutos, indice: r.indice,
    polen: r.polen ? r.polen.nivel : null, condiciones: [...estado.condiciones], origen: { ...estado.origen }, objetivo: estado.perfil.objetivo,
    sensacion: estado.corrida.sensacion, cumplio: estado.corrida.cumplio, ambiente: [...estado.corrida.ambiente], evaluacion: evaluacionFinal(), comentario: estado.corrida.comentario,
    // v12 · Tu archivo: el lugar, la foto (si sacó) y el dibujo del recorrido (máx. 48 puntos) para la postal sin foto
    lugar: b.partida.nombre, foto: estado.corrida.foto || null, trazo: simplificarTrazo(r.coords),
    // v17: el trayecto exacto (tramos en orden y sentido) y la red con la que se armó, para repetirlo sin cambios
    ruta: r.ruta || null, red: RespiraRed.firma || null };
  estado.ultimaCorrida = registro;
  try {
    const corridas = leerCorridas();
    corridas.push(registro);
    try { localStorage.setItem('respira-corridas', JSON.stringify(corridas.slice(-30))); }
    catch (lleno) {   // si no entra (fotos), se guardan las fotos de las últimas 12 corridas y el resto queda con su dibujo
      corridas.slice(0, -12).forEach(c => { delete c.foto; });
      localStorage.setItem('respira-corridas', JSON.stringify(corridas.slice(-30)));
    }
  } catch (e) { /* modo privado */ }
  aprender(registro.evaluacion);
  await RespiraCelebracion.guardado(e.currentTarget);   // satisfacción instantánea (celebracion.js)
  // [API IA] FUERA DE ALCANCE (decisiones.md, 3/11/2026) — Leer el comentario con una tarea "experiencia" que detecte
  // quejas que no son de las preferencias elegidas (por ejemplo "había mucha gente"). El aprendizaje usa las respuestas de arriba.
  // v18: si con esta corrida se terminó la palabra del challenge (o era un dibujo), se festeja en su propia pantalla
  if (palabraCompleta || fueDibujo) {
    irA('challenge-completo', { reemplazar: true });
    mostrarChallengeCompleto(palabraCompleta ? 'palabra' : 'dibujo', r);
  } else irA('guardado');
});
$('#volver-inicio').addEventListener('click', irAlInicio);
$('#ver-archivo').addEventListener('click', () => { irAlInicio(); irA('archivo'); });

/* 15b. v12 · TU ARCHIVO: la foto de la corrida (pantalla del comentario) y la tarjeta en "guardado".
   La foto se recorta a 9:16 y se achica a 360 × 644 px antes de guardarla en el teléfono. */
function simplificarTrazo(coords = []) {
  if (coords.length <= 48) return coords.map(c => [+c[0].toFixed(5), +c[1].toFixed(5)]);
  const paso = (coords.length - 1) / 47;
  return Array.from({ length: 48 }, (_, i) => coords[Math.round(i * paso)]).map(c => [+c[0].toFixed(5), +c[1].toFixed(5)]);
}
$('#foto-corrida').addEventListener('change', e => {
  const archivo = e.target.files && e.target.files[0]; if (!archivo) return;
  const img = new Image();
  img.onload = () => {
    const W = 360, H = 644, c = document.createElement('canvas'); c.width = W; c.height = H;
    const k = Math.max(W / img.width, H / img.height), w = img.width * k, h = img.height * k;
    c.getContext('2d').drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    estado.corrida.foto = c.toDataURL('image/jpeg', 0.72);
    URL.revokeObjectURL(img.src);
    dibujarFotoHoy();
  };
  img.src = URL.createObjectURL(archivo);
});
function dibujarFotoHoy() {
  const f = estado.corrida.foto, hoy = $('#foto-hoy'), r = estado.recorridos[estado.elegido];
  hoy.style.backgroundImage = f ? `url('${f}')` : '';
  hoy.classList.toggle('mini-foto--lista', !!f);
  $('#texto-foto').textContent = f ? 'Cambiar foto' : 'Sacar una foto';
  $('#estado-foto').innerHTML = f ? `${icono('check', 'icono--chico')} Lista: se suma a tus recorridas.`
    : 'Si no sumás una foto, guardamos el dibujo del recorrido.';
}
alMostrar.comentario = (anterior => () => { if (anterior) anterior(); $('#abanico-sumar').innerHTML = RespiraArchivo.abanico(4); dibujarFotoHoy(); })(alMostrar.comentario);
alMostrar.guardado = (anterior => () => {
  if (anterior) anterior();
  const c = estado.ultimaCorrida;
  $('#guardado-foto').innerHTML = c ? RespiraArchivo.tarjeta({ foto: c.foto, trazo: c.trazo }) : '';
  // Frame 14: "¡Bien Martina! Recorrido guardado." (sin nombre, solo "¡Recorrido guardado!")
  const nombre = (estado.perfil.nombre || '').trim();
  $('#guardado-titulo').innerHTML = nombre ? `¡Bien ${escapar(nombre)}!<br>Recorrido guardado.` : '¡Recorrido guardado!';
  $('#ver-archivo').textContent = c && c.foto ? 'Tu foto ya está en tu archivo · Ver' : 'Ver tu recorrido en tu archivo';
})(alMostrar.guardado);
// v18: 5 fotos (antes 9), porque la tarjeta ocupa media columna
alMostrar.inicio = (anterior => () => { if (anterior) anterior(); $('#abanico-inicio').innerHTML = RespiraArchivo.abanico(5, { vacio: true }); })(alMostrar.inicio);

/* ---------- 16a. v18 · ¡TERMINASTE EL CHALLENGE! ----------
   Aparece al guardar la corrida de la última letra de la palabra (en lugar de "Recorrido guardado") o la de un dibujo.
   Muestra la palabra, el mapa de la Ciudad con cada letra donde se corrió, los km, las letras y los días. */
let mapaCompleto = null;
async function mostrarChallengeCompleto(tipo, rutaDibujoCorrida = null) {
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const nombre = (estado.perfil.nombre || '').trim();
  let rutas = [], datos = [];
  if (tipo === 'palabra') {
    const palabra = challenge.palabra;
    $('#completo-titulo').textContent = nombre ? `¡Terminaste el challenge, ${nombre}!` : '¡Terminaste el challenge!';
    $('#completo-texto').innerHTML = `Escribiste <b>${escapar(palabra)}</b> corriendo por la Ciudad.`;
    $('#completo-palabra').innerHTML = [...palabra].map((L, i) => `<span style="--i:${i}">${escapar(L)}</span>`).join('');
    $('#completo-palabra').hidden = false;
    $('#completo-otra').innerHTML = `Escribir otra palabra ${icono('derecha')}`;
    for (let i = 0; i < palabra.length; i++) { try { rutas[i] = await letraCalculada(i); } catch (e) { rutas[i] = null; } }
    const km = rutas.reduce((s, r) => s + (r ? r.km : 0), 0);
    const dias = challenge.inicio ? Math.max(1, Math.round((new Date(challenge.terminada || Date.now()) - new Date(challenge.inicio)) / 864e5) + 1) : 1;
    datos = [[conComa(km), 'km en total'], [palabra.length, palabra.length === 1 ? 'letra' : 'letras'], [dias, dias === 1 ? 'día' : 'días']];
  } else {
    const r = rutaDibujoCorrida;
    $('#completo-titulo').textContent = nombre ? `¡Dibujaste tu figura, ${nombre}!` : '¡Dibujaste tu figura corriendo!';
    $('#completo-texto').textContent = 'Tu dibujo ya está hecho con calles reales de la Ciudad.';
    $('#completo-palabra').hidden = true;
    $('#completo-otra').innerHTML = `Dibujar otra figura ${icono('derecha')}`;
    rutas = r ? [r] : [];
    datos = r ? [[conComa(r.km), 'km'], [`${r.parecido} %`, 'de parecido'], [`${r.indice} %`, 'respirable']] : [];
  }
  $('#completo-datos').innerHTML = datos.map(([v, t]) => `<div class="dato"><b>${v}</b><span>${t}</span></div>`).join('');
  $('#completo-otra').dataset.modo = tipo;
  // El mapa: cada letra (o el dibujo) en su lugar de la Ciudad
  if (!mapaCompleto) {
    // nace con una vista de la Ciudad (como RespiraMapa.crear): sin vista, la capa de calles no carga
    mapaCompleto = L.map($('#mapa-completo'), { zoomControl: false, attributionControl: true, dragging: true, scrollWheelZoom: false, zoomSnap: 0.25 }).setView([-34.61, -58.44], 12);
    RespiraMapa.capaBase(mapaCompleto); mapaCompleto.attributionControl.setPrefix(false);
    mapaCompleto.capas = L.layerGroup().addTo(mapaCompleto);
  }
  mapaCompleto.capas.clearLayers();
  const hay = rutas.filter(Boolean);
  rutas.forEach((r, i) => {
    if (!r) return;
    L.polyline(r.coords, { color: css('--acento'), weight: 8, opacity: 0.9, interactive: false }).addTo(mapaCompleto.capas);
    L.polyline(r.coords, { color: css('--acento-tinta'), weight: 3, interactive: false }).addTo(mapaCompleto.capas);
    if (tipo === 'palabra') L.marker([r.lugar.lat, r.lugar.lon], { keyboard: false, interactive: false,
      icon: L.divIcon({ className: '', iconSize: [0, 0], html: `<div class="letra-pin letra-pin--hecha">${escapar(challenge.palabra[i])}</div>` }) }).addTo(mapaCompleto.capas);
  });
  mapaCompleto.invalidateSize();
  if (hay.length) mapaCompleto.fitBounds(L.latLngBounds(hay.flatMap(r => r.coords)), { padding: [24, 24], animate: false });
}
$('#completo-inicio').addEventListener('click', irAlInicio);
$('#completo-otra').addEventListener('click', e => {
  const modo = e.currentTarget.dataset.modo;
  irAlInicio(); irA('challenge');
  if (modo === 'dibujo') { mostrarModo('dibujo'); return; }
  mostrarModo('palabra');
  requestAnimationFrame(() => { const p = $('#palabra'); p.focus(); p.select(); });
});

/* ---------- 16b. MENÚ (v15) ----------
   Se abre desde el botón ☰ del encabezado. Punto medio entre una lista simple y la rueda de la referencia:
   la app queda desenfocada detrás, las opciones se acomodan sobre una curva (como la curva de una pista)
   y la píldora oscura marca la pantalla en la que estás. Abajo, tu semana en números. */
const menu = $('#menu');
const RADIO_CURVA = 520;   // px: cuanto más grande, más suave la curva

function abrirMenu() {
  if (!menu.hidden) return;
  cerrarFlotantes();
  const p = estado.perfil;
  $('#menu-nombre').textContent = p.nombre ? `${p.nombre} ${p.apellido}`.trim() : 'Tu perfil';
  $('#menu-perfil-dato').textContent = p.objetivo ? mayuscula(NOMBRE_OBJETIVO[p.objetivo]) : 'Objetivo, nivel y alergias';
  // v16: el nivel va como una regla (escala 1 a 10 con la curva lima en el valor), no como "8/10"
  $('#menu-nivel').innerHTML = p.nivelPuntaje ? reglaNivel(p.nivelPuntaje) : '';
  $('#menu-nivel').hidden = !p.nivelPuntaje;
  dibujarAvatares();
  const faltan = [...challenge.palabra].length - challenge.hechas.length;
  $('#menu-dato-challenge').textContent = !challenge.palabra ? 'Elegí tu palabra'   // v19: sin palabra de ejemplo
    : faltan ? `${challenge.palabra} · ${faltan === 1 ? 'falta 1 letra' : `faltan ${faltan} letras`}` : `${challenge.palabra} · ¡completa!`;
  dibujarSemana();
  $$('.menu__item').forEach(b => b.toggleAttribute('aria-current', b.dataset.menuIr === estado.pantalla));
  menu.hidden = false;
  $('#app').classList.add('con-menu');
  $$('[data-abrir-menu]').forEach(b => b.setAttribute('aria-expanded', 'true'));
  requestAnimationFrame(() => { acomodarCurva(); menu.classList.add('abierto'); (menu.querySelector('[aria-current]') || $('.menu__perfil')).focus({ preventScroll: true }); });
}

function cerrarMenu() {
  if (menu.hidden || !menu.classList.contains('abierto')) return false;
  menu.classList.remove('abierto');
  $('#app').classList.remove('con-menu');
  $$('[data-abrir-menu]').forEach(b => b.setAttribute('aria-expanded', 'false'));
  setTimeout(() => { if (!menu.classList.contains('abierto')) menu.hidden = true; }, 320);
  return true;
}
globalThis.cerrarMenu = cerrarMenu;

// Cada opción se corre a la derecha según lo lejos que está del centro de la curva (x = R − √(R² − dy²)).
function acomodarCurva() {
  const pista = $('#menu-pista'), alto = pista.clientHeight, ancho = pista.clientWidth, centro = alto / 2;
  const dx = dy => RADIO_CURVA - Math.sqrt(RADIO_CURVA ** 2 - Math.min(dy * dy, RADIO_CURVA ** 2));
  $$('#menu-pista .menu__item, #menu-pista .menu__rotulo').forEach((el, i) => {
    el.style.setProperty('--x', dx(el.offsetTop + el.offsetHeight / 2 - centro).toFixed(1) + 'px');
    el.style.setProperty('--i', i);
  });
  // La línea: el mismo arco, 22 px a la derecha de los íconos
  const x0 = ancho - 22, puntos = [];
  for (let y = -24; y <= alto + 24; y += 8) puntos.push(`${(x0 + dx(y - centro)).toFixed(1)},${y}`);
  $('#menu-curva').setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
  $('#menu-curva path').setAttribute('d', 'M' + puntos.join('L'));
  marcar(menu.querySelector('.menu__item[aria-current]'));
}

// La píldora oscura se apoya en la curva, a la altura de la opción marcada (y sigue al dedo o al mouse)
function marcar(item) {
  const marca = $('#menu-marca');
  marca.classList.toggle('visible', !!item);
  if (!item) return;
  const y = item.offsetTop + item.offsetHeight / 2;
  marca.style.transform = `translate(${item.style.getPropertyValue('--x')}, ${y}px)`;
}
$('#menu-pista').addEventListener('pointerover', e => { const b = e.target.closest('.menu__item'); if (b) marcar(b); });
$('#menu-pista').addEventListener('focusin', e => { const b = e.target.closest('.menu__item'); if (b) marcar(b); });
$('#menu-pista').addEventListener('pointerleave', () => marcar(menu.querySelector('.menu__item[aria-current]')));

// Tu semana: km, salidas y respirabilidad promedio de lo que corriste desde el lunes (solo corridas propias)
function dibujarSemana() {
  const lunes = new Date(); lunes.setHours(0, 0, 0, 0); lunes.setDate(lunes.getDate() - (lunes.getDay() + 6) % 7);
  const semana = leerCorridas().filter(c => new Date(c.fecha) >= lunes);
  const km = semana.reduce((s, c) => s + (+c.km || 0), 0);
  const indice = semana.length ? Math.round(semana.reduce((s, c) => s + (+c.indice || 0), 0) / semana.length) : null;
  $('#menu-semana').innerHTML = semana.length
    ? `<p class="menu__rotulo">Tu semana</p>
       <div class="menu__numeros">
         <span><b>${conComa(km)}</b> km</span>
         <span><b>${semana.length}</b> ${semana.length === 1 ? 'salida' : 'salidas'}</span>
         <span><b>${indice}</b> respirabilidad</span>
       </div>`
    : `<p class="menu__rotulo">Tu semana</p><p class="menu__vacio">Todavía no saliste esta semana. ¿Hoy?</p>`;
}

document.addEventListener('click', e => {
  if (e.target.closest('[data-abrir-menu]')) return abrirMenu();
  if (e.target.closest('[data-cerrar-menu]')) return cerrarMenu();
  const ir = e.target.closest('[data-menu-ir]');
  if (!ir) return;
  marcar(ir.classList.contains('menu__item') ? ir : null);
  cerrarMenu();
  const id = ir.dataset.menuIr;
  setTimeout(() => (id === 'inicio' ? irAlInicio() : irA(id)), 180);   // primero se ve cerrar el menú, después cambia la pantalla
});

// Deslizar hacia la derecha también cierra
let toqueMenu = null;
menu.addEventListener('pointerdown', e => { toqueMenu = { x: e.clientX, y: e.clientY }; });
menu.addEventListener('pointerup', e => {
  if (toqueMenu && e.clientX - toqueMenu.x > 60 && Math.abs(e.clientY - toqueMenu.y) < 50) cerrarMenu();
  toqueMenu = null;
});
window.addEventListener('resize', () => { if (!menu.hidden) acomodarCurva(); });

/* ---------- 16. AL ABRIR LA APP ---------- */
marcarRespuestasNivel(); dibujarNivel();
marcarChips('alergias', estado.perfil.alergias);
if (estado.perfil.objetivo) $('#objetivo').value = estado.perfil.objetivo;
$('#nombre').value = estado.perfil.nombre; $('#apellido').value = estado.perfil.apellido;
dibujarFoto(); dibujarAvatares(); dibujarSaludo(); dibujarCondiciones();
RespiraRed.cargar().catch(() => {});   // la red se empieza a bajar mientras el runner completa los datos

let splashTerminado = false;
function salirDelSplash() {
  if (splashTerminado) return;
  splashTerminado = true;
  if (estado.perfil.nombre) { irA('inicio', { reemplazar: true }); estado.historial = []; }
  else irA('bienvenida', { reemplazar: true });
}
setTimeout(salirDelSplash, 2200);
