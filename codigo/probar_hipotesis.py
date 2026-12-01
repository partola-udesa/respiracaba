"""
RESPIRA — Prueba de la hipótesis
================================

Hipótesis (readme): los senderos y circuitos donde ya corren los runners de CABA presentan mejores valores de
respirabilidad que el resto de las calles de la Ciudad. Se confirma si el índice promedio por km de los senderos
supera al del resto; se refuta si es igual o menor.

Qué hace
--------
1. Rearma los tramos de esquina a esquina con la misma regla que codigo/construir_red_respirabilidad.py y los
   empareja con app/datos/red.js (mismo orden y mismas esquinas), para saber el tipo de vía OSM de cada tramo.
2. Marca como "sendero" (definición del readme):
   - sendas y caminos (OSM footway, path, track) cuyo punto medio cae dentro de un parque, plaza o reserva
     (espacios verdes del GCBA + parques de OSM);
   - calles peatonales (OSM pedestrian) y costaneras (nombre con "Costanera");
   - tramos a 300 m o menos de un circuito conocido (CIRCUITOS_RUNNER en app/datos.js, lista del equipo).
   Las veredas dibujadas aparte (footway = sidewalk) y los cruces peatonales no son senderos aunque estén en un parque.
3. Compara el índice promedio por km (cada tramo pesa su largo) de senderos y resto, y cada componente.
   Como el índice incluye la vegetación, y los parques son verdes por definición, también se compara el índice
   sin vegetación (aire, ruido de día y tránsito): si los senderos ganan solo por el verde, la prueba es circular.

Salida: datasets_procesados/red_respirabilidad__prueba_hipotesis.csv (una fila por grupo) y el resumen en pantalla.

Cómo correrlo (desde la carpeta del repo)
-----------------------------------------
    pip install shapely numpy
    python3 codigo/probar_hipotesis.py
"""
import csv
import json
import math
import re
from collections import defaultdict

import numpy as np
import shapely

csv.field_size_limit(10**9)
NUM = re.compile(r'-?\d+\.?\d*')

def leer(ruta):
    with open(ruta, encoding='utf-8-sig') as f:
        yield from csv.DictReader(f)

# --- 1. La red de la app (índice por tramo) ---
texto = open('app/datos/red.js', encoding='utf-8').read()
red = json.loads(texto[texto.index('{'):texto.rindex('}') + 1])
E, t = red['escala_coordenadas'], red['tramos']
lon = np.array(red['nodos']['lon']) / E; lat = np.array(red['nodos']['lat']) / E
nT = len(t['a'])

# --- 2. Los mismos tramos, con su fila de OSM (misma regla que construir_red_respirabilidad.py) ---
vias = []
for r in leer('datasets_procesados/osm_red_peatonal_caba__filtrado.csv'):
    if not r['highway'] or not r['wkt'].startswith('LINESTRING') or r['area'] == 'yes':
        continue
    v = [float(x) for x in NUM.findall(r['wkt'])]
    c = [(round(x, 7), round(y, 7)) for x, y in zip(v[0::2], v[1::2])]
    if len(c) >= 2: vias.append((c, r))
usos = defaultdict(int)
for c, _ in vias:
    for p in set(c): usos[p] += 1
    usos[c[0]] += 1; usos[c[-1]] += 1
tramos = []
for c, r in vias:
    actual = [c[0]]
    for p in c[1:]:
        actual.append(p)
        if usos[p] >= 2:
            if len(actual) >= 2: tramos.append((actual, r))
            actual = [p]
    if len(actual) >= 2: tramos.append((actual, r))
id_nodo = {}
def nodo(p):
    if p not in id_nodo: id_nodo[p] = len(id_nodo)
    return id_nodo[p]
ab = [(nodo(c[0]), nodo(c[-1])) for c, _ in tramos]
padre = list(range(len(id_nodo)))
def raiz(i):
    while padre[i] != i:
        padre[i] = padre[padre[i]]; i = padre[i]
    return i
for a, b in ab:
    ra, rb = raiz(a), raiz(b)
    if ra != rb: padre[ra] = rb
tam = defaultdict(int)
for i in range(len(padre)): tam[raiz(i)] += 1
mayor = max(tam, key=tam.get)
tramos = [tr for tr, (a, b) in zip(tramos, ab) if raiz(a) == mayor and a != b]
assert len(tramos) == nT, f'la red cambió: {len(tramos)} tramos rearmados contra {nT} en red.js'
# Control: el primer y el último punto de cada tramo son sus esquinas en red.js
ok = sum(1 for i, (c, _) in enumerate(tramos)
         if abs(c[0][0] - lon[t['a'][i]]) < 2e-5 and abs(c[-1][0] - lon[t['b'][i]]) < 2e-5)
