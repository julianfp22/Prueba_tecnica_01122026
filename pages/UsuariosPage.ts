import { expect, type Locator, type Page } from '@playwright/test';
import { rellenarSecreto } from './rellenarSecreto';

export interface NuevoUsuario {
  nombre: string;
  clave: string;
}

/** Icono de usuario → Configuración → Usuarios: lista, creación, edición y eliminación de usuarios hijo. */
export class UsuariosPage {
  constructor(private readonly page: Page) {}

  private boton(texto: string): Locator {
    return this.page.getByText(texto, { exact: true }).filter({ visible: true }).first();
  }

  fila(nombre: string): Locator {
    return this.page.getByRole('row').filter({ has: this.page.getByRole('cell', { name: nombre, exact: true }) });
  }

  private async elegirEnMenuDeFila(nombre: string, opcion: 'Editar' | 'Eliminar') {
    await this.fila(nombre).getByRole('button', { name: 'more_vert' }).click();
    await this.page.getByRole('menuitem', { name: opcion }).click();
  }

  /** Casilla de un grupo en el paso 2. El portal usa un componente propio: marcada = tiene el atributo «active». */
  private casillaGrupo(grupo: string): Locator {
    return this.page.locator('st-checkbox').filter({ hasText: grupo });
  }

  private async verGrupos() {
    await expect(this.page).toHaveURL(/\/settingsuser\/create\/step2/);
    await this.page.locator('.st-rbt-groups').click();
  }

  private async validarTotalGrupos(total: number) {
    await expect(this.page.getByText('Grupo(s) seleccionado(s)').locator('..')).toContainText(String(total));
  }

  /** Crea un usuario hijo con todos los permisos y le asigna los grupos indicados. Sin horario ni caducidad. */
  async crearUsuarioHijo({ nombre, clave }: NuevoUsuario, grupos: readonly string[]) {
    // Paso 1: información y permisos
    await this.boton('Nuevo usuario').click();
    await this.page.locator('#fld_input_txt_usermanager_username').fill(nombre);
    await rellenarSecreto(this.page.locator('#fld_input_txt_usermanager_create_password'), clave);
    await this.boton('Personalizado').click();
    await this.page.locator('#chk_usermanager_customroleslist_root > .checkbox').click(); // Seleccionar todos
    await this.page.locator('st-button').filter({ hasText: 'GUARDAR' }).click();
    await expect(this.page.getByRole('dialog')).toHaveCount(0);
    await this.boton('SIGUIENTE').click();

    // Paso 2: grupos
    await this.verGrupos();
    for (const grupo of grupos) {
      const casilla = this.casillaGrupo(grupo);
      await expect(casilla).not.toHaveAttribute('active');
      await casilla.getByText(grupo, { exact: true }).click();
      await expect(casilla).toHaveAttribute('active');
    }
    await this.validarTotalGrupos(grupos.length);
    await this.boton('SIGUIENTE').click();

    // Paso 3: horarios y fechas (opcional, se deja vacío)
    await expect(this.page).toHaveURL(/\/settingsuser\/create\/step3/);
    await this.boton('GUARDAR').click();
    await expect(this.page.getByText('Usuario creado correctamente').first()).toBeVisible();
    await expect(this.page).toHaveURL(/\/settingsuser\/list/);
  }

  async validarEnLista(nombre: string, cantidadVehiculos: number) {
    const fila = this.fila(nombre);
    await expect(fila).toBeVisible();
    await expect(fila.getByRole('cell', { name: String(cantidadVehiculos), exact: true })).toBeVisible();
    await expect(fila.getByRole('cell', { name: 'Personalizado', exact: true })).toBeVisible();
  }

  /** Abre la edición y valida que los grupos esperados estén marcados. Sale sin guardar. */
  async validarGruposAsignados(nombre: string, grupos: readonly string[]) {
    await this.elegirEnMenuDeFila(nombre, 'Editar');
    await expect(this.page.getByText('Editar Usuario Existente').first()).toBeVisible();
    await expect(this.page.locator('#fld_input_txt_usermanager_username')).toHaveValue(nombre);
    await this.boton('SIGUIENTE').click();
    await this.verGrupos();
    for (const grupo of grupos) {
      await expect(this.casillaGrupo(grupo), `El grupo ${grupo} debería estar asignado`).toHaveAttribute('active');
    }
    await this.validarTotalGrupos(grupos.length);
    await this.page.getByRole('button', { name: 'arrow_back' }).click();
    await expect(this.page).toHaveURL(/\/settingsuser\/list/);
  }

  /** Elimina el usuario si existe. Devuelve true si lo eliminó. */
  async eliminarSiExiste(nombre: string): Promise<boolean> {
    const existe = await this.fila(nombre)
      .waitFor({ state: 'visible', timeout: 10_000 })
      .then(() => true)
      .catch(() => false);
    if (!existe) return false;

    await this.elegirEnMenuDeFila(nombre, 'Eliminar');
    const dialogo = this.page.getByRole('dialog');
    await expect(dialogo).toContainText('¿Seguro quieres eliminar el usuario?');
    await dialogo.getByText('Eliminar', { exact: true }).click();
    await expect(this.page.getByText('Usuario eliminado correctamente').first()).toBeVisible();
    await expect(this.fila(nombre)).toHaveCount(0);
    return true;
  }
}
