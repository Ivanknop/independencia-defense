import { expect, test, type Page } from '@playwright/test';
import { correr, dato, enRonda, esperar, intentar, lienzo, opcion, tocar } from './jugador';

const JUGAR = [514, 654] as const;
const SEGUIR = [1214, 51] as const;
const PUESTO_TROPA = [392, 612] as const;
const PUESTO_CANON = [618, 508] as const;
const PUESTO_SIN_CANON = [292, 470] as const;
const RETIRADA = enRonda(PUESTO_TROPA, 4, 5);
const SALTEAR = [1180, 44] as const;
const VELOCIDAD = [1098, 51] as const;
const FUERA = [640, 640] as const;
const ENTENDIDO_CANON = [908, 358] as const;
const ENTENDIDO_RETIRADA = [836, 398] as const;

async function construir(page: Page, puesto: readonly [number, number], lado: -1 | 1, captura?: string): Promise<void> {
  await tocar(page, puesto);
  await tocar(page, opcion(puesto, lado));
  if (captura) await page.screenshot({ path: captura });
  await tocar(page, opcion(puesto, lado));
}

test('en Suipacha se usa el cañón y la retirada fingida, y se vuelve al mapa', async ({ page }, info) => {
  test.setTimeout(240_000);
  const captura = (n: string) => `capturas/suipacha-${n}-${info.project.name}.png`;
  const foto = (n: string) => page.screenshot({ path: captura(n) });
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.goto('/?nivel=suipacha&semilla=1810');
  await esperar(page, 'estado', 'inicio');
  await tocar(page, JUGAR);
  await esperar(page, 'placa', 'placa-previa');
  await foto('placa-previa');
  await page.keyboard.press('Escape');
  await esperar(page, 'carta', 'canon');
  expect(Number(await dato(page, 'renglones'))).toBeLessThanOrEqual(3);
  await foto('carta-canon');
  await tocar(page, ENTENDIDO_CANON);
  await esperar(page, 'carta', '');
  await page.clock.runFor(600);

  await tocar(page, PUESTO_SIN_CANON);
  await tocar(page, opcion(PUESTO_SIN_CANON, 1));
  await foto('puesto-sin-canon');
  await tocar(page, opcion(PUESTO_SIN_CANON, 1));
  await expect(lienzo(page)).toHaveAttribute('data-canones', '0');
  await page.keyboard.press('Escape');
  await tocar(page, [640, 640]);
  await construir(page, PUESTO_CANON, 1, captura('menu-artilleria'));
  await expect(lienzo(page)).toHaveAttribute('data-canones', '1');
  await construir(page, PUESTO_TROPA, -1);
  await expect(lienzo(page)).toHaveAttribute('data-pabellones', '1');
  await correr(page, 14);
  await tocar(page, PUESTO_CANON);
  await foto('menu-canon');
  await page.keyboard.press('Escape');
  await tocar(page, [640, 360]);

  await tocar(page, SEGUIR);
  for (let i = 0; i < 90 && !(await dato(page, 'canonazos')); i++) await correr(page, 0.3);
  await foto('canonazo');
  for (let i = 0; i < 120 && (await dato(page, 'estado')) === 'en-curso'; i++) await correr(page, 1);
  await expect(lienzo(page)).toHaveAttribute('data-estado', 'entre-oleadas');

  await tocar(page, SEGUIR);
  for (let i = 0; i < 120 && (await dato(page, 'carta')) !== 'retirada'; i++) await correr(page, 0.5);
  await expect(lienzo(page)).toHaveAttribute('data-carta', 'retirada');
  expect(Number(await dato(page, 'renglones'))).toBeLessThanOrEqual(3);
  await foto('carta-retirada');
  await tocar(page, ENTENDIDO_RETIRADA);
  await page.clock.runFor(600);
  await tocar(page, SEGUIR);
  await tocar(page, PUESTO_TROPA);
  await foto('menu-pabellon');
  await tocar(page, RETIRADA);
  await tocar(page, RETIRADA);
  await expect(lienzo(page)).toHaveAttribute('data-retirada', 'usada');
  await tocar(page, SEGUIR);
  await correr(page, 4);
  await foto('retirada');
  await tocar(page, VELOCIDAD);

  for (let i = 0; i < 300 && !(await dato(page, 'resultado')); i++) {
    if ((await dato(page, 'estado')) === 'entre-oleadas') await tocar(page, SEGUIR);
    await correr(page, 1);
  }
  await expect(lienzo(page)).toHaveAttribute('data-resultado', 'derrota');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await esperar(page, 'estado', 'campana');
  expect(errores).toEqual([]);
});

