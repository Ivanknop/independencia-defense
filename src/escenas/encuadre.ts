import { CAMARA } from '../datos/camara';
import { tamanoDe, type Mapa, type Tamano } from '../datos/mapas/mapa';
import type { Punto } from '../sim/tipos';

export interface Vista extends Punto {
  readonly zoom: number;
}

export interface Caja extends Punto, Tamano {}

export interface Marco {
  readonly pantalla: Tamano;
  readonly mapa: Tamano;
  /** El borde de arriba del puesto más alto. */
  readonly techo: number;
}

const MEDIO_PUESTO = 45;
const TOLERANCIA = 0.001;
const entre = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export const marcoDe = (mapa: Mapa, pantalla: Tamano): Marco => ({
  pantalla,
  mapa: tamanoDe(mapa),
  techo: Math.min(...[...mapa.puestos, ...mapa.retaguardia, ...mapa.muros].map(({ y }) => y - MEDIO_PUESTO)),
});

export const zoomMinimo = ({ pantalla, mapa }: Marco): number =>
  Math.max(pantalla.ancho / mapa.ancho, pantalla.alto / mapa.alto);

export const esMasGrandeQueLaPantalla = ({ pantalla, mapa }: Marco): boolean => mapa.ancho > pantalla.ancho || mapa.alto > pantalla.alto;

export const aPantalla = ({ x, y, zoom }: Vista, p: Punto): Punto => ({ x: (p.x - x) * zoom, y: (p.y - y) * zoom });

export const aMapa = ({ x, y, zoom }: Vista, p: Punto): Punto => ({ x: p.x / zoom + x, y: p.y / zoom + y });

export function limitar(marco: Marco, vista: Vista): Vista {
  const { pantalla, mapa, techo } = marco;
  const zoom = entre(vista.zoom, zoomMinimo(marco), CAMARA.zoomMaximo);
  const arriba = Math.min(0, techo - CAMARA.franjaDeArriba / zoom);
  return {
    x: entre(vista.x, 0, mapa.ancho - pantalla.ancho / zoom),
    y: entre(vista.y, arriba, mapa.alto - pantalla.alto / zoom),
    zoom,
  };
}

export const centroDePantalla = ({ pantalla }: Marco): Punto => ({ x: pantalla.ancho / 2, y: pantalla.alto / 2 });

export function llevar(marco: Marco, lugar: Punto, zoom: number, en: Punto = centroDePantalla(marco)): Vista {
  const permitido = entre(zoom, zoomMinimo(marco), CAMARA.zoomMaximo);
  return limitar(marco, { x: lugar.x - en.x / permitido, y: lugar.y - en.y / permitido, zoom: permitido });
}

export const acercar = (marco: Marco, vista: Vista, en: Punto, zoom: number): Vista => llevar(marco, aMapa(vista, en), zoom, en);

export function vistaInicial(marco: Marco, ingreso: Punto): Vista {
  if (!esMasGrandeQueLaPantalla(marco)) return { x: 0, y: 0, zoom: CAMARA.zoomDeArranque };
  const vista = llevar(marco, ingreso, CAMARA.zoomDeArranque);
  return { ...vista, y: Math.max(0, vista.y) };
}

export const estaAlejada = (marco: Marco, { zoom }: Vista): boolean => zoom <= zoomMinimo(marco) + TOLERANCIA;

export function alternarZoom(marco: Marco, vista: Vista): Vista {
  const minimo = zoomMinimo(marco);
  const cerca = minimo < 1 ? CAMARA.zoomDeArranque : CAMARA.zoomMaximo;
  return acercar(marco, vista, centroDePantalla(marco), estaAlejada(marco, vista) ? cerca : minimo);
}

export const seVe = ({ pantalla }: Marco, vista: Vista, lugar: Punto): boolean => {
  const { x, y } = aPantalla(vista, lugar);
  return x >= 0 && x <= pantalla.ancho && y >= 0 && y <= pantalla.alto;
};

export function union(cajas: readonly Caja[]): Caja {
  const x = Math.min(...cajas.map((c) => c.x));
  const y = Math.min(...cajas.map((c) => c.y));
  return {
    x,
    y,
    ancho: Math.max(...cajas.map((c) => c.x + c.ancho)) - x,
    alto: Math.max(...cajas.map((c) => c.y + c.alto)) - y,
  };
}

function recortar({ x, y, ancho, alto }: Caja, mapa: Tamano): Caja {
  const [izquierda, arriba] = [entre(x, 0, mapa.ancho), entre(y, 0, mapa.alto)];
  return { x: izquierda, y: arriba, ancho: entre(x + ancho, 0, mapa.ancho) - izquierda, alto: entre(y + alto, 0, mapa.alto) - arriba };
}

const sePisan = (a: Caja, b: Caja) => a.x < b.x + b.ancho && b.x < a.x + a.ancho && a.y < b.y + b.alto && b.y < a.y + a.alto;

export function mostrarJuntoA(marco: Marco, vista: Vista, senalado: Caja, tapado: Caja): Vista {
  const { pantalla, mapa } = marco;
  const lugar = recortar(senalado, mapa);
  const despejado = (v: Vista) => {
    const { x, y } = aPantalla(v, lugar);
    const visto = { x, y, ancho: lugar.ancho * v.zoom, alto: lugar.alto * v.zoom };
    const entero = x >= 0 && y >= CAMARA.pisoDeLaBarra && x + visto.ancho <= pantalla.ancho && y + visto.alto <= pantalla.alto;
    return entero && !sePisan(visto, tapado);
  };
  if (despejado(vista)) return vista;

  const { franjaDeArriba } = CAMARA;
  const [finX, finY] = [tapado.x + tapado.ancho, tapado.y + tapado.alto];
  const altoUtil = pantalla.alto - franjaDeArriba;
  const libres: readonly Caja[] = [
    { x: 0, y: franjaDeArriba, ancho: tapado.x, alto: altoUtil },
    { x: finX, y: franjaDeArriba, ancho: pantalla.ancho - finX, alto: altoUtil },
    { x: 0, y: franjaDeArriba, ancho: pantalla.ancho, alto: tapado.y - franjaDeArriba },
    { x: 0, y: finY, ancho: pantalla.ancho, alto: pantalla.alto - finY },
  ];
  const holgura = (libre: Caja) => Math.min(libre.ancho / lugar.ancho, libre.alto / lugar.alto);
  const centro = { x: lugar.x + lugar.ancho / 2, y: lugar.y + lugar.alto / 2 };
  const vistas = [...libres]
    .sort((a, b) => holgura(b) - holgura(a))
    .map((libre) => {
      const en = { x: libre.x + libre.ancho / 2, y: libre.y + libre.alto / 2 };
      return llevar(marco, centro, Math.min(CAMARA.zoomDeArranque, holgura(libre)), en);
    });
  return vistas.find(despejado) ?? vistas[0]!;
}
