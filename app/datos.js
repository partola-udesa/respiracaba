/* =====================================================================
   RESPIRA — Condiciones, alergias y de qué dataset sale cada cosa
   Cuando una condición está elegida, el armado de recorridos usa el puntaje
   de ese factor en cada tramo de calle:
   - app/datos/red.js   (codigo/construir_red_respirabilidad.py)
   - app/datos/capas.js (codigo/construir_capas_alergias_agua.py): polen
   ===================================================================== */

const CONDICIONES = [
  // Principales (tarjetas grandes)
  { id: 'vegetacion', titulo: 'Más vegetación', principal: true, elegida: true, icono: 'hoja',
    factor: 'vegetacion', fuente: 'Arbolado lineal + espacios verdes' },
  { id: 'ruido', titulo: 'Menos ruido', principal: true, elegida: false, icono: 'silencio',
    factor: 'ruido', fuente: 'Mapa de ruido 2018' },
  { id: 'aire', titulo: 'Mejor calidad de aire', principal: true, elegida: true, icono: 'aire',
    factor: 'aire', fuente: 'NO₂ satelital' },
  { id: 'transito', titulo: 'Menos tránsito', principal: true, elegida: false, icono: 'auto',
    factor: 'transito', fuente: 'Vías + colectivos' },
  // Otras (tarjetas chicas)
  { id: 'sombra', titulo: 'Más sombra', icono: 'sol', factor: 'sombra', fuente: 'Altura del arbolado' },
  { id: 'terreno', titulo: 'Terreno regular', icono: 'terreno', factor: 'terreno', fuente: 'Superficie (OSM)' },
  { id: 'luz', titulo: 'Calles iluminadas', icono: 'luz', factor: 'luz', fuente: 'Iluminación (OSM)' }
];

// Cómo se nombra cada factor en el detalle de un recorrido (y qué dato duro se muestra al lado).
const FACTORES = {
  vegetacion: { nombre: 'Vegetación', dato: r => `${conComaNum(r.datos.arboles_100m, 0)} árboles / 100 m` },
  aire:       { nombre: 'Calidad de aire', dato: r => `NO₂ ${r.datos.no2} µmol/m²` },
  ruido:      { nombre: 'Silencio', dato: r => `${r.datos.db} dB` },
  transito:   { nombre: 'Poco tránsito', dato: () => '' },
  sombra:     { nombre: 'Sombra', dato: () => '' },
  terreno:    { nombre: 'Terreno regular', dato: () => '' },
  luz:        { nombre: 'Iluminación', dato: () => '' }
};
// v11 (devolución): texto de cada ⓘ. El dato duro queda disponible, pero no compite con la interpretación.
const AYUDA_FACTOR = {
  vegetacion: 'Árboles del arbolado público lineal y espacios verdes cerca de cada calle (BA Data).',
  aire:       'Dióxido de nitrógeno (NO₂) medido por el satélite Sentinel-5P en la zona. Menos NO₂ es mejor aire.',
  ruido:      'Nivel de ruido del Mapa de Ruido 2018 de la Ciudad, de día o de noche según tu horario. Menos dB es más silencio.',
  transito:   'Avenidas, autopistas y líneas de colectivo que pasan por la calle (OpenStreetMap + GTFS de colectivos).',
  sombra:     'Altura del arbolado: los árboles más altos dan más sombra.',
  terreno:    'Tipo de superficie de la calle según OpenStreetMap.',
  luz:        'Calles con alumbrado cargado en OpenStreetMap.'
};
// Lectura simple de un puntaje 0–100 (más alto = mejor para correr). Es una regla fija de la app, no de la IA.
const LECTURA = { vegetacion: ['Poco verde', 'Algo verde', 'Muy verde'], aire: ['Aire más cargado', 'Aire medio', 'Aire más limpio'],
  ruido: ['Ruidoso', 'Moderado', 'Tranquilo'], transito: ['Mucho tránsito', 'Tránsito medio', 'Poco tránsito'],
  sombra: ['Poca sombra', 'Algo de sombra', 'Mucha sombra'], terreno: ['Irregular', 'Mixto', 'Regular'], luz: ['Poca luz', 'Luz media', 'Bien iluminado'] };
const lectura = (f, v) => LECTURA[f][v >= 66 ? 2 : v >= 40 ? 1 : 0];
function conComaNum(n, d = 1) { return Number(n).toFixed(d).replace('.', ','); }

/* ---------- ALERGIAS ----------
   Especies del arbolado público lineal que el runner puede marcar en su perfil. */
const ALERGIAS = {
  platano:  { nombre: 'Plátano',  cientifico: 'Platanus x acerifolia' },
  fresno:   { nombre: 'Fresno',   cientifico: 'Fraxinus (pennsylvanica, americana, excelsior…)' },
  ligustro: { nombre: 'Ligustro', cientifico: 'Ligustrum lucidum' }
};