assert ok / nT > 0.999, f'los tramos no coinciden con red.js ({ok} de {nT})'

# --- 3. Parques: espacios verdes del GCBA + parques, jardines y reservas de OSM ---
poligonos = []
for r in leer('datasets_procesados/espacio_verde_publico__filtrado.csv'):
    try: poligonos.append(shapely.from_wkt(r['geometry']))
    except Exception: pass
for r in leer('datasets_procesados/osm_red_peatonal_caba__filtrado.csv'):
    if r['leisure'] in ('park', 'garden', 'nature_reserve') and r['wkt'].startswith(('POLYGON', 'MULTIPOLYGON')):
        try: poligonos.append(shapely.from_wkt(r['wkt']))
        except Exception: pass
poligonos = shapely.make_valid(np.array(poligonos, dtype=object))
arbol = shapely.STRtree(poligonos)
medios = shapely.points([((c[len(c) // 2][0] + c[(len(c) - 1) // 2][0]) / 2, (c[len(c) // 2][1] + c[(len(c) - 1) // 2][1]) / 2) for c, _ in tramos])
en_parque = np.zeros(nT, bool)
en_parque[np.unique(arbol.query(medios, predicate='within')[0])] = True

# --- 4. Circuitos conocidos (app/datos.js) ---
datos = open('app/datos.js', encoding='utf-8').read()
bloque = datos[datos.index('const CIRCUITOS_RUNNER'):]
bloque = bloque[:bloque.index('];')]
circuitos = [(float(a), float(b)) for a, b in re.findall(r'lat: (-?[\d.]+), lon: (-?[\d.]+)', bloque)]
mx = np.array([p.x for p in medios]); my = np.array([p.y for p in medios])
cerca_circuito = np.zeros(nT, bool)
for la, lo in circuitos:
    d = np.hypot((mx - lo) * 111320 * math.cos(math.radians(la)), (my - la) * 110540)
    cerca_circuito |= d <= 300

# --- 5. Senderos ---
hw = np.array([r['highway'] for _, r in tramos]); fw = np.array([r['footway'] for _, r in tramos])
nombre = np.array([(r['name'] or '').lower() for _, r in tramos])
senda_parque = np.isin(hw, ['footway', 'path', 'track']) & ~np.isin(fw, ['sidewalk', 'crossing']) & en_parque
peatonal = hw == 'pedestrian'
costanera = np.char.find(nombre.astype(str), 'costanera') >= 0
sendero = senda_parque | peatonal | costanera | cerca_circuito

largo = np.array(t['largo'], float)
comp = {k: np.array(t[k], float) for k in ('indice', 'vegetacion', 'aire', 'ruido_dia', 'transito')}
comp['indice_sin_verde'] = (comp['aire'] + comp['ruido_dia'] + comp['transito']) / 3

def resumen(m):
    w = largo[m]
    return {'tramos': int(m.sum()), 'km': round(float(w.sum()) / 1000, 1),
            **{k: round(float((v[m] * w).sum() / w.sum()), 1) for k, v in comp.items()}}

grupos = {'senderos': sendero, 'resto': ~sendero, 'toda la red': np.ones(nT, bool),
          'sendas en parques': senda_parque, 'peatonales': peatonal, 'costaneras': costanera,
          'cerca de circuitos (300 m)': cerca_circuito}
filas = [{'grupo': g, **resumen(m)} for g, m in grupos.items()]
with open('datasets_procesados/red_respirabilidad__prueba_hipotesis.csv', 'w', newline='', encoding='utf-8') as f:
    w = csv.DictWriter(f, fieldnames=list(filas[0])); w.writeheader(); w.writerows(filas)
for f in filas: print(f)
s, r = filas[0], filas[1]
print(f"\nÍndice por km: senderos {s['indice']} vs resto {r['indice']} → {'SE CONFIRMA' if s['indice'] > r['indice'] else 'SE REFUTA'}"
      f" (diferencia {s['indice'] - r['indice']:+.1f} puntos)")
print(f"Sin vegetación: senderos {s['indice_sin_verde']} vs resto {r['indice_sin_verde']} ({s['indice_sin_verde'] - r['indice_sin_verde']:+.1f})")
