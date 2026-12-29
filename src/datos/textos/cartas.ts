import type { IdCarta, Nivel } from '../batallas/nivel';

export interface TextoCarta {
  readonly titulo: string;
  readonly texto: (nivel: Nivel) => string;
  readonly boton?: string;
}

export const textosCartas: Record<IdCarta, TextoCarta> = {
  desembarco: {
    titulo: '¡Desembarcan los ingleses!',
    texto: () => 'El enemigo baja de los botes y viene por esta playa.',
    boton: 'Seguir',
  },
  camino: {
    titulo: '¿A dónde van?',
    texto: ({ limiteFiltrados }) =>
      `Siguen este camino hacia Buenos Aires. Si pasan más de ${limiteFiltrados}, perdés.`,
    boton: 'Seguir',
  },
  tropas: {
    titulo: 'Tus tropas',
    texto: ({ tropaPrestada }) =>
      `Tenés ${tropaPrestada?.grupos ?? 0} grupos de milicianos. Tocá un puesto para ubicar cada uno.`,
    boton: 'Entendido',
  },
  recursos: {
    titulo: 'Madera y armas',
    texto: () => 'Con madera se construye. Con armas se forman soldados.',
    boton: 'Seguir',
  },
  rancho: { titulo: 'Cubrí el puente', texto: () => 'Construí un rancho de milicianos para cubrir el puente.' },
  produccion: { titulo: 'Producí', texto: () => 'Construí un aserradero o una armería.' },
  entrega: {
    titulo: 'Llega la entrega',
    texto: () => 'Producen durante el combate y al terminar cada oleada.',
    boton: 'Seguir',
  },
  vado: {
    titulo: 'Dos caminos',
    texto: () => 'Ahora vienen también por el vado. Cubrí los dos.',
    boton: 'Entendido',
  },
  sinArmas: { titulo: 'Faltan armas', texto: () => 'Sin armas no hay reemplazos.', boton: 'Entendido' },
};
