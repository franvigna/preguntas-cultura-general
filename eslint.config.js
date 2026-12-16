const spfxProfile = require('@microsoft/eslint-config-spfx/lib/flat-profiles/react');

module.exports = [
  // tests/ y scripts/ corren con vitest/node, fuera del programa TypeScript de SPFx.
  { ignores: ['tests/**', 'scripts/**', 'vitest.config.mjs', 'src/content/banco.generado.ts'] },
  ...spfxProfile,
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parserOptions: {
        tsconfigRootDir: __dirname,
        project: './tsconfig.json'
      }
    },
    rules: {
      // El dominio usa null a proposito para 'sin valor' (ganador, comodin, etc.).
      '@rushstack/no-new-null': 'off'
    }
  }
];
