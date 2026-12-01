# Registro de decisiones

Qué probamos, qué descartamos y por qué. La entrada más nueva va arriba.

<!-- Formato:
## AAAA-MM-DD — Título corto
- **Qué:** …
- **Por qué:** …
- **Alternativa descartada:** …
-->

## 2026-12-01 — v22 en app/: el racional en la app y la hipótesis, probada
- **Qué (racional):** sección "Racional · Nuestro recorrido", solo desde el menú (pedido de la cátedra). Sale del frame "Racional" de Figma, revisado dato por dato contra este registro, los readmes de cada versión y el código. Siete "km" (la salida, la hipótesis, los datos, el algoritmo, el usuario, el diseño y la IA), las 22 versiones en tres tramos, siete cambios de pantalla con capturas reales y la meta.
- **Qué se corrigió del Figma:** "18 versiones" → 22; "67.962 calles" → tramos; la balanza se achicó en la v4 (no en la v11); edad, altura y peso salieron en la v16 (29/11, no el 16/11); prompts versionados de v1 a v5 (no v4); "La IA completa el formulario" ya no está en la app (salió en la v13); "Corré acompañado" salió por la devolución docente (enfocarse en correr y en los datos). Los sistemas gráficos se nombran por la versión del prototipo (v3, v4, v5, v11) y no por la del sistema (v5, v6, v7), para no mezclar numeraciones. Se agregaron las curvas de nivel y Open-Meteo a las capas de datos.
- **Qué se sacó por no poder verificarlo en el repo:** la comparación con apps de Londres, "en Buenos Aires no había nada parecido", la fecha de largada (5 de agosto) y los 118 días, y los motivos de algunos cambios atribuidos a devoluciones sin registro. Se sacaron también los códigos (VIV-C, ALQ-74, λ 3…) y la metáfora "calle respirable = bajada", que se confunde con las subidas reales.
- **Qué (hipótesis):** `codigo/probar_hipotesis.py` marca como sendero las sendas dentro de parques y plazas, las peatonales, las costaneras y los tramos a 300 m de los 12 circuitos de `CIRCUITOS_RUNNER` (14.192 tramos, 487 km, 12 % de la red) y compara el índice promedio por km. **Se confirma:** senderos 51,7 contra 44,4 del resto (+7,3). La diferencia sale del aire (+18,7) y del poco tránsito (+16,7); en vegetación (−1,8) y silencio (−4,2) los senderos no ganan. Sin la vegetación, 56,2 contra 45,8.
- **Cómo leerlo:** el tránsito gana en parte por definición (una senda de parque no tiene autos); la vegetación mide árboles de vereda y plazas cercanas, no los árboles de adentro de los parques; el Mapa de Ruido modela la calzada y las sendas sin dato toman la mediana de su tipo de vía. No es una afirmación sobre la salud ni sobre el aire cuadra por cuadra (el NO2 es un píxel de ~1 km).
- **Alternativa descartada:** dejar el resultado "por correr", como estaba en Figma: los datos para probarla ya estaban en el repo.

## 2026-11-30 — v21 en app/: archivo vacío con "+" y circulares largos sin cuelgue
- **Qué (archivo):** "Tus recorridas" ya no se completa con 12 recorridos de ejemplo. Sin recorridas, muestra la cápsula de la primera por completar, con un "+" que lleva a armar un recorrido (también en la tarjeta del inicio).
- **Por qué (archivo):** los ejemplos parecían salidas del runner; el archivo tiene que empezar vacío, como el challenge (v19).
- **Qué (recorridos):** si un vértice de la vuelta circular cae fuera de la red de calles, se acerca a la partida hasta encontrar calles o se descarta esa dirección; un camino sin esquina de llegada devuelve "sin camino".
- **Por qué (recorridos):** con un circular de 40 km el cálculo no terminaba, llenaba la memoria y en el celular Safari recargaba la página (volvía al inicio).

## 2026-11-30 — v20 en app/: el dictado ya no inventa texto en el silencio
- **Qué:** Whisper pasa de `whisper-large-v3-turbo` a `whisper-large-v3`, con `temperature 0` y respuesta detallada: el servidor descarta los fragmentos que el modelo marca como "sin voz" (no_speech_prob > 0,5) y frases típicas inventadas ("Gracias.", "Subtítulos…") cuando el audio es dudoso. El celular mide el volumen mientras graba y, si no captó voz, no manda el audio y avisa.
- **Por qué:** con silencio o ruido Whisper devolvía "Gracias." u otro texto que el runner nunca dijo. El turbo no indica cuándo un fragmento no tiene voz; el completo sí.
- **Alternativa descartada:** quedarse con el turbo y filtrar solo por frases: no detecta lo inventado que no está en la lista.

## 2026-11-30 — v19 en app/: el challenge arranca vacío
- **Qué:** sin palabra elegida, el challenge ya no arranca con "LOVE" ni calcula sus letras: el campo "TU PALABRA" queda para completar y el botón dice "Escribí tu palabra para empezar". El "LOVE" de ejemplo guardado sin letras hechas se toma como "todavía no eligió".
- **Por qué:** los ejemplos parecían recorridos del runner; el challenge tiene que empezar con su propia palabra.
- **Alternativa descartada:** dejar el ejemplo con una etiqueta "Ejemplo" (como en "Tus recorridas"): en el challenge, la palabra es lo primero que el runner tiene que decidir.

## 2026-11-30 — v18 en app/: dictado con Whisper, programar hasta 15 días, inicio y fin del challenge
- **Qué (dictado):** el micrófono del comentario usa primero el dictado del navegador y, si no lo tiene o falla (Chrome en iPhone, navegadores dentro de otras apps, dictado de iOS apagado), graba el audio y lo pasa a texto con Whisper en Groq (tarea `transcribir`, `whisper-large-v3-turbo`, misma `GROQ_API_KEY`). El audio no se guarda.
- **Por qué (dictado):** en el celular el micrófono no andaba en muchos casos. Se revierte lo decidido el 3/11/2026 ("Whisper fuera de alcance"): el dictado del navegador alcanzaba en la compu, pero no en el celular.
- **Qué (programar):** la fecha va de hoy a dentro de 15 días y se piden a Open-Meteo los días de pronóstico hasta la salida (antes siempre 3: a 4 días o más quedaba sin clima ni viento, sin aviso). Si no hay pronóstico, el detalle lo dice.
- **Qué (inicio y challenge):** el challenge tiene un ícono de corredor; en el inicio, "Tus recorridas" y "Respira challenge" van lado a lado con el mismo peso. Al terminar la palabra (o correr un dibujo) aparece "¡Terminaste el challenge!" con la palabra, el mapa y los datos.
- **Pendiente:** el tránsito todavía no cambia con la hora de la salida (el dataset de colectivos tiene franjas: usarlo implica volver a generar la red).
- **Detalle:** readme de `diseno/prototipos/prototipo_funcional_v18/`.