test('Suipacha se gana jugando de punta a punta', async ({ page }, info) => {
  test.setTimeout(240_000);
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.goto('/?nivel=suipacha&semilla=1810');
  await esperar(page, 'estado', 'inicio');
  await page.clock.pauseAt(Date.now() + 3_600_000);
  await tocar(page, JUGAR);
  await esperar(page, 'placa', 'placa-previa');
  await page.keyboard.press('Escape');
  await esperar(page, 'carta', 'canon');

  const [MILICIANOS, CONVERTIR] = [-1, 3] as const;
  const LOTES = [[1127, 498], [1127, 625]] as const;
  const mil = (p: readonly [number, number]) => ({ en: p, elegir: opcion(p, MILICIANOS), dato: 'pabellones' });
  const conv = (p: readonly [number, number]) => ({ en: p, elegir: enRonda(p, CONVERTIR, 5), dato: 'tropas' });
  const mejorar = (p: readonly [number, number]) => ({ en: p, elegir: enRonda(p, 0, 4), dato: 'niveles' });
  const producir = (lote: 0 | 1, x: number) => ({ en: LOTES[lote], elegir: [x, 566] as const, dato: 'productores' });
  const [ASERRADERO, ARMERIA] = [518, 762];
  const [CURVA, FLANCO, PLAYA] = [[880, 612], PUESTO_SIN_CANON, [455, 318]] as const;
  const plan = [
    mil(PUESTO_TROPA),
    producir(0, ASERRADERO),
    { en: PUESTO_CANON, elegir: opcion(PUESTO_CANON, 1), dato: 'canones' },
    producir(1, ARMERIA),
    conv(PUESTO_TROPA),
    mil(CURVA),
    conv(CURVA),
    mejorar(PUESTO_TROPA),
    { en: PUESTO_CANON, elegir: opcion(PUESTO_CANON, -1), dato: 'niveles-canon' },
    mil(FLANCO),
    conv(FLANCO),
    mil(PLAYA),
    conv(PLAYA),
  ];
  await tocar(page, SALTEAR);
  await page.clock.runFor(600);
  await tocar(page, VELOCIDAD);
  let hechas = 0;
  for (let i = 0; i < 700 && !(await dato(page, 'resultado')); i++) {
    if (await dato(page, 'carta')) {
      await tocar(page, SALTEAR);
      await page.clock.runFor(600);
    }
    const reparar = { en: PUESTO_CANON, elegir: opcion(PUESTO_CANON, -1), dato: 'rotos' };
    const roto = (await dato(page, 'rotos')) === '1';
    const accion = roto ? reparar : plan[hechas];
    if (accion && i % 2 === 0) {
      if ((await intentar(page, accion, FUERA)) && !roto) hechas++;
    } else if ((await dato(page, 'estado')) === 'entre-oleadas') {
      if (i % 9 === 1) await tocar(page, SEGUIR);
    }
    await correr(page, 0.4);
  }
  await page.screenshot({ path: `capturas/suipacha-victoria-${info.project.name}.png` });
  expect(await dato(page, 'resultado')).toBe('victoria');
  expect(errores).toEqual([]);
});

test('con la primera parte ganada, Jugar abre Mayo', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    const ganados = ['quilmes', 'galvez', 'incursion'];
    window.localStorage.setItem('independencia.progreso', JSON.stringify({ versionEsquema: 1, pasos: [], ganados }));
  });
  await page.goto('/');
  await esperar(page, 'estado', 'inicio');
  await tocar(page, JUGAR);
  await esperar(page, 'estado', 'interludio');
  await esperar(page, 'carta', '1');
});

