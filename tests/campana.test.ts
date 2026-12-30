import { describe, expect, it } from 'vitest';
import { niveles, nivelesEnObra } from '../src/datos/batallas/niveles';
import { partes, type Episodio, type Parte } from '../src/datos/campana';
import { textos } from '../src/datos/textos/es';
import { alLlegarAlMapa, estadoDe, todosLosEpisodios, type Llegada } from '../src/registro/campana';
import { crearProgresoHastaRecargar } from '../src/registro/progreso';
import { SELLO } from '../src/ui/estilo';
import { PANEL_NIVEL } from '../src/ui/posiciones';

const episodios = todosLosEpisodios(partes);
const PRIMERA = ['quilmes', 'galvez', 'incursion'];
const SEGUNDA = ['mayo', 'suipacha', 'tacuari', 'las-piedras', 'huaqui', 'exodo', 'tucuman'];
const ESCALA_CELULAR = 390 / 720;

function con(...ganados: string[]) {
  const progreso = crearProgresoHastaRecargar();
  ganados.forEach((g) => progreso.marcarGanado(g));
  return {
    estados: episodios.map((e) => estadoDe(e, episodios, progreso)),
    llegar: (llegada: Llegada) => {
      const { parte, elegido, finDeParte } = alLlegarAlMapa<Episodio, Parte>(partes, progreso, llegada);
      return [parte.id, elegido.id, finDeParte];
    },
  };
}

describe('mapa de campaña', () => {
  it('son dos partes, y están todos los niveles menos los de prueba', () => {
    expect(partes.map((p) => p.episodios.map((e) => e.id))).toEqual([PRIMERA, SEGUNDA]);
    expect(episodios.flatMap((e) => ('nivel' in e ? [e.nivel] : []))).toEqual(niveles);
    expect(nivelesEnObra.map((n) => n.id)).toEqual(['muestra-caminos', 'muestra-grande', 'muestra-ancha']);
  });

  it('cada episodio está ganado, disponible o bloqueado', () => {
    expect(con().estados.slice(0, 3)).toEqual(['disponible', 'bloqueado', 'bloqueado']);
    expect(con('quilmes').estados.slice(0, 3)).toEqual(['ganado', 'disponible', 'bloqueado']);
    expect(con(...PRIMERA).estados.slice(2, 5)).toEqual(['ganado', 'disponible', 'bloqueado']);
    expect(new Set(con(...PRIMERA, ...SEGUNDA).estados)).toEqual(new Set(['ganado']));
  });

  it('al entrar queda elegido el último que se puede jugar, en su parte', () => {
    expect(con().llegar({ motivo: 'entrar' })).toEqual(['primera', 'quilmes', false]);
    expect(con('quilmes').llegar({ motivo: 'entrar' })).toEqual(['primera', 'galvez', false]);
    expect(con(...PRIMERA).llegar({ motivo: 'entrar' })).toEqual(['segunda', 'mayo', false]);
  });

  it('al ganar queda elegido el siguiente, aunque se repita uno ya ganado', () => {
    expect(con('quilmes').llegar({ motivo: 'ganar', id: 'quilmes' })).toEqual(['primera', 'galvez', false]);
    expect(con(...PRIMERA, 'mayo').llegar({ motivo: 'ganar', id: 'mayo' })).toEqual(['segunda', 'suipacha', false]);
  });

  it('al ganar el último anuncia el fin de esa parte y lo deja elegido', () => {
    expect(con(...PRIMERA).llegar({ motivo: 'ganar', id: 'incursion' })).toEqual(['primera', 'incursion', true]);
    expect(con(...PRIMERA, ...SEGUNDA).llegar({ motivo: 'ganar', id: 'tucuman' })).toEqual(['segunda', 'tucuman', true]);
  });

  it('al perder o salir queda elegido el mismo', () => {
    expect(con(...PRIMERA).llegar({ motivo: 'dejar', id: 'quilmes' })).toEqual(['primera', 'quilmes', false]);
  });

  it('todos tienen nombre y fecha', () => {
    for (const { id } of episodios) {
      expect(textos.episodios.nombres[id]).toBeTruthy();
      expect(textos.episodios.fechas[id]).toBeTruthy();
    }
  });

  it.each(partes.map((p) => [p.id, p] as const))('los sellos de la %s parte miden 44 px reales, sin pisarse ni taparse con el panel', (_, parte) => {
    expect(SELLO.radio * 2 * ESCALA_CELULAR).toBeGreaterThanOrEqual(44);
    const sellos = parte.episodios.map((e) => e.sello);
    sellos.forEach((a, i) => {
      expect(a.y + SELLO.radio + 56).toBeLessThan(PANEL_NIVEL.y - PANEL_NIVEL.alto / 2);
      for (const b of sellos.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(SELLO.radio * 2);
    });
  });
});