## 2026-11-30 — v16 y v17 en app/: nivel con preguntas, terreno y subidas, opciones como Google Maps y dibujo en el challenge
- **Qué (perfil y nivel):** el perfil ya no pide edad, altura ni peso. El nivel sale de cinco preguntas (frecuencia, aguante, antigüedad, otra actividad física y por dónde corre), con "No sé" en cada una: la IA estima un número de 1 a 10 (tarea `nivel`) y la app lo pasa a principiante (1–3), intermedio (4–7) o avanzado (8–10). Si la IA no responde, una suma fija. Con "No sé" en frecuencia y aguante, 3 como máximo; en una de las dos, 7.
- **Qué (terreno):** el nivel filtra el terreno (`NIVEL_A_RECORRIDO` en `datos.js`): el principiante no va por tierra, pasto ni adoquín (terreno ≥ 60), se acerca a circuitos donde suelen correr runners (lista curada por el equipo) y evita subidas; el intermedio, menos estricto; el avanzado, sin límite.
- **Qué (subidas):** rampas, pasarelas y puentes de OSM (`incline`) más la pendiente de las calles con las curvas de nivel de la Ciudad ("Elevación terreno", BA Data): un tramo es subida desde 4 %. Se ven con un ícono en el mapa.
- **Qué (opciones):** sin nombres por rasgo ("Más verde", "Mejor aire"), que prometían diferencias de 1 punto: como en Google Maps, cada opción dice por dónde pasa, con los km en grande, tiempo y hora de llegada, subida y terreno, y el índice. La elegida se ve completa y las otras compactas. El recomendado es el 1 (sin etiqueta) y las opciones se buscan más distintas entre sí.
- **Qué (archivo y repetir):** "Repetí un trayecto" se une a "Tus recorridas"; repetir abre directo el recorrido con "Empezar a correr" y arma el trayecto exacto guardado (tramos en orden y sentido), sin cambios.
- **Qué (challenge):** además de la palabra, se puede dibujar una figura con el dedo; la app la arma con calles reales del tamaño elegido (2 a 8 km).
- **Qué (interfaz):** menos explicaciones, de dos renglones como máximo; "¿Cómo te sentiste?" pasa a "Tu experiencia"; ritmo en minutos y segundos.
- **Por qué:** edad, altura y peso no cambiaban el recorrido; el nivel elegido a ojo dependía de cómo se percibe cada uno; el terreno y las subidas son lo que más le importa a quien empieza; los nombres de las opciones no siempre eran ciertos.
- **Alternativa descartada:** pendientes con modelos de 30 m (SRTM, Copernicus, MDE-Ar), por su error en una cuadra; "Tus recorridas" como fichero de tarjetas apiladas (se probó y se volvió al gráfico de fotos); un gráfico de nivel tipo regla con brillo (se cambió por una línea que se eleva en el nivel).
- **Detalle:** readmes de `diseno/prototipos/prototipo_funcional_v16/` y `_v17/`.

## 2026-11-03 a 2026-11-24 — v9 a v15 (registro tardío, 1/12)
Estas versiones están en sus readmes (`diseno/prototipos/prototipo_funcional_vN/`) pero no tenían entrada acá.
- **v9 (3/11):** el porcentaje va siempre con una barra y la palabra "respirabilidad"; terminar y guardar un recorrido suenan y se iluminan (`celebracion.js`).
- **v10 (16/11):** sale "Cerca del agua" (no es algo que el runner pueda accionar). Los recorridos se arman solo dentro del contorno real de CABA (las 15 comunas unidas), no de un rectángulo, y fuera avisa "Zona no disponible".
- **v11 (16/11):** sistema visual final del frame "RESPIRA FINAL?" (crema `#F7F5EE`, lima `#C8F169`) con una tinta `#3F6E0F` para textos e íconos, porque el lima no se lee sobre crema. El objetivo del perfil marca condiciones y decide el recomendado (`PERFIL_A_FILTROS`). Nace el Respira challenge, fijo en Primera Junta. Las lecturas ("Muy verde", "Tranquilo") salen de una regla fija (≥ 66 / ≥ 40), no de la IA.
- **v12 (17/11):** "Tu archivo": cada recorrido deja una foto en una onda 3D; la altura de la foto es su respirabilidad comparada con la calle promedio de CABA.
- **v15 (24/11):** menú sobre la curva de una pista; "Tu archivo" pasa a "Tus recorridas", un gráfico con pestañas "Tus corridas" y "Tu ranking".

## 2026-11-24 — v14: mapa sin servidor y "Marcá en el mapa"
- **Qué (mapa):** abriendo la app como archivo (bajada de GitHub), OpenStreetMap bloqueaba todas las teselas porque el navegador no manda `Referer`. La app detecta `file://` y pide las teselas al servidor de OpenStreetMap France (mismo mapa, no pide Referer); servida por web usa el servidor oficial. Se descartó volver a Esri para ese caso: el equipo quiere el mapa de OSM en todas las pantallas.
- **Qué (pin):** en "Definí tu recorrido" la partida y la llegada se pueden marcar moviendo el mapa debajo de un pin fijo. El nombre sale de los datasets (espacio verde más cercano) o de la red de calles (esquina), sin servicios externos. Fuera de CABA no se puede elegir.
- **Por qué:** una persona del equipo no veía el mapa abriendo el prototipo desde GitHub; y escribir una dirección no sirve cuando no se sabe la altura exacta.
- **Alternativa descartada:** geocodificación inversa con Nominatim para nombrar el punto (pide Referer igual que OSM y tiene límite de 1 pedido por segundo).

## 2026-11-24 — v13: la búsqueda en texto libre sale de la pantalla (registro tardío, 1/12)
- **Qué:** al seguir el frame 06 de Figma, "Definí tu recorrido" quedó solo con el formulario: salen "Contalo con tus palabras" / "Contanos tu salida". La tarea `busqueda` sigue en el servidor (`app/api/ia.js`), pero ninguna pantalla la usa.
- **Consecuencia:** desde la v13 la IA no completa el formulario. El readme y `prompts/prompts_v5.md` lo decían como si siguiera andando; se corrigieron.

## 2026-11-24 — v13: pantallas de "RESPIRA FINAL?", mapa de OpenStreetMap y challenge en toda la Ciudad
- **Qué (mapa):** el mapa base pasa a las teselas oficiales de OpenStreetMap (API de teselas, sin clave), con los colores bajados por CSS para que combine con la paleta y la ruta lima se lea.
- **Qué (pantallas):** "Definí tu recorrido" vuelve al frame 06 (solo el formulario: sale "Contanos tu salida" y los km automáticos). "Tu experiencia" recupera los chips del ambiente del frame 12; cada chip confirma o marca como fallida una condición y ajusta los pesos que aprende la app.
- **Qué (challenge):** las letras se buscan en toda la Ciudad (o cerca del runner, o alrededor de un lugar). El algoritmo prueba cientos de lugares, arma cada trazo por un corredor alrededor de la línea ideal y elige el que mejor dibuja la letra; entre los que se leen igual de bien, el de mejor puntaje en las condiciones. Cada letra se ve derecha sobre el mapa real (el mapa se gira).
- **Por qué:** pedido del equipo de implementar el frame final tal cual, extender el challenge a toda la Ciudad (antes fijo en Caballito) y usar un mapa más prolijo.
- **Alternativa descartada:** mantener la letra sobre una trama de calles dibujada (no mostraba dónde se corre) y fijar un solo barrio con grilla regular (dejaba afuera al resto de la Ciudad).

## 2026-11-02 — Sistema gráfico v7 "Vidrio claro" (registro tardío, 1/12)
- **Qué:** en el prototipo v5 la app pasa del estilo oscuro a un fondo claro neblinoso (`#E7ECE6` → `#D5DDD6`) con superficies de vidrio y acento verde bosque `#1F3B2D`; el lima queda fuera. La v6 lo mantiene con la IA y el mapa funcionando. En la v11 se reemplaza por el sistema final (crema y lima).
- **Detalle:** readmes de `diseno/prototipos/prototipo_funcional_v5/` y `_v6/`. El motivo del cambio no quedó escrito en ese momento.

