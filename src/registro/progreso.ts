export interface Progreso {
  pasoVisto(nivel: string, paso: string): boolean;
  marcarPaso(nivel: string, paso: string): void;
  olvidarPasos(): void;
  ganado(nivel: string): boolean;
  marcarGanado(nivel: string): void;
  decision(interludio: string): string | undefined;
  decidir(interludio: string, opcion: string): void;
  readonly efectos: boolean;
  ponerEfectos(si: boolean): void;
}

export interface Almacen {
  leer(): string | null;
  escribir(contenido: string): void;
}

export const VERSION_ESQUEMA = 1;
const CLAVE_NAVEGADOR = 'independencia.progreso';

const clave = (nivel: string, paso: string) => `${nivel}/${paso}`;
const textosDe = (valor: unknown): string[] =>
  Array.isArray(valor) ? valor.filter((v): v is string => typeof v === 'string') : [];

const decisionesDe = (valor: unknown): [string, string][] =>
  valor && typeof valor === 'object' && !Array.isArray(valor)
    ? Object.entries(valor).filter((d): d is [string, string] => typeof d[1] === 'string')
    : [];

interface Recuperado {
  readonly pasos: string[];
  readonly ganados: string[];
  readonly decisiones?: [string, string][];
  readonly efectos?: boolean;
  readonly esDeVersionPosterior?: boolean;
}

function recuperar(almacen: Almacen): Recuperado {
  try {
    const guardado = JSON.parse(almacen.leer() ?? '{}') as Record<string, unknown>;
    if (guardado.versionEsquema === VERSION_ESQUEMA) {
      return {
        pasos: textosDe(guardado.pasos),
        ganados: textosDe(guardado.ganados),
        decisiones: decisionesDe(guardado.decisiones),
        efectos: guardado.efectos !== false,
      };
    }
    const esDeVersionPosterior = Number(guardado.versionEsquema) > VERSION_ESQUEMA;
    return { pasos: [], ganados: [], esDeVersionPosterior };
  } catch {
    return { pasos: [], ganados: [] };
  }
}

export function crearProgreso(almacen: Almacen): Progreso {
  const inicial = recuperar(almacen);
  const pasos = new Set(inicial.pasos);
  const ganados = new Set(inicial.ganados);
  const decisiones = new Map(inicial.decisiones);
  let efectos = inicial.efectos ?? true;
  const guardar = () => {
    if (inicial.esDeVersionPosterior) return;
    const contenido = {
      versionEsquema: VERSION_ESQUEMA,
      pasos: [...pasos],
      ganados: [...ganados],
      ...(decisiones.size > 0 && { decisiones: Object.fromEntries(decisiones) }),
      ...(!efectos && { efectos }),
    };
    try {
      almacen.escribir(JSON.stringify(contenido));
    } catch {
      // Sin espacio o en modo privado: se sigue jugando y se recuerda hasta recargar.
    }
  };
  const sumar = (conjunto: Set<string>, valor: string) => {
    if (conjunto.has(valor)) return;
    conjunto.add(valor);
    guardar();
  };
  return {
    pasoVisto: (nivel, paso) => pasos.has(clave(nivel, paso)),
    marcarPaso: (nivel, paso) => sumar(pasos, clave(nivel, paso)),
    olvidarPasos: () => {
      pasos.clear();
      guardar();
    },
    ganado: (nivel) => ganados.has(nivel),
    marcarGanado: (nivel) => sumar(ganados, nivel),
    decision: (interludio) => decisiones.get(interludio),
    decidir: (interludio, opcion) => {
      decisiones.set(interludio, opcion);
      guardar();
    },
    get efectos() {
      return efectos;
    },
    ponerEfectos: (si) => {
      efectos = si;
      guardar();
    },
  };
}

export const crearProgresoHastaRecargar = (): Progreso =>
  crearProgreso({ leer: () => null, escribir: () => undefined });

export const progreso: Progreso = crearProgreso({
  leer: () => window.localStorage.getItem(CLAVE_NAVEGADOR),
  escribir: (contenido) => window.localStorage.setItem(CLAVE_NAVEGADOR, contenido),
});
