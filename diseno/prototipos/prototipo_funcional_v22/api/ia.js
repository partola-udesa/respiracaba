/* RESPIRA — Función de Vercel que habla con el LLM (Groq).
 *
 * La clave de Groq nunca llega al navegador: la página llama a /api/ia y esta función le agrega la clave
 * y el prompt del sistema. Los prompts están acá y versionados en prompts/prompts_v4.md.
 * [API IA] Este es el único lugar que conoce la clave. Para sumar una función de IA nueva (ver "Dónde entra la IA" en el readme),
 * se agrega una "tarea" acá y una función en app/ia.js.
 *
 * Variables de entorno (Vercel → Settings → Environment Variables, o .env.local para `vercel dev`):
 *   GROQ_API_KEY        obligatoria (https://console.groq.com/keys)
 *   GROQ_MODEL          opcional, modelo para el chat (por defecto MODELO_CHAT)
 *   GROQ_MODEL_RAPIDO   opcional, modelo para interpretar la búsqueda (por defecto MODELO_RAPIDO)
 *   GROQ_MODEL_VOZ      opcional, modelo de Whisper para el dictado (por defecto MODELO_VOZ)
 *
 * POST /api/ia  (JSON)
 *   { "tarea": "chat", "mensajes": [{ "role": "user", "content": "..." }, ...], "contexto": { ... } }
 *     → { "texto": "..." }
 *   { "tarea": "busqueda", "texto": "Quiero correr 8 km desde Plaza Italia mañana a las 7" }
 *     → { "datos": { "partida", "llegada", "km", "horario", "prioridades" } }
 *   { "tarea": "recorridos", "contexto": { "preferencias", "horario", "clima", "aprendizaje", "recorridos": [ … ] } }
 *     → { "datos": { "recomendado": 1, "recorridos": [{ "numero", "explicacion" }]   (v16: sin título) } }
 *   { "tarea": "transcribir", "audio": "<base64>", "tipo": "audio/webm" }   (v18: Whisper en Groq)
 *     → { "texto": "…" }
 *   { "tarea": "nivel", "respuestas": { "¿Cuántas veces corrés por semana?": "2 o 3 veces", … } }
 *     → { "datos": { "puntaje": 6, "explicacion": "…" } }
 */
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODELO_CHAT = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
const MODELO_RAPIDO = process.env.GROQ_MODEL_RAPIDO || 'openai/gpt-oss-20b';
// Los modelos gpt-oss razonan antes de responder y ese razonamiento cuenta dentro de max_tokens:
// por eso los límites son más altos que con Llama, y se pide razonamiento bajo. No más: Groq reserva max_tokens dentro del límite
// de tokens por minuto, y con límites más altos dos consultas seguidas (recorridos + chat) ya daban 429.
// Los Llama 3.x que se usaban antes los dio de baja Groq el 16/8/2026.
const RAZONA = m => m.startsWith('openai/gpt-oss');

// Límites para que la función no se use como proxy gratis de Groq ni se manden contextos gigantes.
const MAX_MENSAJES = 10;
const MAX_CARACTERES_MENSAJE = 2000;
const MAX_CARACTERES_CONTEXTO = 20000;
const PRIORIDADES = ['aire', 'verde', 'arbolado', 'ruido', 'transito', 'sombra'];

const REGLAS_CHAT = `Sos el asistente de RESPIRA, una app para runners de la Ciudad de Buenos Aires que propone recorridos según un índice de respirabilidad calculado calle por calle (arbolado, espacios verdes, NO2 satelital, ruido y presión vial) y el pronóstico del clima.
Escribí en español rioplatense, tuteando, en frases cortas y claras para alguien sin conocimientos técnicos. No uses markdown, ni listas, ni títulos. Respondé en 120 palabras como máximo.
El CONTEXTO trae el recorrido que el runner está mirando ("recorrido_elegido"), los otros dos para comparar, el horario, el clima de la hora de salida (Open-Meteo), sus preferencias y, si hay, lo que respondió después de corridas anteriores ("aprendizaje"). Los puntajes de 0 a 100 siempre son "qué tan bien está": "silencio" alto es poco ruido, "poco_transito" alto es poco tránsito, "aire_limpio" alto es mejor aire. Los datos duros van al revés: más dB es más ruido y más NO2 es peor aire. Preferí citar el dato duro y describí los puntajes comparando entre recorridos, sin adjetivos absolutos. Un puntaje nunca lleva unidad: "silencio 43" es un puntaje, no 43 dB; los dB salen solo de "ruido_dia_db". No escribas los nombres internos de los datos (como "poco_transito" o "aire_limpio"): usá palabras comunes ("menos tránsito", "aire más limpio"). Si te preguntan algo que no tiene que ver con correr en la Ciudad o con estos recorridos, decí amablemente que solo podés ayudar con eso.
Usá solo los datos del CONTEXTO. Si mencionás un número, tiene que ser uno de esos datos, y decí de qué fuente viene (por ejemplo "según el Mapa de Ruido 2018"). Si la pregunta no se puede responder con esos datos, decilo.
Lo que escribís es una inferencia, no un dato duro: no lo presentes como medición. No des consejos médicos ni afirmes que la contaminación causa un efecto en la salud: hablá de coincidencias. La recomendación es una alternativa más; quien decide es el runner.`;

