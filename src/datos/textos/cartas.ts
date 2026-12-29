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
  porton: { titulo: 'Cubrí el portón', texto: () => 'Todas las calles llegan ahí. Construí un rancho.' },
  conversion: {
    titulo: 'De rancho a cuartel',
    texto: () => 'Convertilo: los Patricios tiran de lejos y resisten más.',
  },
  calles: {
    titulo: 'Un cuartel no alcanza',
    texto: () => 'Producí madera y armas, y cubrí más calles.',
    boton: 'Entendido',
  },
  canon: {
    titulo: 'El cañón',
    texto: () => 'Tira hacia los costados. Si se le acercan, deja de tirar: cubrilo con tropa.',
    boton: 'Entendido',
  },
  retirada: {
    titulo: 'Fingí la retirada',
    texto: () => 'Una vez por batalla: tocá un pabellón y elegí Retirada. Los siguen y se amontonan.',
    boton: 'Entendido',
  },
  resistir: {
    titulo: 'Hay que resistir',
    texto: ({ limiteFiltrados }) =>
      `Llegan más aunque queden enemigos. Aguantá hasta el final sin que pasen más de ${limiteFiltrados}.`,
    boton: 'Seguir',
  },
  muro: {
    titulo: 'Levantá un muro',
    texto: () => 'Los frena hasta que lo rompen. Tu tropa pasa y tira por encima.',
    boton: 'Entendido',
  },
  tambor: {
    titulo: 'El Tambor de Tacuarí',
    texto: () => 'Con su redoble, tu tropa pega y aguanta el doble por un rato. Usalo en el peor momento.',
    boton: 'Entendido',
  },
  mejora: { titulo: 'Subilo de nivel', texto: () => 'Mejoralo: suma un soldado, más vida y más fuerza.' },
};
