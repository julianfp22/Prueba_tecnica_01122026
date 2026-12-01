# Automatización Satrack (Playwright + TypeScript)

Pruebas E2E del portal web **de pruebas** de Satrack (`testloginwebportal.satrack.com`).

| Caso | Qué valida | Archivo |
|---|---|---|
| 1 | Crear 2 grupos de 7 placas y validar que quedaron creados | `tests/grupos/crear-grupos.spec.ts` |
| 2 | Crear un usuario hijo, asignarle los 2 grupos y validar que quedó creado | `tests/usuarios/crear-usuario-hijo.spec.ts` |
| 3 | Iniciar sesión como usuario hijo, filtrar por grupos y validar las placas | `tests/usuarios/filtrar-grupos-usuario-hijo.spec.ts` |

Cada caso crea sus propios datos y los borra al terminar, así que se pueden ejecutar por separado.

## Requisitos
- Node.js 22 o superior.
- Un usuario principal del portal de pruebas con las placas PRUEBAING7 y RNDC001 a RNDC015.

## Preparación

```bash
npm install
npx playwright install chromium
cp .env.example .env      # y completar SATRACK_USUARIO / SATRACK_CLAVE
```

El `.env` tiene las credenciales y **no se sube a git**.

## Ejecución local

| Comando | Qué hace |
|---|---|
| `npm test` | Ejecuta los 3 casos sin abrir el navegador |
| `npm run test:visible` | Los 3 casos con el navegador visible |
| `npm run test:grupos` | Caso 1 |
| `npm run test:usuarios` | Casos 2 y 3 |
| `npm run reporte` | Abre el reporte HTML de la última ejecución |

Si una prueba falla, quedan captura, video y traza en `test-results/`
(`npx playwright show-trace <ruta>/trace.zip`).

## Pipeline en GitHub Actions (ejecución manual)

Archivo: `.github/workflows/pruebas-e2e.yml`. No se dispara solo.

**Configuración (una sola vez):** en el repositorio, *Settings › Secrets and variables › Actions ›
New repository secret*, crear `SATRACK_USUARIO` y `SATRACK_CLAVE`.

**Ejecutar:** pestaña *Actions* › **Pruebas E2E Satrack** › botón **Run workflow**, y elegir `todos`
(por defecto) o un solo caso.

**Resultados:** la página de la ejecución muestra una tabla con cada caso y, abajo, en *Artifacts*, el
archivo **reporte-pruebas** (14 días). Para verlo: descargarlo, descomprimirlo y abrir `index.html`.

**Datos sensibles:** el usuario y la contraseña viven en GitHub Secrets. La prueba los escribe con
`rellenarSecreto()` para que no queden en el reporte, y antes de publicarlo
`scripts/revisar-reporte.js` lo revisa: si encuentra el usuario, la contraseña o un token, no lo sube.
No se incluyen trazas. Las trazas y reportes **locales** sí pueden contener tokens.

- No se ejecutan dos corridas a la vez, porque comparten la misma cuenta.
- El runner de GitHub debe poder acceder al ambiente de pruebas. Si el ambiente restringe el acceso
  por red, se necesita un runner propio (*self-hosted*) y cambiar `runs-on`.

## Estructura

```
.github/workflows/  Pipeline manual
reporters/          Tabla de resultados para GitHub Actions
scripts/            Revisión de secretos en el reporte
pages/              Page Objects (una clase por pantalla)
  LoginPage.ts          Inicio de sesión
  MenuPrincipal.ts      Navegación (Grupos, Usuarios) y cierre del aviso de datos de contacto
  GruposPage.ts         Lista, creación, validación y eliminación de grupos
  UsuariosPage.ts       Lista, creación, detalle y eliminación de usuarios hijo
  PortalUsuarioHijo.ts  Primer ingreso del usuario hijo y sus vehículos
  UbicacionPage.ts      Lista de vehículos y filtro por grupos
data/               Datos de prueba (placas, nombres únicos, contraseña desechable)
tests/              Especificaciones
  grupos/               Caso 1
  usuarios/             Casos 2 y 3
  support/              Preparación y limpieza comunes (grupos y usuario hijo)
```

## Detalle de los casos

### Caso 1 · Crear grupos
1. Inicia sesión.
2. Operación › Flota › Grupos.
3. Crea 2 grupos de 7 placas (G1: PRUEBAING7, RNDC001–RNDC006 · G2: RNDC007–RNDC013), con nombre único
   por ejecución (`AUTO-G1-AAAAMMDD-HHMMSS`).
4. Valida cada grupo: mensaje «Grupo creado correctamente.», aparece en la lista con «7 vehículos» y, al
   abrir la edición, están marcadas exactamente sus 7 placas.
5. Limpieza (siempre, aunque falle): elimina los grupos creados.

### Caso 2 · Crear usuario hijo
Precondición (la crea la misma prueba): 2 grupos de 7 placas.
1. Inicia sesión con el usuario principal.
2. Icono de usuario › Configuración › Usuarios: crea un usuario hijo con nombre único, contraseña generada
   en la ejecución (no se guarda en el código) y todos los permisos; le asigna los 2 grupos. Sin correo,
   teléfono, horario ni caducidad.
3. Valida: mensaje «Usuario creado correctamente», fila en la lista con 14 vehículos y rol «Personalizado»,
   y en la edición los 2 grupos marcados.
4. Inicia sesión como el usuario hijo y valida que ve las 14 placas (no RNDC014 ni RNDC015).
5. Limpieza (siempre, aunque falle): elimina el usuario y los 2 grupos.

### Caso 3 · Filtro por grupos del usuario hijo
Precondición (la crea la misma prueba): 2 grupos de 7 placas y un usuario hijo con ambos.
1. Inicia sesión como el usuario hijo y valida sus 14 placas.
2. Filtro de la izquierda (icono `filter_list`) › Grupos: marca ambos grupos, valida «(7)» en cada uno y
   «Mostrar 14 vehículo(s)», aplica y compara la lista con las placas usadas al crear los grupos.
3. Repite filtrando cada grupo por separado: la lista debe tener exactamente sus 7 placas.
4. Elimina el usuario y los grupos.

> **Aviso:** en su primer ingreso el portal obliga al usuario hijo a aceptar Términos y Condiciones, el
> Acuerdo de Procesamiento y el tratamiento de datos. Los casos 2 y 3 pulsan «Autorizar y continuar» por
> autorización del responsable de QA. Usar solo con usuarios de prueba.

## Observaciones del portal
- Algunos textos del menú están duplicados y ocultos en el DOM: se ubican por rol (`menuitem`, `button`) o por id.
- El campo «Nombre del grupo» tiene una etiqueta accesible incorrecta («Amount (to the nearest dollar)»),
  por eso se ubica por el texto visible de su etiqueta.
- El icono del filtro y «Limpiar filtros» están en una cabecera marcada como deshabilitada, aunque
  responden al clic: la prueba fuerza esos dos clics.
- Después del login el portal pasa los tokens de sesión en la URL (`?data=...`).
- Entrar a una URL interna justo después del login deja la página en blanco: hay que navegar por el menú.
- La pantalla de login a veces tarda en cargar.
- El aviso inferior «registra tus datos de contacto» tapa botones: se cierra después del login.
- Las casillas propias del portal (`st-checkbox`) marcan su estado con el atributo `active`.
- El portal recuerda la aceptación de términos de un nombre de usuario aunque se borre: usar nombres nuevos.
