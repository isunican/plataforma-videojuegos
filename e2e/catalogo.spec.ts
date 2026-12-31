import { expect, test } from '@playwright/test';
import { cerrarSesionUI, iniciarSesionUI } from './ayudas';

test('anónimo busca, filtra por género y consulta la ficha de un juego', async ({ page }) => {
  await page.goto('/');
  const tarjetas = page.locator('.tarjeta-juego');
  await expect(tarjetas.first()).toBeVisible();
  const total = await tarjetas.count();
  expect(total).toBeGreaterThanOrEqual(5);

  const primerTitulo = (await tarjetas.first().locator('h3').innerText()).trim();
  const primerGenero = (
    await tarjetas.first().locator('.tarjeta-cuerpo .etiqueta').first().innerText()
  ).trim();

  // Búsqueda por título
  await page.getByLabel('Buscar juego por título').fill(primerTitulo);
  await expect(page.locator('.tarjeta-juego', { hasText: primerTitulo })).toBeVisible();
  expect(await tarjetas.count()).toBeGreaterThanOrEqual(1);
  expect(await tarjetas.count()).toBeLessThanOrEqual(total);

  // Filtro por género
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await expect(tarjetas).toHaveCount(total);
  await page.getByLabel('Género').selectOption({ label: primerGenero });
  await expect(page.locator('.tarjeta-juego', { hasText: primerTitulo })).toBeVisible();
  expect(await tarjetas.count()).toBeGreaterThanOrEqual(1);

  // Limpiar y abrir ficha en modo anónimo
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await expect(tarjetas).toHaveCount(total);
  await page.locator('.tarjeta-juego h3 a').first().click();
  await expect(page).toHaveURL(/#\/juego\//);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(primerTitulo);
  await expect(page.locator('.detalle-acciones')).toContainText(
    'Inicia sesión con una cuenta registrada',
  );
});

test('las rutas protegidas redirigen al login y un usuario normal no accede a administración', async ({
  page,
}) => {
  await page.goto('/#/biblioteca');
  await expect(page).toHaveURL(/#\/login/);

  await page.getByLabel('Nombre de usuario').fill('demo');
  await page.getByLabel('Contraseña', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/#\/biblioteca/);
  await expect(page.locator('.pagina-cabecera h1')).toHaveText('Mi biblioteca');

  await page.goto('/#/admin/juegos');
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByRole('heading', { name: 'Panel de administración' })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Encuentra tu próxima');

  await cerrarSesionUI(page);
  await iniciarSesionUI(page, 'admin', 'admin');
  await page.locator('.nav-principal').getByRole('link', { name: 'Administración', exact: true }).click();
  await expect(page).toHaveURL(/#\/admin\/juegos/);
  await expect(page.getByRole('heading', { name: 'Panel de administración' })).toBeVisible();
});
