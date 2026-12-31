import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Las pruebas de negocio viven en src/pruebas; las de interfaz (e2e/)
    // se ejecutan con Playwright y no deben ser recogidas por Vitest.
    include: ['src/pruebas/**/*.test.ts'],
    environment: 'node',
  },
});
