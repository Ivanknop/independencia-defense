import { PASOS_POR_SEGUNDO, type EventoMision, type Mision } from '../sim/mision';

const MS_POR_PASO = 1000 / PASOS_POR_SEGUNDO;
const DELTA_MAXIMO = 250;

export class Cadencia {
  private acumulado = 0;

  get parte(): number {
    return this.acumulado / MS_POR_PASO;
  }

  avanzar(mision: Mision, delta: number, velocidad: number, detenida: boolean): EventoMision[] {
    const corre = mision.estado === 'en-curso' || mision.estado === 'entre-oleadas';
    if (detenida || !corre) return [];
    const eventos: EventoMision[] = [];
    this.acumulado += Math.min(delta, DELTA_MAXIMO) * velocidad;
    while (this.acumulado >= MS_POR_PASO) {
      this.acumulado -= MS_POR_PASO;
      eventos.push(...mision.avanzar());
    }
    return eventos;
  }
}