## 2026-11-03 — Cierre de la IA: búsqueda en texto libre, chat y aprendizaje
- **Qué:** la IA queda en cuatro lugares: completar el formulario desde texto libre (`busqueda`), interpretar los 3 recorridos (`recorridos`), el chat "Preguntale a RESPIRA" en el detalle (`chat`) y el aprendizaje de "Tu experiencia", que no llama a la IA pero le pasa el historial. Prompts en `prompts/prompts_v4.md`.
- **Qué (modelos):** Groq dio de baja Llama 3.x el 16/8/2026; se pasa a `openai/gpt-oss-120b` (recorridos y chat) y `openai/gpt-oss-20b` (búsqueda), con razonamiento bajo: con más razonamiento y límites de tokens más altos, dos consultas seguidas superaban el límite por minuto de Groq (error 429).
- **Qué (números):** la IA leía "ruido 78" como mucho ruido y "silencio 43" como 43 dB. Los puntajes ahora viajan como `silencio`, `poco_transito` y `aire_limpio`, y los prompts aclaran la dirección, que un puntaje no lleva unidad y que no se califican con adjetivos absolutos.
- **Qué (experiencia):** sale "¿Cómo describirías el ambiente?". Con "Sí", las preferencias quedan confirmadas; con "No", el runner marca cuáles no se cumplieron. Eso cambia el peso de cada preferencia en `red.js` (promedio ponderado) y se le pasa a la IA.
- **Por qué el recomendado lo fija el algoritmo cuando algo falló:** en las pruebas la IA seguía recomendando el recorrido más verde aunque el runner había dicho dos veces que el ruido no se cumplió. El algoritmo ya ordena con los pesos aprendidos; la IA solo escribe los textos.
- **Por qué la búsqueda no avanza sola:** la IA puede entender mal un lugar. La app busca cada lugar en los datasets y OpenStreetMap, completa el formulario y el runner revisa antes de tocar "Continuar". Si un lugar no es claro, abre las sugerencias para elegir.
- **Fuera de alcance:** (1) leer el comentario con una tarea `experiencia` para detectar quejas nuevas: el aprendizaje ya sale de respuestas cerradas, más confiables que interpretar texto; (2) dictado con Whisper: el dictado del navegador ya funciona en Chrome y Safari.
- **Mapa:** CARTO empezó a pedir clave ("API KEY REQUIRED"); el mapa base pasa a Esri Light Gray Canvas, sin clave y con atribución.

## 2026-11-02 — Sistema gráfico v6 "Estilo oscuro", perfil completo, alergias con viento y época, cerca del agua
- **Qué (diseño):** todas las pantallas de la página "prototipo funcional" pasan al sistema de "RESPIRA · Estilo oscuro": fondo verde casi negro, un solo acento (`#C8F169`) para la ruta y lo importante, superficies de vidrio, Figtree con números grandes en peso 300. Variables en la sección 1 de `app/estilos.css`. Animaciones: la ruta se "dibuja" al aparecer, brillo bajo la ruta elegida, punto de partida que late, hojas que suben, logo que se traza en el splash, check animado al guardar.
- **Qué (perfil):** antes de los datos físicos hay una pantalla con **foto** (se achica a 256 px y queda en el teléfono) y **nombre y apellido**. En "Tu perfil corredor" la balanza del peso es más chica (una fila baja) y las alergias quedan siempre a la vista como chips (no en un desplegable). **"Guardar perfil" se habilita recién al llegar al final del scroll**; mientras tanto hay una pista "Deslizá para completar", una barrita de progreso arriba y, si se toca el botón antes, la pantalla baja hasta las alergias y las resalta.
- **Por qué:** en las pruebas las alergias no se veían y se salteaban.
- **Qué (condiciones):** se sacan "Más seguridad" y "Menos gente" (sin dataset). **"Cerca del agua"** se activa con OpenStreetMap: distancia de cada tramo a los lagos y lagunas (`natural=water`) y al Río de la Plata y el Riachuelo (borde de la Ciudad de `comunas.zip` sin el tramo de la Av. General Paz). 150 m o menos = 100, 800 m o más = 0. Script nuevo: `codigo/construir_capas_alergias_agua.py` → `app/datos/capas.js`.
- **Qué (alergias en el algoritmo):** para plátano, fresno y ligustro se cuentan, por tramo, los árboles de esa especie a 25 m o menos (arbolado público lineal) y los que hay entre 25 y 120 m en 8 direcciones. Con el pronóstico por hora de Open-Meteo, se suman los árboles del lado de donde viene el viento (más viento = más arrastre). Eso se multiplica por la **época del año** (`ESTACION_POLEN` en `app/datos.js`: fresno jul–sep, plátano ago–nov con pelusas, ligustro nov–ene) y por la especie marcada en el perfil. El riesgo (0–100, 100 = el 5 % de los tramos más cargados de esa especie) encarece el tramo en el armado de recorridos y baja la opción en el orden. En invierno un plátano no pesa; en septiembre sí.
- **Limitación:** no es una medición de polen; los meses de cada especie son una decisión de diseño a partir del calendario que ya usaba la app y de notas de prensa sobre las pelusas del plátano. El fresno es el 40 % del arbolado lineal, así que para un alérgico al fresno en agosto casi todos los recorridos dan riesgo alto: es real, no un error.
- **Qué (recorridos):** "Tus recorridos ideales" es un mapa a pantalla completa con una etiqueta tocable por ruta (número, km e índice) y una hoja abajo con las tres opciones; tocar la ruta, la etiqueta o la fila la elige. "Ver recorrido" lleva al detalle: mapa + hoja con dos alturas (plegada: km, datos y "Empezar a correr"; abierta: polen, componentes del índice, clima e interpretación). La hoja se abre tocando la barrita o deslizando, y lo dice ("Deslizá hacia arriba para ver el detalle").
- **Qué (corrida):** "En recorrido" es una simulación (1 minuto = 1 segundo) hasta tener GPS. "Repetí un trayecto" ya tiene pantalla: lista las corridas guardadas y las vuelve a calcular con el clima y la época de hoy.
- **Claves:** Open-Meteo no necesita clave. La única es `GROQ_API_KEY`, que va en Vercel. Todo anotado en `app/config.js` y `.env.example`. Los lugares donde falta sumar IA están marcados con `[API IA]` (ver readme).
- **Alternativa descartada:** "Corré acompañado" sigue afuera (devolución 3 y q); crear cuenta / iniciar sesión también: los datos quedan en el teléfono.

## 2026-11-02 — Sistema gráfico v5, preferencias vinculadas a los datasets y mapa interactivo
- **Qué (diseño):**
  - Tipografía: Josefin Sans para lo protagonista (títulos, marca, números grandes) e Inter para el resto. Reemplaza a Figtree.
  - Radios menos pronunciados: 4, 6, 10 y 14 px (antes hasta 20 px y botones en pastilla).
  - Áreas táctiles de 44 px como mínimo y botones principales de 52 px. Arriba siempre queda libre el espacio del sistema (en la compu se simula la isla dinámica).
  - Íconos: Material Symbols (outlined, peso 300, licencia Apache 2.0), menos circulares que los anteriores. Se usan solo donde reemplazan un texto por convención (volver, perfil, buscar, ubicación, partida/llegada, borrar, info, micrófono, IA, caras de sensación). Se sacaron los íconos que acompañaban títulos, tarjetas y métricas.
  - Pasos con barras y la etiqueta "Paso 1 de 3", en mayúsculas chicas.
- **Qué (pantallas):**
  - Peso con metáfora de balanza (visor grande + regla con rayitas cada 0,1 kg). Edad y altura siguen con la rueda.
  - Partida y llegada aceptan cualquier lugar de CABA: espacios verdes y calles de los datasets (al instante), esquinas buscadas en la red ("Corrientes y Callao") y direcciones con altura vía OpenStreetMap (Photon, con Nominatim de respaldo). También "Usar mi ubicación".
  - Distancia: campo escrito en km (acepta coma). Obligatorio en el trayecto circular; en un trayecto de A a B, si es más largo que el camino directo, el recorrido da una vuelta.
  - Cada condición está vinculada a su dataset: vegetación → arbolado lineal + espacios verdes; ruido → mapa de ruido 2018 (diurno o nocturno según la hora); aire → NO2 satelital en grilla; tránsito → vías principales + pasadas de colectivos; sombra → altura del arbolado; terreno e iluminación → atributos OSM. "Más seguridad", "Menos gente" y "Cerca del agua" quedan desactivadas hasta tener dataset ("Entorno urbano" se sacó).
  - Recorridos: mapa real (Leaflet + teselas de CARTO con datos de OpenStreetMap) con las tres opciones. Tocar una línea o su número en el mapa elige esa opción en la lista de abajo, y al revés. Solo "Elegir este recorrido" pasa de pantalla. La pantalla de detalle se integró a la tarjeta de la opción elegida.
