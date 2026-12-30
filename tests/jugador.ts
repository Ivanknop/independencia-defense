import type { Nivel } from '../src/datos/batallas/nivel';
import { catalogo } from '../src/datos/catalogo';
import { Mision, type Orden } from '../src/sim/mision';

const PASOS_ENTRE_SEGUIR = 200;

function reparar(m: Mision): void {
  for (const c of m.canones) if (c.vida <= 0) m.ordenar({ tipo: 'reparar-canon', puesto: c.puesto });
  for (const w of m.muros) if (w.vida < w.vidaMaxima * 0.6) m.ordenar({ tipo: 'reparar-muro', punto: w.punto });
}

export function jugar(nivel: Nivel, plan: readonly Orden[], semilla: number, enCadaPaso?: (m: Mision) => void): Mision {
  const m = new Mision(nivel, catalogo, nivel.ajustes, semilla);
  const cola = [...plan];
  for (let pausa = 0; m.estado === 'en-curso' || m.estado === 'entre-oleadas'; m.avanzar()) {
    while (cola[0] && m.ordenar(cola[0]).ok) cola.shift();
    if (m.paso % 10 === 0) reparar(m);
    enCadaPaso?.(m);
    if (m.estado === 'entre-oleadas' && ++pausa % PASOS_ENTRE_SEGUIR === 0) m.ordenar({ tipo: 'seguir' });
  }
  return m;
}

export const rancho = (puesto: number): Orden => ({ tipo: 'construir', puesto, pabellon: 'milicianos' });
export const convertir = (puesto: number): Orden => ({ tipo: 'convertir', puesto });
export const cuartel = (puesto: number): Orden[] => [rancho(puesto), convertir(puesto)];
export const corral = (puesto: number): Orden => ({ tipo: 'construir', puesto, pabellon: 'jinetes' });
export const canon = (puesto: number): Orden => ({ tipo: 'emplazar', puesto });
export const mejorar = (puesto: number): Orden => ({ tipo: 'mejorar', puesto });
export const aserradero = (lote: number): Orden => ({ tipo: 'producir', lote, edificio: 'aserradero' });
export const armeria = (lote: number): Orden => ({ tipo: 'producir', lote, edificio: 'armeria' });
export const muro = (punto: number): Orden => ({ tipo: 'levantar-muro', punto });
export const moverTropa = (puesto: number, x: number, y: number): Orden => ({ tipo: 'mover-tropa', puesto, a: { x, y } });

export const defensaBuenaDeLasPiedras: Orden[] = [
  canon(0),
  rancho(4),
  aserradero(0),
  convertir(4),
  armeria(1),
  aserradero(2),
  mejorar(4),
  ...cuartel(6),
  canon(2),
  mejorar(2),
  canon(1),
];

export const defensaBuenaDeHuaqui: Orden[] = [...cuartel(4), ...cuartel(5), rancho(0)];

export const estancia = (lote: number): Orden => ({ tipo: 'producir', lote, edificio: 'estancia' });

export const defensaBuenaDelExodo: Orden[] = [
  ...cuartel(2),
  aserradero(0),
  ...cuartel(0),
  armeria(1),
  ...cuartel(5),
  aserradero(2),
  canon(7),
  ...cuartel(10),
  mejorar(5),
  ...cuartel(9),
  ...cuartel(6),
];

export const defensaBuenaDeTucuman: Orden[] = [
  ...cuartel(0),
  aserradero(0),
  ...cuartel(1),
  armeria(1),
  ...cuartel(3),
  estancia(2),
  canon(2),
  mejorar(0),
  mejorar(1),
  ...cuartel(12),
  mejorar(3),
  canon(5),
  ...cuartel(10),
];
