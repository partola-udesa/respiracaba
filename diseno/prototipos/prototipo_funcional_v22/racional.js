/* =====================================================================
   RESPIRA · RACIONAL (v22) — "Nuestro recorrido"
   Sección que pidió la cátedra: las decisiones del proyecto, contadas como una carrera de 7 km. Solo se entra
   desde el menú. Tomada del frame "Racional" de Figma, con cada dato revisado contra el repo:
   - decisiones.md, readmes de diseno/prototipos/prototipo_funcional_v1 a v22, datasets/diccionario.md;
   - el resultado de la hipótesis sale de codigo/probar_hipotesis.py
     (datasets_procesados/red_respirabilidad__prueba_hipotesis.csv);
   - las capturas de versiones anteriores (datos/racional/) son las del frame de Figma.
   Lo que no se pudo verificar en el repo no se muestra (ver el readme de v22).
   El contenido es una lista de paradas; cada parada es una pantalla con su botón "siguiente".
   Usa de app.js: $, $$, alMostrar, icono, escapar.
   ===================================================================== */
(function () {
  /* ---------- 1. Contenido ---------- */
  const KM = [
    { km: 1, nombre: 'La salida', resumen: 'De vender casas a correr' },
    { km: 2, nombre: 'La hipótesis', resumen: 'Donde ya corren, ¿se respira mejor?' },
    { km: 3, nombre: 'Los datos', resumen: 'La Ciudad en 67.962 tramos' },
    { km: 4, nombre: 'El algoritmo', resumen: 'Cada calle cuesta distinto' },
    { km: 5, nombre: 'El usuario', resumen: 'Tu perfil arma los filtros' },
    { km: 6, nombre: 'El diseño', resumen: 'Cuatro sistemas gráficos' },
    { km: 7, nombre: 'La IA', resumen: 'Explica, no decide' }
  ];

  const PARADAS = [
    { id: 'portada', tipo: 'portada' },
    { id: 'mapa', tipo: 'mapa' },

    { id: 'km1', tipo: 'km', km: 1, titulo: '¿Por qué calles corro hoy?',
      bajada: 'Un runner elige por costumbre. No tiene cómo saber qué calle respira mejor.',
      bloques: [
        { t: 'linea', items: [
          ['Hasta el 25/10', 'Vivienda', 'RESPIRA comparaba las 15 comunas para comprar una casa: aire, verde, ruido y precio.'],
          ['27/10', 'Runners', 'Cambiamos de usuario. Un runner decide cuadra por cuadra: la unidad pasó de la comuna al tramo de calle.']
        ] },
        { t: 'descartes', titulo: 'Desvíos que no tomamos', items: [
          ['Vivienda por comuna', 'Un valor por comuna no dice por qué calle ir.'],
          ['Alquiler', 'El único dataset (2013–2019) tenía el 74 % de los precios vacíos.']
        ] }
      ] },

    { id: 'km2', tipo: 'km', km: 2, titulo: 'Donde ya corren, ¿se respira mejor?',
      bajada: 'Los senderos y circuitos donde ya corren los runners tienen mejor respirabilidad que el resto de las calles de CABA.',
      bloques: [
        { t: 'criterio', items: [['Se confirma', 'senderos > resto'], ['Se refuta', 'igual o menor']] },
        { t: 'resultado' },
        { t: 'barras', titulo: 'De dónde sale la diferencia', leyenda: ['Senderos', 'Resto'], filas: [
          ['Aire', 50.9, 32.2], ['Poco tránsito', 84.2, 67.5], ['Vegetación', 38.3, 40.1], ['Silencio', 33.5, 37.7]
        ], nota: 'Puntajes de 0 a 100: más alto es mejor. Promedio por km.' },
        { t: 'mas', titulo: 'Cómo leer el resultado', items: [
          ['Qué es un sendero', 'Sendas dentro de parques y plazas, calles peatonales, costaneras y tramos a 300 m de los 12 circuitos conocidos: 14.192 tramos, 487 km (12 % de la red).'],
          ['El tránsito gana por definición', 'Una senda de parque no tiene autos: parte de la ventaja viene de ahí.'],
          ['Sin la vegetación, también gana', 'Con aire, silencio y tránsito solos: 56,2 contra 45,8.'],
          ['La vegetación no gana', 'Mide árboles de vereda y plazas cercanas. Los árboles de adentro de los parques no están en ese censo.'],
          ['El ruido tampoco', 'El Mapa de Ruido modela la calzada. Las sendas sin dato toman el valor típico de su tipo de vía.']
        ] },
        { t: 'descartes', titulo: 'Lo que no podemos afirmar', items: [
          ['Efectos en la salud', 'Hablamos de coincidencias, no de causas.'],
          ['Polen medido', 'Es una estimación con árboles, viento y época.'],
          ['Aire cuadra contra cuadra', 'El NO2 es un píxel de ~1 km: dos cuadras vecinas tienen el mismo valor.']
        ] },
        { t: 'nota', texto: 'En Tus recorridas lo ves con tus corridas: la línea punteada es la calle promedio de CABA (45 %).' }
      ] },

    { id: 'km3', tipo: 'km', km: 3, titulo: 'La Ciudad, en esquinas',
      bajada: 'Cortamos la red de calles y sendas de OpenStreetMap de esquina a esquina. Cada tramo recibe un dato de cada capa.',
      bloques: [
        { t: 'cifras', items: [['67.962', 'tramos'], ['3.968', 'km de red'], ['cada 20 m', 'un punto de control']] },
        { t: 'capas', titulo: 'Las capas de cada tramo', items: [
          ['Arbolado público lineal', 'Vegetación, sombra y polen', '2017–18', 'árboles a 15 m'],
          ['Espacios verdes', 'Vegetación', '2026', 'plazas a 20 m'],
          ['Mapa de Ruido', 'Silencio', '2018', 'la zona del tramo'],
          ['NO2 satelital', 'Aire', 'sep. 2025 – ago. 2026', 'píxel de ~1 km'],
          ['Vías principales + colectivos', 'Tránsito', '2026 · 2019', 'colectivos a 12 m'],
          ['Curvas de nivel', 'Subidas', '2026', 'pendiente de 4 % o más'],
          ['Comunas', 'El contorno de CABA', 'vigente', 'dónde se puede armar'],
          ['Open-Meteo', 'Clima y viento', 'en vivo', 'hora de tu salida']
        ] },
        { t: 'mas', titulo: 'Lo que no se ve', items: [
          ['Los datos tienen edades distintas', 'Árboles 2017–18, ruido 2018, colectivos 2019 y NO2 del último año. Cada uno es el último relevamiento disponible.'],
          ['Al tramo sin dato de ruido', 'Le damos la mediana de su tipo de vía: el mapa no cubre el 28 % de los tramos.']
        ] },
        { t: 'descartes', titulo: 'Desvíos que no tomamos', items: [
          ['Conteo vehicular', '49 cruces con métodos y años que no se pueden comparar.'],
          ['NO2 por comuna', 'Un valor por comuna no se puede asignar a una calle.'],
          ['Ruido 2025', 'Es el modelo 2018 republicado, con huecos.'],
          ['Pendientes de satélite (30 m)', 'Su error inventaba subidas de 2 a 4 % en una cuadra.']
        ] }
      ] },

    { id: 'km4', tipo: 'km', km: 4, titulo: 'Cada calle cuesta distinto',
      bajada: 'El algoritmo busca el camino de menor costo: un tramo que no cumple lo que pediste cuesta más metros.',
      bloques: [
        { t: 'formula' },
        { t: 'pasos', titulo: 'Cómo arma tus tres opciones', items: [
          ['Pesa cada tramo', 'Según tus condiciones, lo aprendido en Tu experiencia, tu nivel y el polen del día.'],
          ['Busca el camino', 'Dijkstra, de esquina a esquina. Un circular es un triángulo que vuelve a la partida.'],
          ['Las separa', 'Si dos opciones comparten más de la mitad del camino, busca otra.'],
          ['Las ordena', 'El 1 es el recomendado. Lo elige el algoritmo, no la IA.']
        ] },
        { t: 'mas', titulo: 'Polen = árboles × viento × época', items: [
          ['Árboles', 'Plátano, fresno y ligustro del censo, a 25 m del tramo; y entre 25 y 120 m, los del lado del viento.'],
          ['Época', 'Fresno jul–sep, plátano ago–nov, ligustro nov–ene. Es una decisión de diseño: falta una fuente médica.']
        ] }
      ] },

    { id: 'km5', tipo: 'km', km: 5, titulo: 'Tu perfil arma los filtros',
      bajada: 'No pedimos datos que no cambian el recorrido. Lo que contás antes y después de correr sí lo cambia.',
      bloques: [
        { t: 'pasos', titulo: 'Tu nivel, de 1 a 10', items: [
          ['Cinco preguntas', 'Frecuencia, aguante, antigüedad, otra actividad física y por dónde corrés. Cada una acepta "No sé".'],
          ['La IA estima un número', 'Con una regla fija. Si no responde, la app suma tus respuestas.'],
          ['La app decide el terreno', 'Principiante (1–3): sin tierra ni adoquín y menos subidas. Intermedio (4–7): menos estricto. Avanzado (8–10): sin límite.']
        ] },
        { t: 'objetivos', titulo: '¿Para qué salís?', items: [
          ['Resistencia', '+20 % de km', 'la que más cumple'],
          ['Velocidad', 'terreno + poco tránsito', 'la más directa'],
          ['Salud', 'aire + verde (+ sombra con UV alto)', 'la que más cumple'],
          ['Estrés', 'silencio + verde', 'la más silenciosa']
        ] },
        { t: 'aprende', titulo: 'Después de correr: ¿se cumplió?', items: [['Sí', '+0,05'], ['A medias', '+0,15'], ['No', '+0,3']],
          nota: 'Ese es el peso que suma la condición en tu próxima búsqueda (entre 0,5 y 2,5). Queda en tu teléfono.' },
        { t: 'descartes', titulo: 'Lo que sacamos', items: [
          ['Edad, altura y peso', 'No cambiaban el recorrido: pedirlos era fricción. Salieron en la v16.'],
          ['Crear cuenta', 'Tus datos quedan en tu teléfono.']
        ] }
      ] },

    { id: 'km6', tipo: 'km', km: 6, titulo: 'Cuatro sistemas gráficos',
      bajada: 'Probamos la misma app con cuatro sistemas gráficos hasta llegar al final: un fondo claro, un solo acento para lo que se toca y una tinta para leer.',
      bloques: [
        { t: 'sistemas', items: [
          ['v3', 'Claro', 'Josefin Sans + Inter', '#F8F5EE', '#1F5B2D'],
          ['v4', 'Oscuro', 'Figtree · mapa protagonista', '#0D1410', '#C8F169'],
          ['v5', 'Vidrio claro', 'acento verde bosque', '#D5DDD6', '#1F3B2D'],
          ['v11', 'Final', 'crema + lima + tinta', '#F7F5EE', '#C8F169']
        ] },
        { t: 'paleta', titulo: 'La paleta final', items: [['Texto', '#10200F'], ['Tinta', '#3F6E0F'], ['Acento', '#C8F169'], ['Fondo', '#F7F5EE']] },
        { t: 'mas', titulo: 'Lo que no se ve', items: [
          ['El lima no se lee como texto', 'Sobre crema no alcanza el contraste: por eso la tinta #3F6E0F para textos e íconos.'],
          ['Una sola tipografía', 'Figtree, con números grandes en peso fino.']
        ] }
      ] },

    { id: 'km7', tipo: 'km', km: 7, titulo: 'La IA explica, no decide',
      bajada: 'El algoritmo calcula, ordena y recomienda. La IA lee esos números y te los cuenta. Así funciona cada pedido:',
      bloques: [
        { t: 'ia', items: [
          { nombre: 'Tu nivel', modelo: 'gpt-oss-20b', entra: 'Tus 5 respuestas del perfil.', sale: 'Un número de 1 a 10.',
            control: 'La app pasa el número a principiante, intermedio o avanzado. Con "No sé" en frecuencia y aguante, el tope es 3.', falla: 'Suma fija de tus respuestas.' },
          { nombre: 'Por qué este recorrido', modelo: 'gpt-oss-120b', entra: 'Los números de las 3 opciones, tus condiciones, el clima, tu nivel y lo aprendido.', sale: 'Una explicación corta.',
            control: 'El orden y el recomendado los fija el algoritmo. El prompt le pide citar solo esos datos.', falla: 'Resumen automático con los mismos datos.' },
          { nombre: 'Preguntale a RESPIRA', modelo: 'gpt-oss-120b', entra: 'Tu pregunta y los 3 recorridos.', sale: 'Una respuesta de 120 palabras como máximo.',
            control: 'El prompt le pide usar solo esos datos, con su fuente, y no dar consejos médicos.', falla: 'Te avisa que no pudo responder.' },
          { nombre: 'Dictado', modelo: 'Whisper large-v3', entra: 'Tu audio, si el navegador no dicta.', sale: 'El texto.',
            control: 'El servidor descarta lo que no es voz. El audio no se guarda.', falla: 'Lo escribís vos.' }
        ] },
        { t: 'descartes', titulo: 'Lo que le corregimos', items: [
          ['Leía "silencio 43" como 43 dB', 'Los puntajes viajan con nombre y dirección: alto es mejor (v6).'],
          ['Recomendaba el más verde aunque el ruido había fallado', 'El recomendado lo fija el algoritmo (v7).'],
          ['Inventaba "Gracias." en el silencio', 'Whisper descarta lo que no es voz (v20).']
        ] },
        { t: 'descartes', titulo: 'Lo que no le dimos', items: [
          ['Escribir las lecturas', '"Muy verde" o "Tranquilo" salen de una regla fija: 66 o más, 40 o más.'],
          ['Leer tu comentario', 'Lo que aprende sale de respuestas cerradas, más confiables.'],
          ['Completar el formulario', 'Lo hizo de la v8 a la v12. En la v13 volvimos al formulario de Figma.']
        ] },
        { t: 'nota', texto: 'Los modelos corren en Groq desde el servidor de Vercel: la clave nunca llega al navegador. Los prompts están versionados en el repo (v1 a v5).' }
      ] },

    { id: 'versiones', tipo: 'versiones', titulo: 'Veintidós versiones, tres tramos',
      bajada: 'Cada versión del prototipo funcional es una copia fija de la app, guardada en el repo.',
      grupos: [
        { nombre: 'Arrancar', rango: 'v1–v6', fechas: '2/11', items: [
          ['v1', 'Registro, perfil y "Corré acompañado", la comunidad que después sacamos.'],
          ['v2', 'Rueda para edad y altura; balanza para el peso.'],
          ['v3', 'Llegan los datos: índice por tramo, tres recorridos y mapa real.'],
          ['v4', 'Estilo oscuro y alergias con viento.'],
          ['v5', 'Vidrio claro.'],
          ['v6', 'La IA pasa a gpt-oss y entiende que "silencio" alto es bueno.']
        ] },
        { nombre: 'Aprender', rango: 'v7–v12', fechas: '3/11 al 17/11', items: [
          ['v7', 'Tu experiencia alimenta el algoritmo.'],
          ['v8', '"Contalo con tus palabras" y "Preguntale a RESPIRA".'],
          ['v9', 'Respirabilidad con barra; terminar suena y se ilumina.'],
          ['v10', 'Solo dentro de CABA, con el contorno real.'],
          ['v11', 'Sistema final, el perfil arma los filtros y nace el challenge.'],
          ['v12', 'Cada recorrido deja una foto.']
        ] },
        { nombre: 'Afinar', rango: 'v13–v22', fechas: '24/11 al 1/12', items: [
          ['v13', 'Pantallas iguales a Figma, mapa de OpenStreetMap y challenge en toda la Ciudad.'],
          ['v14', '"Marcá en el mapa".'],
          ['v15', 'Menú sobre la curva de una pista; Tus recorridas como gráfico.'],
          ['v16', 'Opciones como Google Maps, nivel de 1 a 10, terreno y subidas.'],
          ['v17', 'Dibujá una figura; los trayectos se repiten exactos.'],
          ['v18', 'Dictado con Whisper y pronóstico hasta 15 días.'],
          ['v19', 'El challenge arranca vacío.'],
          ['v20', 'El dictado ya no inventa texto.'],
          ['v21', 'Tus recorridas arranca con un "+"; circulares de 40 km.'],
          ['v22', 'Este racional, con la hipótesis probada.']
        ] }
      ] },

    { id: 'cambio1', tipo: 'cambio', n: 1, nombre: 'El inicio', titulo: 'De tres caminos a uno principal',
      capturas: [['v1-inicio', 'v1', 'con "Corré acompañado"'], ['v4-inicio', 'v4', 'estilo oscuro'], ['v11-inicio', 'v11', 'llega el challenge'], ['v18-inicio', 'v18', 'una acción manda']],
      porque: [
        ['v1 → v4', 'Sacamos "Corré acompañado": la devolución pidió enfocarse en correr y en el análisis de datos.'],
        ['v4 → v11', 'Entra el Respira challenge como tercera tarjeta.'],
        ['v11 → v18', '"Repetí un trayecto" se une a Tus recorridas (v16). "Armá tu recorrido" va a todo el ancho; Tus recorridas y el challenge, abajo con el mismo peso.']
      ] },
    { id: 'cambio2', tipo: 'cambio', n: 2, nombre: 'El perfil', titulo: 'El peso entró, se lució y se fue',
      capturas: [['v1-perfil-corredor', 'v1', 'menú del navegador'], ['v2-perfil', 'v2', 'rueda y balanza'], ['v11-perfil', 'v11', 'objetivo y alergias'], ['v16-perfil', 'v16', 'nivel con preguntas']],
      porque: [
        ['v1 → v2', 'Edad, altura y peso pasan de un menú genérico a una rueda (como la alarma del iPhone) y una balanza.'],
        ['v2 → v11', 'La balanza se achica (v4) y el perfil suma objetivo y alergias, siempre a la vista.'],
        ['v11 → v16', 'Edad, altura y peso no cambiaban el recorrido y salen. Cinco preguntas estiman el nivel, que sí decide el terreno.']
      ] },
    { id: 'cambio3', tipo: 'cambio', n: 3, nombre: 'Armá tu recorrido', titulo: 'Del formulario al mapa',
      capturas: [['v3-definir', 'v3', 'formulario'], ['v8-definir', 'v8', 'contalo con tus palabras'], ['v11-definir', 'v11', 'contanos tu salida'], ['v14-definir', 'v14', 'marcá en el mapa']],
      porque: [
        ['v3 → v8', 'Escribís "8 km desde Plaza Italia con poco ruido" y la IA completa el formulario. Vos lo revisás.'],
        ['v8 → v11', 'La devolución de la Entrega 3 pidió jerarquía: "Contanos tu salida" va primero, con micrófono.'],
        ['v11 → v14', 'Volvemos al formulario del frame de Figma (v13) y sumamos un pin para marcar cualquier punto en el mapa.']
      ] },
    { id: 'cambio4', tipo: 'cambio', n: 4, nombre: 'Las opciones', titulo: 'Del nombre lindo a por dónde pasás',
      capturas: [['v4-recorridos', 'v4', 'títulos por rasgo'], ['v9-recorridos', 'v9', 'barra de respirabilidad'], ['v13-recorridos', 'v13', 'leyenda "recomendado"'], ['v16-recorridos', 'v16', 'como Google Maps']],
      porque: [
        ['v4 → v9', 'El porcentaje solo no se entendía: suma una barra y la palabra "respirabilidad".'],
        ['v9 → v13', 'Las opciones copian el frame de Figma.'],
        ['v13 → v16', '"Más verde" a veces ganaba por un punto. Ahora cada opción dice por dónde pasa, con km, tiempo, llegada y subidas. El recomendado es el primero, sin etiqueta.']
      ] },
    { id: 'cambio5', tipo: 'cambio', n: 5, nombre: 'Tu experiencia', titulo: 'Lo que contás cambia la próxima salida',
      capturas: [['v3-experiencia', 'v3', 'chips sin efecto'], ['v7-experiencia', 'v7', 'sí o no'], ['v13-experiencia', 'v13', 'vuelven los chips'], ['v17-experiencia', 'v17', '¿cómo te sentiste?']],
      porque: [
        ['v3 → v7', 'Las respuestas se guardaban pero no cambiaban nada. Ahora, si algo no se cumplió, esa condición pesa +0,3.'],
        ['v7 → v13', 'Vuelven los chips del ambiente: cada uno confirma o marca como fallida una condición.'],
        ['v13 → v17', '"¿Cómo te sentiste?" pasa de la pantalla de fin a Tu experiencia, junto a las otras preguntas.']
      ] },
    { id: 'cambio6', tipo: 'cambio', n: 6, nombre: 'Tus recorridas', titulo: 'De una onda linda a una que se lee',
      capturas: [['v12-archivo', 'v12', 'onda 3D'], ['v15-archivo', 'v15', 'gráfico'], ['v16-archivo', 'v16', 'más aire']],
      porque: [
        ['v12 → v15', 'Queda un gráfico con una sola regla: cuanto más arriba la foto, mejor respiraste que la calle promedio de CABA.'],
        ['v15 → v16', 'El aviso lima competía con el gráfico. El gráfico crece para que ninguna foto pise su porcentaje.'],
        ['v16 → v21', 'Sin ejemplos: sin recorridas, el archivo muestra un lugar vacío con "+".']
      ] },
    { id: 'cambio7', tipo: 'cambio', n: 7, nombre: 'Menú y challenge', titulo: 'Lo que no es salir a correr, a un toque',
      capturas: [['v15-menu', 'v15', 'menú en curva'], ['v11-challenge', 'v11', 'letras en Caballito'], ['v17-dibujo', 'v17', 'dibujá una figura'], ['v18-challenge-completo', 'v18', 'cierre propio']],
      porque: [
        ['Menú (v15)', 'Las opciones sobre la curva de una pista, del lado del pulgar. El racional vive acá.'],
        ['Challenge (v11 → v18)', 'Empieza fijo en Primera Junta, donde la grilla dibuja bien las letras. En la v13 se abre a toda la Ciudad, en la v17 se dibuja una figura y en la v18 terminarlo tiene su pantalla.']
      ] },

    { id: 'meta', tipo: 'meta' }
  ];
  const CAMBIOS = PARADAS.filter(p => p.tipo === 'cambio');
  const indice = id => PARADAS.findIndex(p => p.id === id);

  /* ---------- 2. Piezas ---------- */
  const coma = n => String(n).replace('.', ',');
  const lista = (items, fn) => items.map(fn).join('');
  const mas = b => `
    <details class="rac-mas">
      <summary><span>${b.titulo}</span><span class="rac-mas__signo" aria-hidden="true"></span></summary>
      ${lista(b.items, ([t, x]) => `<p><b>${t}</b>${x}</p>`)}
    </details>`;

  const BLOQUES = {
    linea: b => `<ol class="rac-linea">${lista(b.items, ([f, t, x]) => `<li><span class="rac-linea__fecha">${f}</span><b>${t}</b><p>${x}</p></li>`)}</ol>`,
    descartes: b => `
      <section class="rac-bloque"><h3 class="rac-subtitulo">${b.titulo}</h3>
        <ul class="rac-descartes">${lista(b.items, ([t, x]) => `<li>${icono('cerrar')}<div><b>${t}</b><span>${x}</span></div></li>`)}</ul></section>`,
    criterio: b => `<div class="rac-criterio">${lista(b.items, ([t, x]) => `<div><span>${t}</span><b>${x}</b></div>`)}</div>`,
    resultado: () => `
      <section class="rac-resultado">
        <span class="rac-sello">Dato calculado</span>
        <p class="rac-resultado__veredicto">Se confirma</p>
        <div class="rac-resultado__cifras">
          <div><b>51,7</b><span>senderos</span></div>
          <div class="rac-resultado__vs">+7,3</div>
          <div><b>44,4</b><span>resto</span></div>
        </div>
        <p class="rac-resultado__nota">Índice de respirabilidad promedio por km, en toda la red.</p>
      </section>`,
    barras: b => `
      <section class="rac-bloque"><h3 class="rac-subtitulo">${b.titulo}</h3>
        <div class="rac-leyenda"><span class="rac-leyenda__a">${b.leyenda[0]}</span><span class="rac-leyenda__b">${b.leyenda[1]}</span></div>
        ${lista(b.filas, ([n, a, c]) => `
          <div class="rac-barra">
            <span class="rac-barra__nombre">${n}<b class="${a > c ? 'gana' : 'pierde'}">${a > c ? '+' : '−'}${coma(Math.abs(a - c).toFixed(1))}</b></span>
            <span class="rac-barra__riel"><i class="a" style="width:${a}%"></i></span>
            <span class="rac-barra__riel"><i class="b" style="width:${c}%"></i></span>
          </div>`)}
        <p class="rac-pie">${b.nota}</p></section>`,
    mas,
    nota: b => `<p class="rac-nota">${b.texto}</p>`,
    cifras: b => `<div class="datos-fila datos-fila--grandes rac-cifras">${lista(b.items, ([v, t]) => `<div class="dato"><b>${v}</b><span>${t}</span></div>`)}</div>`,
    capas: b => `
      <section class="rac-bloque"><h3 class="rac-subtitulo">${b.titulo}</h3>
        <ul class="rac-capas">${lista(b.items, ([n, que, cuando, como]) => `
          <li><div><b>${n}</b><span>${que}</span></div><div class="rac-capas__dato"><em>${cuando}</em><span>${como}</span></div></li>`)}</ul></section>`,
    formula: () => `
      <section class="rac-formula">
        <span class="rac-sello rac-sello--claro">Índice de respirabilidad · 0 a 100 por tramo</span>
        <div class="rac-formula__suma"><span>vegetación</span><i>+</i><span>aire</span><i>+</i><span>silencio</span><i>+</i><span>poco tránsito</span></div>
        <div class="rac-formula__div">÷ 4</div>
        <p>No cambia con tus preferencias: ellas solo deciden qué camino se elige.</p>
      </section>`,
    pasos: b => `
      <section class="rac-bloque"><h3 class="rac-subtitulo">${b.titulo}</h3>
        <ol class="rac-pasos">${lista(b.items, ([t, x]) => `<li><b>${t}</b><span>${x}</span></li>`)}</ol></section>`,
    objetivos: b => `
      <section class="rac-bloque"><h3 class="rac-subtitulo">${b.titulo}</h3>
        <div class="rac-objetivos">${lista(b.items, ([o, f, r]) => `<div><b>${o}</b><span>${f}</span><em>recomienda ${r}</em></div>`)}</div></section>`,
    aprende: b => `
      <section class="rac-bloque"><h3 class="rac-subtitulo">${b.titulo}</h3>
        <div class="rac-aprende">${lista(b.items, ([r, p]) => `<div><span>${r}</span><b>${p}</b></div>`)}</div>
        <p class="rac-pie">${b.nota}</p></section>`,
    sistemas: b => `
      <div class="rac-sistemas">${lista(b.items, ([v, n, d, f, a]) => `
        <div class="rac-sistema" style="--f:${f};--a:${a}">
          <span class="rac-sistema__muestra"><i></i></span>
          <b>${v} · ${n}</b><span>${d}</span><code>${f} · ${a}</code>
        </div>`)}</div>`,
    paleta: b => `
      <section class="rac-bloque"><h3 class="rac-subtitulo">${b.titulo}</h3>
        <div class="rac-paleta">${lista(b.items, ([n, c]) => `<div><i style="background:${c}"></i><b>${n}</b><code>${c}</code></div>`)}</div></section>`,
    ia: b => `
      <div class="rac-ia">${lista(b.items, x => `
        <article class="rac-ia__tarea">
          <header><span class="ia__etiqueta">${icono('ia')}${x.nombre}</span><code>${x.modelo}</code></header>
          <dl>
            <dt>Recibe</dt><dd>${x.entra}</dd>
            <dt>Devuelve</dt><dd>${x.sale}</dd>
            <dt>Límites</dt><dd>${x.control}</dd>
            <dt>Si falla</dt><dd>${x.falla}</dd>
          </dl>
        </article>`)}</div>`
  };

  /* ---------- 3. Pantallas ---------- */
  const siguiente = i => {
    const p = PARADAS[i + 1];
    if (!p) return null;
    if (p.tipo === 'km') return `Km ${p.km} · ${KM[p.km - 1].nombre}`;
    if (p.tipo === 'versiones') return 'Las versiones';
    if (p.tipo === 'cambio') return `Cambio ${p.n} · ${p.nombre}`;
    if (p.tipo === 'meta') return 'La meta';
    if (p.tipo === 'mapa') return 'Empezar el recorrido';
    return null;
  };
  const progreso = (n, total) => `<div class="rac-progreso" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < n ? 'hecho' : ''}"></i>`).join('')}</div>`;
  const rotulo = (marca, texto) => `<p class="rac-rotulo"><b>${marca}</b>${texto}</p>`;

  function portada() {
    return `
      <div class="rac-portada">
        <svg class="rac-portada__ruta" viewBox="0 0 300 380" aria-hidden="true">
          <path class="rac-portada__sombra" d="M24 356 C 24 300, 120 312, 112 262 S 40 214, 64 168 S 210 150, 218 112 S 150 52, 178 24 L 236 24"/>
          <path class="rac-portada__linea" pathLength="1" d="M24 356 C 24 300, 120 312, 112 262 S 40 214, 64 168 S 210 150, 218 112 S 150 52, 178 24 L 236 24"/>
          <circle class="rac-portada__punto" cx="24" cy="356" r="7"/>
          <path class="rac-portada__bandera" d="M236 24 V-4 H262 L254 6 L262 16 H236"/>
        </svg>
        <span class="rac-portada__largada">Largada · v1</span>
        <span class="rac-portada__meta">Meta · 1 de diciembre</span>
      </div>
      <span class="etiqueta-challenge">Racional</span>
      <h1 class="titulo rac-portada__titulo">Nuestro recorrido</h1>
      <p class="rac-bajada rac-bajada--clara">Lo que no se ve en la app: cada decisión que tomamos para llegar hasta acá, con sus datos.</p>
      <p class="rac-portada__datos">22 versiones · 67.962 tramos de calle · 1 hipótesis</p>`;
  }

  function mapa() {
    const filas = [
      ...KM.map(k => ({ id: 'km' + k.km, marca: k.km, titulo: k.nombre, texto: k.resumen })),
      { id: 'versiones', marca: '22', titulo: 'Las versiones', texto: 'De la v1 a la v22, en tres tramos', extra: true },
      { id: 'cambio1', marca: icono('repetir'), titulo: 'Cómo cambió el diseño', texto: 'Siete pantallas, antes y después', extra: true },
      { id: 'meta', marca: icono('check'), titulo: 'La meta', texto: 'Lo que nos queda por correr', meta: true }
    ];
    return `
      ${rotulo('Mapa', 'del recorrido')}
      <h1 class="titulo">Siete kilómetros y una meta</h1>
      <p class="rac-bajada">Tocá un tramo para ir directo.</p>
      <ol class="rac-mapa">${lista(filas, f => `
        <li class="${f.extra ? 'rac-mapa--extra' : ''}${f.meta ? ' rac-mapa--meta' : ''}">
          <button type="button" data-rac-ir="${f.id}"><span class="rac-mapa__marca">${f.marca}</span>
            <span class="rac-mapa__textos"><b>${f.titulo}</b><span>${f.texto}</span></span>${icono('derecha')}</button>
        </li>`)}</ol>`;
  }

  function km(p) {
    return `
      ${progreso(p.km, 7)}
      ${rotulo('Km ' + p.km, KM[p.km - 1].nombre)}
      <h1 class="titulo">${p.titulo}</h1>
      <p class="rac-bajada">${p.bajada}</p>
      ${lista(p.bloques, b => BLOQUES[b.t](b))}`;
  }

  function versiones(p) {
    return `
      ${rotulo('Versiones', 'de v1 a v22')}
      <h1 class="titulo">${p.titulo}</h1>
      <p class="rac-bajada">${p.bajada}</p>
      ${lista(p.grupos, (g, i) => `
        <details class="rac-tramo" ${i === 2 ? 'open' : ''}>
          <summary><span class="rac-tramo__n">${i + 1}</span><span class="rac-tramo__textos"><b>${g.nombre}</b><span>${g.rango} · ${g.fechas}</span></span><span class="rac-mas__signo" aria-hidden="true"></span></summary>
          <ol class="rac-versiones">${lista(g.items, ([v, x]) => `<li><b>${v}</b><span>${x}</span></li>`)}</ol>
        </details>`)}`;
  }

  function cambio(p) {
    return `
      ${progreso(p.n, CAMBIOS.length)}
      ${rotulo('Cambio ' + p.n, p.nombre)}
      <h1 class="titulo">${p.titulo}</h1>
      <div class="rac-capturas" tabindex="0" aria-label="Capturas de cada versión">${lista(p.capturas, ([img, v, x]) => `
        <figure><img src="datos/racional/${img}.jpg" alt="${p.nombre} en la ${v}: ${x}" loading="lazy" width="360" height="780"><figcaption><b>${v}</b>${x}</figcaption></figure>`)}</div>
      <section class="rac-bloque"><h3 class="rac-subtitulo">Por qué cambió</h3>
        <ol class="rac-porque">${lista(p.porque, ([d, x]) => `<li><b>${d}</b><span>${x}</span></li>`)}</ol></section>`;
  }

  function meta() {
    return `
      ${rotulo('Meta', '1 de diciembre')}
      <h1 class="titulo">Toda la Ciudad, calle por calle</h1>
      <div class="datos-fila datos-fila--grandes rac-cifras">
        <div class="dato"><b>48</b><span>barrios</span></div><div class="dato"><b>67.962</b><span>tramos</span></div><div class="dato"><b>+7,3</b><span>puntos senderos</span></div>
      </div>
      <p class="rac-bajada">RESPIRA no te dice cuánto correr: te dice por dónde se respira mejor. Empezamos comparando comunas y, en 22 versiones, llegamos a la calle, que es donde el runner decide.</p>
      <section class="rac-bloque"><h3 class="rac-subtitulo">Lo que nos queda por correr</h3>
        <ul class="rac-pendientes">
          <li>Una fuente médica para la época de polen de cada especie.</li>
          <li>Tránsito según la hora: el dataset de colectivos ya tiene franjas.</li>
          <li>NO2 medido a nivel de calle para validar el satélite.</li>
          <li>Probar la hipótesis con recorridos reales de runners.</li>
        </ul></section>
      <p class="rac-creditos">Paulina Artola · Emma Sangra · Malena Sciaroni Bouer<br>Racional armado con ayuda de IA a partir del repo y revisado por el equipo.</p>`;
  }

  /* ---------- 4. Navegación interna ----------
     Cada parada reemplaza el contenido de la pantalla. "Volver" (botón o Esc) va a la parada anterior;
     desde la portada, sale del racional como cualquier pantalla. */
  let actual = 0;
  const pantalla = () => $('#racional');

  function mostrarParada(i, { atras = false } = {}) {
    actual = Math.max(0, Math.min(PARADAS.length - 1, i));
    const p = PARADAS[actual], pant = pantalla();
    const html = { portada, mapa, km, versiones, cambio, meta }[p.tipo](p);
    pant.classList.toggle('racional--portada', p.tipo === 'portada');
    const contenido = $('#racional-contenido');
    contenido.innerHTML = html;
    contenido.scrollTop = 0;
    contenido.classList.remove('rac-entra', 'rac-entra--atras'); void contenido.offsetWidth;
    contenido.classList.add(atras ? 'rac-entra--atras' : 'rac-entra');
    const s = p.tipo === 'portada' ? 'Empezar el recorrido' : p.tipo === 'meta' ? 'Volver al mapa' : siguiente(actual);
    $('#racional-siguiente').innerHTML = `${s} ${icono('derecha')}`;
  }

  $('#racional-siguiente').addEventListener('click', () => {
    const p = PARADAS[actual];
    mostrarParada(p.tipo === 'meta' ? indice('mapa') : actual + 1);
  });
  $('#racional-contenido').addEventListener('click', e => {
    const b = e.target.closest('[data-rac-ir]');
    if (b) mostrarParada(indice(b.dataset.racIr));
  });
  // Volver: dentro del racional, una parada para atrás (el encabezado se arma en app.js con [data-volver])
  pantalla().addEventListener('click', e => {
    if (!e.target.closest('[data-volver]') || actual === 0) return;
    e.stopPropagation();
    const p = PARADAS[actual];
    mostrarParada(p.tipo === 'km' && p.km === 1 || p.tipo === 'versiones' || p.tipo === 'meta' || (p.tipo === 'cambio' && p.n === 1) ? indice('mapa') : actual - 1, { atras: true });
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || estado.pantalla !== 'racional' || actual === 0) return;
    e.stopImmediatePropagation(); e.preventDefault();
    pantalla().querySelector('[data-volver]').click();
  }, true);

  alMostrar.racional = () => mostrarParada(0);
})();
