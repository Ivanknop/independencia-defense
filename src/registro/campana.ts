import type { Progreso } from './progreso';

interface Episodio {
  readonly id: string;
  readonly siguiente?: string;
}

export type EstadoEpisodio = 'ganado' | 'disponible' | 'bloqueado';

export function episodiosLiberados<T extends Episodio>(episodios: readonly T[], progreso: Progreso): T[] {
  return episodios.filter((e, i) => {
    const anterior = episodios[i - 1];
    return !anterior || progreso.ganado(anterior.id) || progreso.ganado(e.id);
  });
}

export function estadoDe<T extends Episodio>(episodio: T, episodios: readonly T[], progreso: Progreso): EstadoEpisodio {
  if (progreso.ganado(episodio.id)) return 'ganado';
  return episodiosLiberados(episodios, progreso).includes(episodio) ? 'disponible' : 'bloqueado';
}

export type Llegada<T> =
  | { readonly motivo: 'entrar' }
  | { readonly motivo: 'ganar' | 'dejar'; readonly episodio: T };

export function alLlegarAlMapa<T extends Episodio>(
  episodios: readonly T[],
  progreso: Progreso,
  llegada: Llegada<T>,
): { elegido: T | undefined; finDeParte: boolean } {
  if (llegada.motivo === 'entrar') return { elegido: episodiosLiberados(episodios, progreso).at(-1), finDeParte: false };
  const { motivo, episodio } = llegada;
  if (motivo === 'dejar') return { elegido: episodio, finDeParte: false };
  const siguiente = episodios.find((e) => e.id === episodio.siguiente);
  return { elegido: siguiente ?? episodio, finDeParte: !siguiente };
}
