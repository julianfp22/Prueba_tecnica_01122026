import { test } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { UsuariosPage } from '../../pages/UsuariosPage';
import { PortalUsuarioHijo } from '../../pages/PortalUsuarioHijo';
import { DatosDePrueba, entrarComoPrincipal } from '../support/datosDePrueba';

/** Placas de la cuenta que no entran en ningún grupo: el usuario hijo no debe verlas. */
const PLACAS_SIN_ASIGNAR = ['RNDC014', 'RNDC015'];

test.describe('Caso 2 - Crear usuario hijo con 2 grupos', () => {
  let datos: DatosDePrueba;

  test.beforeEach(() => {
    datos = new DatosDePrueba();
  });

  // Lo creado en la ejecución se borra al final aunque la prueba falle.
  test.afterEach(async ({ browser }, testInfo) => {
    await datos.limpiar(browser, testInfo);
  });

  test('crear un usuario hijo con 2 grupos de vehículos y validar que quedó creado', async ({ page, browser }, testInfo) => {
    testInfo.setTimeout(300_000);
    const usuarios = new UsuariosPage(page);
    const { hijo, nombresGrupos, placas } = datos;

    await test.step('Iniciar sesión con el usuario principal', async () => {
      await entrarComoPrincipal(page);
    });

    await test.step('Precondición: crear 2 grupos de 7 placas', async () => {
      await datos.crearGrupos(page);
    });

    await test.step(`Crear el usuario hijo ${hijo.nombre} y asignarle los 2 grupos`, async () => {
      await datos.crearUsuarioHijo(page);
    });

    await test.step('Validar en la lista y en el detalle del usuario', async () => {
      await usuarios.validarEnLista(hijo.nombre, placas.length);
      await usuarios.validarGruposAsignados(hijo.nombre, nombresGrupos);
    });

    await test.step(`Validar que el usuario hijo inicia sesión y ve sus ${placas.length} placas`, async () => {
      const contexto = await browser.newContext(testInfo.project.use);
      const paginaHijo = await contexto.newPage();
      try {
        const login = new LoginPage(paginaHijo);
        await login.abrir();
        await login.iniciarSesion(hijo.nombre, hijo.clave);
        const portal = new PortalUsuarioHijo(paginaHijo);
        await portal.autorizarAcuerdos();
        await portal.validarVehiculos(placas, PLACAS_SIN_ASIGNAR);
        await testInfo.attach('portal-usuario-hijo', { body: await paginaHijo.screenshot(), contentType: 'image/png' });
      } finally {
        await contexto.close();
      }
    });
  });
});
