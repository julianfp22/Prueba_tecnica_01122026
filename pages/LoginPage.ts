import { expect, type Locator, type Page } from '@playwright/test';
import { rellenarSecreto } from './rellenarSecreto';

/** Pantalla de inicio de sesión (testloginwebportal.satrack.com/login). */
export class LoginPage {
  readonly usuario: Locator;
  readonly clave: Locator;
  readonly ingresar: Locator;

  constructor(private readonly page: Page) {
    this.usuario = page.getByRole('textbox', { name: 'Usuario' });
    this.clave = page.getByRole('textbox', { name: 'Contraseña' });
    this.ingresar = page.getByRole('button', { name: 'Ingresar' });
  }

  async abrir() {
    await this.page.goto('/login');
    // El ambiente de pruebas a veces tarda en pintar la pantalla (se queda en blanco).
    await expect(this.usuario).toBeVisible({ timeout: 60_000 });
  }

  /** Inicia sesión y espera a que cargue el portal principal. */
  async iniciarSesion(usuario: string, clave: string) {
    await rellenarSecreto(this.usuario, usuario);
    await rellenarSecreto(this.clave, clave);
    await expect(this.ingresar).toBeEnabled();
    await this.ingresar.click();
    await expect(this.page).toHaveURL(/testwebportal\.satrack\.com\/main/, { timeout: 60_000 });
    await expect(this.page.getByRole('menuitem', { name: 'Operación' })).toBeVisible({ timeout: 60_000 });
  }
}