/* Época de polen en Buenos Aires: cuánto pesa cada especie según el mes (0 = nada, 1 = pico).
   DECISIÓN DE DISEÑO (no dato duro), armada con el calendario que ya usaba la app
   (fresno jul–sep, plátano ago–oct, ligustro nov–ene) y con que el plátano además suelta
   pelusas hasta fines de noviembre o principios de diciembre (ver decisiones.md).
   Si el plátano está en 1 en septiembre y en 0 en junio, un tramo lleno de plátanos
   cuenta como "malo" para un alérgico en primavera y como neutro en invierno.
                     ene   feb   mar   abr   may   jun   jul   ago   sep   oct   nov   dic */
const ESTACION_POLEN = {
  platano:  [0.15, 0.05, 0,    0,    0,    0,    0.05, 0.5,  1,    1,    0.8,  0.4],
  fresno:   [0,    0,    0,    0,    0,    0.1,  0.7,  1,    0.8,  0.2,  0,    0  ],
  ligustro: [0.6,  0.2,  0,    0,    0,    0,    0,    0,    0,    0.2,  0.8,  1  ]
};
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// Ritmo estimado según el nivel del perfil (minutos por km).
const RITMO = { principiante: 7, intermedio: 6, avanzado: 5 };

/* ---------- v16 · TU NIVEL: preguntas en lugar de elegir "principiante / intermedio / avanzado" ----------
   El runner cuenta cómo se mueve hoy; la IA lo interpreta y le asigna un nivel de 1 a 10 (tarea "nivel").
   La app traduce ese número a la categoría que usan los km sugeridos y el ritmo: 1–3 principiante,
   4–7 intermedio, 8–10 avanzado. Si la IA no responde, el nivel sale de la suma fija de puntos (nivelLocal).
   Cada opción: [valor guardado, texto corto del botón, puntos para nivelLocal, texto completo (IA y lector de pantalla)]. */
const PREGUNTAS_NIVEL = [
  { id: 'frecuencia', pregunta: '¿Cuántas veces corrés por semana?',
    opciones: [['0', 'Nunca', 0, 'Todavía no corro'], ['1', '1', 1, '1 vez por semana'], ['2-3', '2 o 3', 2, '2 o 3 veces por semana'], ['4+', '4 o más', 3, '4 o más veces por semana']] },
  { id: 'continuo', pregunta: '¿Cuánto podés correr sin parar?',
    opciones: [['<15', '–15 min', 0, 'Menos de 15 minutos'], ['15-30', '15–30', 1, 'De 15 a 30 minutos'], ['30-60', '30–60', 2, 'De 30 a 60 minutos'], ['60+', '+1 h', 3, 'Más de 1 hora']] },
  { id: 'antiguedad', pregunta: '¿Hace cuánto que corrés?',
    opciones: [['empiezo', 'Recién', 0, 'Recién empiezo'], ['<1', '–1 año', 1, 'Menos de 1 año'], ['1-3', '1–3 años', 2, 'De 1 a 3 años'], ['3+', '+3 años', 3, 'Más de 3 años']] },
  { id: 'actividad', pregunta: '¿Hacés otra actividad física?',
    opciones: [['no', 'No', 0, 'No hago otra actividad física'], ['a-veces', 'A veces', 0.5, 'A veces'], ['si', '2+ por semana', 1, 'Sí, 2 o más veces por semana']] },
  // La única pregunta sobre terreno: si ya corre por tierra o con subidas, tolera mejor un recorrido irregular
  { id: 'superficie', pregunta: '¿Por dónde corrés normalmente?',
    opciones: [['ninguna', 'Todavía no', 0, 'Todavía no corro'], ['vereda', 'Vereda', 0, 'Por la calle o la vereda'], ['parque', 'Parques', 0.5, 'En parques y plazas'], ['tierra', 'Tierra', 1, 'Por tierra, pasto o con subidas']] }
];
const categoriaNivel = n => (n <= 3 ? 'principiante' : n <= 7 ? 'intermedio' : 'avanzado');
/* Cada pregunta se puede contestar "No sé" (valor 'nose'): no suma ni resta, y el nivel se estima con las demás.
   Como el nivel decide el terreno, ante la falta de datos se elige lo más prudente (igual que en la rúbrica de la IA):
   - si no sabe ni cuántas veces corre ni cuánto aguanta (las dos que más pesan) → 3 como máximo (principiante);
   - si no sabe una de esas dos → 7 como máximo (nunca avanzado sin ese dato);
   - si todavía no corre → 3 como máximo. */
