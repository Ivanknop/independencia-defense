import { describe, expect, it } from 'vitest';
import { interludios } from '../src/datos/interludios/interludios';
import { mayo, ventajasDeMayo } from '../src/datos/interludios/mayo';
import { opcionElegida } from '../src/registro/decisiones';
import { crearProgresoHastaRecargar } from '../src/registro/progreso';
import { CARTA_DECISION, OPCION_DECISION } from '../src/ui/posiciones';

const ESCALA_CELULAR = 390 / 720;
const ALTO_BOTON = 96;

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

  it('ofrece un cañón o 60 fusiles, y dice para qué sirve cada uno', () => {
    expect(ventajasDeMayo).toMatchObject([
      { id: 'canon', titulo: 'Un cañón', detalle: 'El primero que pongas en Suipacha no cuesta nada.', canones: 1 },
      { id: 'armas', titulo: '60 fusiles', detalle: 'Alcanzan para armar 12 soldados más en Suipacha.', recursos: { armas: 60 } },
    ]);
    expect(ventajasDeMayo).toHaveLength(2);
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

  it('las opciones se tocan bien en el celular, entran en la carta y no llegan a Confirmar', () => {
    const { y, ancho, alto, separacion } = OPCION_DECISION;
    expect(alto * ESCALA_CELULAR).toBeGreaterThanOrEqual(44);
    const { ancho: carta, margen, yBotones } = CARTA_DECISION;
    expect(ancho * 2 + separacion).toBeLessThanOrEqual(carta - margen * 2);
    expect(y + alto / 2).toBeLessThan(yBotones - ALTO_BOTON / 2);
  });
});
