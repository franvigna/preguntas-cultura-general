import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Tests del dominio y smoke test de la UI. Corren aparte del toolchain de SPFx (heft).
export default defineConfig({
  resolve: {
    alias: [{ find: /^.*\.module\.scss$/, replacement: fileURLToPath(new URL('./tests/stubs/estilos.ts', import.meta.url)) }],
  },
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    environment: 'node',
  },
});