const NO_SE = ['nose', 'No sé', null, 'No sé / prefiero no responder'];
const respuestaNivel = (q, valor) => valor === 'nose' ? NO_SE : q.opciones.find(o => o[0] === valor);
const PREGUNTAS_CLAVE = ['frecuencia', 'continuo'];
// Sin IA: hasta 3 puntos por frecuencia, aguante y antigüedad, y 1 por otra actividad y por superficie, sobre el
// máximo de las preguntas que SÍ respondió → nivel de 1 a 10, con los topes de arriba.
function nivelLocal(respuestas) {
  let suma = 0, maximo = 0;
  for (const q of PREGUNTAS_NIVEL) {
    const o = respuestaNivel(q, respuestas[q.id]);
    if (!o) return null;
    if (o === NO_SE) continue;
    suma += o[2]; maximo += Math.max(...q.opciones.map(x => x[2]));
  }
  let n = maximo ? 1 + Math.round(suma * 9 / maximo) : 3;
  const sinClave = PREGUNTAS_CLAVE.filter(id => respuestas[id] === 'nose').length;
  if (respuestas.frecuencia === '0' || sinClave === 2) n = Math.min(3, n);
  else if (sinClave === 1) n = Math.min(7, n);
  return n;
}

/* ---------- v11 · DEL PERFIL A LOS FILTROS DEL RECORRIDO ----------
   El perfil decide los valores de partida; el runner decide el resto (puede desmarcar todo).
   Prioridad: lo que dice en "Contanos" o marca a mano > el perfil > lo que viene por defecto.
   Lo aprendido de corridas anteriores (respira-aprendizaje) se multiplica con estos pesos.
   Edad, altura y peso no cambiaban el recorrido (decisión del equipo, 16/11/2026): con los datasets
   que tenemos no hay una regla defendible que los traduzca en calles. Desde v16 ya no se piden. */
const KM_POR_NIVEL = { principiante: [3, 5], intermedio: [5, 8], avanzado: [8, 12] };
const PERFIL_A_FILTROS = {
  // condiciones: se marcan solas · pesos: ×1,5 a esa condición · km: multiplica la sugerencia de km
  // recomendar: cuál de las 3 opciones calculadas recomienda la app (la IA solo explica por qué)
  resistencia: { condiciones: [],                       pesos: {},             km: 1.2, recomendar: 'preferencias',
                 porque: 'te sugerimos un poco más de distancia y la opción que más cumple tus condiciones' },
  velocidad:   { condiciones: ['terreno', 'transito'],  pesos: { terreno: 1.5 }, km: 1, recomendar: 'directo',
                 porque: 'priorizamos terreno regular y poco tránsito, y la opción más directa' },
  salud:       { condiciones: ['aire', 'vegetacion'],   pesos: { aire: 1.5 },    km: 1, recomendar: 'preferencias', sombraConUV: true,
                 porque: 'priorizamos el aire más limpio y la vegetación, y sumamos sombra si el UV está alto' },
  estres:      { condiciones: ['ruido', 'vegetacion'],  pesos: { ruido: 1.5 },   km: 1, recomendar: 'tranquilo',
                 porque: 'priorizamos menos ruido y más vegetación, y la opción más tranquila' }
};
/* ---------- v16 · DEL NIVEL AL RECORRIDO: el patrón ----------
   El nivel (principiante / intermedio / avanzado, derivado del número de 1 a 10) filtra sobre todo el TERRENO.
   Todo esto lo calcula la app; la IA solo lo explica (recibe "porque" como regla_de_nivel).
   - terrenoMinimo: un tramo con puntaje de terreno por debajo cuesta ×3 (casi nunca se elige). El puntaje sale de
     la superficie y el estado de OpenStreetMap: asfalto 100, adoquín 50, tierra 40, pasto 35 (construir_red_respirabilidad.py).
   - pesoTerreno: multiplica el peso de "Terreno regular" (y para el principiante esa condición se marca sola).
   - pesoCircuito: peso de la cercanía a CIRCUITOS_RUNNER (0 = no cuenta).
   - subida: cuánto más cuesta un tramo marcado como subida (datos/subidas.js): pendiente de 4 % o más según las curvas
     de nivel de la Ciudad (barrancas) o rampa, pasarela o puente en OSM. 1 = nada. Las escaleras no están en la red.
   - recomendar: 'parejo' = el recomendado es el de terreno más parejo, sin subidas y cerca de los circuitos; null = decide el objetivo.
   */
const NIVEL_A_RECORRIDO = {
  principiante: { terrenoMinimo: 60, pesoTerreno: 2,   pesoCircuito: 1.5, subida: 3,   marcar: ['terreno'], recomendar: 'parejo',
                  porque: 'evitamos tierra, pasto, adoquines y subidas, y buscamos calles parejas cerca de los circuitos donde suelen correr otros runners' },
  intermedio:   { terrenoMinimo: 40, pesoTerreno: 1.3, pesoCircuito: 1,   subida: 1.5, marcar: [],          recomendar: null,
                  porque: 'evitamos los tramos más rotos, pasamos menos por subidas, y sumamos un poco los circuitos conocidos por runners' },
  avanzado:     { terrenoMinimo: 0,  pesoTerreno: 1,   pesoCircuito: 0,   subida: 1,   marcar: [],          recomendar: null,
                  porque: 'no limitamos el terreno, así que el recorrido puede pasar por tierra o adoquines si cumple mejor lo que elegiste' }
};
/* Circuitos donde suelen correr los runners en CABA. Lista curada por el equipo (criterio, no dato duro): no hay un
   dataset abierto de dónde corre la gente. Cada tramo a menos de 500 m de un circuito suma 100 y baja hasta 0 a 1,5 km. */