- **Qué (cálculo):** `codigo/construir_red_respirabilidad.py` corta la red peatonal OSM en 67.962 tramos de esquina a esquina y le pone a cada uno un puntaje 0–100 por condición; genera `app/datos/red.js` y `app/datos/lugares.js`. La app busca el camino de menor costo (Dijkstra) donde un tramo con mal puntaje en lo elegido "cuesta" más metros, y arma tres opciones distintas. El índice de respirabilidad del tramo es el promedio de vegetación, aire, ruido de día y tránsito, y no cambia con las preferencias. El mapa pinta la opción elegida tramo por tramo según ese índice.
- **Qué (IA):** nueva tarea `recorridos` en `app/api/ia.js`: Groq recibe los números de las tres opciones (dato duro), las preferencias, el horario y el clima, y devuelve un título, una explicación corta y cuál recomienda. Se muestra como inferencia. Si la IA no responde (por ejemplo, abriendo el archivo sin servidor), queda un resumen automático armado con los mismos datos.
- **Por qué:** devolución del 02/11 y pedido del profesor de calcular el índice por tramo y usar el mapa real.
- **Limitaciones:** el mapa de ruido no cubre el 28 % de los tramos (se completan con la mediana de su tipo de vía). El NO2 es un píxel de ~1 km, así que varía poco entre calles vecinas. El puntaje de aire es relativo a CABA (el NO2 más bajo de la ciudad = 100).
- **Alternativa descartada:** API de ruteo externa (OSRM/GraphHopper): no conoce los datasets, así que no podría elegir calles por respirabilidad.

## 2026-11-02 — App armada con los frames de "Prototipo funcional" (Figma, Page 1)
- **Qué:** la app tiene las 11 pantallas del flujo según los frames de Figma: splash, perfil corredor, inicio, definí tu recorrido, condiciones, recorridos ideales, detalle del recorrido (una plantilla para los tres), recorrido completado, tu experiencia, comentario y recorrido guardado.
- **Edad, altura y peso** con la misma rueda horizontal de los frames: el número del medio queda resaltado y los demás sombreados. Es la "herramienta unificada" de la devolución (d) y reemplaza a la rueda en hoja inferior y a la balanza de la versión anterior. La distancia usa la misma rueda.
- **Definí tu recorrido:** autocompletado de partida y llegada con 14 lugares de la ciudad (i); el trayecto circular oculta la llegada (j); avisa si falta un dato antes de seguir; día y hora quedan en "ahora" salvo que se tilde "Programar para más tarde".
- **Recorridos ideales:** los tres recorridos del diseño, ordenados según las condiciones elegidas. Son datos de ejemplo hasta tener el índice por tramo; la pantalla lo aclara.
- **Detalle:** barras de los componentes sin porcentaje (devolución m), como en el frame corregido.
- **Comentario:** dictado por voz con el reconocimiento del navegador (devolución p). Pendiente: Whisper a través de Groq.
- **La corrida** (sensación, si cumplió, ambiente y comentario) se guarda en el navegador para el futuro resumen.
- **Se mantuvo fuera** lo que pidió sacar el docente aunque esté en algunos frames: bienvenida, crear cuenta y "Corré acompañado".
- **Encabezado** igual en todas las pantallas (volver · RESPIRA · menú), tomado de los frames más nuevos.
- **Pendiente:** "Repetí un trayecto" todavía no tiene pantalla; "Elegir este recorrido" salta directo al final de la corrida porque no hay seguimiento en vivo; el menú lleva al perfil.

## 2026-11-02 — Devolución docente de la entrega 1 y cambios en la app
- **Qué se aplicó ya en la app (pantallas de inicio y perfil):**
  - **Volver** en todas las pantallas (menos el splash y el inicio, que es la primera), también con el gesto o el botón "atrás" del celular y con Esc en la compu. Pedido del equipo.
  - **Enter** en la compu ejecuta la acción principal de la pantalla o confirma la rueda o la balanza. Pedido del equipo.
  - **Comunidad fuera** ("Corré acompañado"), para enfocarse en lo central y en el análisis de datos (devolución 3 y q).
  - **Sin "Crear cuenta"** ni registro: se borraron la bienvenida y la pantalla de nombre y foto. El perfil corredor es opcional ("Ahora no") y se guarda en el navegador (devolución 4 y c). Con eso el logo ya no se repite en las dos primeras pantallas (b).
  - **Edad y altura con rueda** (como la alarma del iPhone, con los números no elegidos sombreados) y **peso con una balanza** (visor grande y regla). Las tres se abren igual: tocando el campo aparece una hoja desde abajo con "Listo" (devolución d). La balanza fue pedido del equipo; la devolución sugería la misma herramienta para los tres datos, por eso se unificó la forma de abrirlas.
  - **Orden:** primero los datos personales (edad, altura, peso, nivel, objetivo) y después la alergia, que es información de salud (e).
  - **Alergia:** desplegable con chips de opción múltiple (g) y un ícono "i" con la explicación y la estacionalidad aproximada del polen de plátano, fresno y ligustro (f y 9).
  - **Un solo color de selección** para chips y opciones elegidas (l).
  - **Logo:** primer boceto de la "S" como figura humana (a). Falta cerrarlo en Figma.
  - **App mobile:** ocupa toda la pantalla del celular, respeta el notch y la barra de inicio, y en la compu se ve dentro de un marco de teléfono. Pedido del equipo.
  - **CSS aparte** (`app/estilos.css`) y tecnologías en el readme (buenas prácticas).
- **Pendiente para las próximas pantallas:** completar partida y destino en "Definí tu recorrido" y revisar el trayecto circular y la distancia combinada con ellos (i, j, k); índice de respirabilidad solo con barras, sin "x/100" (m); reflexión de la experiencia con scroll largo, cuadrantes desplegables y comentario por voz con Whisper + LLM (n, o, p); resumen con selector hoy/semana/mes y qué muestra el mapa fuera de "hoy" (r).
- **Pendiente de datos e hipótesis:** mostrar de cada dataset sus variables, frecuencia y fuente (7); fuente que vincule especies de árboles y viento con alergias (8); umbral del índice para recomendar un recorrido y su "peor valor" de referencia (10); sumar comercios y tipos de calle con tránsito (11); cruzar NO2 con colectivos para validar la extrapolación (12); reformular la hipótesis hacia el comportamiento de los runners, por ejemplo la consistencia de los entrenamientos en zonas de mayor respirabilidad (13, 14, 15); pensar el tipo de runner y sus rutas fijas como preferencia (1, 2); persistencia de preferencias más adelante (5, 6).
- **Sin resolver:** "pantalla iniciar = publicidad" (h). Se interpretó que la bienvenida no aporta y se sacó; confirmar con el docente.

## 2026-11-02 — IA con Groq a través de una función de Vercel; se borra la app de vivienda
- **Qué:** se borró `app/index.html`, que era el prototipo de la etapa anterior (comprar vivienda por comuna); queda en el historial de git. La IA pasa a Groq (`llama-3.3-70b-versatile` para el chat, `llama-3.1-8b-instant` para interpretar la búsqueda), llamada desde una función de Vercel (`app/api/ia.js`). La página usa `app/ia.js`. Prompts en `prompts/prompts_v2.md`. El sitio se publica en Vercel en lugar de Netlify.
- **Por qué:** la capacidad `sample` de Claude solo funciona dentro de Claude, así que en el sitio publicado la IA nunca andaba. La clave de Groq no puede quedar en el navegador: la función la guarda como variable de entorno y fija los prompts del lado del servidor, así nadie puede usar la clave para otra cosa. El servidor revisa los filtros que devuelve el LLM antes de pasarlos a la página.
- **Alternativa descartada:** llamar a Groq directo desde el navegador: expone la clave.

