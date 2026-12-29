import { CUADROS_MARCHA, PX_POR_CICLO_DE_MARCHA, type IdSprite } from '../datos/sprites';
import type { Vista } from './sprites';

export const MS_ENTRE_GIROS = 150;
const DESFASE_ENTRE_SOLDADOS = 3;

export function cuadroDeMarcha(recorrido: number, id: number, sprite: IdSprite): number {
  const avance = Math.floor((recorrido / PX_POR_CICLO_DE_MARCHA[sprite]) * CUADROS_MARCHA);
  return (avance + id * DESFASE_ENTRE_SOLDADOS) % CUADROS_MARCHA;
}

export class Rumbo {
  private ultimoGiroMs = -Infinity;

  constructor(private vista: Vista) {}

  girar(pedida: Vista | null, ahoraMs: number): Vista {
    if (pedida && pedida !== this.vista && ahoraMs - this.ultimoGiroMs >= MS_ENTRE_GIROS) {
      this.vista = pedida;
      this.ultimoGiroMs = ahoraMs;
    }
    return this.vista;
  }

  encarar(vista: Vista): Vista {
    this.vista = vista;
    return vista;
  }
}
