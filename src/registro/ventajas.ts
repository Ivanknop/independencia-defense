import type { Nivel } from '../datos/batallas/nivel';
import type { Ajustes } from '../sim/mision';
import type { Recurso } from '../sim/tipos';
import { opcionElegida } from './decisiones';
import type { Progreso } from './progreso';

export function ajustesConVentaja({ ajustes, ventajas }: Pick<Nivel, 'ajustes' | 'ventajas'>, progreso: Progreso): Ajustes {
  const elegida = ventajas && opcionElegida(ventajas, progreso);
  if (!elegida) return ajustes;
  const recursos = { ...ajustes.recursos };
  for (const [r, cuanto] of Object.entries(elegida.recursos ?? {})) recursos[r as Recurso] += cuanto;
  return { ...ajustes, recursos, canonesGratis: elegida.canones ?? 0 };
}