## 2026-11-02 — Clima para el runner: pronóstico hora por hora de Open-Meteo
- **Qué:** la variable del usuario "condiciones meteorológicas" se resuelve con la API de pronóstico de Open-Meteo, consultada en vivo desde la app (`app/clima.js`). Para el punto de partida del runner trae, hora por hora y para 2 días: temperatura, sensación térmica, humedad, probabilidad de lluvia, viento medio, dirección del viento, ráfagas, índice UV y si es de día o de noche.
- **Para armar rutas:** con la dirección del viento y el rumbo de cada tramo se calcula cuánto viento le pega de frente al runner (positivo en contra, negativo a favor). Además, la app muestra avisos (calor, frío, UV alto, lluvia, ráfagas, viento fuerte, de noche).
- **Umbrales de los avisos (decisión de diseño, no dato duro):** sensación térmica ≥ 28 °C (calor) o ≤ 5 °C (frío), UV ≥ 6, lluvia ≥ 50 %, ráfagas ≥ 40 km/h, viento medio ≥ 25 km/h. Se pueden ajustar en `UMBRALES` dentro de `app/clima.js`.
- **Por qué:** es gratis para uso no comercial, no pide clave, responde en el navegador y da el pronóstico por hora que necesita la recomendación de ruta. No es un dataset que se guarde en `datasets/`: cambia cada hora.
- **Alternativas descartadas:** (1) copiar los datos de una página meteorológica (scraping): se rompe si la página cambia y muchas lo prohíben; (2) ERA5: es histórico, sirve como control del NO2 pero no para el día de hoy; (3) pronóstico de NO2 de Open-Meteo: cuadros de ~45 km, toda la ciudad tendría el mismo valor. Queda como idea para un aviso general del tipo "hoy el aire está peor que lo normal".
- **Cita obligatoria en la app:** "Datos meteorológicos: Open-Meteo.com (CC BY 4.0)".

## 2026-10-30 — Calidad del aire: NO2 satelital en grilla en lugar de por comuna
- **Qué:** se bajó de Google Earth Engine el NO2 de Sentinel-5P por píxel (0,01° ≈ 1,1 km) y por mes, julio 2018 – agosto 2026 (`datasets/no2_grilla_mensual.csv`, script `codigo/gee_no2_grilla_mensual.js`). Se recortó a los 249 píxeles que tocan CABA (`datasets_procesados/no2_grilla_mensual__filtrado.csv`, script `codigo/filtrar_no2_grilla.py`). Reemplaza a `no2_comunas_mensual.csv` como componente "calidad del aire" del índice.
- **Por qué:** la unidad del proyecto es el tramo de calle; un valor por comuna no se puede asignar a cada calle. Se queda el píxel si toca CABA aunque sea en parte, para que las calles del borde también tengan valor.
- **Límite del dato:** el satélite mide en manchas de ~3,5 × 5,5 km; la grilla de 1,1 km es un remuestreo. En la app se presenta como **"NO2 de la zona"**, no de la cuadra. La diferencia entre cuadras de una misma zona la marcan presión vial, ruido y arbolado.
- **Alternativas descartadas:** (1) modelar el NO2 por cuadra a partir del tránsito: el tránsito contaría dos veces en el índice y los senderos en parques saldrían mejor por construcción, sesgando la hipótesis; (2) modelo global de NO2 a 50 m (Larkin et al., 2023): solo llega a 2019, las estimaciones no están publicadas para descargar y tiene pocos medidores en Sudamérica; (3) productos globales descargables (≈ 10 km): más gruesos que el satélite. Pendiente opcional: pedir al INQUIMAE (campaña de tubos pasivos 2018) o al CIMA-UBA (proyecto 2025–2026) mediciones a nivel de calle para validar.

## 2026-10-27 — Cambio de usuario: de vivienda a runners (registro tardío, 1/12)
- **Qué:** RESPIRA deja de comparar comunas para comprar vivienda y pasa a recomendar recorridos a runners. La unidad pasa de la comuna al tramo de calle; se borran los procesados por comuna (ver la entrada "Limpieza" de este día) y la hipótesis pasa a ser sobre senderos contra el resto de las calles.
- **Por qué:** un runner decide cuadra por cuadra, y los mismos datos (aire, verde, ruido, tránsito) se pueden llevar a la calle. Para vivienda, la mayoría de los datos estaba por comuna y el único dataset de alquiler tenía el 74 % de los precios vacíos.
- **Nota:** antes no había entrada propia; el cambio solo aparecía mencionado en la limpieza del 27/10.

## 2026-10-27 — Espacios verdes públicos (GCBA): filtrado
- **Qué:** `espacio_verde_publico__filtrado.csv` (script `codigo/filtrar_espacio_verde_publico.py`) deja 2.127 de 2.176 espacios. Salen los patios de juegos (27: chicos y con piso duro), el Barrio Municipal Soldati (complejo de viviendas, no espacio verde) y 21 polígonos de menos de 10 m² (restos de dibujo que harían creer que una cuadra bordea un espacio verde).
- **Quedan** parques, parques semipúblicos (Reserva Ecológica, Costanera Norte, Balneario Norte, Parque de la Raza, Bosque Alegre), plazas, plazoletas, canteros centrales (boulevards arbolados), jardines y paseos.
- **Columnas que quedan:** `id`, `nombre`, `clasificac`, `area` (m²) y `geometry`. Salen nombre abreviado, barrio, comuna, ubicación, perímetro, patio de juegos, padrinazgo, datos legales y `observacio` (vacía).
- **Pendiente para el índice:** hay dos fuentes de verde (este dataset y los parques de OSM) que se superponen. Propuesta: GCBA como fuente principal (oficial, con superficie) y OSM para lo que no tiene, como las sendas dentro de los parques.

## 2026-10-27 — Arbolado público lineal: filtrado
- **Qué:** `arbolado-publico-lineal-2017-2018__filtrado.csv` (script `codigo/filtrar_arbolado_lineal.py`) deja 354.838 de 370.180 árboles. Salen los 15.342 sin coordenadas: no se pueden asignar a una cuadra y solo el 15 % tiene dirección para ubicarlos. Faltan más en las comunas 8 (9,5 %), 1 (8,5 %) y 4 (7 %): ahí el arbolado queda algo subestimado.
- **Quedan** los árboles con diámetro 0 (6.378), sin altura (4.322) o de especie "No identificado" (9.411): el árbol existe aunque falte la medida o la especie.
- **Columnas que quedan:** `nro_registro`, `long`, `lat`, `nombre_cientifico` (alergias), `altura_arbol` y `diametro_altura_pecho` (sombra), `ancho_acera` (espacio para correr), `calle_nombre` y `calle_altura` (verificar la asignación a la cuadra). Salen `tipo_activ` (siempre "Lineal"), `comuna`, `manzana` (60 % vacía), `calle_chapa` y `direccion_normalizada` (repiten la dirección), `ubicacion` y los tres datos de la cazuela.
- **Para el procesado:** especies alergénicas = `Fraxinus` (fresno, 153.118), `Platanus` (plátano, 32.319) y `Ligustrum` (ligustro, 17.175). Ojo: `Acer pseudoplatanus` no es plátano. 124.396 árboles comparten la coordenada exacta con otro (el censo ubicó varios árboles de una cuadra en el mismo punto): sirve para contar por cuadra, no para la posición exacta.

