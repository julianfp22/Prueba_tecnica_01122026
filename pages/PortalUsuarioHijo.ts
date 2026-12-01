import { expect, type Page } from '@playwright/test';

/** Lo que ve un usuario hijo al entrar por primera vez. */
export class PortalUsuarioHijo {
  constructor(private readonly page: Page) {}

  /**
   * Acepta el diálogo obligatorio de Términos, Acuerdo de Procesamiento y tratamiento de datos.
   * Autorizado por el responsable de QA para los usuarios de prueba que crea la automatización.
   */
  async autorizarAcuerdos() {
    const boton = this.page.getByRole('button', { name: 'Autorizar y continuar' });
    await boton.click({ timeout: 60_000 });
    await expect(boton).toBeHidden();
  }

  /** Valida que en «Ubicación» estén exactamente las placas esperadas. */
  async validarVehiculos(esperadas: readonly string[], ausentes: readonly string[]) {
    await expect(this.page.getByRole('button', { name: `${esperadas.length} Vehículos` })).toBeVisible({ timeout: 60_000 });
    for (const placa of esperadas) {
      await expect(this.page.getByText(placa, { exact: true }).first(), `Debería ver ${placa}`).toBeVisible();
    }
    for (const placa of ausentes) {
      await expect(this.page.getByText(placa, { exact: true }), `No debería ver ${placa}`).toHaveCount(0);
    }
  }
}
