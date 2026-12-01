import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { MenuPrincipal } from '../../pages/MenuPrincipal';
import { GruposPage } from '../../pages/GruposPage';
import { PLACAS_GRUPO_1, PLACAS_GRUPO_2, nombreGrupoUnico } from '../../data/grupos';

const USUARIO = process.env.SATRACK_USUARIO ?? '';
const CLAVE = process.env.SATRACK_CLAVE ?? '';

test.describe('Caso 1 - Crear 2 grupos de 7 placas', () => {
  test.beforeAll(() => {
    expect(USUARIO, 'Falta SATRACK_USUARIO en el archivo .env').not.toBe('');
    expect(CLAVE, 'Falta SATRACK_CLAVE en el archivo .env').not.toBe('');
  });

  // Nombres creados en esta ejecución: se borran al final aunque la prueba falle.
  const creados: string[] = [];

  test.afterEach(async ({ page }) => {
    if (creados.length === 0) return;
    const grupos = new GruposPage(page);
    await test.step('Limpieza: eliminar los grupos creados', async () => {
      if (!/\/settingsgroup\/main/.test(page.url())) {
        await new MenuPrincipal(page).irAGruposDeFlota();
      }
      for (const nombre of creados.splice(0)) {
        const eliminado = await grupos.eliminarSiExiste(nombre);
        console.log(eliminado ? `Limpieza: grupo ${nombre} eliminado` : `Limpieza: grupo ${nombre} no encontrado`);
      }
      await grupos.limpiarBusqueda();
    });
  });

  test('crear 2 grupos de 7 placas cada uno y validar que quedaron creados', async ({ page }) => {
    const grupos = new GruposPage(page);
    const definicion = [
      { nombre: nombreGrupoUnico('G1'), placas: PLACAS_GRUPO_1 },
      { nombre: nombreGrupoUnico('G2'), placas: PLACAS_GRUPO_2 },
    ];

    await test.step('Iniciar sesión', async () => {
      const login = new LoginPage(page);
      await login.abrir();
      await login.iniciarSesion(USUARIO, CLAVE);
    });

    await test.step('Ir a Operación › Flota › Grupos', async () => {
      await new MenuPrincipal(page).irAGruposDeFlota();
    });

    for (const { nombre, placas } of definicion) {
      await test.step(`Crear el grupo ${nombre} con ${placas.length} placas`, async () => {
        creados.push(nombre);
        await grupos.crearGrupo(nombre, placas);
      });
    }

    for (const { nombre, placas } of definicion) {
      await test.step(`Validar el grupo ${nombre}: aparece en la lista con sus ${placas.length} placas`, async () => {
        await grupos.validarEnLista(nombre, placas.length);
        await grupos.validarPlacasAsignadas(nombre, placas);
      });
    }
  });
});
