"""Hojas de ataque corto de collabs y variantes, y su sprite de reposo, a partir de las definitivas aprobadas.

Uso: python3 scripts/hojas-collabs.py <carpeta definitivas/collabs>   (después de hojas-ataque.py)
En combate dan un golpe corto; la animación entera sale en la Ulti (public/assets/ataques).
"""
import json, os, sys
from PIL import Image

D = sys.argv[1]
r = range
# id: (hoja y cuadro de reposo, [(hoja, cuadros)...], posición del golpe, hoja de correr)
F = {
    'ais': (('ais_guardia', 0), [('ais_rafaga', r(1, 6))], 2, 'ais_corre'),
    'arisu': (('arisu_lanza', 0), [('arisu_lanza', [6, 7, 9, 10, 11, 12])], 4, 0),
    'bell': (('bell_camina', 0), [('bell_tajo', r(3, 9))], 2, 'bell_corre'),
    'grid': (('grid_guardia', 0), [('grid_tajos', r(0, 5))], 2, 'grid_corre'),
    'hestia': (('hestia_reza', 0), [('hestia_mano', r(5, 11))], 2, 0),
    'hisako': (('hisako_paz', 0), [('hisako_patada', r(8, 13))], 2, 0),
    'jishuka': (('jishuka2_apunta', 0), [('jishuka2_tensa', [9, 12, 16]), ('jishuka2_dispara', r(0, 4))], 4, 0),
    'komaro': (('komaro_come', 0), [('komaro_lanza', [1, 5, 10, 14, 15, 16])], 3, 0),
    'kousuke': (('kousuke_guardia', 0), [('kousuke_golpes', r(0, 6))], 1, 'kousuke_corre'),
    'lily': (('lily_encanta', 0), [('lily_estocadas', r(13, 17))], 2, 'lily_corre'),
    'ludivine': (('ludivine_esfera', 0), [('ludivine_cuchillas', r(0, 4))], 1, 0),
    'margaret': (('margaret_hombro', 0), [('margaret_combo', [8, 0, 1, 2, 3])], 2, 'margaret_paseo'),
    'mirabelle': (('mirabelle_agacha', 0), [('mirabelle_corte', r(0, 6))], 2, 'mirabelle_corre'),
    'nanami': (('nanami_apunta', 0), [('nanami_dispara', r(0, 5))], 1, 0),
    'rein': (('rein_saca', 0), [('rein_lanza', r(4, 9))], 3, 0),
    'ryu': (('ryu_guardia', 0), [('ryu_salto', r(12, 17))], 2, 'ryu_corre'),
    'satoko': (('satoko_ojos', 0), [('satoko_mano', r(0, 6))], 2, 0),
    'satomi': (('satomi_bostezo', 0), [('satomi_tizas', r(13, 17))], 3, 0),
    'shinpei': (('shinpei_envaina', 16), [('shinpei_rapido', r(2, 7))], 3, 'shinpei_anda'),
    'tan': (('tan_foto', 0), [('tan_grito', [2, 5, 7, 8, 9, 10])], 3, 0),
    'ume': (('ume_gafas', 0), [('ume_escribe', r(1, 5))], 2, 0),
    'yukine': (('yukine_guardia', 0), [('yukine_barridos', r(3, 8))], 2, 'yukine_corre'),
    'yura': (('yura_viento', 0), [('yura_empuja', r(8, 14))], 2, 0),
    'aura_navidad': (('var_aura_a', 0), [('var_aura_gesto', r(3, 9))], 2, 0),
    'fern_navidad': (('var_fern_oso', 0), [('var_fern_baston', [5, 7, 8, 9, 10])], 3, 0),
    'flamme_ano_nuevo': (('var_flamme_a', 0), [('var_flamme_a', r(10, 16))], 3, 0),
    'frieren_ano_nuevo': (('var_fra_a', 0), [('var_fra_a', [3, 4, 6, 7, 8, 9])], 3, 0),
    'frieren_navidad': (('var_frn_saco', 0), [('var_frn_magia', r(1, 7))], 3, 0),
    'himmel_navidad': (('var_himmel_saca', 0), [('var_himmel_tajos', r(12, 17))], 2, 'var_himmel_corre'),
    'laufen_ano_nuevo': (('var_laufen_sale', 0), [('var_laufen_abanico', r(5, 10))], 2, 'var_laufen_corre'),
    'sein_ano_nuevo': (('var_sein_brinda', 0), [('var_sein_borracho', r(12, 17))], 2, 0),
    'stark_navidad': (('var_stark_saco', 0), [('var_stark_saco', r(1, 6))], 2, 'var_stark_corre'),
    'ubel_ano_nuevo': (('var_ubel_copa', 0), [('var_ubel_copa', r(12, 17))], 2, 0),
}


def tira(n):
    im = Image.open(f'{D}/{n}.png').convert('RGBA'); w = 112 if n.startswith('lily') else 96 if im.height == 80 else 128
    return [im.crop((i * w, 0, i * w + w, im.height)) for i in range(im.width // w)]


J = 'src/data/animaciones.json'
datos = json.load(open(J)); total = 0
for id_, ((hr, cr), partes, impacto, correr) in F.items():
    reposo = tira(hr)[cr]; m = (reposo.width - 64) // 2
    reposo.crop((m, reposo.height - 64, m + 64, reposo.height)).save(f'public/assets/sprites/{id_}.png', optimize=True)
    golpe = [tira(h)[i] for h, cs in partes for i in cs]; paso = tira(correr)[1:] if correr else []
    fr = [reposo] + golpe + paso; lado = arriba = 0
    for c in fr:
        b = c.getbbox(); mc = (c.width - 64) // 2
        lado = max(lado, mc - b[0], b[2] - (mc + 64)); arriba = max(arriba, c.height - 64 - b[1])
    W, H = 64 + 2 * lado, 64 + arriba; hoja = Image.new('RGBA', (W * 9, H * -(-len(fr) // 9)))
    for i, c in enumerate(fr):
        b = c.getbbox(); hoja.paste(c.crop(b), (i % 9 * W + lado + b[0] - (c.width - 64) // 2, i // 9 * H + H - c.height + b[1]))
    o = f'public/assets/animaciones/{id_}.png'; hoja.save(o, optimize=True); total += os.path.getsize(o)
    n = len(golpe)
    datos[id_] = {'ruta': f'assets/animaciones/{id_}.png', 'celda': [W, H], 'reposo': {'cuadros': [0], 'fps': 1},
                  'ataque': {'cuadros': list(range(1, n + 1)) + [n], 'fps': 14, 'impacto': impacto}}
    if correr: datos[id_]['correr'] = {'cuadros': list(range(n + 1, len(fr))), 'fps': 14}
filas = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in datos.items())
open(J, 'w').write('{\n' + filas + '\n}\n')
print(len(F), 'hojas', total // 1024, 'KB')
