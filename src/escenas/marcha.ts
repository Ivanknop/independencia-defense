import { CUADROS_MARCHA, PX_POR_CICLO, type IdSprite } from '../datos/sprites';
import type { Vista } from './sprites';

/** Tiempo mínimo entre dos cambios de dirección, para que la figura no parpadee. */
export const MS_ENTRE_GIROS = 150;

/** Cuadro según la distancia recorrida. Cada soldado arranca en uno distinto, para que no marchen calcados. */
export function cuadroDeMarcha(recorrido: number, id: number, sprite: IdSprite): number {
  const avance = Math.floor((recorrido / PX_POR_CICLO[sprite]) * CUADROS_MARCHA);
  // De a 3: los que salen seguidos no quedan en cuadros vecinos y se usan los 8
  return (avance + id * 3) % CUADROS_MARCHA;
}

/** Vista de una figura. No cambia más de una vez cada MS_ENTRE_GIROS. */
export class Rumbo {
  private ultimoGiro = -Infinity;

  constructor(private vista: Vista) {}

  /** Pide mirar hacia una vista (null: seguir igual) y devuelve la que corresponde dibujar. */
  girar(pedida: Vista | null, ahora: number): Vista {
    if (pedida && pedida !== this.vista && ahora - this.ultimoGiro >= MS_ENTRE_GIROS) {
      this.vista = pedida;
      this.ultimoGiro = ahora;
    }
    return this.vista;
  }
}
