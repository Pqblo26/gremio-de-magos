"""Monta las hojas de ataque del juego a partir de las definitivas aprobadas.

Uso: python3 scripts/hojas-ataque.py <carpeta definitivas>
Cada personaje queda en public/assets/animaciones/<id>.png: celdas iguales, con el muñeco de 64 px
apoyado abajo y centrado, y su entrada en src/data/animaciones.json.
"""
import json, os, sys
from PIL import Image

D = sys.argv[1]
# id: (fotograma del impacto, segunda hoja, hoja de correr, fotogramas de vuelta al reposo)
F = {
    'frieren': (8, 0, 0, [7, 6, 5]), 'fern': (8, 0, 0, [7, 6, 5]), 'stark': (5, 0, 'correr', []), 'himmel': (6, 0, 'correr', []),
    'heiter': (4, 0, 0, []), 'eisen': (3, 0, 'correr', []), 'sein': (3, 0, 0, [2, 1]), 'ubel': (4, 0, 'correr', []),
    'land': (5, 0, 0, [2, 1]), 'wirbel': (4, 0, 0, []), 'denken': (8, 0, 0, [6, 4, 3]), 'lawine': (6, 0, 0, [3, 2, 1]),
    'kanne': (5, 0, 0, []), 'methode': (8, 0, 0, [5, 3, 1]), 'genau': (8, 0, 0, [6, 4, 2, 1]), 'richter': (5, 0, 0, [3, 2, 1]),
    'laufen': (7, 'final', 'correr', []), 'ehre': (5, 0, 0, []), 'lernen': (8, 0, 0, [6, 4, 3]), 'sense': (5, 0, 0, [3, 2, 1]),
    'edel': (11, 'lanza', 0, []), 'kraft': (15, 'golpe', 'correr', []), 'serie': (6, 0, 0, [2, 1]), 'flamme': (5, 0, 0, [3, 1]),
    'aura': (5, 0, 0, [3, 2, 1]), 'lugner': (5, 0, 0, [2, 1]), 'linie': (5, 0, 'correr', []), 'draht': (4, 0, 0, [2, 1]),
    'qual': (4, 0, 0, [2, 1]), 'macht': (5, 0, 0, [2, 1]), 'heroe_sur': (15, 'golpe', 'correr', []),
    'demonio_espada': (13, 'golpe', 'andar', []), 'zorida': (11, 'golpe', 'correr', []), 'stoltz': (10, 'golpe', 'correr', []),
    'yun': (7, 0, 'correr', [5, 3, 1]), 'scharf': (6, 0, 0, [4, 2, 1]), 'hermon': (8, 0, 0, [5, 2]), 'schlacht': (5, 0, 0, [3, 1]),
    'grausam': (6, 0, 0, [4, 1]), 'solitar': (6, 0, 0, [2, 1]), 'rivale': (12, 'golpe', 'correr', []), 'tot': (5, 0, 0, [2, 1]),
    'granat': (15, 'golpe', 'correr', []), 'milliarde': (6, 0, 0, [2, 1]), 'neu': (6, 0, 0, [2, 1]), 'kanone': (6, 0, 0, [5, 1]),
    'falsch': (4, 0, 0, [7, 1]), 'lange': (8, 0, 0, [7, 2]),
}
MARGEN = {64: 0, 80: 8, 96: 16, 112: 24}  # hueco a la izquierda del muñeco según el ancho de la celda
IZQUIERDA = {'methode_ataque', 'ehre_ataque'}  # estas dos lo llevan pegado al borde

AJUSTE = {'land': -2, 'lawine': 1, 'macht': 1}  # estas hojas venían un par de píxeles corridas respecto al sprite quieto


def celdas(n):
    im = Image.open(f'{D}/{n}.png').convert('RGBA'); w, h = im.width // 3, im.height // 3
    m = 0 if n in IZQUIERDA else MARGEN[w] + AJUSTE.get(n.split('_')[0], 0)
    return [(im.crop((i % 3 * w, i // 3 * h, i % 3 * w + w, i // 3 * h + h)), m) for i in range(9)]


datos = {'_nota': 'Generado por scripts/hojas-ataque.py. celda: ancho y alto; impacto: posición dentro de ataque en la que llega el golpe. Ver docs/ANIMACIONES.md.'}
for id_, (impacto, segunda, correr, vuelta) in F.items():
    fr = celdas(f'{id_}_ataque') + (celdas(f'{id_}_{segunda}') if segunda else [])
    n = len(fr)
    if correr: fr += celdas(f'{id_}_{correr}')
    # Recorte común: hueco a cada lado (igual, para poder voltearlo) y por arriba
    lado = arriba = 0
    for c, m in fr:
        b = c.getbbox()
        lado = max(lado, m - b[0], b[2] - (m + 64)); arriba = max(arriba, c.height - 64 - b[1])
    W, H = 64 + 2 * lado, 64 + arriba
    hoja = Image.new('RGBA', (W * 9, H * -(-len(fr) // 9)))
    for i, (c, m) in enumerate(fr):
        o = Image.new('RGBA', (W, H)); b = c.getbbox()
        o.paste(c.crop(b), (lado + b[0] - m, H - c.height + b[1])); hoja.paste(o, (i % 9 * W, i // 9 * H))
    hoja.save(f'public/assets/animaciones/{id_}.png', optimize=True)
    ultimo = n - 1
    datos[id_] = {'ruta': f'assets/animaciones/{id_}.png', 'celda': [W, H],
                  'ataque': {'cuadros': list(range(n)) + [ultimo] * 3 + vuelta, 'fps': 20 if segunda else 14, 'impacto': impacto}}
    if correr: datos[id_]['correr'] = {'cuadros': list(range(n + (0 if correr == 'andar' else 2), n + 8)), 'fps': 12}
# Los dos gigantes se dibujan a su tamaño (128 px): celdas de 192 × 176, seis por fila
def gigante(n): 
    im = Image.open(f'{D}/{n}.png').convert('RGBA')
    return [im.crop((i % 6 * 192, i // 6 * 176, i % 6 * 192 + 192, i // 6 * 176 + 176)) for i in range(18)]


GIGANTES = {
    'revolte': (gigante('revolte_ataque')[:17] + gigante('revolte_golpe')[10:13], gigante('revolte_reptar')[5:13], 17, 22, []),
    'einsam': (gigante('einsam_ataque')[:17], [], 8, 14, [7, 6]),
}
for id_, (fr, correr, impacto, fps, vuelta) in GIGANTES.items():
    n = len(fr); todas = fr + correr
    hoja = Image.new('RGBA', (192 * 6, 176 * -(-len(todas) // 6)))
    for i, c in enumerate(todas): hoja.paste(c, (i % 6 * 192, i // 6 * 176))
    hoja.save(f'public/assets/animaciones/{id_}.png', optimize=True)
    datos[id_] = {'ruta': f'assets/animaciones/{id_}.png', 'celda': [192, 176], 'gigante': True,
                  'ataque': {'cuadros': list(range(n)) + [n - 1] * 3 + vuelta, 'fps': fps, 'impacto': impacto}}
    if correr: datos[id_]['correr'] = {'cuadros': list(range(n, n + len(correr))), 'fps': 12}
filas = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in datos.items())
open('src/data/animaciones.json', 'w').write('{\n' + filas + '\n}\n')
print(len(datos) - 1, 'hojas', sum(os.path.getsize(f'public/assets/animaciones/{i}.png') for i in datos if i != '_nota') // 1024, 'KB')
