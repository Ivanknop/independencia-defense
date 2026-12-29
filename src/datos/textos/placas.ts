import type { Placa, PlacaPrevia } from '../batallas/nivel';

export const placas = {
  galvez: {
    texto:
      'Al retirarse, los defensores quemaron el puente de Gálvez. Los británicos cruzaron el Riachuelo igual, y Buenos Aires se rindió el 27 de junio de 1806.',
    fuente: [
      'https://www.elheraldo.com.ar/noticias/magazine/los-blandengues-en-las-invasiones-inglesas',
      'https://es.wikipedia.org/wiki/Invasiones_inglesas',
    ],
  },
  defensa: {
    titulo: 'La Defensa',
    detalle: 'Buenos Aires, 5 de julio de 1807',
    texto:
      'El 12 de agosto de 1806, Liniers reconquistó la ciudad. En septiembre llamó a los vecinos a formar cuerpos, y nació el de Patricios. Ahora los británicos vuelven.',
    fuente: ['https://es.wikipedia.org/wiki/Invasiones_inglesas'],
  },
  antesDeSuipacha: {
    titulo: 'Suipacha',
    detalle: 'Alto Perú, 7 de noviembre de 1810',
    texto:
      'Liniers, héroe de la Reconquista, encabezó en Córdoba la resistencia a la Junta. Por orden de la Junta fue fusilado el 26 de agosto de 1810. La expedición siguió hacia el norte.',
    fuente: ['https://elhistoriador.com.ar/el-fusilamiento-de-liniers-heroe-de-la-reconquista/'],
  },
  suipacha: {
    texto:
      'El 7 de noviembre de 1810 los patriotas simularon huir. Los realistas los persiguieron hasta la quebrada, donde los esperaba la tropa oculta. Fue la primera victoria patriota.',
    fuente: ['https://elhistoriador.com.ar/suipacha-la-primera-victoria-patriota/'],
  },
} satisfies Record<string, Placa | PlacaPrevia>;
