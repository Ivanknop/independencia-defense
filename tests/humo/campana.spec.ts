import { expect, test, type Page } from '@playwright/test';

const SELLOS = { quilmes: [790, 464], galvez: [350, 440], incursion: [200, 160] } as const;
const MAYO = [660, 440] as const;
const LAS_PIEDRAS = [1020, 410] as const;
const OTRA_PARTE = [1160, 196] as const;
const PRIMERA = ['quilmes', 'galvez', 'incursion'];
const SEGUNDA = ['mayo', 'suipacha', 'tacuari', 'las-piedras', 'huaqui', 'exodo', 'tucuman'];
const JUGAR = [1096, 640] as const;
const VOLVER = [136, 640] as const;
const JUGAR_EN_PORTADA = [514, 654] as const;
const CAMPANA_EN_PORTADA = [764, 654] as const;
const SALIR = [98, 674] as const;
const PAUSA = [1214, 51] as const;

const lienzo = (page: Page) => page.locator('#juego canvas');

async function tocar(page: Page, [x, y]: readonly [number, number]): Promise<void> {
  const caja = await lienzo(page).boundingBox();
  if (!caja) throw new Error('No se ve el lienzo.');
  await page.mouse.click(caja.x + (x / 1280) * caja.width, caja.y + (y / 720) * caja.height);
  await page.clock.runFor(100);
}

async function esperar(page: Page, dato: string, valor: string): Promise<void> {
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return lienzo(page).getAttribute(`data-${dato}`);
    })
    .toBe(valor);
}

const guardar = (page: Page, contenido: string) =>
  page.evaluate((c) => localStorage.setItem('independencia.progreso', c), contenido);

const conGanados = (...ganados: string[]) => JSON.stringify({ versionEsquema: 1, pasos: [], ganados });

async function abrirMapa(page: Page): Promise<void> {
  await esperar(page, 'estado', 'inicio');
  await tocar(page, CAMPANA_EN_PORTADA);
  await esperar(page, 'estado', 'campana');
}

test('el mapa muestra lo ganado, lo disponible y lo bloqueado, y se recuerda al recargar', async ({ page }, info) => {
  const captura = (n: string) => page.screenshot({ path: `capturas/campana-${n}-${info.project.name}.png` });
  await page.clock.install();
  await page.goto('/');
  await abrirMapa(page);
  await expect(lienzo(page)).toHaveAttribute('data-liberados', 'quilmes');
  await expect(lienzo(page)).toHaveAttribute('data-elegido', 'quilmes');
  await captura('primero');
  await tocar(page, SELLOS.galvez);
  await expect(lienzo(page)).toHaveAttribute('data-elegido', 'galvez');
  await captura('bloqueado');
  await tocar(page, JUGAR);
  await page.clock.runFor(500);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'campana');
  await tocar(page, VOLVER);
  await esperar(page, 'estado', 'inicio');

  await guardar(page, conGanados('quilmes'));
  await page.reload();
  await abrirMapa(page);
  await expect(lienzo(page)).toHaveAttribute('data-liberados', 'quilmes,galvez');
  await expect(lienzo(page)).toHaveAttribute('data-elegido', 'galvez');
  await captura('sellos');
  await tocar(page, SELLOS.quilmes);
  await tocar(page, JUGAR);
  await esperar(page, 'nivel', 'quilmes');

  await page.reload();
  await esperar(page, 'estado', 'inicio');
  await tocar(page, JUGAR_EN_PORTADA);
  await esperar(page, 'nivel', 'galvez');
});

