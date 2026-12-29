import { describe, expect, it } from 'vitest';
import { interludios } from '../src/datos/interludios/interludios';
import { mayo, ventajasDeMayo } from '../src/datos/interludios/mayo';
import { opcionElegida } from '../src/registro/decisiones';
import { crearProgresoHastaRecargar } from '../src/registro/progreso';
import { CARTA_INTERLUDIO, OPCION_DECISION } from '../src/ui/posiciones';

const ESCALA_CELULAR = 390 / 720;

describe('interludio de Mayo', () => {
  it('son cuatro cartas, todas con fuente', () => {
    expect(mayo.cartas.map((c) => c.titulo)).toEqual([
      'Noticias de España',
      'Cabildo Abierto',
      'La Primera Junta',
      'Hacia el norte',
    ]);
    for (const { fuente } of interludios.flatMap((i) => i.cartas)) expect(fuente?.length).toBeGreaterThan(0);
  });

  it('ofrece un cañón, 60 armas u 80 de madera', () => {
    expect(ventajasDeMayo).toEqual([
      { id: 'canon', texto: 'Un cañón más', canones: 1 },
      { id: 'armas', texto: '60 armas', recursos: { armas: 60 } },
      { id: 'madera', texto: '80 de madera', recursos: { madera: 80 } },
    ]);
  });

  it('la elección se puede cambiar, y una que no existe cuenta como no elegida', () => {
    const progreso = crearProgresoHastaRecargar();
    expect(opcionElegida(mayo, progreso)).toBeUndefined();
    progreso.decidir('mayo', 'canon');
    progreso.decidir('mayo', 'armas');
    expect(opcionElegida(mayo, progreso)?.id).toBe('armas');
    progreso.decidir('mayo', 'mulas');
    expect(opcionElegida(mayo, progreso)).toBeUndefined();
  });

  it('las opciones se tocan bien en el celular y no llegan a Confirmar', () => {
    const { ancho, alto, separacion } = OPCION_DECISION;
    expect(alto * ESCALA_CELULAR).toBeGreaterThanOrEqual(44);
    const { x, ancho: carta, margen, xSeguir } = CARTA_INTERLUDIO;
    const fin = x - carta / 2 + margen + ancho * 3 + separacion * 2;
    expect(fin).toBeLessThan(xSeguir - 284 / 2);
  });
});
