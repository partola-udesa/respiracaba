# Prototipo funcional v22 — Racional: "Nuestro recorrido" (1 de diciembre de 2026)

Copia fija de la app a partir de v21.

## Qué cambia respecto de v21

**Sección "Racional"** (`racional.js`, `index.html` → `#racional`, `estilos.css` → sección v22, `datos/racional/`)
- Pedido de la cátedra: las decisiones del proyecto, explicadas en detalle. Solo se entra desde el **menú** ("Racional · Nuestro recorrido"); no está en el inicio.
- Flujo (19 paradas, una por pantalla, con botón "siguiente" abajo y "volver" a la parada anterior):
  portada → mapa del recorrido → Km 1 La salida → Km 2 La hipótesis → Km 3 Los datos → Km 4 El algoritmo → Km 5 El usuario → Km 6 El diseño → Km 7 La IA → Las versiones (v1 a v22 en tres tramos) → 7 cambios de pantalla con capturas → la meta. Desde el mapa se puede ir directo a cualquier tramo.
- Contenido tomado del frame **"Racional"** de Figma (`respiracaba`, página "prototipo funcional") y revisado dato por dato contra `decisiones.md`, los readmes de v1 a v21 y el código. Lo corregido y lo sacado está en `decisiones.md` (entrada del 1/12).
- **La IA, sin caja negra:** cada pedido a la IA (nivel, explicación del recorrido, chat y dictado) muestra qué recibe, qué devuelve, qué límites tiene (lo que fija la app y lo que le pide el prompt) y qué pasa si falla. También lo que se le corrigió y lo que no se le dio.
- **Datos:** cada capa con qué aporta, de qué año es y cómo se cruza con el tramo (árboles a 15 m, plazas a 20 m, colectivos a 12 m, píxel de NO2 de ~1 km…).
- **Diseño:** las mismas piezas de la app (crema, lima para lo que se toca, tinta para leer, superficie oscura en la portada y en la fórmula), sin los códigos y adornos del frame de Figma. Las capturas de versiones anteriores son las del frame (28 imágenes, 360 px de ancho, ~1,3 MB).

**La hipótesis, probada** (`codigo/probar_hipotesis.py` → `datasets_procesados/red_respirabilidad__prueba_hipotesis.csv`)
- En Figma figuraba "por correr". Con la red y los datasets del repo: **se confirma**, senderos 51,7 contra 44,4 del resto (+7,3). La diferencia sale del aire y del poco tránsito; la vegetación y el silencio no ganan. La pantalla del Km 2 muestra el resultado, de dónde sale y cómo leerlo.

**Documentación del repo**
- `decisiones.md`: entradas que faltaban (cambio de vivienda a runners, sistema "Vidrio claro", v9 a v15, la búsqueda en texto libre que salió en la v13) y la de v22; pendientes actualizados.
- `readme.md`: resultado de la hipótesis, link público, curvas de nivel en las fuentes, mapa de OpenStreetMap (decía CARTO), estado de "Contalo con tus palabras" (fuera de la interfaz desde la v13) y cómo correr la prueba.
- `datasets/diccionario.md`: el procesado de la hipótesis y las curvas de nivel en el índice. `prompts/prompts_v5.md`: estado de la tarea `busqueda`.

**Sin verificar en el repo (no se muestra):** la largada del 5 de agosto y los 118 días, la comparación con apps de Londres y algunos motivos atribuidos a devoluciones.

## Pruebas
- Las 19 paradas, una tras otra, sin errores; las 27 capturas cargan. "Volver" va a la parada anterior y desde la portada sale del racional. Entrada desde el menú.
- Capturas a 393 px de ancho de cada pantalla.

## Pendiente
- Que el equipo confirme los textos (y, si quieren, la fecha de largada para recuperar la cuenta de días).
- Si se aprueba: unir a `main` y copiar a `app/` (se publica en Vercel).

---

# Prototipo funcional v21 — archivo vacío con "+" y recorridos largos sin cuelgue (30 de noviembre de 2026)

Copia fija de la app a partir de v20.

## Qué cambia respecto de v20

**"Tus recorridas" sin ejemplos** (`archivo.js`, `estilos.css`, `app.js` → abanico del inicio)
- Antes, mientras el runner tenía menos de 8 recorridas, el archivo se completaba con 12 recorridos de ejemplo (fotos de Figma) que parecían salidas suyas. Ahora solo muestra las recorridas del runner.
- Sin ninguna, el gráfico muestra la cápsula de la primera recorrida por completar: contorno punteado, un "+" y "Tu primera" debajo, sobre la línea de la calle promedio de CABA. Abajo: "Tu primera recorrida · Tocá el + y armá un recorrido." Tocarla (o Enter) lleva a armar un recorrido.
- Sin recorridas se ocultan "Deslizá y tocá la foto…" y los botones "Tus corridas / Tu ranking". En el inicio, la tarjeta "Tus recorridas" muestra la misma cápsula con "+".
- Como todas las fotos son del runner, se sacan las etiquetas "Ejemplo" y "Tuyo" y el punto verde de "propia".

**Circular de 40 km: la app volvía al inicio** (`red.js` → `camino`, `puntoA`)
- Problema: con un trayecto circular largo (40 km), las esquinas del triángulo de la vuelta caían a ~10 km de la partida, fuera de la Ciudad, donde no hay calles. El camino hacia "ninguna esquina" no terminaba nunca y llenaba la memoria: en la compu daba error ("Invalid array length") y en el celular Safari recargaba la página, que arrancaba otra vez en el inicio.
- Ahora, si un punto de la vuelta cae fuera de la red, se acerca hacia la partida hasta encontrar calles (a menos de 400 m); si no hay, esa dirección se descarta. Y el cálculo de un camino sin esquina de llegada devuelve "sin camino" en vez de seguir.
- Prueba: vueltas de 5, 20, 30, 40 y 42 km desde Parque Centenario, Parque Lezama y Parque Avellaneda: siempre 3 opciones, en menos de 0,3 s. A 40 km desde el centro de la Ciudad las opciones pueden quedar más cortas (30–37 km): no entra un triángulo de 40 km sin salir de CABA.

## Pendiente
- Probar en el celular: el archivo vacío y un circular de 40 km.
- Si se aprueba: unir a `main` (se publica en Vercel).

---

# Prototipo funcional v20 — el dictado ya no inventa texto en el silencio (30 de noviembre de 2026)

Copia fija de la app a partir de v19.

## Qué cambia respecto de v19

**Whisper: sin frases inventadas** (`api/ia.js` → `transcribir`; `app.js` → `conectarDictado`)
- Problema: con el dictado por Whisper, a veces aparecía texto que nadie había dicho. Whisper, entrenado con videos, completa el silencio o el ruido con frases típicas: en las pruebas, un audio en silencio y otro con ruido devolvían "Gracias.".
- **Modelo:** pasa de `whisper-large-v3-turbo` a `whisper-large-v3`. El turbo siempre decía que había voz (probabilidad de "sin voz" = 0); el completo da ~0,6–0,7 en silencio o ruido y ~0 con voz. Además es más preciso, un poco más lento.
- **Servidor:** pide los fragmentos con su probabilidad de "sin voz" (`verbose_json`, `temperature` 0), descarta los que pasan de 0,5 y, si lo único que queda es una frase típica inventada ("Gracias.", "Gracias por ver el video", "Suscribite", "Subtítulos…") y el audio tenía partes dudosas, no devuelve nada.
- **Celular:** mientras graba, la app mide el volumen. Si nunca pasa de un mínimo, no manda el audio y avisa "No escuchamos tu voz. Probá de nuevo, más cerca del micrófono.". Si el medidor no puede funcionar en ese navegador, manda el audio igual y decide el servidor.
- Prueba con la clave real: frase clara → igual que antes; "Lindo" → "Lindo."; silencio y ruido → vacío (antes "Gracias."). Con volumen simulado: sin voz no se manda nada; con voz, sí.