const REGLAS_BUSQUEDA = (hoy) => `Convertí el pedido de un runner de la Ciudad de Buenos Aires en filtros para buscar un recorrido. Respondé solo con un objeto JSON con estas claves:
{"partida": texto o null, "llegada": texto o null, "km": número o null, "horario": "AAAA-MM-DDTHH:MM" o null, "prioridades": lista con algunos de ${JSON.stringify(PRIORIDADES)}}
Reglas: "partida" y "llegada" son lugares tal como los dice el pedido (dirección, plaza, parque, esquina). Si dice que vuelve al mismo lugar o que es un circuito, "llegada" es igual a "partida". Si no dice algo, poné null; no inventes. "horario" es hora de Buenos Aires; hoy es ${hoy}. "prioridades" solo incluye lo que el pedido menciona (por ejemplo "poco ruido" → "ruido", "sin colectivos ni autos" → "transito", "con árboles" → "arbolado").`;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return responder(res, 405, { error: 'Usá POST' });
  }
  if (!process.env.GROQ_API_KEY) return responder(res, 500, { error: 'Falta configurar GROQ_API_KEY' });

  let cuerpo = req.body;
  if (typeof cuerpo === 'string') {
    try { cuerpo = JSON.parse(cuerpo); } catch { return responder(res, 400, { error: 'El cuerpo no es JSON' }); }
  }
  if (!cuerpo || typeof cuerpo !== 'object') return responder(res, 400, { error: 'Falta el cuerpo' });

  try {
    if (cuerpo.tarea === 'chat') return await chat(res, cuerpo);
    if (cuerpo.tarea === 'busqueda') return await busqueda(res, cuerpo);
    if (cuerpo.tarea === 'recorridos') return await recorridos(res, cuerpo);
    if (cuerpo.tarea === 'nivel') return await nivel(res, cuerpo);
    if (cuerpo.tarea === 'transcribir') return await transcribir(res, cuerpo);
    return responder(res, 400, { error: 'tarea tiene que ser "chat", "busqueda", "recorridos", "nivel" o "transcribir"' });
  } catch (e) {
    return responder(res, e.estado || 502, { error: e.message || 'No se pudo obtener la respuesta' });
  }
};

