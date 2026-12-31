import { expect, test } from '@playwright/test';
import {
  cerrarSesionUI,
  esperarToast,
  iniciarSesionUI,
  irA,
} from './ayudas';

test('marcar y desmarcar un juego como deseado desde su ficha', async ({ page }) => {
  await iniciarSesionUI(page, 'demo', 'demo');
  await irA(page, '/juego/j4');
  const titulo = await page.getByRole('heading', { level: 1 }).innerText();

  await page.getByRole('button', { name: '♥ Añadir a deseados' }).click();
  await esperarToast(page, 'Juego añadido a deseados');
  await expect(page.locator('.detalle-acciones')).toContainText(
    'Este juego está en tu lista de deseados.',
  );

  await page.locator('.nav-principal').getByRole('link', { name: /Deseados/ }).click();
  await expect(page).toHaveURL(/#\/deseados/);
  const tarjeta = page.locator('.deseo-card', { hasText: titulo });
  await expect(tarjeta).toBeVisible();

  await tarjeta.getByRole('button', { name: 'Quitar de deseados' }).click();
  await esperarToast(page, 'Juego eliminado de la lista de deseados');
  await expect(page.locator('.deseo-card', { hasText: titulo })).toHaveCount(0);
});

test('admin baja el precio de un juego deseado y demo recibe el aviso', async ({ page }) => {
  await iniciarSesionUI(page, 'demo', 'demo');
  await irA(page, '/deseados');
  const tarjetaDeseo = page.locator('.deseo-card').first();
  await expect(tarjetaDeseo).toBeVisible();
  const tituloDeseado = (await tarjetaDeseo.locator('h3').innerText()).trim();

  await cerrarSesionUI(page);
  await iniciarSesionUI(page, 'admin', 'admin');
  await irA(page, '/admin/descuentos');
  const fila = page.locator('.tabla tbody tr', { hasText: tituloDeseado });
  await expect(fila).toBeVisible();
  await fila.getByRole('checkbox').check();
  await page.getByLabel('Descuento a aplicar (%)').fill('40');
  await page.getByRole('button', { name: /^Aplicar 40%/ }).click();
  await esperarToast(page, 'Descuento del 40% aplicado');

  await cerrarSesionUI(page);
  await iniciarSesionUI(page, 'demo', 'demo');
  const enlaceDeseados = page.locator('.nav-principal').getByRole('link', { name: /Deseados/ });
  await expect(enlaceDeseados).toContainText('(1)');
  await enlaceDeseados.click();
  await expect(page).toHaveURL(/#\/deseados/);
  await expect(page.locator('.banner-alerta')).toContainText('bajado de precio');
  const tarjetaConAlerta = page.locator('.deseo-card', { hasText: tituloDeseado });
  await expect(tarjetaConAlerta).toContainText('¡Ha bajado de precio!');
});