## 2026-10-27 — Mapa de Ruido 2018: filtrado
- **Qué:** `medicion_de_ruido_diurno_2018__filtrado.csv` (156 zonas) y `medicion_de_ruido_nocturno_2018__filtrado.csv` (149 zonas), con el script `codigo/filtrar_mapa_ruido.py`. Salen 11 duplicados exactos del diurno (10 zonas de la Comuna 10 y 1 de la Comuna 9).
- **Columnas que quedan:** `wkt`, `limite_inferior_rango_db`, `limite_superior_rango_db` y `periodo` (redundante dentro de cada archivo, pero permite juntar día y noche). Salen `rango_db` (repite los límites en texto), `leyenda` (agrupa todo lo que supera 80 dBA y en el nocturno etiqueta 35–40 dBA como "35 dBA o menos"), `color` y `comuna`.
- **Quedan** 9 geometrías inválidas en el diurno y 7 en el nocturno (bordes que se cruzan): corregirlas es transformar, se hace en el procesado.
- **Para el procesado:** el mapa modela el ruido sobre la calzada (58 km² de día y de noche, sin zonas superpuestas). Las veredas y sendas dibujadas aparte en OSM pueden quedar fuera de los polígonos: tomar el polígono más cercano.

## 2026-10-27 — Ruido: la versión 2025 es el mismo modelo que 2018
- **Qué:** se comparó el Mapa de Ruido 2025 con el 2018, rango de dB por rango de dB. El nocturno es idéntico (mismas superficies, polígonos coincidentes al 100 %). En el diurno, donde hay datos en ambas versiones, los polígonos coinciden exactamente; a 2025 le faltan partes (la Comuna 1 y algunas zonas tranquilas).
- **Conclusión:** la versión 2025 no es una medición nueva, es el modelo 2018 republicado con huecos. Se sigue usando 2018, la versión completa. En el portal no hay años posteriores a 2025 (revisado el 2026-10-27; la fecha de actualización del 2026-10-02 corresponde a la página, no a datos nuevos).

## 2026-10-27 — Limpieza: se borran los procesados por comuna
- **Qué:** se borran los procesados que trabajaban por comuna (`colectivos-gtfs__pasadas_por_comuna_dia_noche.csv`, `osm_vias_principales_caba__presion_vial_por_comuna.csv`, `osm_vias_principales_caba__presion_vial_combinada_con_colectivos.csv`, `medicion_de_ruido_2018__promedio_por_comuna.csv`) y sus scripts; `conteo-vehicular__con_comuna.csv` y su script (el original ya no está en `datasets/` y las pasadas de colectivo por tramo lo reemplazan como dato de tránsito); `convertir_xlsx_a_csv.py` (convertía los Excel inmobiliarios, descartados).
- **Por qué:** el proyecto pasó de la comuna al tramo de calle como unidad (cambio de rumbo a runners). Quedan en el historial de git.

## 2026-10-27 — Presión vial: pasadas de colectivo por tramo, tipo de día y franja
- **Qué:** `colectivos-gtfs__pasadas_por_tramo_franja.csv` (script `codigo/colectivos_pasadas_por_tramo.py`, ~6 min). Una fila por tramo × tipo de día (hábil, sábado, domingo, feriado) × franja, con `viajes` y `pasadas_por_hora`. 9.585 tramos con colectivo, 189.638 filas, 9 MB: liviano para la app.
- **Franjas:** madrugada 0–6 h, mañana 6–10 h, mediodía 10–16 h, tarde 16–20 h, noche 20–24 h.
- **Método:** un tramo es parte de un recorrido si al menos el 60 % de su largo queda a menos de 12 m de la línea del recorrido (shape). La franja de cada viaje en ese tramo sale de la hora en la parada anterior. Se suman todas las líneas y ambos sentidos.
- **Por qué:** `stop_times` (269 MB, 9,7 millones de filas) no puede cargarse en la app; el resumen sí. Los tipos de día permiten recomendar avenidas que el fin de semana tienen poco tránsito (ej.: Av. Santa Fe a la mañana, 286 pasadas/h en día hábil y 112 el domingo).
- **Limitaciones:** es la programación de 2019 (colectivos programados, no los que pasaron). En avenidas con boulevard dibujadas como dos líneas, un recorrido puede quedar asignado a ambas manos y sobrestimar las pasadas.
- **Alternativa descartada:** franjas hora por hora (más detalle, archivo 4–5 veces más grande); por ahora alcanzan 5 franjas.

## 2026-10-27 — Presión vial: vías principales filtradas y GTFS por tramo
- **Qué:** `osm_vias_principales_caba__filtrado.csv` (script `codigo/filtrar_osm_vias_principales.py`) deja 7.457 de 7.517 tramos: salen 60 cuyo punto medio cae fuera de CABA. Quedan todos los tipos (autopistas, avenidas y sus ramales), porque todos son fuentes de tránsito.
- **Columnas:** quedan `maxspeed` y `lanes` (acá completas en ~90 % y miden la intensidad del tránsito, a diferencia de la red peatonal), `oneway` (las avenidas con boulevard están dibujadas como dos líneas de mano única) y, desde `otras_etiquetas`, `hgv` (tránsito pesado), `bridge` (autopista elevada) y `tunnel`. Salen las columnas de caminabilidad, que ya están en la red peatonal.
- **GTFS:** se volvió a descargar `colectivos-gtfs.zip` (209 MB, no va a git) para calcular pasadas de colectivo por tramo. El procesado anterior por comuna (`colectivos-gtfs__pasadas_por_comuna_dia_noche.csv`) queda obsoleto, porque el proyecto ya no trabaja por comuna.
- **GTFS filtrado** (`codigo/filtrar_colectivos_gtfs.py`, archivos `colectivos-gtfs__filtrado_*.csv`): paradas dentro de CABA (8.321 de 43.594), sus pasadas (9,7 millones de filas en `stop_times`) y los viajes, recorridos y líneas que pasan por ellas (252.351 viajes, 1.122 recorridos, 573 líneas). **Se mantienen los cuatro tipos de día** (1 sábado, 2 domingo, 3 hábil, 4 feriado): la app va a recomendar, por ejemplo, una avenida muy transitada en semana que el fin de semana tiene poco tránsito. De `stop_times` salen `departure_time`, `timepoint` y `shape_dist_traveled` (no hacen falta para contar pasadas). `stop_times` filtrado pesa más de 100 MB y no va a git: se regenera con el script.

## 2026-10-27 — Red de calles y sendas de OSM: filtrado
- **Qué:** `osm_red_peatonal_caba__filtrado.csv` (script `codigo/filtrar_osm_red_peatonal.py`) deja 36.008 elementos. Quedan calles de todo tipo, veredas, sendas, peatonales, bicisendas, calles de convivencia (`living_street`) y caminos de tierra, más parques, reservas, jardines, pistas y espejos de agua como capas de apoyo.
- **Se suma un complemento de parques** (`datasets/osm_parques_complemento_caba.json`, consulta en `codigo/overpass_parques_complemento_caba.overpassql`): parques, reservas y jardines que OSM tiene cargados como relaciones y la primera descarga no traía (Reserva Ecológica Costanera Sur y Costanera Norte, Parque Indoamericano, Parque Roca, Rosedal Sur, entre otros). Los Bosques de Palermo no existen en OSM como un solo parque: están divididos en plazas (Plaza Holanda, Plaza Sicilia, etc.) que ya venían en la primera descarga.
- **Salen:** `service` (garajes, estacionamientos), `steps` (escaleras), ramales `*_link`, `trunk`, `corridor` (pasillos internos), `raceway` (autódromo), los 8 tramos con `foot=no` (pista de ciclismo del Parque Sarmiento), 1 relación sin geometría armable y 54 tramos cuyo punto medio cae fuera de CABA (OSM trae todo lo que toca el límite: General Paz, Riachuelo).
- **Columnas que salen:** `foot`, `access`, `bicycle`, `oneway`, `cant_puntos` (casi vacías o sin uso para correr); `maxspeed` y `lanes` (repiten el tipo de vía, están incompletas y la presión vial ya se mide con tipo de vía + colectivos).
- **`otras_etiquetas`:** se pasan a columna propia `footway` (vereda dibujada aparte / cruce peatonal), `crossing` (tipo de cruce), `smoothness` (qué tan liso es el piso), `tunnel` (pasos bajo nivel) y `area` (`yes` = plaza seca o explanada: es una superficie, no una línea, y su `largo_m` es el perímetro; hay 366). El resto se descarta, incluida `hgv` (rutas de camiones).
- **Por qué:** la red es la unidad común de RESPIRA (el tramo) y tiene que contener solo lugares de CABA donde se puede correr. Las avenidas quedan: las penaliza el índice, no el filtro.
- **Para el armado del índice (no es filtrado):** 588 veredas dibujadas aparte duplican su cuadra; 1.322 tramos miden menos de 5 m (cruces); algunos tramos superan los 2 km y habrá que cortarlos en las esquinas; `surface` tiene 26 valores para agrupar; en `lit`, `24/7` equivale a `yes`.

