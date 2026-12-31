import { expect, test } from '@playwright/test';
import { esperarToast, iniciarSesionUI, irA } from './ayudas';

test('admin crea, busca, modifica y borra un juego', async ({ page }) => {
  await iniciarSesionUI(page, 'admin', 'admin');
  await irA(page, '/admin/juegos');
  await expect(page.locator('.tabla tbody tr').first()).toBeVisible();
  const filasIniciales = await page.locator('.tabla tbody tr').count();

  await page.getByRole('button', { name: '＋ Nuevo juego' }).click();
  let dialogo = page.getByRole('dialog');
  await expect(dialogo).toBeVisible();
  await dialogo.getByLabel('Nombre *').fill('Juego E2E');
  await dialogo
    .getByLabel('Descripción *')
    .fill('Juego creado por las pruebas E2E de la plataforma.');
  await dialogo.getByLabel('Precio base de venta (€) *').fill('15');
  await dialogo.getByLabel('Precio base de alquiler (€) *').fill('2.5');
  await dialogo
    .locator('fieldset', { hasText: 'Géneros *' })
    .locator('label', { hasText: 'Lucha' })
    .click();
  await dialogo.getByRole('button', { name: 'Crear juego' }).click();
  await esperarToast(page, 'Juego «Juego E2E» creado correctamente.');
  await expect(page.locator('.tabla tbody tr')).toHaveCount(filasIniciales + 1);
  await expect(page.locator('.tabla tbody tr', { hasText: 'Juego E2E' })).toBeVisible();

  // Búsqueda avanzada
  await page.getByLabel('Buscar juego avanzada').fill('Juego E2E');
  await expect(page.locator('.tabla tbody tr')).toHaveCount(1);
  await expect(page.locator('.tabla tbody tr', { hasText: 'Juego E2E' })).toBeVisible();
  await page.getByLabel('Buscar juego avanzada').fill('');

  // Modificar
  const fila = page.locator('.tabla tbody tr', { hasText: 'Juego E2E' });
  await fila.getByRole('button', { name: 'Editar' }).click();
  dialogo = page.getByRole('dialog');
  await expect(dialogo).toBeVisible();
  await dialogo.getByLabel('Nombre *').fill('Juego E2E Editado');
  await dialogo.getByRole('button', { name: 'Guardar cambios' }).click();
  await esperarToast(page, 'Juego «Juego E2E Editado» modificado correctamente.');
  await expect(
    page.locator('.tabla tbody tr', { hasText: 'Juego E2E Editado' }),
  ).toBeVisible();

  // Borrar
  await page
    .locator('.tabla tbody tr', { hasText: 'Juego E2E Editado' })
    .getByRole('button', { name: 'Borrar' })
    .click();
  dialogo = page.getByRole('dialog');
  await expect(dialogo).toBeVisible();
  await dialogo.getByRole('button', { name: 'Borrar juego definitivamente' }).click();
  await esperarToast(page, 'eliminado correctamente');
  await expect(
    page.locator('.tabla tbody tr', { hasText: 'Juego E2E Editado' }),
  ).toHaveCount(0);
  await expect(page.locator('.tabla tbody tr')).toHaveCount(filasIniciales);
});

test('admin configura descuentos y consulta estadísticas, pagos y usuarios', async ({ page }) => {
  await iniciarSesionUI(page, 'admin', 'admin');

  // Descuentos
  await irA(page, '/admin/descuentos');
  const primeraFila = page.locator('.tabla tbody tr').first();
  await expect(primeraFila).toBeVisible();
  await primeraFila.getByRole('checkbox').check();
  await page.getByLabel('Descuento a aplicar (%)').fill('25');
  await page.getByRole('button', { name: /^Aplicar 25%/ }).click();
  await esperarToast(page, 'Descuento del 25% aplicado');
  await expect(primeraFila).toContainText('-25%');

  // Estadísticas
  await page.getByRole('link', { name: 'Estadísticas', exact: true }).click();
  await expect(page).toHaveURL(/#\/admin\/estadisticas/);
  await expect(page.locator('.estadistica-card')).toHaveCount(4);
  await expect(page.getByRole('heading', { name: 'Estadísticas por juego' })).toBeVisible();
  await expect(page.locator('.tabla tbody tr').first()).toBeVisible();

  // Pagos
  await page.getByRole('link', { name: 'Pagos', exact: true }).click();
  await expect(page).toHaveURL(/#\/admin\/pagos/);
  await expect(page.getByRole('heading', { name: 'Registro de pagos' })).toBeVisible();
  await expect(page.locator('.tabla').getByText(/COMPRA:/).first()).toBeVisible();

  // Usuarios
  await page.getByRole('link', { name: 'Usuarios', exact: true }).click();
  await expect(page).toHaveURL(/#\/admin\/usuarios/);
  await page.getByLabel('Nombre de usuario').fill('e2e_nuevo');
  await page.getByLabel('Contraseña', { exact: true }).fill('clave123');
  await page.getByRole('button', { name: 'Registrar usuario' }).click();
  await esperarToast(page, 'Usuario «e2e_nuevo» registrado correctamente.');
  await expect(page.locator('.tabla tbody tr', { hasText: 'e2e_nuevo' })).toBeVisible();
});