## Pendiente
- Probar el dictado en el celular, hablando en la calle (con ruido) y en silencio.
- Si se aprueba: unir a `main` (se publica en Vercel).

---

# Prototipo funcional v19 — el challenge arranca vacío (30 de noviembre de 2026)

Copia fija de la app a partir de v18.

## Qué cambia respecto de v18

**El challenge sin palabra de ejemplo** (`app.js` → sección 16)
- Antes, si el runner todavía no había elegido una palabra, el challenge arrancaba con "LOVE" y calculaba sus letras y el mapa. Ahora arranca vacío: el campo "TU PALABRA" queda para completar, no hay letras ni mapa, y el botón dice "Escribí tu palabra para empezar". Al escribir una palabra (o tocar una sugerencia de "Probá:") se arma como siempre.
- Quien tenía "LOVE" guardado sin ninguna letra hecha (la palabra de ejemplo quedaba guardada al calcular sus letras) también ve el challenge vacío. Si ya corrió alguna letra, su palabra se mantiene.
- Borrar la palabra del campo deja el challenge vacío otra vez. En el menú, sin palabra dice "Elegí tu palabra".
- Prueba: sin nada guardado y con el "LOVE" viejo, el campo vacío, 0 letras, mapa oculto y "Escribí tu palabra para empezar"; al escribir "SOL", 3 letras y "Empezar con la S".

## Pendiente
- Si se aprueba: unir a `main` (se publica en Vercel).

---

# Prototipo funcional v18 — dictado con Whisper en el celular (30 de noviembre de 2026)

Copia fija de la app a partir de v17 (sin `codigo/` ni `datasets/`: el script de subidas y las curvas de nivel ya están en las carpetas del repo).

## Qué cambia respecto de v17

**Dictado con Whisper cuando el navegador no tiene dictado** (`app.js` → `conectarDictado`; `ia.js` → `transcribir`; `api/ia.js` → tarea `transcribir`)
- En el celular, el micrófono del comentario no andaba en muchos casos: el dictado del navegador no existe en Chrome para iPhone ni en los navegadores dentro de otras apps (WhatsApp, Instagram), y en Safari de iPhone depende de que el dictado de iOS esté activado.
- Ahora se usa primero el dictado del navegador (si existe) y, si no está o falla porque el servicio no está disponible (`service-not-allowed`, `network`, `language-not-supported`, `audio-capture`), la app **graba el audio** (MediaRecorder: `audio/webm` en Android, `audio/mp4` en iPhone) y lo manda a la tarea `transcribir` de `api/ia.js`, que lo pasa a **Whisper en Groq** (`whisper-large-v3-turbo`, en español; se puede cambiar con `GROQ_MODEL_VOZ`). Usa la misma clave `GROQ_API_KEY`.
- Interacción: tocar el micrófono → "Grabando… tocá de nuevo para terminar." → tocar de nuevo → "Pasando tu voz a texto…" → el texto se suma al comentario. Se corta solo a los 2 minutos. Si el dictado del navegador falla, el aviso dice "Tocá de nuevo el micrófono para dictar." y el próximo toque graba con Whisper.
- El audio no se guarda: va a Groq, vuelve el texto y se descarta. Límite: 3 MB de audio (~3 minutos), por debajo del límite de 4,5 MB de las funciones de Vercel.
- Prueba en Chrome, simulando un iPhone sin dictado (micrófono y servidor simulados): graba, manda el audio como `audio/mp4` a `transcribir` y el texto vuelve al comentario. Falta probarlo con la clave real (solo funciona publicado en Vercel o con `vercel dev`; la clave de `app/.env.local` está vencida).

**Programar para más tarde: el pronóstico llega hasta el día de la salida** (`app.js` → `climaDeLaSalida`, `#fecha`)
- Antes se pedían siempre 3 días de pronóstico a Open-Meteo y la fecha no tenía límite: una salida programada para dentro de 4 días o más (o para una fecha pasada) quedaba sin clima ni viento, sin aviso (el polen dejaba de tener en cuenta el viento y el detalle no mostraba temperatura).
- Ahora la fecha va de hoy a dentro de 15 días (el pronóstico hora por hora de Open-Meteo llega a 16) y se piden los días necesarios hasta la salida. Si se escribe una fecha fuera de ese rango, "Elegí un día entre hoy y dentro de 15 días.". Si igual no hay pronóstico para esa hora, el detalle muestra "Sin pronóstico para esa hora" (no en las letras y dibujos del challenge, que no piden pronóstico).
- Prueba: salida a 2 días → clima de esa hora; a 10 días → clima de esa hora (antes, nada); a 20 días → sin pronóstico; fecha escrita a mano a 30 días → error.
- Sigue sin cambiar con la hora: el tránsito (promedio de día hábil entre mañana y tarde) y el aire (promedio de varios meses). El dataset de colectivos tiene franjas horarias y fin de semana: usarlo implica volver a generar la red.

**Inicio y logo del challenge** (`index.html` → `#inicio` y símbolo `i-letra`)
- El challenge tiene un ícono nuevo: un corredor hecho con dos ondas (brazos y piernas) y un punto (la cabeza), en línea como los demás íconos. Reemplaza a la "A+" en el inicio y en el menú.
- En el inicio, "Armá tu recorrido" sigue horizontal y a todo el ancho; debajo, "Tus recorridas" y "Respira challenge" quedan con el mismo peso, verticales y una al lado de la otra. Cada una lleva una imagen al pie de la misma altura: el abanico de fotos (5, antes 9) y el corredor grande en lima sobre verde oscuro. Textos más cortos: "Mirá tus salidas y repetí la que quieras." y "Escribí una palabra o dibujá una figura corriendo.".

**"¡Terminaste el challenge!"** (`index.html` → `#challenge-completo`; `app.js` → sección 16a)
- Al guardar la corrida de la última letra de la palabra, en lugar de "Recorrido guardado" aparece una pantalla propia: el corredor del challenge (entra corriendo), "¡Terminaste el challenge, [nombre]!", "Escribiste LUZ corriendo por la Ciudad.", las letras, un mapa de la Ciudad con cada letra donde se corrió y los datos (km en total, letras y días desde la primera letra). Botones: "Escribir otra palabra" (lleva al challenge con el campo de la palabra listo para escribir) y "Volver al inicio".
- Con un dibujo: "¡Dibujaste tu figura corriendo!", el mapa con el recorrido y km, parecido y respirabilidad; el botón es "Dibujar otra figura".
- Prueba: palabra LUZ con dos letras hechas; al guardar la tercera, "¡Terminaste el challenge, Paula!" con 7,2 km, 3 letras y 3 días. Un rayo dibujado: 4,0 km, 91 % de parecido, 61 % respirable.

