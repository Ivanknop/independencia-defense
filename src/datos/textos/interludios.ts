import type { CartaInterludio } from '../interludios/interludio';

const SEMANA_DE_MAYO = 'https://buenosaires.gob.ar/cultura/museos/noticias/conoce-los-sucesos-de-la-semana-de-mayo';

export const textosMayo = {
  cartas: [
    {
      titulo: 'Noticias de España',
      texto:
        'Un barco inglés trae diarios de Europa: Napoleón domina España y cayó la Junta de Sevilla, que había nombrado al virrey Cisneros.',
      fuente: [SEMANA_DE_MAYO],
    },
    {
      titulo: 'Cabildo Abierto',
      texto:
        '22 de mayo de 1810. De 450 vecinos invitados van 251. Discuten todo el día una pregunta: sin rey ni Junta en España, ¿quién gobierna acá?',
      fuente: [SEMANA_DE_MAYO],
    },
    {
      titulo: 'La Primera Junta',
      texto:
        'El 25 de mayo asume un gobierno propio, que todavía jura por Fernando VII. Córdoba, Montevideo y Asunción no lo reconocen.',
      fuente: [
        'https://www.memoriachilena.gob.cl/602/w3-article-96494.html',
        'https://elhistoriador.com.ar/el-25-de-mayo-de-1810-el-primer-gobierno-patrio/',
      ],
    },
    {
      titulo: 'Hacia el norte',
      texto:
        'La Junta manda una expedición al interior para hacerse reconocer. En las carretas entra una sola carga más. ¿Qué llevás a la primera batalla?',
      fuente: [
        'https://www.infobae.com/historia/2024/05/25/la-resistencia-de-cordoba-luego-del-25-de-mayo-de-1810-un-gobernador-opositor-un-cabildo-voluble-y-la-tragedia-de-liniers/',
      ],
    },
  ] satisfies readonly CartaInterludio[],
  opciones: {
    canon: {
      titulo: 'Un cañón',
      detalle: 'El primero que pongas en Suipacha no cuesta nada.',
      aviso: 'De Buenos Aires llegó un cañón: el primero es gratis.',
    },
    armas: (fusiles: number, soldados: number) => ({
      titulo: `${fusiles} fusiles`,
      detalle: `Alcanzan para armar ${soldados} soldados más en Suipacha.`,
      aviso: `De Buenos Aires llegaron ${fusiles} fusiles.`,
    }),
  },
};

const ARGENTINA_GOB = 'https://www.argentina.gob.ar/node/102563';

export const textosEpilogo = {
  cartas: [
    {
      titulo: 'Después de Tucumán',
      texto:
        'El pueblo que dejó Jujuy y el ejército que desobedeció ganaron juntos. El norte resiste, pero la guerra recién empieza.',
      fuente: ['https://elhistoriador.com.ar/el-exodo-del-pueblo-jujeno/'],
    },
    {
      titulo: 'Un barco de Londres',
      texto:
        'Mientras tanto, en Buenos Aires. El 9 de marzo de 1812 había llegado la fragata George Canning. A bordo venía un oficial: José de San Martín.',
      fuente: [
        'https://www.losandes.com.ar/la-creacion-del-regimiento-de-granaderos-a-caballo-por-roberto-colimodio',
        'https://en.wikipedia.org/wiki/Mounted_Grenadiers_Regiment',
      ],
    },
    {
      titulo: 'Granaderos a Caballo',
      texto:
        'Una semana después, el gobierno le dio el grado de teniente coronel y le confió un cuerpo nuevo de caballería. Continuará.',
      fuente: [ARGENTINA_GOB, 'https://www.losandes.com.ar/la-creacion-del-regimiento-de-granaderos-a-caballo-por-roberto-colimodio'],
    },
  ] satisfies readonly CartaInterludio[],
};
