"""Marca los tramos de la red que son subidas (v16 · prototipo): rampas y puentes de OSM + pendiente de la altura.

Uso (desde la carpeta respira/):
    python3 diseno/prototipos/prototipo_funcional_v16/codigo/construir_capa_subidas.py \
        datasets/osm_red_peatonal_caba.csv \
        diseno/prototipos/prototipo_funcional_v16/datos/red.js \
        diseno/prototipos/prototipo_funcional_v16/datos/subidas.js \
        diseno/prototipos/prototipo_funcional_v16/datasets/curvas-de-nivel.csv

Fuentes:
- OSM: datasets/osm_red_peatonal_caba.csv (etiqueta incline).
- Altura: "Elevación terreno" de BA Data (curvas de nivel cada 1 m, de 0 a 26 m; separador ";"; CC-BY 2.5 AR),
  https://data.buenosaires.gob.ar/dataset/elevacion-terreno, bajado el 2026-11-30 (actualizado el 2026-11-25).

Qué hace con la altura (v16 · barrancas):
- La altura de cada esquina se interpola entre las dos curvas de nivel más cercanas con distinta cota.
- Pendiente del tramo = diferencia de altura entre sus dos esquinas / largo. Los tramos de menos de 20 m no se
  miden (una diferencia chica en un tramo corto da pendientes falsas).
- Es subida si la pendiente es de 4 % o más (unos 17,6 km en CABA; 2,2 km en las barrancas de Belgrano).
  Con 3 % se marcaban 45 km, ya con calles casi planas; con 5 % se perdía la mitad de la barranca.

Qué hace con OSM:
- Toma de OSM las vías con la etiqueta `incline` (rampas, pasarelas, puentes peatonales y pasos bajo nivel).
  Deja afuera las escaleras (`highway=steps`): ya no están en la red, así que ningún recorrido las usa.
  También deja afuera `incline=0` / `0%` (OSM las marca como planas).
- Cruza esas vías con los tramos de la red por geometría: un tramo es subida si al menos 2 de 3 puntos
  (a un cuarto, a la mitad y a tres cuartos del tramo) quedan a menos de 6 m de una vía con `incline`.
- No regenera la red: escribe una capa aparte (como capas.js para el polen) que la app carga junto con red.js.
- Si la etiqueta trae un porcentaje ("8%"), se guarda; si solo dice "up" o "down", queda sin porcentaje.

Límite: solo ve las subidas que alguien cargó en OSM. No ve la pendiente de una calle común (por ejemplo,
las que bajan por las barrancas): para eso hace falta la altura del terreno ("Elevación terreno", BA Data).

Python puro (sin shapely), para que corra sin instalar nada.
"""
import csv, json, math, re, sys
from collections import defaultdict
from datetime import date

ORIGEN, RED, SALIDA = sys.argv[1:4]
CURVAS = sys.argv[4] if len(sys.argv) > 4 else None
PENDIENTE_MIN = 4    # % desde el que un tramo cuenta como subida
LARGO_MIN = 20       # m: los tramos más cortos no se miden
CERCA_M = 6          # distancia máxima de un punto del tramo a la vía con incline
CELDA_M = 50         # grilla para buscar rápido las vías cercanas
LAT0, LON0 = -34.6, -58.45
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110540
def a_metros(lon, lat): return ((lon - LON0) * KX, (lat - LAT0) * KY)

def etiqueta(celda, clave):
    for par in (celda or '').split(' | '):
        k, _, v = par.partition('=')
        if k.strip() == clave:
            return v.strip()
    return None

NUM = re.compile(r'-?\d+\.?\d*')
def coords(wkt):
    v = [float(x) for x in NUM.findall(wkt)]
    return list(zip(v[0::2], v[1::2]))