## Pendiente
- Probar el dictado en el celular, con la dirección de prueba de Vercel de la rama `whisper`: iPhone con Safari y con Chrome, y Android con Chrome.
- Renovar la clave de `app/.env.local` para poder probar la IA con `vercel dev`.
- Si se aprueba: sumar la entrada en `decisiones.md` (el dictado con Whisper estaba fuera de alcance desde el 3/11/2026), la tarea en `prompts/` y el readme, y unir a `main`.

---

# Prototipo funcional v17 — dibujá una figura en el challenge, trayectos que se repiten exactos y ajustes al terminar (30 de noviembre de 2026)

Copia fija de la app a partir de v16.

## Qué cambia respecto de v16

**Challenge: dibujá una figura** (`app.js` → sección 16b; `red.js` → `armarLetra` con `altos`)
- Arriba del challenge, "Palabra | Dibujo". En "Dibujo": un lienzo para dibujar con el dedo o el mouse (uno o varios trazos, "Deshacer" y "Borrar"), el largo (2, 3, 5 u 8 km) y las mismas opciones de dónde (toda la Ciudad, cerca de mí o un lugar).
- "Armar mi recorrido": el dibujo se simplifica a pocos vértices (Ramer-Douglas-Peucker) y va al mismo algoritmo de las letras, que prueba cientos de lugares y giros y elige el que mejor lo dibuja con calles reales y, entre esos, el más respirable. El tamaño sale de los km: alto de la figura = km / (largo de la figura × 1,15 por seguir la grilla).
- Se ve "Tu dibujo" al lado de "Tu recorrido" (el mapa girado para que la figura quede derecha), con km, cuánto se parece y la respirabilidad. "Correr mi dibujo" lo abre como un recorrido más ("Tu dibujo · Respira challenge"; `abrirFigura`, compartido con las letras). El último dibujo queda en el teléfono (`respira-dibujo`).
- Prueba (3 km, toda la Ciudad): estrella 4,2 km y 89 % de parecido; corazón 3,0 km y 90 %; rayo 3,5 km y 92 %. Las figuras con puntas agudas salen más largas que lo pedido (hay que ir y volver por la grilla) y las curvas, escalonadas.

**El trayecto de una corrida se repite sin cambios** (`red.js` → `recorridoGuardado`; `app.js` → `repetirDirecto`)
- Antes solo se guardaba el trazo (48 puntos para la miniatura) y al repetir se calculaba de nuevo un camino que pasara cerca: podía tomar otra cuadra. Ahora cada corrida guarda en el teléfono (`respira-corridas`) el **trayecto exacto** (`ruta`: el número de cada tramo de calle en orden; negativo = al revés) y la **firma de la red de calles** (`red`: fecha de generación y cantidad de tramos). Al repetir se arma con esos mismos tramos, después de comprobar la firma y que sea un camino continuo; solo se actualizan clima, polen y viento. Ni el nivel ni las condiciones lo cambian.
- Corridas guardadas antes de este cambio, o si la red de calles cambia de versión: se sigue el trazo (aproximado), como antes.
- Ejemplos del archivo: la primera vez se arma la vuelta y se toma la opción 1; ese trayecto queda guardado (`respira-rutas-ejemplo`) y las veces siguientes se repite igual.
- Prueba: las tres opciones de una vuelta de 5 km (Parque Centenario) y de un trayecto Plaza Italia → Planetario, guardadas y repetidas con otro nivel en el perfil, salen idénticas tramo por tramo.

**Al terminar el recorrido**
- "¿Cómo te sentiste?" sale de "Tu recorrido completado" y va primera en "Contanos un poco más de tu experiencia", junto con las demás preguntas (sigue siendo opcional).
- El ritmo se muestra en minutos y segundos ("5:30 min/km"), en "Tu recorrido completado" y en el detalle; antes salía "4.5:00" y no entraba en el casillero.
- Con una letra o un dibujo, el mapa de "Tu recorrido completado" se gira para que la figura quede derecha y tapaba la pantalla entera; ahora va dentro de un marco de 200 px (`.mapa__girable`). La respirabilidad ya no arranca en "-2 %" al contar hacia arriba.

## Pendiente
- Probar el dibujo con el equipo: ¿se entiende que se dibuja con el dedo?, ¿el tamaño en km alcanza?, ¿el porcentaje de parecido coincide con lo que se ve?
- Trayectos guardados: guardar las esquinas (coordenadas) en lugar del número de tramo, para que sobrevivan a una red de calles nueva.
- Pendientes de v16 (abajo).
- Si el equipo lo aprueba: pasarlo a Figma, sumar la entrada en `decisiones.md`, los prompts en `prompts/` y copiar a `app/`.

---

# Prototipo funcional v16 — repetir desde "Tus recorridas", recomendado implícito y nivel con preguntas (29 de noviembre de 2026)

Copia fija de la app a partir de v15.

## Qué cambia respecto de v15

**"Repetí un trayecto" se une a "Tus recorridas"**
- Sale la pantalla "Repetí un trayecto" (tarjeta del inicio, opción del menú y `alMostrar.repetir`): se repite desde "Tus recorridas", tocando la foto del centro, como ya se podía en v15. En el inicio queda una sola tarjeta: "Tus recorridas · Tu archivo de salidas: miralas, comparalas y repetí la que quieras".
- La pantalla "Tus recorridas" mantiene el formato de v15 (gráfico de fotos, "Tus corridas" y "Tu ranking"). Se probó un formato de fichas apiladas y se descartó.
- Ajustes de legibilidad en "Tus recorridas":
  - Sale la leyenda debajo del título ("Cada recorrida que terminás suma una foto…").
  - La instrucción para repetir deja de ser un aviso lima: queda como nota gris con el ícono ("Deslizá y tocá la foto del centro para repetir ese recorrido.").
  - Nada se superpone: el gráfico pasa de 290 a 340 px de alto y las fotos se alejan como máximo 76 px de la línea de CABA (antes 92), así cada foto con su % y su fecha entra completa y el gráfico queda centrado en la línea. "↑ Respiraste mejor" va arriba del gráfico; "↓ Respiraste peor" y la referencia "- - - Calle promedio de CABA · 45%" van abajo, afuera de donde se mueven las fotos. La fecha debajo de cada foto tiene fondo, así la línea punteada no la cruza.
  - Debajo de la foto del centro salen el % respirable y el "± vs. CABA" (el % ya está arriba de la foto): quedan km y minutos.