const CIRCUITOS_RUNNER = [
  { nombre: 'Lagos de Palermo', lat: -34.5718, lon: -58.4195 }, { nombre: 'El Rosedal', lat: -34.5717, lon: -58.4170 },
  { nombre: 'Lago de Regatas', lat: -34.5675, lon: -58.4125 }, { nombre: 'Costanera Norte', lat: -34.5585, lon: -58.4005 },
  { nombre: 'Barrancas de Belgrano', lat: -34.5612, lon: -58.4518 }, { nombre: 'Plaza San Martín', lat: -34.5953, lon: -58.3752 },
  { nombre: 'Puerto Madero', lat: -34.6095, lon: -58.3638 }, { nombre: 'Reserva Ecológica', lat: -34.6150, lon: -58.3548 },
  { nombre: 'Parque Lezama', lat: -34.6283, lon: -58.3693 }, { nombre: 'Parque Centenario', lat: -34.6066, lon: -58.4357 },
  { nombre: 'Parque Avellaneda', lat: -34.6455, lon: -58.4775 }, { nombre: 'Planetario', lat: -34.5697, lon: -58.4116 }
];

const NOMBRE_OBJETIVO = { resistencia: 'mejorar tu resistencia', velocidad: 'correr más rápido', salud: 'cuidar tu salud', estres: 'bajar el estrés' };

// Caja que encierra la Ciudad (para orientar al geocodificador y descartar rápido lo que queda lejos).
const CABA = { oeste: -58.535, sur: -34.71, este: -58.33, norte: -34.525 };

/* Contorno real de la Ciudad: las 15 comunas de datasets/comunas.zip unidas en un solo polígono
   y simplificado a ~10 m ([lon, lat]). La caja de arriba deja pasar partes del conurbano
   (Vicente López, Avellaneda, Lanús…): este contorno es el que decide si un punto está en CABA. */
