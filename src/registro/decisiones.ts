import type { Progreso } from './progreso';

interface ConDecision<T> {
  readonly id: string;
  readonly decision?: readonly T[];
}

/** Una opción guardada que ya no existe cuenta como no elegida. */
export function opcionElegida<T extends { readonly id: string }>(
  { id, decision }: ConDecision<T>,
  progreso: Progreso,
): T | undefined {
  const elegida = progreso.decision(id);
  return decision?.find((o) => o.id === elegida);
}
