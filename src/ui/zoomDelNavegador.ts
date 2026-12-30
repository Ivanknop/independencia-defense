const GESTOS = ['wheel', 'gesturestart', 'gesturechange', 'touchmove'] as const;

export function impedirZoomDelNavegador(): void {
  for (const gesto of GESTOS) document.addEventListener(gesto, (e) => e.cancelable && e.preventDefault(), { passive: false });
}