test('en modo libre se juega cualquier nivel sin tocar lo guardado', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await esperar(page, 'estado', 'inicio');
  await guardar(page, conGanados('quilmes'));
  await page.goto('/?libre');
  await esperar(page, 'estado', 'inicio');
  await tocar(page, JUGAR_EN_PORTADA);
  await esperar(page, 'estado', 'campana');
  await expect(lienzo(page)).toHaveAttribute('data-liberados', [...PRIMERA, ...SEGUNDA].join(','));
  await tocar(page, OTRA_PARTE);
  await esperar(page, 'parte', 'primera');
  await tocar(page, OTRA_PARTE);
  await esperar(page, 'parte', 'segunda');
  await tocar(page, LAS_PIEDRAS);
  await tocar(page, JUGAR);
  await esperar(page, 'nivel', 'las-piedras');
  await esperar(page, 'placa', 'placa-previa');
  await page.keyboard.press('Escape');
  await esperar(page, 'estado', 'entre-oleadas');
  await expect(lienzo(page)).toHaveAttribute('data-carta', '');
  expect(await page.evaluate(() => localStorage.getItem('independencia.progreso'))).toBe(conGanados('quilmes'));
});

test('el mapa se usa con teclado', async ({ page }, info) => {
  await page.clock.install();
  await page.goto('/');
  await abrirMapa(page);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(lienzo(page)).toHaveAttribute('data-elegido', 'galvez');
  await page.clock.runFor(100);
  await page.screenshot({ path: `capturas/campana-teclado-${info.project.name}.png` });
  await page.keyboard.press('Escape');
  await esperar(page, 'estado', 'inicio');
});

test('salir pide confirmación solo con una batalla en curso', async ({ page }, info) => {
  await page.clock.install();
  await page.goto('/?nivel=galvez&semilla=1806');
  await esperar(page, 'estado', 'inicio');
  await guardar(page, conGanados('quilmes'));
  await page.reload();
  await esperar(page, 'estado', 'inicio');
  await tocar(page, JUGAR_EN_PORTADA);
  await esperar(page, 'estado', 'entre-oleadas');
  await esperar(page, 'carta', 'recursos');
  await tocar(page, [1180, 44]);
  await page.clock.runFor(1000);
  await tocar(page, SALIR);
  await esperar(page, 'estado', 'campana');
  await expect(lienzo(page)).toHaveAttribute('data-elegido', 'galvez');

  await tocar(page, JUGAR);
  await esperar(page, 'estado', 'entre-oleadas');
  await tocar(page, PAUSA);
  await esperar(page, 'estado', 'en-curso');
  await tocar(page, PAUSA);
  await esperar(page, 'estado', 'pausa');
  await tocar(page, SALIR);
  await esperar(page, 'pregunta', 'salir');
  await page.screenshot({ path: `capturas/salir-${info.project.name}.png` });
  await tocar(page, [482, 450]);
  await page.clock.runFor(300);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'pausa');
  await expect(lienzo(page)).not.toHaveAttribute('data-pregunta');
  await tocar(page, SALIR);
  await esperar(page, 'pregunta', 'salir');
  await tocar(page, [798, 450]);
  await esperar(page, 'estado', 'campana');
});

test('al ganar el último nivel, el mapa anuncia el fin de la primera parte', async ({ page }, info) => {
  await page.clock.install();
  await page.goto('/?nivel=incursion&semilla=1806&oleadas=corta');
  await esperar(page, 'estado', 'inicio');
  const vistas = ['porton', 'conversion', 'produccion', 'calles', 'mejora', 'sinArmas', 'placa-previa'];
  await guardar(
    page,
    JSON.stringify({
      versionEsquema: 1,
      pasos: vistas.map((v) => `incursion/${v}`),
      ganados: ['quilmes', 'galvez'],
    }),
  );
  await page.reload();
  await esperar(page, 'estado', 'inicio');
  await tocar(page, JUGAR_EN_PORTADA);
  await esperar(page, 'estado', 'entre-oleadas');
  for (let i = 0; i < 6000 && !(await lienzo(page).getAttribute('data-resultado')); i++) {
    if ((await lienzo(page).getAttribute('data-estado')) === 'entre-oleadas') await tocar(page, PAUSA);
    await page.clock.fastForward(100);
  }
  await expect(lienzo(page)).toHaveAttribute('data-resultado', 'victoria');
  await tocar(page, [482, 450]);
  await esperar(page, 'estado', 'campana');
  await expect(lienzo(page)).toHaveAttribute('data-fin', 'true');
  await expect(lienzo(page)).toHaveAttribute('data-elegido', 'incursion');
  await page.screenshot({ path: `capturas/campana-fin-${info.project.name}.png` });
  await tocar(page, OTRA_PARTE);
  await esperar(page, 'parte', 'segunda');
  await expect(lienzo(page)).toHaveAttribute('data-elegido', 'mayo');
});

