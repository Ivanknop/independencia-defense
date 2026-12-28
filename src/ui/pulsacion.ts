import * as Phaser from 'phaser';

/**
 * Ejecuta la acción solo si el toque empieza y termina dentro de la zona. Si el dedo sale antes de
 * soltar, el botón vuelve a su estado y no pasa nada.
 */
export function escucharPulsacion(
  zona: Phaser.GameObjects.GameObject,
  mostrar: (presionado: boolean) => void,
  alTocar: () => void,
): void {
  let presionado = false;
  const cambiar = (valor: boolean) => {
    if (valor === presionado) return;
    presionado = valor;
    mostrar(valor);
  };
  const { GAMEOBJECT_POINTER_DOWN, GAMEOBJECT_POINTER_UP, GAMEOBJECT_POINTER_OUT } = Phaser.Input.Events;
  zona.on(GAMEOBJECT_POINTER_DOWN, () => cambiar(true));
  zona.on(GAMEOBJECT_POINTER_OUT, () => cambiar(false));
  zona.on(GAMEOBJECT_POINTER_UP, () => {
    if (!presionado) return;
    cambiar(false);
    alTocar();
  });
}