const PRIMERA = ['quilmes', 'galvez', 'incursion'];
const VER_MAPA = [764, 654] as const;
const JUGAR_NIVEL = [1096, 640] as const;
const CONFIRMAR = [1044, 642] as const;
const SALTEAR_INTERLUDIO = [736, 642] as const;

async function abrirConGuardado(page: Page, guardado: object): Promise<string[]> {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.clock.install();
  await page.addInitScript((g) => window.localStorage.setItem('independencia.progreso', JSON.stringify(g)), {
    versionEsquema: 1,
    pasos: [],
    ...guardado,
  });
  await page.goto('/?semilla=1810');
  await esperar(page, 'estado', 'inicio');
  return errores;
}

async function empezarSuipacha(page: Page): Promise<void> {
  await tocar(page, JUGAR_NIVEL);
  await esperar(page, 'placa', 'placa-previa');
  await page.keyboard.press('Escape');
  await esperar(page, 'carta', 'canon');
  await tocar(page, SALTEAR);
  await page.clock.runFor(600);
}

for (const { id, en, aviso, armas, menu } of [
  {
    id: 'canon',
    en: [356, 500],
    aviso: 'De Buenos Aires llegó un cañón: el primero es gratis.',
    armas: '160',
    menu: 'Artillería: Gratis',
  },
  { id: 'armas', en: [924, 500], aviso: 'De Buenos Aires llegaron 60 fusiles.', armas: '220', menu: 'Artillería: 40 madera, 80 armas' },
] as const) {
  test(`lo que se elige en Mayo se ve en Suipacha: ${id}`, async ({ page }, info) => {
    const foto = (n: string) => page.screenshot({ path: `capturas/${n}-${id}-${info.project.name}.png` });
    const errores = await abrirConGuardado(page, { ganados: PRIMERA });
    await tocar(page, JUGAR);
    await esperar(page, 'estado', 'interludio');
    await tocar(page, SALTEAR_INTERLUDIO);
    await esperar(page, 'carta', '4');
    expect(Number(await dato(page, 'renglones'))).toBeLessThanOrEqual(3);
    await foto('mayo-sin-elegir');
    await tocar(page, CONFIRMAR);
    await expect(lienzo(page)).toHaveAttribute('data-estado', 'interludio');
    await tocar(page, en);
    await foto('mayo-decision');
    await tocar(page, CONFIRMAR);
    await esperar(page, 'elegido', 'suipacha');
    await empezarSuipacha(page);
    await expect(lienzo(page)).toHaveAttribute('data-mensaje', aviso);
    await expect(lienzo(page)).toHaveAttribute('data-armas', armas);
    await foto('suipacha-empieza');
    await tocar(page, PUESTO_CANON);
    await tocar(page, opcion(PUESTO_CANON, 1));
    await expect(lienzo(page)).toHaveAttribute('data-mensaje', menu);
    await foto('suipacha-menu');
    await tocar(page, opcion(PUESTO_CANON, 1));
    await expect(lienzo(page)).toHaveAttribute('data-canones', '1');
    await tocar(page, PUESTO_TROPA);
    await tocar(page, opcion(PUESTO_TROPA, 1));
    await expect(lienzo(page)).toHaveAttribute('data-mensaje', 'Artillería: 40 madera, 80 armas');
    expect(errores).toEqual([]);
  });
}

test('una partida vieja que eligió madera juega Suipacha sin ventaja ni mensaje', async ({ page }) => {
  const errores = await abrirConGuardado(page, { ganados: [...PRIMERA, 'mayo'], decisiones: { mayo: 'madera' } });
  await tocar(page, VER_MAPA);
  await esperar(page, 'elegido', 'suipacha');
  await empezarSuipacha(page);
  await expect(lienzo(page)).toHaveAttribute('data-mensaje', 'Construí y tocá Seguir.');
  await expect(lienzo(page)).toHaveAttribute('data-armas', '160');
  expect(errores).toEqual([]);
});
