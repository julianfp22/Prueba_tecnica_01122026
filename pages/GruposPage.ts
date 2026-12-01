import { expect, type Locator, type Page } from '@playwright/test';

/** Operación → Flota → Grupos: lista, creación, edición y eliminación de grupos de vehículos. */
export class GruposPage {
  readonly buscador: Locator;
  readonly botonNuevoGrupo: Locator;
  readonly botonCrear: Locator;
  readonly botonCancelar: Locator;

  constructor(private readonly page: Page) {
    this.buscador = page.getByRole('textbox', { name: 'Buscar grupo' });
    // Si la cuenta no tiene grupos el botón dice «CREA TU PRIMER GRUPO»; si ya tiene, «NUEVO GRUPO».
    this.botonNuevoGrupo = page.getByRole('button', { name: /^(NUEVO GRUPO|CREA TU PRIMER GRUPO)$/ });
    this.botonCrear = page.getByRole('button', { name: 'CREAR', exact: true });
    this.botonCancelar = page.getByRole('button', { name: 'CANCELAR', exact: true });
  }

  // ---------- Formulario (crear / editar) ----------

  /** Campo «Nombre del grupo*». Su etiqueta accesible es incorrecta en el portal, así que se ubica por el texto visible. */
  private campoNombre(): Locator {
    return this.page
      .locator('div')
      .filter({ has: this.page.getByText('Nombre del grupo*', { exact: true }) })
      .filter({ has: this.page.getByRole('textbox') })
      .last()
      .getByRole('textbox');
  }

  private desplegableVehiculos(): Locator {
    return this.page.getByRole('button', { name: /^Asigna los vehículos\*/ });
  }

  private casillaPlaca(placa: string): Locator {
    return this.page.getByRole('checkbox', { name: placa, exact: true });
  }

  /** Abre el desplegable de vehículos si aún está cerrado. */
  private async desplegarVehiculos() {
    const desplegable = this.desplegableVehiculos();
    if ((await desplegable.getAttribute('aria-expanded')) !== 'true') {
      await desplegable.click();
    }
    await expect(this.page.getByRole('textbox', { name: 'Buscar vehículo' })).toBeVisible();
  }

  // ---------- Lista ----------

  /** Fila de la lista que corresponde al grupo: el contenedor más interno con el nombre y sus botones. */
  fila(nombre: string): Locator {
    return this.page
      .locator('div')
      .filter({ has: this.page.getByText(nombre, { exact: true }) })
      .filter({ has: this.page.getByRole('button') })
      .last();
  }

  /** Filtra la lista por nombre (la lista pagina de a 10 grupos). */
  async buscar(nombre: string) {
    await this.buscador.fill(nombre);
    await this.buscador.press('Enter');
  }

  async limpiarBusqueda() {
    if (await this.buscador.isVisible()) {
      await this.buscador.fill('');
      await this.buscador.press('Enter');
    }
  }

  // ---------- Acciones ----------

  async crearGrupo(nombre: string, placas: readonly string[]) {
    await this.botonNuevoGrupo.click();
    await expect(this.page.getByText('Crear nuevo grupo', { exact: true })).toBeVisible();

    await this.campoNombre().fill(nombre);
    await this.desplegarVehiculos();
    for (const placa of placas) {
      await this.casillaPlaca(placa).check();
    }
    await expect(this.page.getByRole('checkbox', { checked: true })).toHaveCount(placas.length);

    // El aviso de la creación anterior puede seguir en pantalla: se espera a que se vaya
    // para que la validación corresponda a ESTE grupo.
    const aviso = this.page.getByText('Grupo creado correctamente.');
    await expect(aviso).toHaveCount(0);
    await this.botonCrear.click();
    await expect(aviso.first()).toBeVisible();
    await expect(this.page).toHaveURL(/\/settingsgroup\/main/);
  }

  /** Valida en la lista que el grupo existe y muestra la cantidad de vehículos esperada. */
  async validarEnLista(nombre: string, cantidadVehiculos: number) {
    await this.buscar(nombre);
    const fila = this.fila(nombre);
    await expect(fila).toBeVisible();
    await expect(fila).toContainText(`${cantidadVehiculos} vehículos`);
  }

  /** Abre la edición del grupo y valida que estén marcadas exactamente las placas esperadas. Sale sin guardar. */
  async validarPlacasAsignadas(nombre: string, placas: readonly string[]) {
    await this.buscar(nombre);
    await this.fila(nombre).getByRole('button').first().click(); // lápiz: editar
    await expect(this.page.getByText('Editar grupo', { exact: true })).toBeVisible();
    await expect(this.campoNombre()).toHaveValue(nombre);
    await expect(this.desplegableVehiculos()).toContainText(`(${placas.length})`);

    await this.desplegarVehiculos();
    for (const placa of placas) {
      await expect(this.casillaPlaca(placa), `La placa ${placa} debería estar asignada a ${nombre}`).toBeChecked();
    }
    await expect(this.page.getByRole('checkbox', { checked: true })).toHaveCount(placas.length);

    await this.botonCancelar.click();
    await expect(this.page).toHaveURL(/\/settingsgroup\/main/);
  }

  /** Elimina el grupo si existe. Devuelve true si lo eliminó. */
  async eliminarSiExiste(nombre: string): Promise<boolean> {
    await this.buscar(nombre);
    const fila = this.fila(nombre);
    const existe = await fila
      .waitFor({ state: 'visible', timeout: 10_000 })
      .then(() => true)
      .catch(() => false);
    if (!existe) return false;

    await fila.getByRole('button').nth(1).click(); // papelera: eliminar
    const dialogo = this.page.getByRole('dialog');
    await expect(dialogo).toContainText('¿Está seguro que desea eliminar este grupo?');
    const aviso = this.page.getByText('Grupo eliminado correctamente.');
    await expect(aviso).toHaveCount(0);
    await dialogo.getByRole('button', { name: 'ELIMINAR' }).click();
    await expect(aviso.first()).toBeVisible();
    await expect(this.page.getByText(nombre, { exact: true })).toHaveCount(0);
    return true;
  }
}
