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
