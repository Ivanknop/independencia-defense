import { describe, expect, it } from 'vitest';
import { tucuman } from '../src/datos/batallas/tucuman';
import { catalogo } from '../src/datos/catalogo';
import { Mision, type DefMision } from '../src/sim/mision';
import { distancia, type IdSuceso } from '../src/sim/tipos';

const { sucesos } = catalogo;
const muchos = { caudales: 9000, madera: 9000, armas: 9000, vestuario: 0 };

function conSuceso(suceso: IdSuceso | null, cambios: Partial<DefMision> = {}) {
  const m = new Mision(
    { ...tucuman, limiteFiltrados: 1000, sucesos: [suceso], ...cambios },
    catalogo,
    { ...tucuman.ajustes, recursos: muchos },
    1812,
  );
  const correr = (segundos: number) => {
    const vistos: string[] = [];
    for (let i = 0; i < Math.round(segundos * 20); i++) vistos.push(...m.avanzar().map((e) => e.tipo));
    return vistos;
  };
  return { m, correr };
}

describe('sucesos', () => {
  it('Tucumán trae uno por oleada', () => {
    expect(tucuman.sucesos).toHaveLength(tucuman.oleadas.length);
  });

  it.each(['viento', 'langostas'] as const)('%s se anuncia, llega a su hora, avisa y se va', (tipo) => {
    const { m, correr } = conSuceso(tipo);
    m.ordenar({ tipo: 'seguir' });
    expect([m.sucesoAnunciado, m.suceso]).toEqual([tipo, null]);
    correr(sucesos[tipo].demora - 0.1);
    expect(m.suceso).toBeNull();
    expect(correr(0.2)).toContain('suceso');
    expect([m.sucesoAnunciado, m.suceso?.tipo]).toEqual([null, tipo]);
    correr(sucesos[tipo].segundos);
    expect(m.suceso).toBeNull();
  });

  it('con langostas el enemigo camina a la mitad y no ataca', () => {
    const { m, correr } = conSuceso('langostas');
    m.ordenar({ tipo: 'seguir' });
    correr(sucesos.langostas.demora + 0.5);
    const [e] = m.enemigos;
    const antes = e!.distanciaRecorrida;
    correr(2);
    expect(e!.distanciaRecorrida - antes).toBeCloseTo(catalogo.enemigos.linea_realista!.velocidad, 0);
    m.ordenar({ tipo: 'construir', puesto: 0, pabellon: 'milicianos' });
    expect(m.enemigos.every((x) => x.apunta === null)).toBe(true);
  });

  it('el alcance que se muestra del cuartel también baja con el viento, y el rancho no tiene', () => {
    const { m, correr } = conSuceso('viento');
    m.ordenar({ tipo: 'construir', puesto: 0, pabellon: 'milicianos' });
    const [rancho] = m.pabellones;
    expect(m.alcanceDeTiro(rancho!)).toBeNull();
    const cuartel = { ...rancho!, tipo: 'patricios' as const };
    const { alcance } = catalogo.armas.fusil_patricio.disparo!;
    expect(m.alcanceDeTiro(cuartel)).toBe(alcance);
    m.ordenar({ tipo: 'seguir' });
    correr(sucesos.viento.demora + 0.5);
    expect(m.alcanceDeTiro(cuartel)).toBe(alcance / 2);
  });

  it('con viento los fusiles tiran desde la mitad de lejos', () => {
    const maximo = (suceso: IdSuceso | null) => {
      const { m } = conSuceso(suceso, { vecesVidaEnemigo: 50 });
      m.ordenar({ tipo: 'construir', puesto: 1, pabellon: 'milicianos' });
      m.ordenar({ tipo: 'construir', puesto: 0, pabellon: 'milicianos' });
      m.ordenar({ tipo: 'seguir' });
      let lejos = 0;
      for (let i = 0; i < 20 * 28; i++) {
        m.avanzar();
        if (suceso && !m.suceso) continue;
        for (const e of m.enemigos) {
          const blanco = m.tropas.find((t) => t.id === e.apunta?.blanco);
          if (blanco) lejos = Math.max(lejos, distancia(e, blanco));
        }
      }
      return lejos;
    };
    const alcance = catalogo.armas.fusil.disparo!.alcance;
    const calma = maximo(null);
    const viento = maximo('viento');
    expect(calma).toBeGreaterThan(alcance * 0.6);
    expect(viento).toBeLessThanOrEqual(alcance / 2 + 10);
  });
});
