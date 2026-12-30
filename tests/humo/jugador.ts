import { expect, type Page } from '@playwright/test';

export const lienzo = (page: Page) => page.locator('#juego canvas');
export const dato = (page: Page, nombre: string) => lienzo(page).getAttribute(`data-${nombre}`);

async function enPagina(page: Page, [x, y]: readonly [number, number]): Promise<[number, number]> {
  const caja = await lienzo(page).boundingBox();
  if (!caja) throw new Error('No se ve el lienzo.');
  return [caja.x + (x / 1280) * caja.width, caja.y + (y / 720) * caja.height];
}

export async function apuntar(page: Page, lugar: readonly [number, number]): Promise<void> {
  await page.mouse.move(...(await enPagina(page, lugar)));
}

export async function tocar(page: Page, lugar: readonly [number, number]): Promise<void> {
  await page.mouse.click(...(await enPagina(page, lugar)));
  await page.clock.runFor(100);
}

export async function esperar(page: Page, nombre: string, valor: string): Promise<void> {
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return dato(page, nombre);
    })
    .toBe(valor);
}

export async function correr(page: Page, segundos: number): Promise<void> {
  for (let i = 0; i < segundos * 10; i++) await page.clock.fastForward(100);
  await page.clock.runFor(100);
}

export function opcion([x, y]: readonly [number, number], lado: -1 | 1): [number, number] {
  const entre = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  return [entre(x, 148, 1132) + lado * 84, entre(y, 285, 608) - 61];
}

export function enRonda([x, y]: readonly [number, number], i: number, cuantas: number): [number, number] {
  const entre = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  const angulo = -Math.PI / 2 + ((i - 0.5) * 2 * Math.PI) / cuantas;
  return [entre(x, 148, 1132) + Math.cos(angulo) * 104, entre(y, 285, 464) + Math.sin(angulo) * 104];
}

export interface Accion {
  readonly en: readonly [number, number];
  readonly elegir: readonly [number, number];
  readonly dato: string;
}

export async function intentar(page: Page, { en, elegir, dato: nombre }: Accion, fuera: readonly [number, number]): Promise<boolean> {
  const antes = await dato(page, nombre);
  await tocar(page, en);
  await tocar(page, elegir);
  await tocar(page, elegir);
  if ((await dato(page, nombre)) !== antes) return true;
  await tocar(page, fuera);
  return false;
}

export async function enPantalla(page: Page, [x, y]: readonly [number, number]): Promise<[number, number]> {
  const [desdeX, desdeY, zoom] = (await dato(page, 'camara'))!.split(',').map(Number) as [number, number, number];
  return [(x - desdeX) * zoom, (y - desdeY) * zoom];
}

export async function tocarMapa(page: Page, lugar: readonly [number, number]): Promise<void> {
  await tocar(page, await enPantalla(page, lugar));
}

export async function arrastrar(page: Page, desde: readonly [number, number], hasta: readonly [number, number]): Promise<void> {
  await apuntar(page, desde);
  await page.mouse.down();
  await page.mouse.move(...(await enPagina(page, hasta)), { steps: 6 });
  await page.mouse.up();
  await page.clock.runFor(100);
}

const COMODO = { izquierda: 160, derecha: 1120, arriba: 180, abajo: 600 } as const;
const CENTRO = [640, 400] as const;

export async function traerALaVista(page: Page, lugar: readonly [number, number]): Promise<[number, number]> {
  const tiron = (px: number, tope: number) => Math.max(-tope, Math.min(tope, px));
  for (let i = 0; i < 12; i++) {
    const [x, y] = await enPantalla(page, lugar);
    if (x >= COMODO.izquierda && x <= COMODO.derecha && y >= COMODO.arriba && y <= COMODO.abajo) break;
    const antes = await dato(page, 'camara');
    await arrastrar(page, CENTRO, [CENTRO[0] + tiron(CENTRO[0] - x, 480), CENTRO[1] + tiron(CENTRO[1] - y, 220)]);
    if ((await dato(page, 'camara')) === antes) break;
  }
  return enPantalla(page, lugar);
}

export async function rodar(page: Page, lugar: readonly [number, number], px: number): Promise<void> {
  await apuntar(page, lugar);
  await page.mouse.wheel(0, px);
  await page.waitForTimeout(100);
  await page.clock.runFor(100);
}
