import { expect, type Locator, type Page } from '@playwright/test';

/** Vista «Ubicación»: lista de vehículos del lado izquierdo y su filtro por grupos. */
export class UbicacionPage {
  private readonly pestanaGrupos: Locator;

  constructor(private readonly page: Page) {
    this.pestanaGrupos = page.getByRole('tab').filter({ has: page.locator('#filter-tab-group') });
  }

  private casilla(grupo: string): Locator {
    return this.page.locator(`st-checkbox[name="${grupo}"]`);
  }

  /** Placas que muestra la lista izquierda (sin contar los marcadores del mapa), en orden alfabético. */
  private async placasEnLista(): Promise<string[]> {
    const ids = await this.page
      .locator('#cdk_scroll_location_vehicles_list [id^="div_row_vehicle_"]')
      .evaluateAll((filas) => filas.map((f) => f.id.replace('div_row_vehicle_', '')));
    return ids.sort();
  }

  /** Espera a que la lista muestre exactamente las placas esperadas: ni faltan ni sobran. */
  async validarLista(esperadas: readonly string[]) {
    await expect
      .poll(() => this.placasEnLista(), { message: 'Placas de la lista de vehículos', timeout: 60_000 })
      .toEqual([...esperadas].sort());
  }

  /** Abre el filtro (icono «filter_list») en la pestaña «Grupos». */
  async abrirFiltroDeGrupos() {
    // Con el panel cerrado la pestaña cuenta como «visible» pero está inerte: se mira ese estado.
    const panelCerrado = () => this.pestanaGrupos.evaluate((e) => e.closest('[inert]') !== null);
    if (await panelCerrado()) {
      // El icono está dentro de una cabecera marcada como deshabilitada, pero el portal sí atiende su clic.
      await this.page.locator('#buttonFilter').click({ force: true });
      await expect.poll(panelCerrado, { message: 'El panel de filtros debería abrirse' }).toBe(false);
    }
    await this.pestanaGrupos.click();
  }

  /**
   * Deja marcados solo los grupos indicados, valida el conteo de cada grupo y del botón «Mostrar», y aplica.
   */
  async filtrarPorGrupos(
    seleccion: ReadonlyArray<{ nombre: string; placas: readonly string[] }>,
    todosLosGrupos: ReadonlyArray<{ nombre: string; placas: readonly string[] }>,
  ) {
    await this.abrirFiltroDeGrupos();
    const marcados = new Set(seleccion.map((g) => g.nombre));
    for (const { nombre, placas } of todosLosGrupos) {
      const casilla = this.casilla(nombre);
      await expect(casilla).toContainText(`(${placas.length})`);
      // Las casillas propias del portal marcan su estado con el atributo «active».
      const estaMarcada = (await casilla.getAttribute('active')) !== null;
      if (estaMarcada !== marcados.has(nombre)) await casilla.click();
      if (marcados.has(nombre)) await expect(casilla).toHaveAttribute('active');
      else await expect(casilla).not.toHaveAttribute('active');
    }
    const total = seleccion.reduce((suma, g) => suma + g.placas.length, 0);
    await this.page.getByText(`Mostrar ${total} vehículo(s)`).click();
    await expect(this.page.getByText('Limpiar filtros')).toBeVisible();
  }

  async limpiarFiltros() {
    // Igual que el icono del filtro: está en la cabecera marcada como deshabilitada.
    await this.page.getByText('Limpiar filtros').click({ force: true });
    await expect(this.page.getByText('Limpiar filtros')).toBeHidden();
  }
}
