import { formas, type IdSprite } from '../datos/sprites';
import type { Vista } from './vistas';

export const MS_ENTRE_GIROS = 150;
const DESFASE_ENTRE_SOLDADOS = 3;

export function cuadroDeMarcha(recorrido: number, id: number, sprite: IdSprite): number {
  const { cuadros, pxPorCiclo } = formas[sprite].marcha;
  const avance = Math.floor((recorrido / pxPorCiclo) * cuadros);
  return (avance + id * DESFASE_ENTRE_SOLDADOS) % cuadros;
}

export class Rumbo {
  private ultimoGiroMs = -Infinity;

  constructor(private vista: Vista) {}

  get actual(): Vista {
    return this.vista;
  }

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
