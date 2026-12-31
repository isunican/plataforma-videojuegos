import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Cobertura de casos de uso', () => {
  it('todos los casos de uso de casos-de-uso.md tienen un bloque de pruebas dedicado', () => {
    const raiz = process.cwd();
    const markdown = readFileSync(path.join(raiz, 'casos-de-uso.md'), 'utf8');
    const casos = [...markdown.matchAll(/^###\s+(.+?)\s*$/gm)].map((coincidencia) =>
      coincidencia[1].trim(),
    );

    expect(casos).toHaveLength(34);

    const directorioPruebas = path.join(raiz, 'src', 'pruebas');
    const fuentePruebas = readdirSync(directorioPruebas)
      .filter((archivo) => archivo.endsWith('.test.ts') && archivo !== 'cobertura.test.ts')
      .map((archivo) => readFileSync(path.join(directorioPruebas, archivo), 'utf8'))
      .join('\n');

    const casosSinDescribe = casos.filter(
      (caso) => !fuentePruebas.includes(`describe('${caso}'`),
    );

    expect(casosSinDescribe).toEqual([]);
  });
});