## 2026-10-25 — Prototipo funcional de prueba (`app/index.html`)
- **Qué:** Primera versión web navegable con datos reales de las 15 comunas. Sigue el flujo de la v3: búsqueda → resultados (mapa + ranking de 3) → detalle con lecturas → comparar → cómo se calcula. La IA convierte el texto libre en filtros, da la recomendación final, explica cada comuna ("Para ustedes") y responde en el chat. Los prompts están versionados en `prompts/prompts_v1.md`.
- **Índice provisorio:**
  - cada componente se expresa en % respecto del promedio de CABA, sin escala 0–100;
  - el ruido se convierte a sonoridad percibida: 2^((dB CABA − dB comuna) ÷ 10) − 1, es decir que 10 dB menos se perciben como la mitad de ruido;
  - cada componente tiene un tope de ±100 %, para que el verde de la Comuna 1 (Reserva Ecológica) no domine;
  - pesos iniciales por etapa familiar (aire / verde / arbolado / ruido / vial): sin hijos 25/20/15/20/20 · esperando un bebé 30/15/15/25/15 · hijos chicos 25/20/15/25/15 · hijos grandes 25/25/15/15/20.
- **Resultado:** con la búsqueda de ejemplo (3 amb., hasta USD 190.000, esperando un bebé, noche) el ranking da 12 → 13 → 10, distinto del 12 → 11 → 9 de ejemplo de los prototipos.
- **Lecturas propias para contexto:** precio ("entre las más baratas"…) y nacimientos ("entre las que más bajaron"…), para no presentar una baja de nacimientos como algo "peor".
- **Limitación:** la IA funciona solo dentro de Claude (capacidad `sample` de los artifacts). Publicada en Netlify, la búsqueda usa reglas simples y los bloques de IA muestran que no está disponible.
- **A revisar con el equipo:** la conversión de ruido, el tope de ±100 % y los pesos.

## 2026-10-20 — Prototipo v3: lecturas primero, dato duro al pasar el mouse
- **Qué:** Cada dato se muestra como una lectura en lenguaje simple más la posición de la comuna entre las 15. El dato duro (valor, fuente, promedio de CABA y referencia) aparece al pasar el mouse. "Para ustedes" queda como inferencia de la IA. El precio se traduce a un departamento concreto (m² × 70 m²).
- **Por qué:** para la familia usuaria, un número como "62,7 dBA" no significa nada. La lectura se calcula con una regla fija según la posición (1–3 entre las mejores, 4–6 mejor que el promedio, 7–9 en el promedio, 10–12 peor, 13–15 entre las peores), así que es reproducible y no es inferencia del LLM. Esto mantiene la distinción dato duro / inferencia que pide la rúbrica.
- **Referencia de ruido:** OMS, Guías de ruido ambiental (2018), para tránsito: menos de 45 dB de noche y menos de 53 dB como promedio ponderado de 24 h. En la calle, ninguna comuna la cumple, así que la lectura compara entre comunas.
- **Alternativa descartada:** mostrar solo el número con un ⓘ (v2). También que la IA escriba cada lectura: sería menos reproducible y mezclaría dato e inferencia.
- **Nota técnica:** el plan Starter de Figma permite 3 páginas por archivo, así que la v3 está en la misma página que la v2, debajo.

## 2026-10-20 — Prototipo de baja fidelidad v2
- **Qué:** Segunda iteración del wireframe (`diseno/prototipos/prototipo_v2/`), con dos pantallas nuevas: "Cómo se calcula el índice" y "Comparar comunas". Cambios de criterio:
  - cada dato duro muestra su valor en la unidad propia y la comparación con el promedio de CABA;
  - el verde se expresa como % de la superficie;
  - los alérgenos se personalizan según la especie que indica el usuario;
  - la natalidad se muestra como contexto y como base de la tendencia de valor.
- **Por qué:** el índice se arma comparando cada componente con el promedio de la Ciudad, así que la interfaz tiene que mostrar esa comparación. No hay población por comuna para calcular el verde por habitante. La natalidad es una variable de la hipótesis y no aparecía en la v1.
- **Corrección:** en la v1, la IA estimaba "demanda sostenida" de 3 ambientes, pero la natalidad bajó 26 % en CABA desde 2020 (36 % en la Comuna 12). En la v2 la tendencia pasa a "estable".
- **Alternativa descartada:** modificar la v1. Se mantiene intacta para poder comparar las iteraciones.

## 2026-10-19 — Presión vial: cómo se combinan red vial y colectivos
- **Qué:** La presión vial de cada comuna es el promedio, **con el mismo peso (50/50)**, de dos indicadores expresados relativos al promedio de la Ciudad:
  - km de autopistas y avenidas por km² (OpenStreetMap);
  - pasadas de colectivo por hora y por km² (GTFS).
  Se calcula un valor de día y otro de noche (`osm_vias_principales_caba__presion_vial_combinada_con_colectivos.csv`).
- **Por qué:** las dos medidas tienen unidades distintas, así que para sumarlas hay que llevarlas a una misma escala. Se eligió "relativo al promedio de CABA" porque es coherente con la decisión de no pasar los componentes a 0–100 y dar el índice como porcentaje. Además se lee fácil en la interfaz ("+52 % que el promedio de la Ciudad"). El mismo peso evita que una sola fuente domine: la Comuna 8 tiene mucha autopista pero pocos colectivos, y la 3 al revés.
- **Alternativa descartada:**
  - normalizar cada indicador de 0 a 1 entre la comuna mínima y la máxima, porque depende de los extremos y el equipo ya había descartado las escalas 0–100;
  - usar solo uno de los dos indicadores.
- **Ajuste de nombres:** el procesado de colectivos pasó a llamarse `colectivos-gtfs__pasadas_por_comuna_dia_noche.csv`, para respetar la regla `nombre_original__transformacion` (el archivo original se llama `colectivos-gtfs.zip`).

## 2026-10-19 — Tránsito: "presión vial" en lugar de "flujo vehicular"
- **Qué:** El componente de tránsito del índice pasa a ser **presión vial** y se arma con dos fuentes que cubren las 15 comunas con el mismo método:
  - km de autopistas y avenidas por km² de comuna (OpenStreetMap);
  - pasadas de colectivo por km² y por hora, de día y de noche (GTFS de colectivos, programación 2019). Usa las mismas franjas que el ruido, así que también puede ir en el carrusel día/noche.
