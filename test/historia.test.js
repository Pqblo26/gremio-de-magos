import liga from '../src/data/league.json' with { type: 'json' };
import aldea from '../src/data/village.json' with { type: 'json' };
import test from 'node:test';
import assert from 'node:assert/strict';
import { disponible, novedad } from '../src/core/descubrimiento.js';
import etapas from '../src/data/historia.json' with { type: 'json' };

test('Historia mantiene los accesos antiguos y avisa al desbloquear cada grupo nuevo', () => {
  const antigua = { temporada:1, jornada:0 };
  for (const {temporada,jornada,abre,aviso} of etapas) {
    const ahora = { descubrimiento:true, temporada, jornada:jornada-1 };
    const antes = jornada === 1 ? {...ahora, temporada:temporada-1, jornada:29} : {...ahora,jornada:jornada-2};
    assert.equal(novedad(ahora),aviso);
    for (const id of abre) {
      assert.ok(disponible(antigua,id));
      assert.ok(!disponible(antes,id));
      assert.ok(disponible(ahora,id));
      assert.ok(disponible({...ahora,temporada:3,jornada:0},id));
    }
  }
  for (const id of ['sede','alineacion','liga','aldea','carruaje','banners'])
    assert.ok(disponible({...antigua,descubrimiento:true},id));
});

test('Los niveles de los rivales nunca retroceden y el entrenamiento crece por edificio', () => {
  for (const g of liga.gremios) {
    assert.equal(g.niveles.length,3);
    const lista = [g.nivel,...g.niveles,liga.progresion.tope];
    assert.deepEqual(lista,[...lista].sort((a,b)=>a-b));
  }
  for (let i=1;i<=6;i++) {
    assert.ok(aldea.foco[i]>=aldea.foco[i-1] && aldea.vida[i]>=aldea.vida[i-1]);
    assert.ok(aldea.foco[i]+aldea.vida[i]>aldea.foco[i-1]+aldea.vida[i-1]);
  }
});
