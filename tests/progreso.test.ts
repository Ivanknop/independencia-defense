import { describe, expect, it } from 'vitest';
import { niveles } from '../src/datos/batallas/niveles';
import { textos } from '../src/datos/textos/es';
import { episodiosLiberados } from '../src/registro/campana';
import { crearProgreso, crearProgresoHastaRecargar, VERSION_ESQUEMA } from '../src/registro/progreso';

function almacen(contenido: string | null = null) {
  const a = { contenido, leer: () => a.contenido, escribir: (nuevo: string) => void (a.contenido = nuevo) };
  return a;
}

describe('progreso guardado', () => {
  it('recuerda lo ganado y las cartas vistas al volver a abrir, con su versión', () => {
    const guardado = almacen();
    const antes = crearProgreso(guardado);
    antes.marcarPaso('quilmes', 'camino');
    antes.marcarGanado('quilmes');
    const despues = crearProgreso(guardado);
    expect(despues.pasoVisto('quilmes', 'camino')).toBe(true);
    expect(despues.pasoVisto('galvez', 'camino')).toBe(false);
    expect(despues.ganado('quilmes')).toBe(true);
    expect(JSON.parse(guardado.contenido!).versionEsquema).toBe(VERSION_ESQUEMA);
  });

  it('repetir el tutorial olvida las cartas y conserva lo ganado', () => {
    const guardado = almacen();
    const progreso = crearProgreso(guardado);
    progreso.marcarPaso('quilmes', 'camino');
    progreso.marcarGanado('quilmes');
    progreso.olvidarPasos();
    for (const p of [progreso, crearProgreso(guardado)]) {
      expect(p.pasoVisto('quilmes', 'camino')).toBe(false);
      expect(p.ganado('quilmes')).toBe(true);
    }
  });

  it.each(['no es json', 'null', '[]', '{"versionEsquema":99,"ganados":["quilmes"]}', '{"versionEsquema":1,"ganados":7}'])(
    'con un guardado que no entiende empieza de cero: %s',
    (contenido) => {
      expect(crearProgreso(almacen(contenido)).ganado('quilmes')).toBe(false);
    },
  );

  it('recuerda la última decisión, y olvidar las cartas no la borra', () => {
    const guardado = almacen('{"versionEsquema":1,"pasos":[],"ganados":["quilmes"]}');
    const progreso = crearProgreso(guardado);
    expect(progreso.decision('mayo')).toBeUndefined();
    progreso.decidir('mayo', 'canon');
    progreso.decidir('mayo', 'armas');
    progreso.olvidarPasos();
    const despues = crearProgreso(guardado);
    expect(despues.decision('mayo')).toBe('armas');
    expect(despues.ganado('quilmes')).toBe(true);
  });

  it('recuerda si los efectos están apagados, y sin guardado están prendidos', () => {
    const guardado = almacen();
    const progreso = crearProgreso(guardado);
    expect(progreso.efectos).toBe(true);
    progreso.ponerEfectos(false);
    progreso.olvidarPasos();
    expect(crearProgreso(guardado).efectos).toBe(false);
    progreso.ponerEfectos(true);
    expect(crearProgreso(guardado).efectos).toBe(true);
  });

  it('la música se recuerda aparte de los efectos, y un guardado de antes la trae prendida', () => {
    const guardado = almacen('{"versionEsquema":1,"pasos":[],"ganados":["quilmes"],"efectos":false}');
    const progreso = crearProgreso(guardado);
    expect([progreso.musica, progreso.efectos]).toEqual([true, false]);
    progreso.ponerMusica(false);
    progreso.ponerEfectos(true);
    const despues = crearProgreso(guardado);
    expect([despues.musica, despues.efectos]).toEqual([false, true]);
    despues.ponerMusica(true);
    expect(crearProgreso(guardado).musica).toBe(true);
  });

  it.each(['7', 'null', '["mayo"]', '{"mayo":3}'])('unas decisiones dañadas no arruinan lo demás: %s', (decisiones) => {
    const progreso = crearProgreso(
      almacen(`{"versionEsquema":1,"pasos":[],"ganados":["quilmes"],"decisiones":${decisiones}}`),
    );
    expect(progreso.decision('mayo')).toBeUndefined();
    expect(progreso.ganado('quilmes')).toBe(true);
  });

  it('no pisa lo guardado por una versión más nueva, y se sigue jugando', () => {
    const contenido = '{"versionEsquema":2,"ganados":["quilmes"]}';
    const guardado = almacen(contenido);
    const progreso = crearProgreso(guardado);
    progreso.marcarGanado('quilmes');
    expect(progreso.ganado('quilmes')).toBe(true);
    expect(guardado.contenido).toBe(contenido);
  });

  it('un guardado dañado se reemplaza al primer avance', () => {
    const guardado = almacen('no es json');
    crearProgreso(guardado).marcarGanado('quilmes');
    expect(crearProgreso(guardado).ganado('quilmes')).toBe(true);
  });

  it('si el navegador no deja guardar, se sigue jugando', () => {
    const negar = () => {
      throw new Error('bloqueado');
    };
    const progreso = crearProgreso({ leer: negar, escribir: negar });
    progreso.marcarGanado('quilmes');
    expect(progreso.ganado('quilmes')).toBe(true);
  });
});

describe('episodios', () => {
  const liberados = (...ganados: string[]) => {
    const progreso = crearProgresoHastaRecargar();
    ganados.forEach((g) => progreso.marcarGanado(g));
    return episodiosLiberados(niveles, progreso).map((n) => n.id);
  };

  it('se liberan en orden, al ganar el anterior', () => {
    expect(liberados()).toEqual(['quilmes']);
    expect(liberados('quilmes')).toEqual(['quilmes', 'galvez']);
    expect(liberados('quilmes', 'galvez')).toEqual(['quilmes', 'galvez', 'incursion']);
  });

  it('en modo libre están todos desde el principio, sin darlos por ganados', () => {
    const libre = crearProgresoHastaRecargar(true);
    expect(episodiosLiberados(niveles, libre)).toEqual(niveles);
    expect(niveles.some((n) => libre.ganado(n.id))).toBe(false);
  });

  it('todos tienen nombre', () => {
    for (const { id } of niveles) expect(textos.episodios.nombres[id]).toBeTruthy();
  });
});
