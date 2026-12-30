import type * as Phaser from 'phaser';
import { partes, type Episodio } from '../datos/campana';
import type { Interludio } from '../datos/interludios/interludio';
import type { Llegada } from '../registro/campana';

export function abrirEpisodio(escena: Phaser.Scene, episodio: Episodio): void {
  if ('nivel' in episodio) escena.scene.start('mision', { nivel: episodio.nivel });
  else escena.scene.start('interludio', { interludio: episodio.interludio });
}

export function alTerminarEpisodio(escena: Phaser.Scene, id: string, gano: boolean): void {
  const epilogo = partes.find((p) => p.episodios.at(-1)?.id === id)?.epilogo;
  if (gano && epilogo) escena.scene.start('interludio', { interludio: epilogo });
  else escena.scene.start('campana', { motivo: gano ? 'ganar' : 'dejar', id } satisfies Llegada);
}

export function alTerminarInterludio(escena: Phaser.Scene, interludio: Interludio): void {
  const cerrada = partes.find((p) => p.epilogo === interludio);
  const id = cerrada?.episodios.at(-1)?.id ?? interludio.id;
  escena.scene.start('campana', { motivo: 'ganar', id } satisfies Llegada);
}