# 1. Vías con incline (sin escaleras ni las marcadas como planas)
segmentos, grilla = [], defaultdict(list)
vias = 0
with open(ORIGEN, encoding='utf-8-sig') as f:
    for r in csv.DictReader(f):
        inc = etiqueta(r['otras_etiquetas'], 'incline')
        if not inc or r['highway'] == 'steps' or not r['wkt'].startswith('LINESTRING'):
            continue
        if re.fullmatch(r'0+(\.0+)?\s*%?', inc):
            continue
        pct = NUM.search(inc)
        pct = abs(float(pct.group())) if pct and '%' in inc else None
        pts = [a_metros(lon, lat) for lon, lat in coords(r['wkt'])]
        vias += 1
        for p, q in zip(pts, pts[1:]):
            k = len(segmentos)
            segmentos.append((p, q, pct))
            x0, x1 = sorted((p[0], q[0])); y0, y1 = sorted((p[1], q[1]))
            for cx in range(int((x0 - CERCA_M) // CELDA_M), int((x1 + CERCA_M) // CELDA_M) + 1):
                for cy in range(int((y0 - CERCA_M) // CELDA_M), int((y1 + CERCA_M) // CELDA_M) + 1):
                    grilla[(cx, cy)].append(k)
print('vías con incline (sin escaleras):', vias, '· segmentos:', len(segmentos))

def distancia(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = dx * dx + dy * dy
    t = 0 if L == 0 else max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L))
    return math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)

def cercana(p):
    """Distancia a la vía con incline más cercana y su porcentaje (si lo tiene)."""
    mejor, pct = math.inf, None
    for k in grilla.get((int(p[0] // CELDA_M), int(p[1] // CELDA_M)), ()):
        a, b, pc = segmentos[k]
        d = distancia(p, a, b)
        if d < mejor: mejor, pct = d, pc
    return mejor, pct

def punto_en(pts, frac):
    largos = [math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:])]
    meta, acum = sum(largos) * frac, 0
    for (a, b), L in zip(zip(pts, pts[1:]), largos):
        if acum + L >= meta and L > 0:
            t = (meta - acum) / L
            return (a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]))
        acum += L
    return pts[-1]

# 2. La red de v16
texto = open(RED, encoding='utf-8').read()
red = json.loads(texto[texto.index('=') + 1: texto.rstrip().rindex(';')])
E = red['escala_coordenadas']
nlon, nlat = red['nodos']['lon'], red['nodos']['lat']
t = red['tramos']
nT = len(t['a'])

subida, pendiente, metros = [], {}, 0
desde_osm = 0
for i in range(nT):
    a, b, g = t['a'][i], t['b'][i], t['geo'][i]
    pts = [a_metros(nlon[a] / E, nlat[a] / E)] + [a_metros(g[k] / E, g[k + 1] / E) for k in range(0, len(g), 2)] + [a_metros(nlon[b] / E, nlat[b] / E)]
    cerca = [cercana(punto_en(pts, f)) for f in (0.25, 0.5, 0.75)]
    if sum(d <= CERCA_M for d, _ in cerca) >= 2:
        subida.append(i)
        metros += t['largo'][i]
        pcts = [pc for d, pc in cerca if d <= CERCA_M and pc is not None]
        if pcts: pendiente[i] = round(max(pcts))
desde_osm = len(subida)
print('OSM: tramos marcados como subida:', desde_osm, f'· {metros / 1000:.1f} km', '· con porcentaje:', len(pendiente))

# 3. Altura: curvas de nivel → altura de cada esquina → pendiente de cada tramo
desde_altura, metros_altura = 0, 0
if CURVAS:
    csv.field_size_limit(10 ** 9)
    C = 40
    curvas, grilla_c = [], defaultdict(list)
    for r in csv.DictReader(open(CURVAS, encoding='utf-8-sig'), delimiter=';'):
        z = float(r['COTA']); v = [float(x) for x in NUM.findall(r['GEOMETRY'])]
        pts = [a_metros(v[k], v[k + 1]) for k in range(0, len(v) - 1, 2)]
        for p, q in zip(pts, pts[1:]):
            k = len(curvas); curvas.append((p, q, z))
            for cx in range(int(min(p[0], q[0]) // C), int(max(p[0], q[0]) // C) + 1):
                for cy in range(int(min(p[1], q[1]) // C), int(max(p[1], q[1]) // C) + 1):
                    grilla_c[(cx, cy)].append(k)

    def altura(p, anillos=10):
        """Interpola entre la curva más cercana y la más cercana de otra cota (hasta ~400 m)."""
        cx, cy = int(p[0] // C), int(p[1] // C)
        mejor = {}
        for r in range(anillos + 1):
            for i in range(cx - r, cx + r + 1):
                for j in range(cy - r, cy + r + 1):
                    if max(abs(i - cx), abs(j - cy)) != r: continue
                    for k in grilla_c.get((i, j), ()):
                        a, b, z = curvas[k]; d = distancia(p, a, b)
                        if d < mejor.get(z, math.inf): mejor[z] = d
            if len(mejor) >= 2 and sorted(mejor.values())[1] < r * C: break
        if not mejor: return None
        orden = sorted(mejor.items(), key=lambda x: x[1])
        z1, d1 = orden[0]
        if len(orden) == 1: return z1
        z2, d2 = orden[1]
        return z1 + (z2 - z1) * d1 / (d1 + d2)

    Z = [altura(a_metros(nlon[i] / E, nlat[i] / E)) for i in range(len(nlon))]
    print('altura: esquinas sin dato:', sum(z is None for z in Z), 'de', len(Z))
    ya = set(subida)
    for i in range(nT):
        za, zb, L = Z[t['a'][i]], Z[t['b'][i]], t['largo'][i]
        if za is None or zb is None or L < LARGO_MIN: continue
        pct = abs(zb - za) / L * 100
        if pct < PENDIENTE_MIN: continue
        if i not in ya:
            subida.append(i); ya.add(i); desde_altura += 1; metros_altura += L
        pendiente[i] = max(pendiente.get(i, 0), round(pct))
    print('altura: tramos con pendiente >=', PENDIENTE_MIN, '%:', desde_altura, f'· {metros_altura / 1000:.1f} km')

capa = {
    'version': 1, 'generado': date.today().isoformat(), 'tramos': nT,
    'fuente': 'OpenStreetMap: vías con la etiqueta incline (rampas, pasarelas, puentes y pasos bajo nivel; sin escaleras, que no están en la red)'
              + (' + pendiente calculada con las curvas de nivel de la Ciudad ("Elevación terreno", BA Data)' if CURVAS else ''),
    'parametros': {'cerca_m': CERCA_M, 'pendiente_min': PENDIENTE_MIN, 'largo_min_m': LARGO_MIN},
    'cuantos': {'osm': desde_osm, 'altura': desde_altura},
    'subida': subida,                                   # índices de tramo
    'pendiente': {str(k): v for k, v in pendiente.items()},   # % cuando OSM lo trae
}
with open(SALIDA, 'w', encoding='utf-8') as f:
    f.write('/* Generado por codigo/construir_capa_subidas.py (prototipo v16) — no editar a mano */\nwindow.RESPIRA_SUBIDAS=')
    json.dump(capa, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')
print('listo:', SALIDA)