**Menos explicaciones en la interfaz** (solo las necesarias, dos renglones como máximo)
- Salen los subtítulos que repetían el título o se entienden al usar la pantalla: "Completá tu perfil", "Contanos de vos", inicio, "Definí tu recorrido", "Personalizá tus condiciones" y "Tu experiencia"; la nota del cuestionario de nivel; y el aviso del perfil en las condiciones (cada condición marcada ya lleva su etiqueta "Por tu objetivo" o "Por tu nivel").
- Se acortan las que quedan: polen ("Es época de polen de plátano: evitamos calles con muchos de esos árboles."), challenge ("Un recorrido por cada letra, una por día." · "Tocá una letra para correrla." · "En toda la Ciudad."), chat ("Lo que responde la IA es una interpretación, no una medición."), simulación ("Simulación: todavía sin GPS."), foto ("Si no sumás una foto, guardamos el dibujo del recorrido."), fuentes del índice, nota de polen del detalle ("No es una medición de polen ni una evaluación médica.") y los globos ⓘ de nivel y alergias.
- Tarjeta del nivel: sale el párrafo de respaldo y la nota de uso (la etiqueta ya dice "Estimado por la app" o "por la IA"); el aviso de "No sé" queda en una línea ("Con 1 «No sé», no pasamos de 7. Podés cambiarlo cuando lo sepas."). La explicación de la IA baja de 25 a 15 palabras.
- Quedan sin cambios: "Tus datos quedan guardados solo en este teléfono.", el rango de km del campo de distancia, las pistas de gesto (mapa, hoja, deslizar fotos) y "Elegí todas las que correspondan." en alergias.

**Opciones de recorrido con formato de Google Maps** (`app.js` → `dibujarOpciones`; `red.js` → `diversificar`)
- Salen los nombres por rasgo ("Mejor aire", "Más verde", "Más sombra"…): a cada opción se le asignaba la condición en la que era la mejor de las tres aunque ganara por 1 punto. Como en Google Maps, el título dice **por dónde pasa**: "Por Padilla y Av. Estado de Israel" (las dos calles más largas del recorrido, con "Av.", "Dr.", "Gral." abreviados). Ese título también va en el detalle. La IA ya no escribe títulos; si una opción se diferencia, lo dice con el dato.
- Cada opción: **los km en grande**; al lado, el **tiempo** según tu nivel y objetivo en negrita y la **hora de llegada** ("volvés 12:53" en una vuelta) más chica; abajo, en chico, **por dónde pasa**, **subida y terreno** ("Sin subidas · Terreno regular" o "↗ 90 m de subida · Terreno mixto"). Las condiciones elegidas (verde, aire, tránsito…) no van en la lista: están en el detalle del recorrido. A la derecha, el **índice** sobre fondo lima (más intenso en la opción elegida). Sin número de opción; la etiqueta del mapa dice "5,0 km · 36%".
- **La elegida se ve completa, las otras compactas.** Al entrar, la elegida es la primera (la recomendada): km en grande, tiempo y hora de llegada, por dónde pasa, subida con la pendiente máxima ("↗ 284 m de subida (hasta 5 %)"), terreno y polen, y el índice sobre fondo lima. Las otras muestran solo km, tiempo, por dónde pasa e índice; al tocar una, se abre esa y se compacta la anterior.
- Tiempo: ritmo por nivel (principiante 7, intermedio 6, avanzado 5 min/km) y, con el objetivo "correr más rápido", medio minuto menos por km.
- **Opciones más distintas:** dos opciones son "parecidas" si comparten más de la mitad de su largo. Si pasa, la app prueba otras (en una vuelta, hacia otras direcciones; de un punto a otro, pasando por un punto a la izquierda o a la derecha), evitando las calles ya usadas, y solo acepta las de largo razonable. Si aun así no hay tres distintas, completa con las originales. Prueba: vuelta de 1 km en el Parque Centenario y Plaza Italia → Planetario, las opciones comparten como máximo un 41 %.

**"Volver a hacer" desde "Tus recorridas" va directo al recorrido** (`app.js` → `repetirDirecto`; `red.js` → `rehacerRecorrido`)
- Ya no pasa por las tres opciones: abre el recorrido con "Empezar a correr". Una corrida propia se rehace siguiendo su trazo guardado (solo los puntos que caen sobre una esquina, para no desviarse a una calle paralela), con el clima, el polen y el viento de hoy; se llama "Tu recorrido del 27 nov". Un ejemplo (sin trazo) arma la vuelta desde ese lugar con los mismos km y toma la opción 1 ("Vuelta por El Rosedal"). Mientras se prepara, debajo de la foto dice "Preparando tu recorrido…".
- Prueba: un recorrido calculado, guardado con su trazo y rehecho coincide entre 91 y 100 % y tiene el mismo largo (±100 m).

**Opciones de recorrido sin etiqueta "recomendado"** (`app.js`, `calcularRecorridos`)
- El orden es la recomendación: el recomendado pasa a ser el 1 y queda elegido de entrada; el 2 y el 3 siguen en el orden de las preferencias. Sale la leyenda "recomendado" de la lista y la insignia del detalle.
- La IA solo escribe títulos y explicaciones: su "recomendado" ya no reordena la lista que el runner está mirando (antes, sin objetivo en el perfil, podía cambiarlo).

**Perfil sin edad, altura ni peso**
- No cambiaban el recorrido (decisión del equipo del 16/11/2026), así que se sacan del primer ingreso. El componente de ruedas y balanza (`selectores.js`) queda en la carpeta pero ya no se usa.

**El nivel se estima con preguntas y la IA le asigna un número** (`datos.js` → `PREGUNTAS_NIVEL`; `app.js` → sección 7b)
- En lugar de elegir "Principiante / Intermedio / Avanzado", el runner responde cinco preguntas en un bloque: ¿Cuántas veces corrés por semana? · ¿Cuánto podés correr sin parar? · ¿Hace cuánto que corrés? · ¿Hacés otra actividad física? · ¿Por dónde corrés normalmente?
- Cada pregunta lleva su número (se pone lima al responderla) y opciones cortas y parejas en un control segmentado (como "Tus corridas / Tu ranking"); arriba, un contador "2/4". El texto completo de cada opción va a la IA y al lector de pantalla.
- Con las cinco respondidas, la IA estima un **nivel de 1 a 10** (tarea nueva `nivel`) y se muestra en una tarjeta de inferencia con una frase que dice en qué respuestas se basó.
- **El gráfico del nivel** (`reglaNivel` en `app.js`): una línea plana que se eleva en el número del nivel (si es 8, el pico está en el 8), con un punto lima arriba y los números del 1 al 10 abajo, el del nivel resaltado. Sin "8/10". Se usa en el perfil (debajo de "Nivel avanzado") y en la tarjeta de perfil del menú, debajo del objetivo; al abrir el menú la línea se traza. Mientras la IA estima, el pico va y viene por la línea. Se descartó una regla oscura con brillo y perilla.
- La categoría la deriva la app del número (1–3 principiante, 4–7 intermedio, 8–10 avanzado), así nunca se contradicen. Es lo que siguen usando los km sugeridos y el ritmo; a la IA de recorridos y chat se le pasa "7 de 10 (intermedio)".
- Si la IA no responde, el nivel sale de una suma fija (`nivelLocal`: hasta 3 puntos por frecuencia, aguante y antigüedad, y 1 por otra actividad y por superficie, sobre 11; si todavía no corre, 3 como máximo) y la tarjeta dice "Estimado por la app".
- Si el runner cambia una respuesta, se vuelve a estimar.
- **"No sé"** a la derecha de cada pregunta, para quien no conoce el dato. No suma ni resta: el nivel se estima con las demás preguntas (sobre el máximo de las que sí respondió). Como el nivel decide el terreno, se elige lo prudente: si no sabe ni cuántas veces corre ni cuánto aguanta, 3 como máximo; si no sabe una de las dos, 7 como máximo (nunca avanzado sin ese dato). El tope vale también si la IA devuelve más. La tarjeta lo avisa ("Una pregunta quedó en «No sé»: lo estimamos con las demás y, para cuidarte, no pasamos de 7…"). Se puede destildar.

