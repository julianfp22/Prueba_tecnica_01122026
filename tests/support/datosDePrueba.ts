import { expect, type Browser, type Page, type TestInfo } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { MenuPrincipal } from '../../pages/MenuPrincipal';
import { GruposPage } from '../../pages/GruposPage';
import { UsuariosPage, type NuevoUsuario } from '../../pages/UsuariosPage';
import { PLACAS_GRUPO_1, PLACAS_GRUPO_2, nombreGrupoUnico } from '../../data/grupos';
import { claveAleatoria, nombreUsuarioUnico } from '../../data/usuarios';

const USUARIO = process.env.SATRACK_USUARIO ?? '';
const CLAVE = process.env.SATRACK_CLAVE ?? '';

export async function entrarComoPrincipal(page: Page) {
  expect(USUARIO, 'Falta SATRACK_USUARIO en el archivo .env').not.toBe('');
  expect(CLAVE, 'Falta SATRACK_CLAVE en el archivo .env').not.toBe('');
  const login = new LoginPage(page);
  await login.abrir();
  await login.iniciarSesion(USUARIO, CLAVE);
  await new MenuPrincipal(page).cerrarAvisoDeDatos();
}

/** Los 2 grupos y el usuario hijo de una ejecución, con registro de lo creado para poder borrarlo. */
export class DatosDePrueba {
  readonly grupos = [
    { nombre: nombreGrupoUnico('G1'), placas: PLACAS_GRUPO_1 },
    { nombre: nombreGrupoUnico('G2'), placas: PLACAS_GRUPO_2 },
  ];
  // El nombre debe ser nuevo cada vez: el portal recuerda la aceptación de términos de un nombre ya usado.
  readonly hijo: NuevoUsuario = { nombre: nombreUsuarioUnico(), clave: claveAleatoria() };
  private readonly gruposCreados: string[] = [];
  private readonly usuariosCreados: string[] = [];

  get nombresGrupos(): string[] {
    return this.grupos.map((g) => g.nombre);
  }

  get placas(): string[] {
    return this.grupos.flatMap((g) => [...g.placas]);
  }

  /** Requiere la sesión principal abierta. */
  async crearGrupos(page: Page) {
    await new MenuPrincipal(page).irAGruposDeFlota();
    const grupos = new GruposPage(page);
    for (const g of this.grupos) {
      this.gruposCreados.push(g.nombre);
      await grupos.crearGrupo(g.nombre, g.placas);
      await grupos.validarEnLista(g.nombre, g.placas.length);
      await grupos.limpiarBusqueda();
    }
  }

  /** Requiere la sesión principal abierta y los grupos ya creados. */
  async crearUsuarioHijo(page: Page) {
    await new MenuPrincipal(page).irAUsuarios();
    this.usuariosCreados.push(this.hijo.nombre);
    await new UsuariosPage(page).crearUsuarioHijo(this.hijo, this.nombresGrupos);
  }

  /**
   * Borra el usuario y los grupos creados. Usa una sesión nueva para no depender de la pantalla
   * donde haya quedado la prueba.
   */
  async limpiar(browser: Browser, testInfo: TestInfo) {
    if (this.gruposCreados.length === 0 && this.usuariosCreados.length === 0) return;
    testInfo.setTimeout(testInfo.timeout + 120_000);
    const contexto = await browser.newContext(testInfo.project.use);
    const page = await contexto.newPage();
    try {
      await entrarComoPrincipal(page);
      const menu = new MenuPrincipal(page);
      if (this.usuariosCreados.length > 0) {
        await menu.irAUsuarios();
        for (const nombre of this.usuariosCreados.splice(0)) {
          const eliminado = await new UsuariosPage(page).eliminarSiExiste(nombre);
          console.log(`Limpieza: usuario ${nombre} ${eliminado ? 'eliminado' : 'no encontrado'}`);
        }
      }
      await menu.irAGruposDeFlota();
      for (const nombre of this.gruposCreados.splice(0)) {
        const eliminado = await new GruposPage(page).eliminarSiExiste(nombre);
        console.log(`Limpieza: grupo ${nombre} ${eliminado ? 'eliminado' : 'no encontrado'}`);
      }
    } finally {
      await contexto.close();
    }
  }
}
