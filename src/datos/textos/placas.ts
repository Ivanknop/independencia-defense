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
      'El 7 de noviembre de 1810 los patriotas retrocedieron para atraer a los realistas y contraatacaron. La emboscada en la quebrada de Choroya viene de relatos posteriores al parte. Fue la primera victoria patriota.',
    fuente: [
      'https://elhistoriador.com.ar/suipacha-la-primera-victoria-patriota/',
      'https://es.wikisource.org/wiki/Parte_oficial_de_la_batalla_de_Suipacha',
    ],
  },
  antesDeTacuari: {
    titulo: 'Tacuarí',
    detalle: 'Paraguay, 9 de marzo de 1811',
    texto:
      'La Junta envió a Belgrano al Paraguay. Enfrente no hay un ejército español: son paraguayos que defienden su provincia. Son muchos más.',
    fuente: ['https://en.wikipedia.org/wiki/Battle_of_Tacuar%C3%AD', 'https://elhistoriador.com.ar/efemerides-marzo/'],
  },
  tacuari: {
    texto:
      'Belgrano fue vencido y la expedición dejó el Paraguay. Según la tradición, Pedro Ríos, un tambor de 12 años, guió en la batalla a un oficial casi ciego y murió en ella.',
    fuente: ['https://www.argentina.gob.ar/node/189592', 'https://en.wikipedia.org/wiki/Drummer_boy_of_Tacuar%C3%AD'],
  },
  antesDeLasPiedras: {
    titulo: 'Las Piedras',
    detalle: 'Banda Oriental, 18 de mayo de 1811',
    texto:
      'La Banda Oriental se levantó contra el gobierno realista de Montevideo. José Artigas, al frente de los orientales, sale al encuentro de la columna de Posadas.',
    fuente: ['https://en.wikipedia.org/wiki/Battle_of_Las_Piedras_(1811)'],
  },
  lasPiedras: {
    texto:
      'Artigas venció, y Posadas se rindió. En plena batalla, parte de la tropa realista se pasó de bando. A Artigas se le atribuye la frase “Clemencia para los vencidos”.',
    fuente: [
      'https://en.wikipedia.org/wiki/Battle_of_Las_Piedras_(1811)',
      'https://ninos.kiddle.co/Batalla_de_Las_Piedras_(1811)',
      'https://www.gub.uy/ministerio-relaciones-exteriores/embajada-republica-oriental-del-uruguay-guatemala/novedades-eventos/215-aniversario-batalla-piedras',
    ],
  },
  antesDeHuaqui: {
    titulo: 'Huaqui',
    detalle: 'Alto Perú, 20 de junio de 1811',
    texto:
      'Castelli y Balcarce llegaron hasta el río Desaguadero. Goyeneche atacó con todas sus fuerzas, y el ejército se desbanda. Ya no se trata de vencer, sino de salvar gente.',
    fuente: [
      'https://en.wikipedia.org/wiki/Battle_of_Huaqui',
      'https://elhistoriador.com.ar/alto-peru-la-guerra-social-por-antonomasia-por-pablo-camogli/',
    ],
  },
  huaqui: {
    texto:
      'Con la derrota se perdió el Alto Perú, y la tropa se replegó en desorden hacia el sur. Pueyrredón logró sacar de Potosí, a lomo de mula, los caudales del Real Erario.',
    fuente: [
      'https://elhistoriador.com.ar/manuel-belgrano-cronologia/',
      'https://es.wikisource.org/wiki/Informe_de_Pueyrred%C3%B3n_a_la_Junta_sobre_la_retirada_de_los_caudales_de_Potos%C3%AD',
    ],
  },
  antesDelExodo: {
    titulo: 'Éxodo Jujeño',
    detalle: 'Jujuy, 23 de agosto de 1812',
    texto:
      'Los realistas avanzan desde el norte. Belgrano ordena que todo el pueblo de Jujuy se vaya y no deje nada que les sirva: ni comida, ni animales de transporte.',
    fuente: [
      'https://elhistoriador.com.ar/la-batalla-de-un-pueblo-el-exodo-jujeno/',
      'https://elhistoriador.com.ar/el-exodo-del-pueblo-jujeno/',
    ],
  },
  exodo: {
    texto:
      'El pueblo recorrió unos 250 kilómetros en cinco días. El 3 de septiembre, la retaguardia de Díaz Vélez venció a la avanzada realista en el combate de las Piedras.',
    fuente: [
      'https://elhistoriador.com.ar/el-exodo-del-pueblo-jujeno/',
      'https://es.wikipedia.org/wiki/Combate_de_las_Piedras',
    ],
  },
  antesDeTucuman: {
    titulo: 'Tucumán',
    detalle: '24 y 25 de septiembre de 1812',
    texto:
      'El Triunvirato le ordenó a Belgrano retroceder hasta Córdoba. Belgrano desobedeció: va a dar batalla en Tucumán contra el ejército de Pío Tristán.',
    fuente: [
      'https://www.argentina.gob.ar/node/218452',
      'https://elhistoriador.com.ar/la-batalla-de-un-pueblo-el-exodo-jujeno/',
    ],
  },
  tucuman: {
    texto:
      'Fue un triunfo crucial para sostener la frontera norte, en el Campo de las Carreras. Se cuenta que una manga de langostas llegó en pleno combate.',
    fuente: [
      'https://elhistoriador.com.ar/el-exodo-del-pueblo-jujeno/',
      'https://www.infobae.com/historia/2023/09/24/batalla-de-tucuman-el-enfrentamiento-entre-belgrano-y-tristan-el-valor-de-los-voluntarios-y-una-manga-de-langostas/',
    ],
  },
} satisfies Record<string, Placa | PlacaPrevia>;
