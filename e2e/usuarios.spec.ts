import { expect, test } from '@playwright/test';
import { esperarToast, iniciarSesionUI, irA } from './ayudas';

test('registro, modificación de perfil y cierre de sesión', async ({ page }) => {
  await page.goto('/#/registro');
  await page.getByLabel('Nombre de usuario').fill('e2euser');
  await page.getByLabel('Contraseña', { exact: true }).fill('clave123');
  await page.getByRole('button', { name: 'Registrarme y entrar' }).click();
  await expect(
    page.locator('.cabecera-usuario').getByText('e2euser'),
  ).toBeVisible();
  await expect(
    page.locator('.nav-principal').getByRole('link', { name: 'Mi biblioteca', exact: false }),
  ).toBeVisible();

  await page.locator('.usuario-chip').click();
  await expect(page).toHaveURL(/#\/perfil/);
  await expect(page.getByRole('heading', { name: 'Mi perfil' })).toBeVisible();

  await page.getByLabel('Nombre de usuario').fill('e2euser2');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await esperarToast(page, 'Perfil actualizado correctamente.');
  await expect(page.locator('.cabecera-usuario').getByText('e2euser2')).toBeVisible();

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(
    page.locator('.cabecera-usuario').getByRole('link', { name: 'Iniciar sesión' }),
  ).toBeVisible();

  await iniciarSesionUI(page, 'e2euser2', 'clave123');
  await expect(page.locator('.cabecera-usuario').getByText('e2euser2')).toBeVisible();
});

test('el login rechaza credenciales incorrectas', async ({ page }) => {
  await page.goto('/#/login');
  await page.getByLabel('Nombre de usuario').fill('demo');
  await page.getByLabel('Contraseña', { exact: true }).fill('incorrecta');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('alert')).toContainText('Usuario o contraseña incorrectos.');
  await expect(page).toHaveURL(/#\/login/);
});

test('eliminar la cuenta cierra la sesión y bloquea el acceso posterior', async ({ page }) => {
  await page.goto('/#/registro');
  await page.getByLabel('Nombre de usuario').fill('temporal');
  await page.getByLabel('Contraseña', { exact: true }).fill('clave123');
  await page.getByRole('button', { name: 'Registrarme y entrar' }).click();
  await expect(page.locator('.cabecera-usuario').getByText('temporal')).toBeVisible();

  await irA(page, '/perfil');
  await page.getByRole('button', { name: 'Eliminar mi cuenta' }).click();
  const dialogo = page.getByRole('dialog');
  await expect(dialogo).toBeVisible();
  await dialogo.getByRole('button', { name: 'Eliminar cuenta definitivamente' }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(
    page.locator('.cabecera-usuario').getByRole('link', { name: 'Iniciar sesión' }),
  ).toBeVisible();

  await page.goto('/#/login');
  await page.getByLabel('Nombre de usuario').fill('temporal');
  await page.getByLabel('Contraseña', { exact: true }).fill('clave123');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('alert')).toContainText('Usuario o contraseña incorrectos.');
});
