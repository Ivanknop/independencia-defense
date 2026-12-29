import { puntoEnTramo, Recorrido, type DefRecorrido, type Tramo } from '../sim/recorrido';
import type { Punto } from '../sim/tipos';

export const RADIO_CURVA = 30;

interface EnMarcha {
  readonly id: number;
  readonly tramo: Tramo;
}

/** Redondea el dibujo al doblar. En una bifurcación la salida se sortea al llegar, así que ahí no se anticipa. */
export class Curvas {
  private readonly recorrido: Recorrido;
  private readonly pasos = new Map<number, { tramo: Tramo; anterior: Tramo | null }>();

  constructor(definicion: DefRecorrido) {
    this.recorrido = new Recorrido(definicion);
  }

  suavizar({ id, tramo }: EnMarcha, centro: Punto): Punto {
    let paso = this.pasos.get(id);
    if (paso?.tramo !== tramo) {
      paso = { tramo, anterior: paso?.tramo ?? null };
      this.pasos.set(id, paso);
    }
    const { inicio, fin, direccion, largo } = tramo;
    const avance = (centro.x - inicio.x) * direccion.x + (centro.y - inicio.y) * direccion.y;
    const falta = largo - avance;
    if (falta < RADIO_CURVA) {
      const siguiente = this.recorrido.unicaSalida(tramo.hasta);
      return siguiente ? enCurva(fin, direccion, siguiente.direccion, -falta) : centro;
    }
    const { anterior } = paso;
    if (avance < RADIO_CURVA && anterior && this.recorrido.unicaSalida(anterior.hasta)) {
      return enCurva(inicio, anterior.direccion, direccion, avance);
    }
    return centro;
  }

  trazar(desde: string, cadaPx = 6): Punto[] {
    const TRAZO = -1;
    const puntos: Punto[] = [];
    for (let tramo = this.recorrido.unicaSalida(desde); tramo; tramo = this.recorrido.unicaSalida(tramo.hasta)) {
      for (let avance = 0; avance < tramo.largo; avance += cadaPx) {
        puntos.push(this.suavizar({ id: TRAZO, tramo }, puntoEnTramo(tramo, avance)));
      }
      if (!this.recorrido.unicaSalida(tramo.hasta)) puntos.push(tramo.fin);
    }
    this.olvidar(TRAZO);
    return puntos;
  }

  olvidar(id: number): void {
    this.pasos.delete(id);
  }
}

function enCurva(esquina: Punto, entra: Punto, sale: Punto, desdeEsquina: number): Punto {
  const t = Math.min(1, Math.max(0, (desdeEsquina + RADIO_CURVA) / (2 * RADIO_CURVA)));
  const antes = RADIO_CURVA * (1 - t) ** 2;
  const despues = RADIO_CURVA * t ** 2;
  return {
    x: esquina.x - entra.x * antes + sale.x * despues,
    y: esquina.y - entra.y * antes + sale.y * despues,
  };
}
