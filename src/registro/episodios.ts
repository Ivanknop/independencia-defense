import type { Progreso } from './progreso';

interface Episodio {
  readonly id: string;
}

export function episodiosLiberados<T extends Episodio>(episodios: readonly T[], progreso: Progreso): T[] {
  return episodios.filter((e, i) => {
    const anterior = episodios[i - 1];
    return !anterior || progreso.ganado(anterior.id) || progreso.ganado(e.id);
  });
}