- **Conteo vehicular y Flujo vehicular (GCBA):** salen del índice. Los 49 cruces del conteo quedan como capa de contexto en el mapa (vehículos por hora en cada cruce).
- **Por qué:** los datos de conteo de GCBA cubren 14 de 15 comunas, pero con métodos, años y tipos de vía que no se pueden comparar (ver entrada anterior). No hay datos públicos de flujo medido por comuna: Waze/Congestiómetro solo se comparte con gobiernos, y TomTom, Google y HERE son pagos.
- **Limitación a comunicar:** presión vial mide **exposición** (cuánta vía de tránsito intenso y cuántos colectivos programados hay), no autos contados.
- **Alternativa descartada:** meter en el índice el conteo vehicular y el flujo vehicular de GCBA (no son comparables entre sí); sacar el tránsito del índice y solo mencionarlo en el disclaimer.
- **Resuelto:** la combinación está en la entrada de arriba. Cambia la fórmula presentada en la Entrega 1 ("− flujo vehicular" pasa a "− presión vial"), así que hay que explicarlo en el informe de la próxima entrega.

## 2026-10-19 — Ruido: se confirma la versión 2018
- **Qué:** Se volvió a bajar el Mapa de Ruido 2025 del portal (recurso actualizado el 04-08-2026). Es idéntico al descargado el 22-09-2026: la Comuna 1 sigue casi vacía. Se mantiene la versión 2018.
- **Por qué:** la página del dataset se había actualizado el 02-10-2026 y había que descartar que la versión 2025 se hubiera corregido, porque sería la más reciente.
- **Alternativa descartada:** usar 2025 para todas las comunas salvo la 1, que mezclaría dos años distintos.

## 2026-10-19 — Ruido: valor por comuna, día y noche
- **Qué:** El ruido se resume en un dBA por comuna para el día y otro para la noche (`medicion_de_ruido_2018__promedio_por_comuna.csv`), con un promedio ponderado por la superficie de cada zona del Mapa de Ruido 2018.
- **Índice:** el ruido nocturno pesa más cuando la etapa familiar es "esperando un bebé" o "hijos chicos". La app lo explica en un bloque de inferencia ("para familias con bebés priorizamos el ruido nocturno"), porque el criterio de ponderación es del equipo y no sale del dato.
- **Interfaz:** en la tarjeta, el ruido es un dato con carrusel (noche / día). El primer slide es el que pesa en el índice, y el segundo se anuncia con una etiqueta visible.
- **Por qué:** el ranking cambia entre franjas. De día la más ruidosa es la Comuna 3 y la más tranquila la 11; de noche, la 14 y la 12. La Comuna 9 está en el medio de día y es la segunda más tranquila de noche.
- **Alternativa descartada:** versión 2025 del Mapa de Ruido (en la descarga del 22-09-2026 le falta la Comuna 1; revisada de nuevo el 2026-10-19: sin cambios); un solo valor promedio día/noche.

## 2026-10-19 — Tránsito: ubicación de los cruces y cobertura por comuna
- **Qué:** Se ubicaron los 49 cruces de `conteo-vehicular.csv` con el arbolado lineal y los límites de comunas, sin servicios externos (ver `diccionario.md`). Cubren 11 comunas. Si se suman los 6 puntos con coordenadas de Flujo Vehicular, que caen en las comunas 1, 3, 7, 13 y 14, quedan cubiertas 14 de las 15 comunas: falta la 2.
- **Por qué:** había que ver si los datos de tránsito de GCBA alcanzaban para dar un valor por comuna antes de sacarlos del índice.
- **Resultado:** las dos fuentes no son comparables. Conteo es manual, de 2018–2019, de una a pocas horas por cruce y en calles internas y avenidas. Flujo es de sensores continuos, de 2020–2022 (con pandemia) y en accesos y autopistas. Además, varias comunas tienen un solo punto.
- **Informe Movilidad OMSV (jul. 2026):** se descartó para el índice. Trae totales mensuales de toda la ciudad (SUBE, autopistas, 20 avenidas, congestión TomTom) sin desagregación por comuna. Puede servir como contexto de tendencia general.
- **Alternativa descartada:** ubicar los cruces con un servicio de direcciones externo (USIG, Nominatim), que no estaba disponible desde el entorno de trabajo. Se usó el arbolado lineal, que trae calle y coordenadas de cada árbol.
- **Resuelto:** ver la entrada "Presión vial" de arriba.

## 2026-10-19 — Definiciones de interfaz para el prototipo en Figma
- **Qué:**
  - El chat con la IA es una burbuja flotante, disponible en todas las pantallas.
  - Las limitaciones de los datos se comunican en un disclaimer al pie de la página.
  - Jerarquía de información: ranking (puntaje, precio/m², una frase) → tarjeta de zona (componentes del índice, alérgenos, tendencia de valor) → detalle (fuentes, año del dato, dato duro vs inferencia).
  - La unidad geográfica que se muestra es la comuna.
  - Alquiler queda fuera por ahora: el prototipo trabaja solo con compra.
- **Por qué:** casi todos los datasets están agregados por comuna, y el único dataset de alquiler (2013–2019) tiene el 74 % de los precios vacíos.
- **Alternativa descartada:** chat como panel lateral fijo o como paso propio del flujo; mostrar por barrio.

## 2026-10-06 — Armado del repositorio y revisión de datasets
- **Qué:** Los originales quedaron en `datasets/` con el nombre de descarga y documentados en `diccionario.md`. Los 3 Excel de IDECBA se convirtieron a CSV con `codigo/convertir_xlsx_a_csv.py`, que guarda los resultados en `datasets_procesados/`.
- **Por qué:** Así se puede rastrear cada procesado hasta su original, y el paso a CSV se puede repetir corriendo el script.
- **Qué quedó afuera:** `arbolado-publico-lineal-2017-2018.csv` (60 MB) no se sube. Está en `.gitignore`, y su link y fecha de descarga están en el readme.

## 2026-10-06 — Meteorología: ERA5 en lugar de TMI
- **Qué:** El control climático se hace con ERA5 (Google Earth Engine), a las horas 16–18 UTC.
- **Por qué:** TMI (GCBA) solo tenía series de 2011–2012 y no se puede cruzar con NO2 2018–2026. Las horas de ERA5 coinciden con el paso de Sentinel-5P.
- **Alternativa descartada:** TMI.

## 2026-10-06 — Calidad del aire: NO2 satelital (Sentinel-5P)
- **Qué:** Se usa NO2 troposférico satelital, mensual por comuna y diario en 3 estaciones.
- **Por qué:** Cubre las 15 comunas, mientras que las estaciones APrA solo cubren su entorno.
- **Limitación:** Es columna de aire, no concentración a nivel de calle. No hay PM10 ni CO. Hay valores raros por resolver: 5 negativos y 372 mayores a 300 en el archivo de estaciones.

## 2026-10 — Alcance geográfico: las 15 comunas
- **Qué:** El proyecto trabaja con las 15 comunas.
- **Alternativa descartada:** limitarlo a las comunas 1, 4 y 6, alrededor de las estaciones APrA.

## 2026-10 — Hipótesis: "valor" en lugar de "demanda"
- **Qué:** La hipótesis predice el valor del inmueble (USD/m²) y no la demanda.
- **Por qué:** Hay series de precio por comuna y por ambientes (IDECBA), pero no hay datos de demanda.

## Pendientes
- [ ] Fuente médica para la época de polen de plátano, fresno y ligustro (hoy es una decisión de diseño).
- [ ] Tránsito según la hora de la salida: el dataset de colectivos ya tiene franjas; usarlo implica volver a generar la red.
- [ ] Validar el NO2 satelital con mediciones a nivel de calle (INQUIMAE, CIMA-UBA).
- [ ] Probar la hipótesis con recorridos reales de runners (hoy, con la red y la lista de circuitos del equipo).
- [x] ~~Subir los scripts de Google Earth Engine a `codigo/`~~ (están: `codigo/gee_*.js`).
- Sin efecto desde el cambio a runners (27/10): conseguir precios de alquiler y población por comuna, unificar la unidad geográfica de precios (AX03 / AX08). Ruido, espacios verdes y límites de comunas ya están en `datasets/`.
- [ ] Decidir cómo filtrar los valores raros de NO2 del archivo por estación (la app usa la grilla, no ese archivo).
