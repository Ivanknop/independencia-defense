import { describe, expect, it } from 'vitest';
import type { Nivel } from '../src/datos/batallas/nivel';
import { niveles } from '../src/datos/batallas/niveles';
import { primeraParte } from '../src/datos/campana';
import { textos } from '../src/datos/textos/es';
import { alLlegarAlMapa, estadoDe, type Llegada } from '../src/registro/campana';
import { crearProgresoHastaRecargar } from '../src/registro/progreso';
import { SELLO } from '../src/ui/estilo';
import { PANEL_NIVEL } from '../src/ui/posiciones';

const [quilmes, , incursion] = niveles as [Nivel, Nivel, Nivel];
const ESCALA_CELULAR = 390 / 720;

function con(...ganados: string[]) {
  const progreso = crearProgresoHastaRecargar();
  ganados.forEach((g) => progreso.marcarGanado(g));
  return {
    estados: niveles.map((n) => estadoDe(n, niveles, progreso)),
    llegar: (llegada: Llegada<Nivel>) => {
      const { elegido, finDeParte } = alLlegarAlMapa(niveles, progreso, llegada);
      return [elegido?.id, finDeParte];
    },
  };
}

describe('mapa de campaña', () => {
  it('cada nivel está ganado, disponible o bloqueado', () => {
    expect(con().estados).toEqual(['disponible', 'bloqueado', 'bloqueado']);
    expect(con('quilmes').estados).toEqual(['ganado', 'disponible', 'bloqueado']);
    expect(con('quilmes', 'galvez', 'incursion').estados).toEqual(['ganado', 'ganado', 'ganado']);
  });

  it('al entrar queda elegido el último que se puede jugar', () => {
    expect(con().llegar({ motivo: 'entrar' })).toEqual(['quilmes', false]);
    expect(con('quilmes').llegar({ motivo: 'entrar' })).toEqual(['galvez', false]);
  });

  it('al ganar queda elegido el siguiente, aunque se repita un nivel ya ganado', () => {
    expect(con('quilmes').llegar({ motivo: 'ganar', episodio: quilmes })).toEqual(['galvez', false]);
    expect(con('quilmes', 'galvez').llegar({ motivo: 'ganar', episodio: quilmes })).toEqual(['galvez', false]);
  });

  it('al ganar el último anuncia el fin de la parte y lo deja elegido', () => {
    const { llegar } = con('quilmes', 'galvez', 'incursion');
    expect(llegar({ motivo: 'ganar', episodio: incursion })).toEqual(['incursion', true]);
    expect(llegar({ motivo: 'entrar' })).toEqual(['incursion', false]);
  });

  it('al perder o salir queda elegido el mismo nivel', () => {
    expect(con('quilmes', 'galvez').llegar({ motivo: 'dejar', episodio: quilmes })).toEqual(['quilmes', false]);
    expect(con('quilmes', 'galvez').llegar({ motivo: 'dejar', episodio: incursion })).toEqual(['incursion', false]);
  });

  it('todos los niveles tienen sello y fecha, y no hay sellos de más', () => {
    expect(Object.keys(primeraParte.sellos)).toEqual(niveles.map((n) => n.id));
    for (const { id } of niveles) expect(textos.episodios.fechas[id]).toBeTruthy();
  });

  it('los sellos se pueden tocar en el celular: 44 px reales, sin pisarse ni taparse con el panel', () => {
    expect(SELLO.radio * 2 * ESCALA_CELULAR).toBeGreaterThanOrEqual(44);
    const sellos = Object.values(primeraParte.sellos);
    sellos.forEach((a, i) => {
      expect(a.y + SELLO.radio).toBeLessThan(PANEL_NIVEL.y - PANEL_NIVEL.alto / 2);
      for (const b of sellos.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(SELLO.radio * 2);
    });
  });
});
