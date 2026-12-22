# Genera public/assets/fuentes/grimorio-lisa.woff2 a partir de Almendra Bold (OFL):
# cifras a la altura de las mayúsculas y un 1 con bandera, porque el original parece una I.
# Uso: python3 scripts/fuente-lisa.py almendra-latin-700-normal.woff2
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen

f = TTFont(sys.argv[1]); gs = f.getGlyphSet(); cm = f.getBestCmap(); ALTO = 660; nuevos = {}
for ch in '023456789':
    b = BoundsPen(gs); gs[cm[ord(ch)]].draw(b); x0, y0, x1, y1 = b.bounds
    k = (ALTO + 12) / (y1 - y0); kx = max(.94, k ** .6)
    r = DecomposingRecordingPen(gs); gs[cm[ord(ch)]].draw(r)
    p = TTGlyphPen(None); r.replay(TransformPen(p, (kx, 0, 0, k, 24 - x0 * kx, -6 - y0 * k)))
    nuevos[ch] = (p.glyph(), round((x1 - x0) * kx + 48))
p = TTGlyphPen(None)
for i, q in enumerate([(30, 505), (58, 468), (150, 520), (150, 92), (62, 40), (88, -6), (182, 22), (330, 0), (362, 46), (262, 92), (262, 662), (214, 662)]):
    (p.lineTo if i else p.moveTo)(q)
p.closePath(); g1 = p.glyph()
nuevos['1'] = (g1, 388)
for ch, (g, w) in nuevos.items():
    n = cm[ord(ch)]; f['glyf'][n] = g; g.recalcBounds(f['glyf']); f['hmtx'][n] = (w, g.xMin)
for t in ('fpgm', 'prep', 'cvt ', 'gasp', 'hdmx', 'VDMX'):
    if t in f: del f[t]
for r in f['name'].names:
    if r.nameID in (1, 3, 4, 6, 16): r.string = 'GrimorioLisa' if r.nameID == 6 else 'Grimorio Lisa'
f.flavor = 'woff2'; f.save('public/assets/fuentes/grimorio-lisa.woff2')
