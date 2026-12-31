import { expect, type Page } from '@playwright/test';

/** Inicia sesión desde la pantalla de login y espera a que aparezca la navegación privada. */
export async function iniciarSesionUI(
  page: Page,
  usuario: string,
  password: string,
): Promise<void> {
  await page.goto('/#/login');
  await page.getByLabel('Nombre de usuario').fill(usuario);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(
    page
      .locator('.nav-principal')
      .getByRole('link', { name: 'Mi biblioteca', exact: true }),
  ).toBeVisible();
}

/** Cierra la sesión desde la cabecera y espera al estado anónimo. */
export async function cerrarSesionUI(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(
    page
      .locator('.cabecera-usuario')
      .getByRole('link', { name: 'Iniciar sesión', exact: true }),
  ).toBeVisible();
}

export async function irA(page: Page, ruta: string): Promise<void> {
  await page.goto(`/#${ruta}`);
}

export async function navegar(page: Page, texto: string): Promise<void> {
  await page
    .locator('.nav-principal')
    .getByRole('link', { name: texto, exact: true })
    .click();
}

/** Espera a que aparezca un toast con el texto indicado y lo cierra. */
export async function esperarToast(page: Page, texto: string): Promise<void> {
  const toast = page.locator('.toast', { hasText: texto }).last();
  await expect(toast).toBeVisible();
  await toast.getByRole('button', { name: 'Cerrar notificación' }).click();
  await expect(toast).toHaveCount(0);
}

/** Pulsa el botón de pago con PayPal dentro del diálogo de confirmación abierto. */
export async function confirmarPagoEnDialogo(page: Page): Promise<void> {
  const dialogo = page.getByRole('dialog');
  await expect(dialogo).toBeVisible();
  await dialogo.getByRole('button', { name: /^Pagar .* con PayPal$/ }).click();
}