const CABA_CONTORNO = [[-58.34901,-34.61698],[-58.3483,-34.61693],[-58.34718,-34.61736],[-58.34619,-34.61755],[-58.34553,-34.61751],[-58.34486,-34.61773],[-58.34264,-34.61708],[-58.34115,-34.61702],[-58.34072,-34.6169],[-58.33988,-34.6161],[-58.33987,-34.61487],[-58.33998,-34.61388],[-58.34087,-34.61067],[-58.34129,-34.61009],[-58.344,-34.60794],[-58.34563,-34.60701],[-58.34587,-34.60671],[-58.34611,-34.60599],[-58.34608,-34.605],[-58.34648,-34.60428],[-58.34678,-34.60236],[-58.35241,-34.59791],[-58.35344,-34.5967],[-58.35544,-34.59532],[-58.35677,-34.59494],[-58.35412,-34.59471],[-58.35096,-34.59515],[-58.35415,-34.59467],[-58.3611,-34.59511],[-58.36038,-34.59508],[-58.36039,-34.59552],[-58.36248,-34.5965],[-58.36342,-34.59666],[-58.36385,-34.59549],[-58.36304,-34.59529],[-58.36151,-34.59517],[-58.36125,-34.59528],[-58.36148,-34.59513],[-58.36387,-34.59542],[-58.36412,-34.59532],[-58.36441,-34.59551],[-58.36383,-34.59719],[-58.36615,-34.59739],[-58.36609,-34.59821],[-58.36638,-34.59823],[-58.3665,-34.59742],[-58.36791,-34.59748],[-58.36908,-34.59417],[-58.36716,-34.59331],[-58.36793,-34.59209],[-58.36784,-34.59194],[-58.36766,-34.59198],[-58.36693,-34.5932],[-58.36638,-34.59298],[-58.36728,-34.59155],[-58.36717,-34.59138],[-58.36616,-34.59286],[-58.3659,-34.59283],[-58.36483,-34.59446],[-58.36438,-34.5943],[-58.36652,-34.59098],[-58.36689,-34.59072],[-58.36749,-34.59066],[-58.36791,-34.59043],[-58.368,-34.59001],[-58.36089,-34.58857],[-58.36075,-34.58894],[-58.36085,-34.58857],[-58.35981,-34.58834],[-58.35946,-34.58808],[-58.35961,-34.58719],[-58.36353,-34.58746],[-58.36365,-34.58625],[-58.35973,-34.58592],[-58.35992,-34.58412],[-58.36495,-34.5845],[-58.36615,-34.58356],[-58.36611,-34.58334],[-58.36142,-34.58297],[-58.36162,-34.58115],[-58.36899,-34.58173],[-58.37056,-34.58084],[-58.3706,-34.58059],[-58.36528,-34.58017],[-58.3653,-34.57973],[-58.36794,-34.57821],[-58.37429,-34.57871],[-58.37602,-34.57774],[-58.37602,-34.57749],[-58.3707,-34.57703],[-58.37076,-34.57661],[-58.37544,-34.57393],[-58.38182,-34.57442],[-58.38359,-34.57341],[-58.38355,-34.57319],[-58.37828,-34.57275],[-58.37831,-34.57231],[-58.38051,-34.57104],[-58.38033,-34.57082],[-58.38036,-34.57048],[-58.37925,-34.57039],[-58.3786,-34.57052],[-58.37117,-34.5749],[-58.37122,-34.57475],[-58.37615,-34.57181],[-58.3621,-34.57075],[-58.36165,-34.57084],[-58.35992,-34.57182],[-58.35986,-34.57165],[-58.36162,-34.57066],[-58.36194,-34.57065],[-58.37616,-34.57166],[-58.37656,-34.57157],[-58.37878,-34.57035],[-58.38003,-34.57037],[-58.38001,-34.56997],[-58.38023,-34.56985],[-58.38026,-34.56887],[-58.38015,-34.56854],[-58.37979,-34.56831],[-58.36817,-34.56724],[-58.3801,-34.56823],[-58.38041,-34.56857],[-58.38036,-34.5701],[-58.38071,-34.57012],[-58.38075,-34.5694],[-58.38109,-34.56851],[-58.38323,-34.56839],[-58.38429,-34.5689],[-58.39032,-34.56934],[-58.39105,-34.57008],[-58.39127,-34.57061],[-58.38665,-34.57323],[-58.38794,-34.57488],[-58.39299,-34.57198],[-58.39457,-34.56923],[-58.39492,-34.56926],[-58.39521,-34.56896],[-58.39525,-34.56862],[-58.39575,-34.56779],[-58.39654,-34.56688],[-58.39743,-34.56664],[-58.39993,-34.56919],[-58.40019,-34.56902],[-58.3975,-34.56624],[-58.39695,-34.56592],[-58.39675,-34.56556],[-58.39684,-34.56521],[-58.3985,-34.56398],[-58.39921,-34.56367],[-58.39981,-34.56372],[-58.40071,-34.56431],[-58.40111,-34.56404],[-58.40088,-34.56356],[-58.40112,-34.56334],[-58.40261,-34.56396],[-58.40338,-34.56388],[-58.40394,-34.56357],[-58.40364,-34.5634],[-58.40356,-34.56349],[-58.40322,-34.56331],[-58.40329,-34.56322],[-58.3987,-34.56092],[-58.39879,-34.56075],[-58.40333,-34.56317],[-58.4034,-34.56308],[-58.40391,-34.56348],[-58.40443,-34.56283],[-58.40476,-34.56293],[-58.40482,-34.56267],[-58.40878,-34.55874],[-58.40921,-34.55848],[-58.40923,-34.55825],[-58.40907,-34.55816],[-58.40925,-34.55814],[-58.40953,-34.55722],[-58.40939,-34.55691],[-58.40952,-34.55663],[-58.40982,-34.55657],[-58.41017,-34.55674],[-58.41097,-34.55636],[-58.41094,-34.55621],[-58.41118,-34.55625],[-58.41405,-34.55493],[-58.41406,-34.55478],[-58.41418,-34.55489],[-58.41587,-34.55439],[-58.41596,-34.55422],[-58.41608,-34.55433],[-58.4204,-34.55362],[-58.4257,-34.55216],[-58.42419,-34.54925],[-58.42476,-34.54905],[-58.42432,-34.54936],[-58.42558,-34.55185],[-58.42608,-34.55197],[-58.42651,-34.55174],[-58.42607,-34.55089],[-58.42571,-34.55061],[-58.42573,-34.55032],[-58.42543,-34.5497],[-58.42513,-34.54933],[-58.42474,-34.54935],[-58.42495,-34.54909],[-58.42522,-34.54913],[-58.42515,-34.54892],[-58.42537,-34.54908],[-58.42573,-34.54872],[-58.42571,-34.54851],[-58.42594,-34.5484],[-58.4257,-34.54857],[-58.42579,-34.54874],[-58.427,-34.54805],[-58.42794,-34.54806],[-58.42877,-34.54833],[-58.42963,-34.54863],[-58.43004,-34.54804],[-58.42973,-34.54756],[-58.42993,-34.54697],[-58.4295,-34.54666],[-58.43005,-34.54688],[-58.4305,-34.54637],[-58.4313,-34.54485],[-58.43188,-34.5442],[-58.43462,-34.54258],[-58.43492,-34.542],[-58.43421,-34.54203],[-58.4342,-34.54187],[-58.43494,-34.54191],[-58.43526,-34.54126],[-58.43589,-34.54061],[-58.43756,-34.5398],[-58.4374,-34.54],[-58.4382,-34.53995],[-58.43924,-34.54014],[-58.44021,-34.53984],[-58.44026,-34.53921],[-58.44032,-34.54021],[-58.44078,-34.5403],[-58.44084,-34.53915],[-58.4411,-34.53914],[-58.44108,-34.53834],[-58.44112,-34.53858],[-58.44133,-34.53858],[-58.44158,-34.53763],[-58.44156,-34.53787],[-58.44176,-34.53791],[-58.44229,-34.53703],[-58.44229,-34.5373],[-58.44282,-34.53676],[-58.44386,-34.53614],[-58.44366,-34.53634],[-58.44537,-34.53602],[-58.44638,-34.53601],[-58.44763,-34.5365],[-58.44795,-34.53677],[-58.44797,-34.53699],[-58.44857,-34.5374],[-58.4494,-34.53632],[-58.4488,-34.53582],[-58.4489,-34.53558],[-58.44907,-34.53556],[-58.45003,-34.53612],[-58.44988,-34.53736],[-58.45119,-34.53815],[-58.45193,-34.53899],[-58.45191,-34.5392],[-58.45217,-34.53956],[-58.45279,-34.53943],[-58.45409,-34.53879],[-58.45463,-34.53812],[-58.45484,-34.53745],[-58.45407,-34.53654],[-58.453,-34.53575],[-58.45075,-34.53567],[-58.45025,-34.53543],[-58.44996,-34.53509],[-58.45014,-34.53412],[-58.45068,-34.53294],[-58.45079,-34.53216],[-58.45136,-34.53172],[-58.45177,-34.53171],[-58.45206,-34.532],[-58.45393,-34.53509],[-58.45627,-34.53634],[-58.45856,-34.53733],[-58.45882,-34.53713],[-58.45497,-34.53528],[-58.45204,-34.53117],[-58.45167,-34.53043],[-58.45195,-34.53002],[-58.45405,-34.52931],[-58.45558,-34.52743],[-58.45681,-34.52671],[-58.45771,-34.5265],[-58.45854,-34.52667],[-58.45925,-34.52715],[-58.45948,-34.52746],[-58.45951,-34.52784],[-58.4605,-34.52909],[-58.46107,-34.53014],[-58.4638,-34.53327],[-58.50055,-34.5495],[-58.53152,-34.6155],[-58.52921,-34.6543],[-58.46159,-34.70536],[-58.4274,-34.66488],[-58.42577,-34.66328],[-58.42329,-34.6616],[-58.42089,-34.66047],[-58.418,-34.65965],[-58.4179,-34.65951],[-58.41771,-34.6596],[-58.41456,-34.65861],[-58.41241,-34.65838],[-58.41013,-34.65889],[-58.40898,-34.65961],[-58.40723,-34.66],[-58.40641,-34.66001],[-58.404,-34.65943],[-58.40253,-34.65943],[-58.4011,-34.65995],[-58.40073,-34.6605],[-58.39981,-34.66091],[-58.3992,-34.6609],[-58.39793,-34.66123],[-58.3976,-34.66176],[-58.39721,-34.66199],[-58.39642,-34.66203],[-58.39558,-34.66186],[-58.39482,-34.66212],[-58.39354,-34.66228],[-58.39234,-34.66216],[-58.39159,-34.66191],[-58.39076,-34.66103],[-58.38904,-34.66051],[-58.38814,-34.66039],[-58.38772,-34.66016],[-58.38691,-34.65941],[-58.38645,-34.65871],[-58.38518,-34.65785],[-58.38341,-34.65753],[-58.37925,-34.65746],[-58.37764,-34.65713],[-58.37739,-34.65693],[-58.37638,-34.65683],[-58.37511,-34.65695],[-58.37412,-34.65677],[-58.37242,-34.65501],[-58.37032,-34.65398],[-58.36979,-34.65358],[-58.36968,-34.65324],[-58.37002,-34.65211],[-58.36966,-34.65134],[-58.36498,-34.64879],[-58.36434,-34.64823],[-58.36392,-34.6481],[-58.36239,-34.64814],[-58.36181,-34.64783],[-58.35982,-34.64597],[-58.35875,-34.64538],[-58.3576,-34.64498],[-58.35733,-34.64405],[-58.35813,-34.64187],[-58.35849,-34.64156],[-58.36091,-34.64073],[-58.36144,-34.63987],[-58.36113,-34.6394],[-58.36036,-34.63919],[-58.35803,-34.63921],[-58.35697,-34.63857],[-58.35605,-34.63754],[-58.35414,-34.63652],[-58.35351,-34.63572],[-58.35277,-34.63357],[-58.35379,-34.63068],[-58.35489,-34.62901],[-58.35585,-34.62819],[-58.36127,-34.62469],[-58.36102,-34.6244],[-58.36192,-34.6238],[-58.36177,-34.62364],[-58.36084,-34.62426],[-58.36051,-34.6239],[-58.3603,-34.62395],[-58.35397,-34.62809],[-58.35299,-34.62917],[-58.35239,-34.62902],[-58.35208,-34.62924],[-58.35125,-34.63126],[-58.35019,-34.6323],[-58.34907,-34.63256],[-58.34782,-34.63232],[-58.34759,-34.63208],[-58.3461,-34.63166],[-58.34674,-34.63143],[-58.34758,-34.6314],[-58.34777,-34.63119],[-58.34769,-34.63093],[-58.34793,-34.63116],[-58.34814,-34.63042],[-58.34832,-34.63028],[-58.34827,-34.63009],[-58.34791,-34.63013],[-58.34797,-34.62994],[-58.34844,-34.62986],[-58.34849,-34.6294],[-58.34869,-34.62935],[-58.34879,-34.62909],[-58.34878,-34.62892],[-58.34844,-34.62895],[-58.34843,-34.62879],[-58.34876,-34.62869],[-58.34706,-34.62729],[-58.34538,-34.62867],[-58.34458,-34.628],[-58.34431,-34.62822],[-58.34441,-34.62835],[-58.34421,-34.62833],[-58.34382,-34.62864],[-58.34392,-34.62872],[-58.34332,-34.62905],[-58.34333,-34.62923],[-58.34319,-34.62914],[-58.34285,-34.62944],[-58.34255,-34.62935],[-58.34251,-34.62946],[-58.34141,-34.6289],[-58.34169,-34.62867],[-58.34161,-34.62855],[-58.34183,-34.62855],[-58.3422,-34.62825],[-58.34216,-34.62809],[-58.34232,-34.62814],[-58.3427,-34.62784],[-58.3426,-34.62775],[-58.34283,-34.62774],[-58.34321,-34.62742],[-58.34309,-34.62732],[-58.34333,-34.62731],[-58.34372,-34.62682],[-58.34383,-34.6269],[-58.34438,-34.62646],[-58.34428,-34.62638],[-58.3435,-34.62629],[-58.34345,-34.6264],[-58.34333,-34.62627],[-58.34274,-34.62632],[-58.34274,-34.6262],[-58.34245,-34.62617],[-58.34226,-34.62633],[-58.34236,-34.62642],[-58.34174,-34.62677],[-58.34177,-34.62691],[-58.3416,-34.62687],[-58.3412,-34.6272],[-58.34131,-34.62729],[-58.34119,-34.62739],[-58.34107,-34.6273],[-58.34068,-34.62763],[-58.34079,-34.62772],[-58.34067,-34.62783],[-58.34056,-34.62774],[-58.34027,-34.62797],[-58.33975,-34.62783],[-58.33945,-34.62862],[-58.33913,-34.62879],[-58.33928,-34.6289],[-58.33895,-34.62876],[-58.33888,-34.62892],[-58.33873,-34.62888],[-58.3388,-34.62872],[-58.33822,-34.62856],[-58.33816,-34.62872],[-58.33693,-34.62838],[-58.33699,-34.62822],[-58.33644,-34.62807],[-58.33638,-34.62822],[-58.3362,-34.62818],[-58.33626,-34.62803],[-58.33516,-34.6271],[-58.33517,-34.62643],[-58.33703,-34.62489],[-58.33824,-34.6247],[-58.34005,-34.62324],[-58.34069,-34.62303],[-58.34189,-34.62304],[-58.34238,-34.62338],[-58.34304,-34.62271],[-58.34214,-34.62225],[-58.34192,-34.62236],[-58.34202,-34.62272],[-58.3419,-34.62283],[-58.34108,-34.62262],[-58.33953,-34.62259],[-58.33796,-34.62281],[-58.33728,-34.62258],[-58.33695,-34.62213],[-58.33698,-34.62157],[-58.33734,-34.6211],[-58.33752,-34.62001],[-58.33815,-34.61889],[-58.33866,-34.61862],[-58.33974,-34.61849],[-58.34039,-34.61869],[-58.34232,-34.61851],[-58.34379,-34.61883],[-58.34435,-34.62053],[-58.34407,-34.62176],[-58.34471,-34.62135],[-58.34549,-34.62153],[-58.34576,-34.62211],[-58.34581,-34.62188],[-58.3461,-34.62201],[-58.34607,-34.62227],[-58.34587,-34.62228],[-58.34598,-34.62231],[-58.34594,-34.62296],[-58.34652,-34.62199],[-58.34646,-34.62162],[-58.34697,-34.62099],[-58.34716,-34.61999],[-58.34657,-34.61928],[-58.34634,-34.61921],[-58.34545,-34.61988],[-58.3452,-34.61984],[-58.34468,-34.61963],[-58.34461,-34.61899],[-58.34523,-34.61881],[-58.34597,-34.61886],[-58.34657,-34.61911],[-58.34784,-34.61896],[-58.34831,-34.61905],[-58.34907,-34.61965],[-58.34958,-34.61979],[-58.35069,-34.61956],[-58.35078,-34.61968],[-58.35087,-34.61948],[-58.35127,-34.61936],[-58.35038,-34.61894],[-58.35073,-34.61856],[-58.35054,-34.61853],[-58.35025,-34.61878],[-58.34997,-34.61872],[-58.35011,-34.61848],[-58.3498,-34.61822],[-58.35023,-34.61821],[-58.35017,-34.61751],[-58.34949,-34.61708]];