test('la segunda parte empieza en Mayo y sigue en Suipacha', async ({ page }, info) => {
  const captura = (n: string) => page.screenshot({ path: `capturas/campana-segunda-${n}-${info.project.name}.png` });
  await page.clock.install();
  await page.goto('/');
  await esperar(page, 'estado', 'inicio');
  await guardar(page, conGanados(...PRIMERA));
  await page.reload();
  await abrirMapa(page);
  await expect(lienzo(page)).toHaveAttribute('data-parte', 'segunda');
  await expect(lienzo(page)).toHaveAttribute('data-elegido', 'mayo');
  await captura('empieza');
  await tocar(page, OTRA_PARTE);
  await esperar(page, 'parte', 'primera');
  await captura('vuelta');
  await tocar(page, OTRA_PARTE);
  await esperar(page, 'parte', 'segunda');
  await tocar(page, MAYO);
  await tocar(page, JUGAR);
  await esperar(page, 'estado', 'interludio');
  for (const orden of ['1', '2', '3']) {
    await esperar(page, 'carta', orden);
    await tocar(page, [1044, 642]);
  }
  await esperar(page, 'carta', '4');
  await tocar(page, [356, 500]);
  await tocar(page, [1044, 642]);
  await esperar(page, 'estado', 'campana');
  await expect(lienzo(page)).toHaveAttribute('data-elegido', 'suipacha');
  await captura('suipacha');
  await tocar(page, JUGAR);
  await esperar(page, 'nivel', 'suipacha');
});

test('el epílogo cierra la segunda parte', async ({ page }, info) => {
  await page.clock.install();
  await page.goto('/?interludio=epilogo');
  await esperar(page, 'estado', 'interludio');
  await guardar(page, conGanados(...PRIMERA, ...SEGUNDA));
  await page.reload();
  await esperar(page, 'estado', 'interludio');
  for (const orden of ['1', '2', '3']) {
    await esperar(page, 'carta', orden);
    expect(Number(await lienzo(page).getAttribute('data-renglones'))).toBeLessThanOrEqual(3);
    await page.screenshot({ path: `capturas/epilogo-${orden}-${info.project.name}.png` });
    await tocar(page, [1044, 642]);
  }
  await esperar(page, 'estado', 'campana');
  await expect(lienzo(page)).toHaveAttribute('data-parte', 'segunda');
  await expect(lienzo(page)).toHaveAttribute('data-fin', 'true');
  await page.screenshot({ path: `capturas/campana-segunda-fin-${info.project.name}.png` });
});

for (const [caso, preparar] of [
  ['dañado', () => localStorage.setItem('independencia.progreso', '{"versionEsquema":1,')],
  [
    'bloqueado',
    () =>
      Object.defineProperty(window, 'localStorage', {
        get: () => {
          throw new Error('bloqueado');
        },
      }),
  ],
] as const) {
  test(`con el guardado ${caso} el juego arranca igual`, async ({ page }) => {
    const errores: string[] = [];
    page.on('pageerror', (e) => errores.push(e.message));
    await page.clock.install();
    await page.addInitScript(preparar);
    await page.goto('/');
    await abrirMapa(page);
    await expect(lienzo(page)).toHaveAttribute('data-elegido', 'quilmes');
    await tocar(page, JUGAR);
    await esperar(page, 'nivel', 'quilmes');
    expect(errores).toEqual([]);
  });
}