Esquema del modelo (preguntas → IA → nivel → patrón de terreno → costo de cada tramo → recorridos → IA explica): https://claude.ai/artifact/4YQbKPkESEwwjdhBEmKfQ6 (privado: compartirlo desde el menú Compartir de la página).

**Del nivel al recorrido: el terreno** (`datos.js` → `NIVEL_A_RECORRIDO` y `CIRCUITOS_RUNNER`; `red.js` → `cercaniaCircuitos` y `costos`; `app.js` → sección 10b)
- Se suma una quinta pregunta, **¿Por dónde corrés normalmente?** (Todavía no · Vereda · Parques · Tierra; el texto completo, "Por tierra, pasto o con subidas", va a la IA): es la única que mide experiencia en terreno.
- El nivel filtra sobre todo el terreno. Lo calcula la app; la IA solo lo explica:

| Nivel | Terreno mínimo (tramos por debajo cuestan ×3) | Peso de "Terreno regular" | Peso de "cerca de circuitos runner" | Rampas y puentes (costo) | Recomendado |
|---|---|---|---|---|---|
| Principiante (1–3) | 60 (sin tierra, pasto ni adoquín) | ×2 y se marca sola ("Por tu nivel") | 1,5 | ×3 | el de terreno más parejo, sin rampas y cerca de circuitos (manda sobre el objetivo) |
| Intermedio (4–7) | 40 (sin los tramos más rotos) | ×1,3 | 1 | ×1,5 | lo decide el objetivo |
| Avanzado (8–10) | sin límite | ×1 | no cuenta | sin cambio | lo decide el objetivo |

- **Terreno** (dato duro): superficie y estado de cada tramo en OpenStreetMap (asfalto 100, adoquín 50, tierra 40, pasto 35; ver `codigo/construir_red_respirabilidad.py`).
- **Circuitos runner** (criterio del equipo, no dato): 12 circuitos clásicos de CABA (Lagos de Palermo, Rosedal, Costanera Norte…). Cada tramo suma 100 a menos de 500 m de uno y baja hasta 0 a 1,5 km. No hay un dataset abierto de dónde corre la gente.
- **Subidas (dato duro, OpenStreetMap).** `codigo/construir_capa_subidas.py` (en esta carpeta) cruza las vías con la etiqueta `incline` de `datasets/osm_red_peatonal_caba.csv` con los tramos de la red y escribe `datos/subidas.js`: 171 vías, **432 tramos, 7,5 km** de rampas, pasarelas, puentes peatonales y pasos bajo nivel (24 con porcentaje). No regenera la red: es una capa aparte, como `capas.js`, y si falta la app sigue sin ella. Las escaleras (1.226 en OSM) no se suman: el filtro de la red ya las deja afuera, así que ningún recorrido las usa. Cada recorrido informa sus metros de rampas (`subida_m`), que van a la IA y al resumen automático ("Tiene unos 270 m de rampas o puentes peatonales").
- **En el mapa:** un ícono (círculo oscuro con una pendiente lima y una flecha) donde el recorrido elegido pasa por una rampa, pasarela, puente o paso bajo nivel; al pasar el mouse dice "Inclinación: rampa o puente peatonal (≈ 270 m)". Se ve en "Tus recorridos ideales" (sobre la opción elegida), en el detalle y durante la corrida (`mapa.js` → `ICONO_SUBIDA`; `red.js` → `zonasDeSubida`). Los tramos de subida seguidos forman una zona; las de menos de 15 m no se marcan y las que están a menos de 150 m entre sí van en un solo ícono con los metros sumados (en Recoleta, cuatro zonas de una misma pasarela pasaron a dos íconos).
- Prueba (vuelta de 5 km): en Plaza San Martín, Recoleta y Chacarita el recomendado del principiante tiene 0 m de rampas. En Recoleta, la tercera opción del principiante pasa por 272 m de pasarelas (la del avanzado, por 344 m); con un castigo de ×8 bajaba a 171 m sin llegar a cero (son los cruces de avenida en esa dirección), así que se deja ×3.
- **Pendiente de las calles (barrancas): con la altura de la Ciudad.** OSM no marca las barrancas, así que en Belgrano no aparecía ninguna subida. Ahora la capa también usa **"Elevación terreno"** de BA Data (curvas de nivel cada 1 m, de 0 a 26 m, CC-BY 2.5 AR, actualizado el 25-11-2026; copia en `datasets/curvas-de-nivel.csv`). La altura de cada esquina se interpola entre las dos curvas más cercanas; la pendiente del tramo es la diferencia de altura sobre el largo (no se miden tramos de menos de 20 m). Cuenta como subida desde **4 %**: 247 tramos más, 17,5 km en CABA, 2,2 km en las barrancas de Belgrano (Sucre, Zabala, Virrey del Pino y Teodoro García, de 5 a 6 %). Con 3 % se marcaban 45 km, ya con calles casi planas; con 5 % se perdía la mitad de la barranca.
- Prueba en Barrancas de Belgrano (vuelta de 5 km): principiante → recomendado con 0 m de subida; avanzado → opciones con 68 y 286 m de subida, con íconos en la barranca. Para elegir el recomendado del principiante, cada 100 m de subida resta 25 puntos (antes 10: ganaba una opción con 24 m de subida por estar más cerca de un circuito).
- El ícono del mapa dice "Subida de unos 120 m (hasta 6 %)"; si es una rampa de OSM sin porcentaje, solo los metros.
- En "Elegí tus condiciones", el aviso dice "Tu nivel es principiante: evitamos tierra, pasto y adoquines…" y, si hay objetivo, también la regla del objetivo.
- Prueba (vuelta de 5 km desde la Reserva Ecológica): principiante → recomendado el de terreno 73 y cerca de circuitos; avanzado → el más verde, con terreno 62.

**Patrón de interpretación de la IA** (`api/ia.js`)
- Tarea `nivel` (modelo rápido `openai/gpt-oss-20b`, `temperature` 0, `max_tokens` 700, JSON; el servidor revisa que `puntaje` sea un entero de 1 a 10). Rúbrica: el aguante marca la base, la frecuencia la mueve, después antigüedad, otra actividad y superficie; avanzado solo con 2+ veces por semana, más de 30 min y 1 año corriendo; ante la duda, el número más bajo.

