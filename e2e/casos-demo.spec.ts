import { expect, test, type Page } from '@playwright/test';

async function simularCaso(page: Page, idCaso: string): Promise<void> {
  await page.goto('/#/casos-de-uso');
  await page.locator(`[data-demo-caso="${idCaso}"]`).click();
  const panel = page.locator('.demo-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('Caso de uso en directo');

  const limite = Date.now() + 20_000;
  while (Date.now() < limite) {
    if ((await panel.locator('.demo-completado').count()) > 0) return;
    const siguiente = panel.getByRole('button', { name: 'Siguiente →' });
    if (await siguiente.isVisible().catch(() => false)) {
      await siguiente.click().catch(() => undefined);
    }
    await page.waitForTimeout(60);
  }
  throw new Error(`La simulación del caso «${idCaso}» no terminó a tiempo`);
}

test('la página de casos de uso interactivos lista los 34 casos', async ({ page }) => {
  await page.goto('/#/casos-de-uso');
  await expect(page.getByRole('heading', { name: 'Casos de uso en directo' })).toBeVisible();
  await expect(page.locator('[data-demo-caso]')).toHaveCount(34);
  await expect(page.getByRole('heading', { name: 'Gestión de usuarios', exact: true })).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Gestión de biblioteca de usuario', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Gestión de biblioteca global', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Administración', exact: true })).toBeVisible();
});

test('simula en directo el caso Comprar con crédito de alquiler', async ({ page }) => {
  const avisos: string[] = [];
  page.on('console', (msg) => {
    if (msg.text().includes('[demo]')) avisos.push(msg.text());
  });

  await simularCaso(page, 'comprar');

  const panel = page.locator('.demo-panel');
  await expect(panel).toContainText('Caso de uso completado');
  await expect(page).toHaveURL(/#\/biblioteca/);
  await expect(page.locator('.cabecera-usuario')).toContainText('demo');
  await expect(page.locator('.juego-biblioteca').nth(1)).toContainText('Comprado');
  expect(avisos).toEqual([]);
});

test('simula en directo el caso Registrar usuario', async ({ page }) => {
  const avisos: string[] = [];
  page.on('console', (msg) => {
    if (msg.text().includes('[demo]')) avisos.push(msg.text());
  });

  await simularCaso(page, 'registrar-usuario');

  await expect(page.locator('.demo-panel')).toContainText('Caso de uso completado');
  await expect(page.locator('.cabecera-usuario')).toContainText('nuevo_demo');
  expect(avisos).toEqual([]);
});

test('simula en directo el caso Configurar descuentos como administrador', async ({ page }) => {
  const avisos: string[] = [];
  page.on('console', (msg) => {
    if (msg.text().includes('[demo]')) avisos.push(msg.text());
  });

  await simularCaso(page, 'configurar-descuentos');

  await expect(page.locator('.demo-panel')).toContainText('Caso de uso completado');
  await expect(page).toHaveURL(/#\/admin\/descuentos/);
  await expect(page.locator('.cabecera-usuario')).toContainText('admin');
  await expect(page.locator('.tabla tbody tr').first()).toContainText('-25%');
  expect(avisos).toEqual([]);
});
