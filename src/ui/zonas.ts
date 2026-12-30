import type { Forma } from '../datos/batallas/nivel';
import type { Punto } from '../sim/tipos';

const RADIO_ESQUINA = 14;
const PUNTOS_POR_VUELTA = 96;

export function centroDe(f: Forma): Punto {
  return f.forma === 'elipse' ? { x: f.x, y: f.y } : { x: f.x + f.ancho / 2, y: f.y + f.alto / 2 };
}

export function cajaDe(f: Forma): { x: number; y: number; ancho: number; alto: number } {
  return f.forma === 'elipse'
    ? { x: f.x - f.radioX, y: f.y - f.radioY, ancho: f.radioX * 2, alto: f.radioY * 2 }
    : { x: f.x, y: f.y, ancho: f.ancho, alto: f.alto };
}

export function ampliada<F extends Forma>(f: F, en: Punto, veces: number): F {
  const medidas = f.forma === 'elipse' ? { radioX: f.radioX * veces, radioY: f.radioY * veces } : { ancho: f.ancho * veces, alto: f.alto * veces };
  return { ...f, ...en, ...medidas };
}

export function contiene(f: Forma, x: number, y: number): boolean {
  if (f.forma === 'elipse') return ((x - f.x) / f.radioX) ** 2 + ((y - f.y) / f.radioY) ** 2 <= 1;
  return x >= f.x && x <= f.x + f.ancho && y >= f.y && y <= f.y + f.alto;
}

export function contorno(f: Forma, margen = 0): Punto[] {
  const { x, y } = centroDe(f);
  const caja = cajaDe(f);
  const medioAncho = caja.ancho / 2 + margen;
  const medioAlto = caja.alto / 2 + margen;
  const radio = RADIO_ESQUINA + margen;
  return Array.from({ length: PUNTOS_POR_VUELTA + 1 }, (_, i) => {
    const angulo = ((i + 0.5) / PUNTOS_POR_VUELTA) * Math.PI * 2;
    const [coseno, seno] = [Math.cos(angulo), Math.sin(angulo)];
    if (f.forma === 'elipse') return { x: x + coseno * medioAncho, y: y + seno * medioAlto };
    return {
      x: x + Math.sign(coseno) * (medioAncho - radio) + coseno * radio,
      y: y + Math.sign(seno) * (medioAlto - radio) + seno * radio,
    };
  });
}

export function trazos(linea: readonly Punto[], largo: number, hueco: number, hasta = Infinity): Punto[][] {
  const cortes: Punto[][] = [];
  let recorrido = 0;
  let actual: Punto[] = [];
  const cerrar = () => {
    if (actual.length > 1) cortes.push(actual);
    actual = [];
  };
  for (let i = 1; i < linea.length; i++) {
    const [a, b] = [linea[i - 1]!, linea[i]!];
    const tramo = Math.hypot(b.x - a.x, b.y - a.y);
    let dado = 0;
    while (dado < tramo && recorrido < hasta) {
      const fase = recorrido % (largo + hueco);
      const pinta = fase < largo;
      const paso = Math.min(tramo - dado, (pinta ? largo : largo + hueco) - fase, hasta - recorrido);
      const en = (d: number) => ({ x: a.x + ((b.x - a.x) * d) / tramo, y: a.y + ((b.y - a.y) * d) / tramo });
      if (pinta) {
        if (actual.length === 0) actual.push(en(dado));
        actual.push(en(dado + paso));
      } else cerrar();
      dado += Math.max(paso, 0.001);
      recorrido += Math.max(paso, 0.001);
    }
  }
  cerrar();
  return cortes;
}

export function largoDe(linea: readonly Punto[]): number {
  return linea.slice(1).reduce((suma, b, i) => suma + Math.hypot(b.x - linea[i]!.x, b.y - linea[i]!.y), 0);
}
