export interface Progreso {
  pasoVisto(nivel: string, paso: string): boolean;
  marcarPaso(nivel: string, paso: string): void;
}

const clave = (nivel: string, paso: string) => `${nivel}/${paso}`;

export function crearProgresoHastaRecargar(): Progreso {
  const vistos = new Set<string>();
  return {
    pasoVisto: (nivel, paso) => vistos.has(clave(nivel, paso)),
    marcarPaso: (nivel, paso) => void vistos.add(clave(nivel, paso)),
  };
}

export const progreso: Progreso = crearProgresoHastaRecargar();
