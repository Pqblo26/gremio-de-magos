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


def pasar(id_):
    im = Image.open(f'{D}/{id_}_{E[id_]}.gif'); fr, ms = [], []
    for f in ImageSequence.Iterator(im):
        ms.append(f.info.get('duration', 60)); fr.append(f.convert('RGB').resize((im.width // 4, im.height // 4), Image.NEAREST))
    o = f'public/assets/ataques/{id_}.webp'
    fr[0].save(o, save_all=True, append_images=fr[1:], duration=ms, loop=0, lossless=True, quality=60, method=4)
    return id_, fr[0].size, len(fr), sum(ms), os.path.getsize(o) // 1024


if __name__ == '__main__':
    with ProcessPoolExecutor() as p: r = list(p.map(pasar, E))
    for x in r: print(*x)
    print(len(r), 'escenas', sum(x[4] for x in r), 'KB')
