import tseslint from 'typescript-eslint';

const mensaje = 'src/sim no puede depender de Phaser ni del navegador.';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'playwright-report', 'test-results'] },
  ...tseslint.configs.recommended,
  {
    // La simulación es pura y determinista
    files: ['src/sim/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'phaser', message: mensaje }],
          patterns: [{ group: ['phaser/*', '**/escenas/**', '**/ui/**'], message: mensaje }],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...[
          'window',
          'document',
          'globalThis',
          'self',
          'localStorage',
          'navigator',
          'performance',
          'crypto',
          'setTimeout',
          'setInterval',
          'requestAnimationFrame',
        ].map((name) => ({
          name,
          message: mensaje,
        })),
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Usá crearAzar(semilla).' },
        { object: 'Date', property: 'now', message: 'Usá el reloj de la simulación.' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: ":matches(NewExpression, CallExpression)[callee.name='Date']",
          message: 'Usá el reloj de la simulación.',
        },
      ],
    },
  },
);
