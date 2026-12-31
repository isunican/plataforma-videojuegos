import { expect, test } from '@playwright/test';
import {
  confirmarPagoEnDialogo,
  esperarToast,
  iniciarSesionUI,
  irA,
  navegar,
} from './ayudas';

test('demo compra un juego alquilado aplicando el crédito de alquiler', async ({ page }) => {
  await iniciarSesionUI(page, 'demo', 'demo');
  await irA(page, '/juego/j3');
  const titulo = await page.getByRole('heading', { level: 1 }).innerText();

  const seccionCompra = page
    .locator('.detalle-acciones section')
    .filter({ has: page.getByRole('heading', { name: 'Comprar', exact: true }) });
  await expect(seccionCompra).toContainText('Crédito por alquileres');
  await expect(seccionCompra).toContainText('Total a pagar');
  await seccionCompra.getByRole('button', { name: /^Comprar por/ }).click();
  await confirmarPagoEnDialogo(page);
  await esperarToast(page, 'Compra realizada');

  await expect(seccionCompra).toHaveCount(0);
  await expect(page.locator('.detalle-acciones')).toContainText('Ya tienes');

  await navegar(page, 'Mi biblioteca');
  await expect(page).toHaveURL(/#\/biblioteca/);
  const tarjeta = page.locator('.juego-biblioteca', { hasText: titulo });
  await expect(tarjeta).toBeVisible();
  await expect(tarjeta).toContainText('Comprado');
  await expect(tarjeta).toContainText('Instalado');
});

test('demo alquila un juego, lo instala, juega y extiende el alquiler', async ({ page }) => {
  await iniciarSesionUI(page, 'demo', 'demo');
  await irA(page, '/juego/j4');
  const titulo = await page.getByRole('heading', { level: 1 }).innerText();

  const seccionAlquilar = page
    .locator('.detalle-acciones section')
    .filter({ has: page.getByRole('heading', { name: 'Alquilar', exact: true }) });
  await seccionAlquilar.getByRole('button', { name: /^Alquilar por/ }).click();
  await confirmarPagoEnDialogo(page);
  await esperarToast(page, 'Alquiler realizado');
  await expect(
    page.getByRole('heading', { name: 'Alquiler activo', exact: true }),
  ).toBeVisible();

  await navegar(page, 'Mi biblioteca');
  await expect(page).toHaveURL(/#\/biblioteca/);
  const tarjeta = page.locator('.juego-biblioteca', { hasText: titulo });
  await expect(tarjeta).toBeVisible();
  await expect(tarjeta).toContainText('Alquilado');
  await expect(tarjeta).toContainText('No instalado');

  await tarjeta.getByRole('button', { name: 'Instalar' }).click();
  await esperarToast(page, 'Juego instalado correctamente.');
  await expect(tarjeta).toContainText('Instalado');
  await expect(tarjeta.getByRole('button', { name: '▶ Jugar 1 h' })).toBeEnabled();
  await tarjeta.getByRole('button', { name: '▶ Jugar 1 h' }).click();
  await esperarToast(page, 'Sesión de juego completada');
  await expect(tarjeta).toContainText('Horas jugadas: 1 h');

  const textoAntes = await tarjeta.innerText();
  const vencimientoAntes = textoAntes.match(/Vence el\s+([^\n]+)/)?.[1];
  expect(vencimientoAntes).toBeTruthy();

  await tarjeta.getByRole('button', { name: 'Extender alquiler' }).click();
  const dialogo = page.getByRole('dialog');
  await expect(dialogo).toBeVisible();
  const campoFecha = dialogo.getByLabel('Nueva fecha de vencimiento');
  const fechaMinima = await campoFecha.getAttribute('min');
  expect(fechaMinima).toBeTruthy();
  await campoFecha.fill(fechaMinima!);
  await confirmarPagoEnDialogo(page);
  await esperarToast(page, 'Alquiler extendido');

  const textoDespues = await tarjeta.innerText();
  const vencimientoDespues = textoDespues.match(/Vence el\s+([^\n]+)/)?.[1];
  expect(vencimientoDespues).toBeTruthy();
  expect(vencimientoDespues).not.toBe(vencimientoAntes);
});

test('compra, instala, juega, valora negativamente y devuelve un juego con reembolso', async ({
  page,
}) => {
  await iniciarSesionUI(page, 'demo', 'demo');
  await irA(page, '/juego/j4');
  const titulo = await page.getByRole('heading', { level: 1 }).innerText();

  await page.getByRole('button', { name: /^Comprar por/ }).click();
  await confirmarPagoEnDialogo(page);
  await esperarToast(page, 'Compra realizada');

  await navegar(page, 'Mi biblioteca');
  await expect(page).toHaveURL(/#\/biblioteca/);
  const tarjeta = page.locator('.juego-biblioteca', { hasText: titulo });
  await expect(tarjeta).toBeVisible();

  await tarjeta.getByRole('button', { name: 'Instalar' }).click();
  await esperarToast(page, 'Juego instalado correctamente.');
  await tarjeta.getByRole('button', { name: '▶ Jugar 1 h' }).click();
  await esperarToast(page, 'Sesión de juego completada');

  await tarjeta.getByRole('button', { name: '★ Valorar' }).click();
  const dialogoValoracion = page.getByRole('dialog');
  await expect(dialogoValoracion).toBeVisible();
  await dialogoValoracion.locator('label.opcion-voto', { hasText: 'Negativa' }).click();
  await dialogoValoracion
    .getByPlaceholder('Cuenta tu experiencia con el juego…')
    .fill('No me ha gustado para la prueba E2E.');
  await dialogoValoracion.getByRole('button', { name: 'Guardar valoración' }).click();
  await esperarToast(page, 'Valoración guardada correctamente.');
  await expect(tarjeta).toContainText('Valorado negativo');

  await tarjeta.getByRole('button', { name: 'Devolver' }).click();
  const dialogoDevolucion = page.getByRole('dialog');
  await expect(dialogoDevolucion).toBeVisible();
  await dialogoDevolucion.getByRole('button', { name: /^Recibir .* por PayPal$/ }).click();
  await esperarToast(page, 'Devolución realizada');

  await expect(page.locator('.juego-biblioteca', { hasText: titulo })).toHaveCount(0);
  const historial = page.locator('.historial');
  await expect(historial).toBeVisible();
  await expect(historial).toContainText(titulo);
  await expect(historial).toContainText('Compra devuelta');
});