async function chat(res, { mensajes, contexto }) {
  if (!Array.isArray(mensajes) || !mensajes.length) return responder(res, 400, { error: 'Faltan mensajes' });
  // Solo turnos de usuario y asistente, alternados y terminando en el usuario.
  const turnos = [];
  for (const m of mensajes.slice(-MAX_MENSAJES)) {
    if (!m || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string') continue;
    const content = m.content.slice(0, MAX_CARACTERES_MENSAJE);
    const previo = turnos[turnos.length - 1];
    if (previo && previo.role === m.role) previo.content += '\n\n' + content;
    else turnos.push({ role: m.role, content });
  }
  while (turnos.length && turnos[0].role !== 'user') turnos.shift();
  if (!turnos.length || turnos[turnos.length - 1].role !== 'user') {
    return responder(res, 400, { error: 'El último mensaje tiene que ser del usuario' });
  }
  const textoContexto = contexto ? JSON.stringify(contexto) : '{}';
  if (textoContexto.length > MAX_CARACTERES_CONTEXTO) return responder(res, 413, { error: 'El contexto es demasiado grande' });

  const texto = await groq({
    model: MODELO_CHAT,
    messages: [{ role: 'system', content: `${REGLAS_CHAT}\n\nCONTEXTO: ${textoContexto}` }, ...turnos],
    temperature: 0.4,
    max_tokens: 1200
  });
  return responder(res, 200, { texto: texto.trim() });
}

const REGLAS_RECORRIDOS = `Sos el asistente de RESPIRA, una app para runners de la Ciudad de Buenos Aires. La app ya calculó tres recorridos sobre la red de calles; cada tramo tiene un puntaje de 0 a 100 por condición (más alto = mejor para correr) que sale de datasets de la Ciudad: vegetación (arbolado lineal y espacios verdes), aire (NO2 satelital Sentinel-5P), ruido (Mapa de ruido 2018), tránsito (vías principales y colectivos), sombra (altura del arbolado), terreno e iluminación (OpenStreetMap).
Ojo con la dirección de los números: los puntajes por condición siempre son "qué tan bien está", nunca "cuánto hay" (por eso vienen como "silencio", "poco_transito" y "aire_limpio"). Un puntaje de silencio de 78 quiere decir que el recorrido es SILENCIOSO, no ruidoso; un puntaje de tránsito alto quiere decir POCO tránsito; un puntaje de aire alto quiere decir aire más limpio. Nunca escribas "ruido alto (78)" ni "mucho tránsito (70)" a partir de un puntaje: decí "más silencioso", "menos tránsito". En cambio, los datos duros sí miden cantidad: más decibeles (dB) es más ruido y más NO2 es peor aire. Si citás un número, preferí el dato duro (por ejemplo "62 dB según el Mapa de Ruido 2018") antes que el puntaje. Un puntaje nunca lleva unidad: "silencio 43" es un puntaje, no 43 dB; los dB salen solo de "ruido_dia_db". No escribas los nombres internos de los datos (como "poco_transito" o "aire_limpio"): usá palabras comunes ("menos tránsito", "aire más limpio").
Si el runner tiene alergia a plátano, fresno o ligustro, cada recorrido trae "polen": un riesgo de 0 a 100 armado con los árboles de esa especie del arbolado público lineal que hay al lado de la ruta, los que quedan del lado de donde viene el viento según el pronóstico de Open-Meteo y la época del año. No es una medición de polen: decilo así si lo mencionás, y no des consejos médicos.
Te paso esos números en el CONTEXTO. Tu tarea es interpretarlos para el runner, teniendo en cuenta sus preferencias, el horario y el clima si está.
Si el CONTEXTO trae "aprendizaje", es lo que el runner respondió después de corridas anteriores: para cada preferencia, cuántas veces dijo que se cumplió, que se cumplió a medias o que no se cumplió. En ese caso la app ya ordenó los recorridos para cuidar lo que falló: el recorrido 1 es el que mejor lo cuida, así que "recomendado" es 1. En cada explicación, para la preferencia que falló, decí cómo le va a ese recorrido comparado con los otros, con el dato duro (por ejemplo "como la última vez te pareció ruidoso, este es el más silencioso de los tres: 57 dB según el Mapa de Ruido 2018"). No uses frases que generen duda como "no garantiza" o "puede ser un punto débil". Nunca califiques un puntaje con adjetivos absolutos ("buen nivel", "alto", "bajo"): describilo solo en comparación con los otros recorridos ("el más silencioso de los tres", "menos verde que el 1").
Si el CONTEXTO trae "objetivo" y "recomendado_por_la_app", el runner cargó ese objetivo en su perfil y la app ya eligió con una regla fija qué recorrido recomendar ("motivo_de_la_app" dice la regla): "recomendado" es ese número, no lo cambies. En la explicación de ese recorrido decí en una frase por qué le sirve para su objetivo, con un dato duro que lo muestre (por ejemplo "para bajar el estrés es el más silencioso de los tres: 57 dB"). No inventes beneficios de salud ni de rendimiento que los datos no muestran.
Si el CONTEXTO trae "regla_de_nivel", la app ya filtró el terreno según el nivel del runner ("regla" dice cómo): los tramos con puntaje de terreno por debajo de "terreno_minimo" casi no se usan, y si el nivel es principiante el recomendado es el de terreno más parejo. En la explicación del recomendado decí en una frase cómo cumple esa regla, comparando "terreno_parejo" con los otros recorridos (sale de la superficie de las calles en OpenStreetMap: asfalto parejo, adoquín, tierra). "cerca_de_circuitos_runner" sale de una lista de circuitos conocidos que armó el equipo, no de una medición: si lo mencionás, decí "cerca de circuitos donde suelen correr runners". "metros_de_subida" son los metros del recorrido con pendiente de 4 % o más según las curvas de nivel de la Ciudad (por ejemplo, las barrancas de Belgrano o Lezama), más las rampas, pasarelas y puentes que marca OpenStreetMap; para un principiante la app los evita. Si lo mencionás, compará entre recorridos ("el único sin subidas", "el de menos subida"). Las pendientes menores a 4 % no se cuentan: no digas que un recorrido es totalmente plano. No digas que un recorrido es seguro ni que evita lesiones.
Respondé SOLO con un objeto JSON: {"recomendado": número del recorrido que más se ajusta a las preferencias, "recorridos": [{"numero": 1, "explicacion": "una o dos frases, 35 palabras como máximo"}]} con un elemento por cada recorrido del contexto.
Reglas: español rioplatense, tuteando, frases simples, sin tecnicismos. Usá solo los números del contexto y no inventes otros; si citás uno, decí de dónde sale (por ejemplo "según el Mapa de Ruido 2018"). Compará los recorridos entre sí. No des consejos médicos ni digas que algo causa un efecto en la salud. No le pongas nombre a ningún recorrido ("el más verde", "el tranquilo"): la app los muestra solo con su número. Si uno se diferencia de los otros, decilo con el dato y la diferencia ("12 puntos más de verde que el 2"); si la diferencia es chica, decí que son parecidos en eso.`;

async function recorridos(res, { contexto }) {
  if (!contexto || !Array.isArray(contexto.recorridos) || !contexto.recorridos.length) return responder(res, 400, { error: 'Faltan los recorridos' });
  const texto = JSON.stringify(contexto);
  if (texto.length > MAX_CARACTERES_CONTEXTO) return responder(res, 413, { error: 'El contexto es demasiado grande' });
  const crudo = await groq({
    model: MODELO_CHAT,
    messages: [{ role: 'system', content: REGLAS_RECORRIDOS }, { role: 'user', content: 'CONTEXTO: ' + texto }],
    temperature: 0.3,
    max_tokens: 1800,
    response_format: { type: 'json_object' }
  });
  let j;
  try { j = JSON.parse(crudo); } catch { return responder(res, 502, { error: 'La IA no devolvió JSON válido' }); }
  // Lo que devuelve el LLM se revisa antes de mandarlo a la página.
  const numeros = contexto.recorridos.map(r => r.numero);
  const lista = Array.isArray(j.recorridos) ? j.recorridos : [];
  const datos = {
    recomendado: numeros.includes(Number(j.recomendado)) ? Number(j.recomendado) : null,
    recorridos: numeros.map(n => {
      const r = lista.find(x => Number(x && x.numero) === n) || {};
      const t = v => (typeof v === 'string' ? v.trim() : '');
      return { numero: n, titulo: t(r.titulo).slice(0, 40) || null, explicacion: t(r.explicacion).slice(0, 320) || null };
    })
  };
  return responder(res, 200, { datos });
}

const REGLAS_NIVEL = `Sos el asistente de RESPIRA, una app para runners de la Ciudad de Buenos Aires. Con las respuestas de un runner sobre cómo se mueve hoy, estimá su nivel como corredor en una escala de 1 a 10.
De 1 a 3 es principiante, de 4 a 7 es intermedio y de 8 a 10 es avanzado. La app usa el nivel para elegir el terreno del recorrido: a un principiante no le propone tierra, pasto ni adoquines. Por eso, ante la duda, quedate con el valor más prudente.
Leé cada respuesta como una señal, en este orden:
1. Cuánto aguanta sin parar marca la base: menos de 15 minutos → 1 a 3; de 15 a 30 → 3 a 5; de 30 a 60 → 5 a 7; más de 1 hora → 7 a 10.
2. Cuántas veces corre por semana mueve la base: si todavía no corre, el nivel es 3 como máximo; 1 vez resta 1; 2 o 3 veces la deja igual; 4 o más suma 1.
3. Hace cuánto corre: si recién empieza, resta 1; más de 3 años suma 1.
4. Otra actividad física regular suma hasta 1 (da una base física), pero no alcanza para pasar a avanzado.
5. Si corre por tierra, pasto o con subidas, suma hasta 1 (ya conoce el terreno irregular); correr por la vereda no resta.
Avanzado (8 a 10) solo si corre 2 o más veces por semana, aguanta más de 30 minutos y corre hace al menos 1 año. Si las respuestas se contradicen, elegí el número más bajo de los posibles.
Una respuesta "No sé / prefiero no responder" no es una señal: no suma ni resta, y el nivel se estima con las demás. Si no sabe cuántas veces corre ni cuánto aguanta, el nivel es 3 como máximo; si no sabe una de esas dos, 7 como máximo. En la explicación, si hubo alguna, decí con qué respuestas lo estimaste.
Respondé SOLO con un objeto JSON: {"puntaje": número entero de 1 a 10, "explicacion": "una frase de 15 palabras como máximo, dirigida al runner, que diga en qué respuestas te basaste"}.
Reglas: español rioplatense, tuteando, sin tecnicismos. No escribas el número ni la categoría en la explicación: la app ya los muestra. Es una estimación para sugerir distancias, ritmo y terreno, no una evaluación médica ni física: no des consejos de salud.`;

async function nivel(res, { respuestas }) {
  if (!respuestas || typeof respuestas !== 'object') return responder(res, 400, { error: 'Faltan las respuestas' });
  // Solo pares pregunta → respuesta cortos: lo que manda la página tampoco se usa sin revisar.
  const pares = Object.entries(respuestas).slice(0, 8)
    .filter(([p, r]) => typeof r === 'string' && r.trim())
    .map(([p, r]) => [String(p).slice(0, 120), r.trim().slice(0, 80)]);
  if (!pares.length) return responder(res, 400, { error: 'Faltan las respuestas' });
  const crudo = await groq({
    model: MODELO_RAPIDO,
    messages: [{ role: 'system', content: REGLAS_NIVEL }, { role: 'user', content: 'RESPUESTAS: ' + JSON.stringify(Object.fromEntries(pares)) }],
    temperature: 0,
    max_tokens: 700,
    response_format: { type: 'json_object' }
  });
  let j;
  try { j = JSON.parse(crudo); } catch { return responder(res, 502, { error: 'La IA no devolvió JSON válido' }); }
  const puntaje = Math.round(Number(j.puntaje));
  if (!Number.isFinite(puntaje) || puntaje < 1 || puntaje > 10) return responder(res, 502, { error: 'La IA no devolvió un nivel válido' });
  const explicacion = typeof j.explicacion === 'string' ? j.explicacion.trim().slice(0, 220) : '';
  return responder(res, 200, { datos: { puntaje, explicacion: explicacion || null } });
}

/* v18 · Dictado con Whisper (Groq) para los celulares cuyo navegador no tiene dictado (Chrome en iPhone, navegadores
   dentro de otras apps…). La página graba el audio (MediaRecorder) y lo manda en base64; acá se pasa a Groq y vuelve
   el texto. El audio no se guarda. Límite: 3 MB de audio (~3 minutos), por debajo del límite de 4,5 MB de Vercel. */
// v20: whisper-large-v3 (no el turbo): da la probabilidad de que un fragmento NO tenga voz (no_speech_prob) y así se
// pueden descartar las frases que Whisper inventa en el silencio o el ruido ("Gracias.", "Gracias por ver el video").
// El turbo siempre devolvía 0 y no había cómo distinguirlas.
const MODELO_VOZ = process.env.GROQ_MODEL_VOZ || 'whisper-large-v3';
const SIN_VOZ = 0.5;   // un fragmento con no_speech_prob mayor se descarta
// Frases típicas que Whisper inventa cuando no hay voz (aprendidas de subtítulos de videos)
const ALUCINACIONES = /^(¡?gracias( por (ver|mirar|su atención)( el video| este video)?)?|¡?suscr[ií]bete.*|subt[ií]tulos.*|amara\.org.*|chao|adi[oó]s|\.+)[.!¡ ]*$/i;
const MAX_AUDIO = 3 * 1024 * 1024;
const TIPOS_AUDIO = { 'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-m4a': 'm4a', 'audio/aac': 'm4a' };
async function transcribir(res, { audio, tipo }) {
  if (typeof audio !== 'string' || !audio) return responder(res, 400, { error: 'Falta el audio' });
  const base = String(tipo || '').split(';')[0].trim();
  const ext = TIPOS_AUDIO[base];
  if (!ext) return responder(res, 400, { error: 'Formato de audio no soportado' });
  const datos = Buffer.from(audio, 'base64');
  if (!datos.length) return responder(res, 400, { error: 'El audio está vacío' });
  if (datos.length > MAX_AUDIO) return responder(res, 413, { error: 'El audio es muy largo: probá con menos de 3 minutos' });
  const form = new FormData();
  form.append('file', new Blob([datos], { type: base }), 'dictado.' + ext);
  form.append('model', MODELO_VOZ);
  form.append('language', 'es');
  form.append('temperature', '0');
  form.append('response_format', 'verbose_json');   // trae los fragmentos con su no_speech_prob
  const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, body: form
  });
  if (!r.ok) return responder(res, r.status === 429 ? 429 : 502, { error: r.status === 429 ? 'Hubo demasiadas consultas seguidas. Probá de nuevo en un rato.' : 'No se pudo pasar el audio a texto' });
  const j = await r.json().catch(() => ({}));
  const segmentos = Array.isArray(j.segments) ? j.segments : null;
  let texto = segmentos
    ? segmentos.filter(s => (s.no_speech_prob ?? 0) < SIN_VOZ).map(s => s.text || '').join(' ')
    : (typeof j.text === 'string' ? j.text : '');
  texto = texto.replace(/\s+/g, ' ').trim();
  // Si lo único que quedó es una frase típica inventada y el audio tenía partes dudosas, no se toma
  if (ALUCINACIONES.test(texto) && (!segmentos || segmentos.some(s => (s.no_speech_prob ?? 0) > 0.2))) texto = '';
  return responder(res, 200, { texto: texto.slice(0, 2000) });
}

