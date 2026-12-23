"""Pasa las escenas de ataque aprobadas (GIF a zoom 4) a WebP animado a su resolución real.

Uso: python3 scripts/escenas-ataque.py <carpeta demo>. Salen en public/assets/ataques/<id>.webp y se ven desde la ficha.
"""
import os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageSequence

D = sys.argv[1] if len(sys.argv) > 1 else ''
E = dict(zorida='niebla', serie='cielo', hermon='niebla', revolte='cuatro_espadas', sense='pelo', flamme='flores', solitar='espadas', einsam='ilusion',
         lange='estrellas', tot='maldicion', edel='hipnosis', scharf='petalos', kanone='canon', neu='gravedad', rivale='armas', heroe_sur='futuro', macht='oro',
         demonio_espada='corte', grausam='paraiso', milliarde='licor', qual='zoltraak', lernen='golem', aura='balanza', ehre='doragate', kraft='combo', denken='tornado',
         fern='rafaga', lawine='lanzas', granat='mandoble', laufen='jilwer', lugner='sangre', schlacht='tiempo', kanne='ola', genau='hojas', stoltz='tajos', methode='anillos',
         frieren='zoltraak_v2', ubel='reelseiden', wirbel='sorganeil', falsch='sombra', richter='bargland', draht='hilos', linie='hacha', land='clones', yun='engano',
         sein='llama_v2', heiter='luz_v2', eisen='completo', stark='completo', himmel='completo')

# Collabs y variantes. En Laid-Off la buena es la de la cara rara; la normal se guarda con «_normal» para poder elegir.
E.update(ais='lil_rafaga', arisu='matraz', bell='argonaut', grid='danza_pagma', hestia='vesta', hisako='sprint', jishuka='phoenix_arrow', komaro='bollo',
         kousuke='tercera_mano', ludivine='tornado', nanami='flecha_de_luz', ryu='luminous_wind', satoko='luciernagas', satomi='tizas', shinpei='mil_cortes',
         tan='megafono', ume='tinta', yukine='ojo_de_la_mente', yura='dark_storm', rein='daga_cara_rara', lily='llamas_cara_rara', margaret='tiempo_cara_rara',
         mirabelle='sombra_cara_rara', rein_normal='daga', lily_normal='llamas', margaret_normal='tiempo', mirabelle_normal='sombra')
VARIANTES = ('frieren_navidad fern_navidad stark_navidad himmel_navidad aura_navidad ubel_ano_nuevo flamme_ano_nuevo frieren_ano_nuevo laufen_ano_nuevo sein_ano_nuevo').split()
E.update({v: '' for v in VARIANTES})


def pasar(id_):
    im = Image.open(f"{D}/{id_.removesuffix('_normal')}{'_' if E[id_] else ''}{E[id_]}.gif"); fr, ms, z = [], [], 3 if im.width == 816 else 4
    for f in ImageSequence.Iterator(im):
        ms.append(f.info.get('duration', 60)); fr.append(f.convert('RGB').resize((im.width // z, im.height // z), Image.NEAREST))
    o = f'public/assets/ataques/{id_}.webp'
    fr[0].save(o, save_all=True, append_images=fr[1:], duration=ms, loop=0, lossless=True, quality=60, method=4)
    return id_, fr[0].size, len(fr), sum(ms), os.path.getsize(o) // 1024


if __name__ == '__main__':
    with ProcessPoolExecutor() as p: r = list(p.map(pasar, sys.argv[2:] or E))
    for x in r: print(*x)
    print(len(r), 'escenas', sum(x[4] for x in r), 'KB')