```
Sos el asistente de RESPIRA, una app para runners de la Ciudad de Buenos Aires. Con las respuestas de un runner sobre cómo se mueve hoy, estimá su nivel como corredor en una escala de 1 a 10.
De 1 a 3 es principiante, de 4 a 7 es intermedio y de 8 a 10 es avanzado. La app usa el nivel para elegir el terreno del recorrido: a un principiante no le propone tierra, pasto ni adoquines. Por eso, ante la duda, quedate con el valor más prudente.
Leé cada respuesta como una señal, en este orden:
1. Cuánto aguanta sin parar marca la base: menos de 15 minutos → 1 a 3; de 15 a 30 → 3 a 5; de 30 a 60 → 5 a 7; más de 1 hora → 7 a 10.
2. Cuántas veces corre por semana mueve la base: si todavía no corre, el nivel es 3 como máximo; 1 vez resta 1; 2 o 3 veces la deja igual; 4 o más suma 1.
3. Hace cuánto corre: si recién empieza, resta 1; más de 3 años suma 1.
4. Otra actividad física regular suma hasta 1 (da una base física), pero no alcanza para pasar a avanzado.
5. Si corre por tierra, pasto o con subidas, suma hasta 1 (ya conoce el terreno irregular); correr por la vereda no resta.
Avanzado (8 a 10) solo si corre 2 o más veces por semana, aguanta más de 30 minutos y corre hace al menos 1 año. Si las respuestas se contradicen, elegí el número más bajo de los posibles.
Respondé SOLO con un objeto JSON: {"puntaje": número entero de 1 a 10, "explicacion": "una frase de 25 palabras como máximo, dirigida al runner, que diga en qué respuestas te basaste"}.
Reglas: español rioplatense, tuteando, sin tecnicismos. No escribas el número ni la categoría en la explicación: la app ya los muestra. Es una estimación para sugerir distancias, ritmo y terreno, no una evaluación médica ni física: no des consejos de salud.

RESPUESTAS: ${JSON con pregunta → respuesta}
```

- Tarea `recorridos`: recibe `regla_de_nivel` (nivel, regla y terreno mínimo) y los puntajes `terreno_parejo` y `cerca_de_circuitos_runner`. Párrafo nuevo del prompt:

```
Si el CONTEXTO trae "regla_de_nivel", la app ya filtró el terreno según el nivel del runner ("regla" dice cómo): los tramos con puntaje de terreno por debajo de "terreno_minimo" casi no se usan, y si el nivel es principiante el recomendado es el de terreno más parejo. En la explicación del recomendado decí en una frase cómo cumple esa regla, comparando "terreno_parejo" con los otros recorridos (sale de la superficie de las calles en OpenStreetMap: asfalto parejo, adoquín, tierra). "cerca_de_circuitos_runner" sale de una lista de circuitos conocidos que armó el equipo, no de una medición: si lo mencionás, decí "cerca de circuitos donde suelen correr runners". No hables de pendientes ni subidas: la app no tiene ese dato. No digas que un recorrido es seguro ni que evita lesiones.
```

## Pendiente
- Probar la tarea `nivel` con la clave de Groq en Vercel (en local solo se probó la estimación de la app).
- Revisar con el equipo las preguntas del nivel, los umbrales de terreno (60 y 40) y la lista de circuitos runner.
- Revisar con el equipo el umbral de pendiente (4 %) y probar en el celular cómo se ven los íconos de subida.
- Si se aprueba: mover `codigo/construir_capa_subidas.py` a `codigo/` del repo, `datasets/curvas-de-nivel.csv` a `datasets/` (con su entrada en `diccionario.md`) y generar `subidas.js` para `app/datos/`.
- Probar en el celular el gráfico del nivel en el menú (animación al abrir).
- Si el equipo lo aprueba: pasarlo a Figma, sumar la entrada en `decisiones.md`, el prompt en `prompts/` y copiar a `app/`.

---

# Prototipo funcional v15 — menú desplegable (24 de noviembre de 2026)

Copia fija de la app a partir de v14. Exploración: punto medio entre el menú lateral simple (panel crema con lista) y la rueda curva de la referencia.