async function busqueda(res, { texto }) {
  if (typeof texto !== 'string' || !texto.trim()) return responder(res, 400, { error: 'Falta el texto' });
  const crudo = await groq({
    model: MODELO_RAPIDO,
    messages: [
      { role: 'system', content: REGLAS_BUSQUEDA(hoyEnBA()) },
      { role: 'user', content: texto.slice(0, 1500) }
    ],
    temperature: 0,
    max_tokens: 1000,
    response_format: { type: 'json_object' }
  });
  let f;
  try { f = JSON.parse(crudo); } catch { return responder(res, 502, { error: 'La IA no devolvió JSON válido' }); }
  return responder(res, 200, { datos: limpiarFiltros(f) });
}

/** Deja solo valores con el tipo esperado: lo que devuelve el LLM no se usa sin revisar. */
function limpiarFiltros(f) {
  const texto = v => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 200) : null);
  const km = Number(f.km);
  return {
    partida: texto(f.partida),
    llegada: texto(f.llegada),
    km: Number.isFinite(km) && km > 0 && km <= 60 ? Math.round(km * 10) / 10 : null,
    horario: typeof f.horario === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(f.horario) ? f.horario : null,
    prioridades: Array.isArray(f.prioridades) ? [...new Set(f.prioridades.filter(p => PRIORIDADES.includes(p)))] : []
  };
}

async function groq(cuerpo, reintento = true) {
  const r = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify(RAZONA(cuerpo.model) ? { reasoning_effort: 'low', ...cuerpo } : cuerpo)
  });
  // Límite por minuto de Groq (plan gratis: ~8.000 tokens/min por modelo). Si pide esperar poco, se espera y se reintenta una vez.
  const espera = Number(r.headers.get('retry-after'));
  if (r.status === 429 && reintento && espera > 0 && espera <= 8) {
    await new Promise(ok => setTimeout(ok, espera * 1000));
    return groq(cuerpo, false);
  }
  if (!r.ok) {
    const e = new Error(r.status === 429 ? 'Hubo demasiadas consultas seguidas. Probá de nuevo en un rato.'
                                         : 'Groq respondió ' + r.status);
    e.estado = r.status === 429 ? 429 : 502;
    throw e;
  }
  const j = await r.json();
  return j.choices?.[0]?.message?.content || '';
}

function hoyEnBA() {
  const ba = new Date(Date.now() - 3 * 3600 * 1000);  // UTC−3
  const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  return `${dias[ba.getUTCDay()]} ${ba.toISOString().slice(0, 16)}`;
}

function responder(res, estado, datos) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(estado).json(datos);
}
