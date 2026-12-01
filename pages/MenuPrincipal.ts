import { expect, type Page } from '@playwright/test';

/**
 * Barra de navegación superior del portal (Ubicación · Operación · Informes y Estadísticas).
 * Ojo: el portal tiene copias ocultas de algunos textos del menú (p. ej. un <span> «Operación»
 * oculto), por eso se ubican por rol y no por texto.
 */
export class MenuPrincipal {
  constructor(private readonly page: Page) {}

  /** Operación → Flota → Grupos. Termina en «Administración de grupos». */
  async irAGruposDeFlota() {
    await this.page.getByRole('menuitem', { name: 'Operación' }).click();
    // Hay dos «Flota» (uno es copia); el título de la tarjeta tiene id propio.
    await expect(this.page.locator('#btn_fleet_title')).toBeVisible();
    await this.page.getByRole('button', { name: 'Grupos Administra tus grupos' }).click();
    await expect(this.page).toHaveURL(/\/settingsgroup/);
    await expect(this.page.getByText('Administración de grupos', { exact: true })).toBeVisible();
  }

  /** Cierra el aviso inferior «registra tus datos de contacto», que tapa botones. Si no sale, sigue. */
  async cerrarAvisoDeDatos() {
    const aviso = this.page.getByRole('button', { name: 'Registrar datos' });
    const salio = await aviso
      .waitFor({ state: 'visible', timeout: 10_000 })
      .then(() => true)
      .catch(() => false);
    if (!salio) return;
    await this.page.locator('.cdk-overlay-container').getByText('close', { exact: true }).click();
    await expect(aviso).toBeHidden();
  }

  /** Icono de usuario (arriba a la derecha) → Configuración → Usuarios. */
  async irAUsuarios() {
    // El icono no tiene nombre accesible: se ubica por el trazo de su SVG.
    await this.page
      .locator("xpath=//*[local-name()='svg'][*[local-name()='path' and starts-with(@d,'M12 2C6.48 2 2 6.48')]]")
      .filter({ visible: true })
      .first()
      .click();
    await this.page.locator('#btn_users').click();
    await expect(this.page).toHaveURL(/\/settingsuser/);
    await expect(this.page.getByText('Administración de Usuarios', { exact: true })).toBeVisible();
  }
}
