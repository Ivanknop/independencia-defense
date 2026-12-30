export const VISTAS = ['sur', 'este', 'norte', 'oeste'] as const;
export type Vista = (typeof VISTAS)[number];

/** Cuánto tiene que ganar el otro eje para cambiar de vista: sin esto, en una diagonal de 45° el dibujo titila. */
const VENTAJA_PARA_GIRAR = 1.25;

export function vistaHacia(dx: number, dy: number, actual?: Vista): Vista | null {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return null;
  const deCostado = actual === 'este' || actual === 'oeste';
  const inercia = actual === undefined ? 1 : deCostado ? VENTAJA_PARA_GIRAR : 1 / VENTAJA_PARA_GIRAR;
  if (Math.abs(dx) * inercia >= Math.abs(dy)) return dx > 0 ? 'este' : 'oeste';
  return dy > 0 ? 'sur' : 'norte';
}
