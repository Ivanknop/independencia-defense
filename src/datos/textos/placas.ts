import type { Placa } from '../batallas/nivel';

export const placas = {
  galvez: {
    texto:
      'Al retirarse, los defensores quemaron el puente de Gálvez. Los británicos cruzaron el Riachuelo igual, y Buenos Aires se rindió el 27 de junio de 1806.',
    fuente: [
      'https://www.elheraldo.com.ar/noticias/magazine/los-blandengues-en-las-invasiones-inglesas',
      'https://es.wikipedia.org/wiki/Invasiones_inglesas',
    ],
  },
} satisfies Record<string, Placa>;
