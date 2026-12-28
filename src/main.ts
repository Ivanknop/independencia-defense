import * as Phaser from 'phaser';
import { EscenaInicio } from './escenas/EscenaInicio';
import { EscenaMarcha } from './escenas/EscenaMarcha';
import { EscenaMision } from './escenas/EscenaMision';
import { EscenaMuestra } from './escenas/EscenaMuestra';
import { EscenaPabellones } from './escenas/EscenaPabellones';
import { opciones } from './escenas/opciones';
import { cargarLetra } from './ui/letra';

await cargarLetra();

function escenas() {
  if (opciones.muestraTropas) return [EscenaMuestra];
  if (opciones.muestraMarcha) return [EscenaMarcha];
  if (opciones.muestraPabellones) return [EscenaPabellones];
  return [EscenaInicio, EscenaMision];
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'juego',
  width: 1280,
  height: 720,
  backgroundColor: '#d9c69c',
  // El fondo es pintado. El filtro para pixel art se aplica solo a los soldados
  pixelArt: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: escenas(),
});
