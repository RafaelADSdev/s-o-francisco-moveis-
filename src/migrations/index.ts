import * as migration_20261229_192817_inicio from './20261229_192817_inicio';
import * as migration_20261229_194719_catalogo_meta from './20261229_194719_catalogo_meta';

export const migrations = [
  {
    up: migration_20261229_192817_inicio.up,
    down: migration_20261229_192817_inicio.down,
    name: '20261229_192817_inicio',
  },
  {
    up: migration_20261229_194719_catalogo_meta.up,
    down: migration_20261229_194719_catalogo_meta.down,
    name: '20261229_194719_catalogo_meta'
  },
];
