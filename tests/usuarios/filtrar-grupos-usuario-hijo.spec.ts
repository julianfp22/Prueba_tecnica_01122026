import { test } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { PortalUsuarioHijo } from '../../pages/PortalUsuarioHijo';
import { UbicacionPage } from '../../pages/UbicacionPage';
import { DatosDePrueba, entrarComoPrincipal } from '../support/datosDePrueba';

test.describe('Ubicación › Filtro por grupos (usuario hijo)', () => {
  let datos: DatosDePrueba;

  test.beforeEach(() => {
    datos = new DatosDePrueba();
  });

  test.afterEach(async ({ browser }, testInfo) => {
    await datos.limpiar(browser, testInfo);
  });

  test('el usuario hijo filtra por sus 2 grupos y ve los mismos vehículos con que se crearon', async ({ page, browser }, testInfo) => {
    testInfo.setTimeout(360_000);

    await test.step('Precondición: crear 2 grupos de 7 placas y un usuario hijo con ambos', async () => {
      await entrarComoPrincipal(page);
      await datos.crearGrupos(page);
      await datos.crearUsuarioHijo(page);
    });

    const contexto = await browser.newContext(testInfo.project.use);
    const paginaHijo = await contexto.newPage();
    const ubicacion = new UbicacionPage(paginaHijo);
    const capturar = async (nombre: string) =>
      testInfo.attach(nombre, { body: await paginaHijo.screenshot(), contentType: 'image/png' });

    try {
      await test.step(`Iniciar sesión como el usuario hijo ${datos.hijo.nombre}`, async () => {
        const login = new LoginPage(paginaHijo);
        await login.abrir();
        await login.iniciarSesion(datos.hijo.nombre, datos.hijo.clave);
        await new PortalUsuarioHijo(paginaHijo).autorizarAcuerdos();
        await ubicacion.validarLista(datos.placas);
      });

      await test.step('Filtrar por ambos grupos y validar las 14 placas', async () => {
        await ubicacion.filtrarPorGrupos(datos.grupos, datos.grupos);
        await ubicacion.validarLista(datos.placas);
        await capturar('filtro-ambos-grupos');
      });

      // Con los 2 grupos la lista es igual a la que había sin filtrar. Filtrar cada grupo por separado
      // demuestra que el filtro actúa y que cada grupo conserva exactamente sus placas.
      for (const grupo of datos.grupos) {
        await test.step(`Filtrar solo ${grupo.nombre} y validar sus ${grupo.placas.length} placas`, async () => {
          await ubicacion.limpiarFiltros();
          await ubicacion.validarLista(datos.placas);
          await ubicacion.filtrarPorGrupos([grupo], datos.grupos);
          await ubicacion.validarLista(grupo.placas);
          await capturar(`filtro-${grupo.nombre}`);
        });
      }
    } finally {
      await contexto.close();
    }
  });
});