## Qué cambia respecto de v14
- Arriba a la derecha, el **avatar** se reemplaza por el **ícono de menú** (☰), que abre el menú. El perfil (con la foto) queda como la primera tarjeta del menú (nombre + objetivo · nivel).
- **La app se desenfoca detrás** (velo crema con `backdrop-filter`) y la pantalla se achica un poco, así se entiende que el menú está encima y no es otra pantalla.
- Las opciones se acomodan sobre una **curva, como la curva de una pista**: los íconos quedan del lado del pulgar y las opciones se corren según lo lejos que están del centro (`acomodarCurva()` en `app.js`, `RADIO_CURVA`). Una línea fina dibuja la curva.
- **Dónde estás**: la opción de la pantalla actual tiene el ícono en lima y el nombre en etiqueta; la **píldora oscura** se apoya en la curva a esa altura y sigue al dedo o al mouse.
- Opciones, sin títulos de sección: Inicio, Armá tu recorrido, Repetí un trayecto, Tu archivo y Respira challenge. Solo el challenge lleva una línea abajo: la palabra y las letras que faltan.
- **Tu semana** al pie: km, salidas y respirabilidad promedio desde el lunes (solo corridas propias, `respira-corridas`).
- Se cierra con la ✕ (mismo lugar que el botón ☰, con el aro lima), tocando el fondo, deslizando a la derecha o con Esc.
- No está en Figma: se diseñó con las piezas del sistema (vidrio, lima, superficie oscura).
- **Pin de "Marcá en el mapa" más chico y minimalista**: cabeza redonda oscura con brillo lima y aguja fina (20 × 36 px, antes una gota lima de 48 × 64 que tapaba las calles). La punta de la aguja es el punto elegido; afuera de CABA la cabeza se pone roja.
- **Zoom en todos los mapas**: botones + / − (acercar y alejar) en Marcá en el mapa, Tus recorridos ideales, Recorrido elegido, En recorrido, Completado y Tu palabra en la Ciudad (`RespiraMapa.botonesZoom` en `mapa.js`). En los mapas de pantalla completa van a la derecha, debajo de lo que flota arriba; en los chicos, en la esquina del mapa. Se apagan en el zoom máximo o mínimo. Las miniaturas de las letras del challenge no llevan (son tarjetas para tocar, no mapas para explorar).
- **Tu archivo pasa a ser "Tus recorridas"** (pantalla, tarjeta del inicio y menú), como en la referencia:
  - Texto: "Cuanto más arriba está la foto, mejor respiraste comparado con la calle promedio de CABA", aviso lima "Deslizá y tocá la foto del centro para repetir ese recorrido" y datos "recorridas · lugares · kilómetros".
  - Pestañas **Tus corridas** (por fecha, empieza en la más reciente) y **Tu ranking** (de la más respirable a la menos, empieza en la #1). Reemplazan a "Tu onda" y "Tu respiración": sale la cinta 3D y queda solo el gráfico.
  - Cada foto lleva su % arriba (el del centro en oscuro) y la fecha o el puesto (#1, #2…) abajo, unidas por una línea fina. La altura respecto de la línea punteada es la respirabilidad comparada con la calle promedio de CABA; eje "Respiraste mejor / peor".
  - Abajo: lugar, km, % respirable y **"+8 vs. CABA"** (en ranking, "#1/12").
  - **Tocar la foto del centro repite ese recorrido directo** (sale la ficha del lugar). Tocar otra foto la trae al centro; con teclado, flechas y Enter.

## Pendiente
- Probar en el celular (rendimiento del desenfoque sobre el mapa y el gesto de deslizar).
- Si el equipo lo aprueba: pasarlo a Figma, sumar la entrada en `decisiones.md` y copiar a `app/`.

---

# Prototipo funcional v14 — mapa que abre desde GitHub y "Marcá en el mapa" (24 de noviembre de 2026)

Copia fija de la app a partir de v13.

## Qué cambia respecto de v13

**El mapa ahora carga abriendo la app como archivo (bajada de GitHub)**
- Problema: OpenStreetMap pide el encabezado `Referer`. Abriendo `index.html` con doble clic (file://), el navegador no lo manda y OSM responde cada tesela con una imagen de "Access blocked" (con código 200, así que Leaflet ni siquiera lo ve como error). En Vercel o cualquier servidor sí funcionaba.
- Arreglo: `RespiraMapa.capaBase()` (en `mapa.js`) arma el mapa base para todos los mapas de la app (recorridos, challenge y "Marcá en el mapa"). Siempre es OpenStreetMap: servida por http/https, las teselas oficiales; abierta como archivo, las del servidor de **OpenStreetMap France** (mismo mapa y datos, no pide Referer). Configuración en `config.js` (`teselasSinServidor`).

**"Marcá en el mapa" (drop your pin) en Definí tu recorrido**
- Cada campo de lugar (partida y llegada) tiene un botón con un pin. Abre un mapa a pantalla completa con un **pin fijo en el centro**: se mueve el mapa (o se toca un punto) y el pin se levanta mientras se mueve.
- Abajo aparece qué hay ahí: el espacio verde más cercano (datasets, `RespiraBuscador.cercano`) o la esquina de la red de calles (`RespiraRed.esquinaConNombre`, p. ej. "Corrientes y Callao"). Sin servicios externos.
- "Usar este punto" completa el campo. Afuera de CABA el pin se pone rojo, avisa "Zona no disponible para armar el recorrido" y no deja elegir; el mapa vela lo que queda afuera del contorno de la Ciudad.
- Botón "Ir a mi ubicación". Con teclado: Enter usa el punto, Esc cierra.
- No está en Figma: se diseñó con las piezas del sistema (vidrio claro sobre el mapa, hoja inferior, botón lima).

## Pendiente
- No se probó en el celular. Probar el arrastre del mapa del pin con el dedo.
- Para que se pueda compartir un link (y no un archivo), conviene publicar los prototipos (GitHub Pages o Vercel): ahí carga OpenStreetMap.
- Para publicarla, copiar estos archivos a `app/` (lo que publica Vercel).

---

# v13 — "RESPIRA FINAL?" al detalle, challenge en toda la Ciudad y mapa de OpenStreetMap (24 de noviembre de 2026)

Copia fija de la app a partir de v12. Pantallas tomadas del frame **"RESPIRA FINAL?"** (Figma `respiracaba`, página "prototipo funcional"), comparadas una por una con capturas de la app a 393 × 852.

## Qué cambia respecto de v12

**Mapa: OpenStreetMap por su API de teselas**
- `config.js` → `https://tile.openstreetmap.org/{z}/{x}/{y}.png` (sin clave, zoom hasta 19). Reemplaza al gris de Esri: nombres de calles, parques y lagos en todos los zooms.
- Los colores se bajan con CSS (`.leaflet-tile-pane` en `estilos.css`) para acercarse a la paleta de Figma y que la ruta lima se lea encima.
- Atribución "© colaboradores de OpenStreetMap" visible. Política de uso de teselas: tráfico bajo y con atribución; si la app crece hay que pasar a un proveedor de teselas OSM con plan.

**Pantallas igual que Figma**
- *06 · Definí tu recorrido*: solo el formulario del frame (partida, trayecto circular, llegada, distancia escrita, programar). Sale el bloque "Contanos tu salida" y los km automáticos de v11 (decisión del equipo: seguir el frame).
- *08 · Tus recorridos ideales*: hoja con las tres opciones y el botón; cada opción con "polen bajo" y el índice con la leyenda "recomendado" o "índice".
- *09a/09b · Recorrido elegido*: chip "Hoy · hora", datos duros (min, árboles / 100 m, dB), tarjeta de polen verde con una fila por especie, "Qué compone el índice" con el dato a la derecha. El clima queda solo en los chips de arriba.
- *11 · Completado*: números grandes y tarjeta de respirabilidad en lima.
- *12 · Tu experiencia*: vuelve "¿Cómo describirías el ambiente?" con chips (Tranquilo, Verde, Ruidoso, Con tránsito, Con polen, Otro). Cada chip confirma o marca como fallida una condición y eso ajusta los pesos que aprende la app (tabla `AMBIENTE` en `app.js`).
- *14 · Guardado*: "¡Bien {nombre}! Recorrido guardado." y "Volver al inicio".
- *03* campos oscuros, *04* "Contanos de vos", textos en `#10200F`, pie oscuro solo en 04, 06 y 07, encabezado claro sobre el mapa.

**Respira challenge (05c) en toda la Ciudad y con mapa**
- Cada tarjeta muestra la letra sobre el **mapa real**, girado para que la letra se lea derecha (como en Figma: calles inclinadas, letra parada). Abajo, "Tu palabra en la Ciudad": el contorno de CABA con cada letra en su lugar; se toca para correrla.
- Dónde: **Toda la Ciudad** (por defecto), **Cerca de mí** o **Un lugar** (buscador de plazas, parques y calles). Ya no está fijo en Primera Junta.
- Algoritmo nuevo (`red.js → armarLetra`): prueba ~450 lugares de CABA (o cada 300 m alrededor de la zona), gira la letra según la grilla de calles y arma cada trazo por un **corredor** (un tramo cuesta más cuanto más se aleja de la línea ideal). Mide cuánto se parece cada intento a la letra ideal y, entre los que se leen casi igual de bien, elige el de mejor puntaje en las condiciones elegidas. En toda la Ciudad prefiere poner cada letra a más de 1,5 km de las otras, así la palabra recorre varios barrios. 100–400 ms por letra.
- Letras en un solo trazo (`LETRAS` en `datos.js`): la barra de la E o el palo de la T se van y se vuelven por la misma calle. Las letras con diagonales (A, K, M, N, V, W, X, Y, Z) van más grandes para que el "serrucho" de la grilla quede fino.
- El lugar de cada letra se guarda (`respira-challenge.lugares`): la letra de mañana no cambia de lugar. El mapa de recorridos, detalle, corrida y completado también se gira para que la letra se lea derecha (girado, no se arrastra).
- Se aceptan tildes en la palabra ("CORRÉ"); se dibuja la letra base.

**Diferencias con Figma (decisiones tomadas en código)**
- "RESPIRA" del encabezado queda oscuro sobre crema (en Figma es claro y no se lee).
- "Cerca del agua" sigue afuera (v10), aunque aparece en el frame 07.
- Se mantienen las piezas de v12 que no están en este frame: "Tu archivo" (inicio, comentario y guardado) y el chat del detalle. En el challenge se suma el selector de zona y el mapa de la palabra.

## Pendiente
- No se probó en el celular. Probar: el challenge completo en un teléfono (tiempos de cálculo y mapas girados), "Cerca de mí" y el deploy.
- Para publicarla, copiar estos archivos a `app/` (lo que publica Vercel).

---

# v12 — Tu archivo, la pirueta (17 de noviembre de 2026)

Copia fija de la app a partir de v11. Flujo tomado del frame **"Pirueta"** (Figma `respiracaba`, página "prototipo funcional"); inspiración: cintas de fotos en 3D (WAUI, cápsulas en onda, anillo de Framer).

## Qué cambia respecto de v11
- **Tu archivo** (pantalla `#archivo`, `archivo.js`): cada recorrido terminado suma una foto. Las fotos son cápsulas verticales que viajan por una **onda 3D que respira** (CSS 3D + `requestAnimationFrame`, sin librerías). Se arrastra para recorrer el tiempo, con inercia e imán; sola avanza una foto cada 3 s. Al abrir, las fotos salen de un mazo y se despliegan.
- **La vuelta de tuerca — "Tu respiración"**: la misma onda se reacomoda como un gráfico. La altura de cada foto = respirabilidad de ese recorrido (dato calculado), su largo = los km, y la línea punteada = **promedio de todas las calles de CABA** (`RespiraRed.promedioCiudad`). Lo que queda arriba de la línea es donde el runner respiró mejor que la calle típica: la hipótesis del proyecto contada con sus propias fotos.
- **Ficha del lugar**: tocar la foto del centro abre la foto grande con panel de vidrio (lugar, km, tiempo, respirabilidad con ⓘ, comparación con CABA, polen, sensación) y **Repetir este trayecto**.
- **Comentario**: bloque "Sumá esta corrida a tu archivo" (foto opcional; se recorta a 9:16 y 360 × 644 px). Sin foto, la tarjeta es una **postal con el dibujo del recorrido** en lima. Se guardan `foto`, `trazo` (48 puntos) y `lugar` en `respira-corridas`; si el teléfono se queda sin lugar, solo las últimas 12 conservan la foto.
- **Guardado**: muestra la tarjeta y "Ver tu archivo". **Inicio**: tarjeta "Tu archivo" con la onda en miniatura.
- **Ejemplos**: 12 recorridos con las fotos generadas en Figma (`datos/archivo/`), marcados "Ejemplo". km, minutos y sensación son ilustrativos; **la respirabilidad no**: se calcula con las calles a 400 m del lugar (`RespiraRed.indiceZona`, 800 m si junto al río no hay calles). Desaparecen cuando el runner tiene 8 recorridos propios.
- Diferencias con Figma: el modo "Tu respiración", la postal sin foto y la entrada en mazo son decisiones tomadas en código.

---

# v11 — RESPIRA FINAL?, perfil → filtros y Respira challenge (16 de noviembre de 2026)

Copia fija de la app a partir de v10. Diseño tomado del frame **"RESPIRA FINAL?"** (Figma `respiracaba`, página "prototipo funcional").

## Qué cambia respecto de v10

**Sistema visual (FINAL?)**
- Fondo crema `#F7F5EE`, acento lima `#C8F169` con texto `#10200F`, pie oscuro `#0D1410`, ruedas/balanza/objetivo en superficie oscura `#16221B`.
- Nueva variable `--acento-tinta` (`#3F6E0F`): el lima no se lee como texto sobre crema, así que íconos y textos "de acento" usan la tinta. Decisión tomada en código, no está en Figma.
- La línea de la ruta en el mapa pasa a verde oscuro con brillo lima (como en Figma).
- Diferencia con Figma: el "RESPIRA" del encabezado queda oscuro (en Figma es claro y casi no se lee sobre crema).

**Devolución de la Entrega 3**
- *Definí tu recorrido* ahora se llama "¿Por dónde recorremos hoy?". El bloque **"Contanos tu salida"** va primero, en lima, con **micrófono** (dictado del navegador; al terminar de hablar se envía a la IA).
- "Completalo vos" queda cerrado ("Prefiero completarlo yo") y se abre solo cuando la IA completa el formulario, para que el runner lo revise.
- **Km automáticos**: de un punto a otro, la app calcula los km del camino más corto por las calles (`RespiraRed.distanciaDirecta`) y el runner suma km con − / +. El primer "+" suma lo necesario para que haya una vuelta real (≥ 1,3 × el camino directo). En trayecto circular se escribe la distancia, con una sugerencia según el nivel.
- **ⓘ en las variables de respirabilidad**: en el detalle se muestra la lectura ("Tranquilo", "Muy verde") y el dato duro (dB, árboles/100 m, NO₂, puntaje) queda en un globo. La lectura es una regla fija de la app (≥ 66 / ≥ 40 / menos), no de la IA.
- "Qué compone el índice" lleva la etiqueta **Dato calculado**; la interpretación sigue en el bloque de IA.

**Perfil → filtros** (tabla `PERFIL_A_FILTROS` en `datos.js`)
| Objetivo | Condiciones que se marcan | Peso | Opción que recomienda la app |
|---|---|---|---|
| Mejorar mi resistencia | (las de siempre) | — | la que más cumple las condiciones; km sugeridos ×1,2 |
| Correr más rápido | Terreno regular + Menos tránsito | terreno ×1,5 | la más corta |
| Cuidar mi salud | Aire + Vegetación (+ Sombra si el UV está alto) | aire ×1,5 | la que más cumple las condiciones |
| Bajar el estrés | Menos ruido + Vegetación | ruido ×1,5 | la más silenciosa |

- Nivel → km sugeridos (principiante 3–5, intermedio 5–8, avanzado 8–12) y ritmo (como antes).
- Alergias: igual que v10.
- **Edad, altura y peso se registran pero no cambian el recorrido** (decisión del equipo).
- Prioridad: "Contanos" o lo que se marca a mano > perfil > valores por defecto. Las condiciones marcadas por el perfil llevan la etiqueta "Por tu objetivo" y se pueden desmarcar.
- Cada corrida guardada registra `objetivo` y `origen` de cada condición (`base`, `perfil`, `contanos`, `manual`).
- La IA recibe `objetivo`, `recomendado_por_la_app` y `motivo_de_la_app`: no cambia la recomendación, la explica (regla nueva en `api/ia.js`).
- "Cerca del agua" sigue fuera (no es pertinente a toda la Ciudad).

**Respira challenge (pirueta)** — pantalla `#challenge`, tercera tarjeta del inicio
- Escribís una palabra (hasta 8 letras, sin tildes) y cada letra se arma como un recorrido real: trazos de la letra → esquinas más cercanas → camino de menor costo con las condiciones elegidas (`RespiraRed.armarLetra`). La letra se gira para seguir la grilla de calles del lugar y en la tarjeta se dibuja derecha.
- Una letra por día. Se corre con el flujo normal (mapa → detalle → correr → experiencia); al guardar la corrida la letra queda hecha (`respira-challenge` en el teléfono).
- Centro por defecto: Primera Junta (Caballito), porque su grilla regular hace que las letras se lean mejor (se probaron Rosedal, Palermo, Plaza Italia, Colegiales y Flores). Se puede usar la ubicación del runner.
- Diferencias con Figma: las tarjetas no tienen mapa base (se dibuja solo la letra sobre una trama de calles), y las diagonales (V, M, N, A) salen escalonadas porque siguen calles reales.

## Pendiente
- No se probó en el celular. Probar: dictado en "Contanos" (Chrome/Safari), km automáticos, challenge completo y el deploy.
- Para publicarla, copiar estos archivos a `app/` (lo que publica Vercel).
