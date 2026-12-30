import type { Progreso } from './progreso';

interface Episodio {
  readonly id: string;
}

interface Parte<E extends Episodio> {
  readonly episodios: readonly E[];
}

export type EstadoEpisodio = 'ganado' | 'disponible' | 'bloqueado';

export const todosLosEpisodios = <E extends Episodio>(partes: readonly Parte<E>[]): E[] => partes.flatMap((p) => p.episodios);

export function episodiosLiberados<E extends Episodio>(episodios: readonly E[], progreso: Progreso): E[] {
  if (progreso.todoLiberado) return [...episodios];
  return episodios.filter((e, i) => {
    const anterior = episodios[i - 1];
    return !anterior || progreso.ganado(anterior.id) || progreso.ganado(e.id);
  });
}

export function estadoDe<E extends Episodio>(episodio: E, episodios: readonly E[], progreso: Progreso): EstadoEpisodio {
  if (progreso.ganado(episodio.id)) return 'ganado';
  return episodiosLiberados(episodios, progreso).includes(episodio) ? 'disponible' : 'bloqueado';
}

export type Llegada = { readonly motivo: 'entrar' } | { readonly motivo: 'ganar' | 'dejar'; readonly id: string };

export function alLlegarAlMapa<E extends Episodio, P extends Parte<E>>(
  partes: readonly (P & Parte<E>)[],
  progreso: Progreso,
  llegada: Llegada,
): { parte: P; elegido: E; finDeParte: boolean } {
  const id =
    llegada.motivo === 'entrar' ? episodiosLiberados(todosLosEpisodios(partes), progreso).at(-1)?.id : llegada.id;
  const parte = partes.find((p) => p.episodios.some((e) => e.id === id)) ?? partes[0]!;
  const i = Math.max(0, parte.episodios.findIndex((e) => e.id === id));
  const gano = llegada.motivo === 'ganar';
  const siguiente = gano ? parte.episodios[i + 1] : undefined;
  return { parte, elegido: siguiente ?? parte.episodios[i]!, finDeParte: gano && !siguiente };
}
