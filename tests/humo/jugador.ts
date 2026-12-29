import { expect, type Page } from '@playwright/test';

export const lienzo = (page: Page) => page.locator('#juego canvas');
export const dato = (page: Page, nombre: string) => lienzo(page).getAttribute(`data-${nombre}`);

export async function tocar(page: Page, [x, y]: readonly [number, number]): Promise<void> {
  const caja = await lienzo(page).boundingBox();
  if (!caja) throw new Error('No se ve el lienzo.');
  await page.mouse.click(caja.x + (x / 1280) * caja.width, caja.y + (y / 720) * caja.height);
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

/** Menú de dos opciones: la primera arriba a la izquierda y la segunda arriba a la derecha. */
export function opcion([x, y]: readonly [number, number], lado: -1 | 1): [number, number] {
  const entre = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  return [entre(x, 148, 1132) + lado * 84, entre(y, 285, 608) - 61];
}

/** Las opciones de un menú de tres o más, en ronda desde arriba. */
export function enRonda([x, y]: readonly [number, number], i: number, cuantas: number): [number, number] {
  const entre = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  const angulo = -Math.PI / 2 + ((i - 0.5) * 2 * Math.PI) / cuantas;
  return [entre(x, 148, 1132) + Math.cos(angulo) * 104, entre(y, 285, 464) + Math.sin(angulo) * 104];
}


export interface Accion {
  readonly en: readonly [number, number];
  readonly elegir: readonly [number, number];
  /** El dato del lienzo que cambia si la orden se cumplió. */
  readonly dato: string;
}

/** Intenta una acción como un jugador: abrir, elegir y confirmar. Si no alcanza, cierra. */
export async function intentar(page: Page, { en, elegir, dato: nombre }: Accion, fuera: readonly [number, number]): Promise<boolean> {
  const antes = await dato(page, nombre);
  await tocar(page, en);
  await tocar(page, elegir);
  await tocar(page, elegir);
  if ((await dato(page, nombre)) !== antes) return true;
  await tocar(page, fuera);
  return false;
}
