import { describe, expect, it } from 'vitest';
import grabadas from './partidas-grabadas.json';
import { jugarPartidas } from './partidas-grabadas';

describe('partidas grabadas', () => {
  it('los tres niveles se juegan paso a paso igual que antes de que el objetivo fuera un dato', () => {
    expect(jugarPartidas()).toEqual(grabadas);
  }, 60_000);
});