// ¿El punto está dentro de la Ciudad? (ray casting sobre el contorno)
function dentroDeCABA(lon, lat) {
  if (!(lon > CABA.oeste && lon < CABA.este && lat > CABA.sur && lat < CABA.norte)) return false;
  let dentro = false;
  for (let i = 0, j = CABA_CONTORNO.length - 1; i < CABA_CONTORNO.length; j = i++) {
    const [xi, yi] = CABA_CONTORNO[i], [xj, yj] = CABA_CONTORNO[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}
const ZONA_NO_DISPONIBLE = 'Zona no disponible para armar el recorrido.';

/* ---------- RESPIRA CHALLENGE: cómo se dibuja cada letra (v13) ----------
   Cada letra es una lista de trazos; cada trazo, una lista de vértices [x, y] entre 0 y 1 (0,0 = abajo a la izquierda).
   Casi todas van en UN solo trazo: cuando hace falta, se va y se vuelve por la misma calle (la barra de la E,
   el palo de la T). Así no hay tramos "de enlace" que ensucien el dibujo y todo lo que se corre es parte de la letra.
   proporcion = ancho / alto (las letras anchas, como M y W, son más anchas). */
const LETRAS = {
  A: { trazos: [[[0,0],[0.5,1],[1,0],[0.75,0.5],[0.25,0.5]]] },
  B: { trazos: [[[0,0],[0,1],[0.7,1],[0.9,0.78],[0.7,0.52],[0,0.52],[0.78,0.52],[1,0.26],[0.78,0],[0,0]]] },
  C: { trazos: [[[1,1],[0,1],[0,0],[1,0]]] },
  D: { trazos: [[[0,0],[0,1],[0.6,1],[1,0.65],[1,0.35],[0.6,0],[0,0]]] },
  E: { trazos: [[[1,1],[0,1],[0,0.5],[0.75,0.5],[0,0.5],[0,0],[1,0]]] },
  F: { trazos: [[[1,1],[0,1],[0,0.5],[0.75,0.5],[0,0.5],[0,0]]] },
  G: { trazos: [[[1,1],[0,1],[0,0],[1,0],[1,0.5],[0.5,0.5]]] },
  H: { trazos: [[[0,1],[0,0],[0,0.5],[1,0.5],[1,1],[1,0]]] },
  I: { trazos: [[[0.5,1],[0.5,0]]], proporcion: 0.3 },
  J: { trazos: [[[1,1],[1,0],[0,0],[0,0.35]]] },
  K: { trazos: [[[0,1],[0,0],[0,0.5],[1,1],[0,0.5],[1,0]]] },
  L: { trazos: [[[0,1],[0,0],[1,0]]] },
  M: { trazos: [[[0,0],[0,1],[0.5,0.45],[1,1],[1,0]]], proporcion: 0.9 },
  N: { trazos: [[[0,0],[0,1],[1,0],[1,1]]] },
  O: { trazos: [[[0,0],[0,1],[1,1],[1,0],[0,0]]] },
  P: { trazos: [[[0,0],[0,1],[1,1],[1,0.5],[0,0.5]]] },
  Q: { trazos: [[[1,0],[0,0],[0,1],[1,1],[1,0],[1.2,-0.15]]] },
  R: { trazos: [[[0,0],[0,1],[1,1],[1,0.5],[0,0.5],[1,0]]] },
  S: { trazos: [[[1,1],[0,1],[0,0.5],[1,0.5],[1,0],[0,0]]] },
  T: { trazos: [[[0,1],[1,1],[0.5,1],[0.5,0]]] },
  U: { trazos: [[[0,1],[0,0],[1,0],[1,1]]] },
  V: { trazos: [[[0,1],[0.5,0],[1,1]]] },
  W: { trazos: [[[0,1],[0.25,0],[0.5,0.6],[0.75,0],[1,1]]], proporcion: 1 },
  X: { trazos: [[[0,0],[1,1],[0.5,0.5],[0,1],[1,0]]] },
  Y: { trazos: [[[0,1],[0.5,0.5],[1,1],[0.5,0.5],[0.5,0]]] },
  Z: { trazos: [[[0,1],[1,1],[0,0],[1,0]]] }
};
