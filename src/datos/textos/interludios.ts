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
        'La Junta manda una expedición al interior para hacerse reconocer. Las carretas no alcanzan para todo. ¿Qué sumás?',
      fuente: [
        'https://www.infobae.com/historia/2024/05/25/la-resistencia-de-cordoba-luego-del-25-de-mayo-de-1810-un-gobernador-opositor-un-cabildo-voluble-y-la-tragedia-de-liniers/',
      ],
    },
  ] satisfies readonly CartaInterludio[],
  canon: 'Un cañón más',
  armas: (n: number) => `${n} armas`,
  madera: (n: number) => `${n} de madera`,
};
