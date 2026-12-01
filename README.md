# Automatización Satrack (Playwright + TypeScript)

Pruebas E2E del portal web de pruebas de Satrack (`testloginwebportal.satrack.com`).

## Preparación

```bash
npm install
npx playwright install chromium
cp .env.example .env      # y completar SATRACK_USUARIO / SATRACK_CLAVE
```

El `.env` tiene las credenciales y **no se sube a git**.

## Ejecución

| Comando | Qué hace |
|---|---|
| `npm test` | Ejecuta todas las pruebas sin abrir el navegador |
| `npm run test:visible` | Igual, pero con el navegador visible |
| `npm run test:grupos` | Solo las pruebas de Operación › Flota › Grupos |
| `npm run test:usuarios` | Solo las pruebas de Configuración › Usuarios |
| `npm run reporte` | Abre el reporte HTML de la última ejecución |

Si una prueba falla, quedan captura, video y traza en `test-results/`
(`npx playwright show-trace <ruta>/trace.zip`).

## Estructura

```
pages/            Page Objects (una clase por pantalla)
  LoginPage.ts      Inicio de sesión
  MenuPrincipal.ts  Navegación (Grupos, Usuarios) y cierre del aviso de datos de contacto
  GruposPage.ts     Lista, creación, validación y eliminación de grupos
  UsuariosPage.ts   Lista, creación, detalle y eliminación de usuarios hijo
  PortalUsuarioHijo.ts  Primer ingreso del usuario hijo y sus vehículos
  UbicacionPage.ts  Lista de vehículos y filtro por grupos
data/             Datos de prueba (placas, nombres únicos, contraseña desechable)
tests/            Especificaciones, agrupadas por módulo
  support/          Preparación y limpieza comunes (grupos y usuario hijo)
```

## Pruebas

### `tests/grupos/crear-grupos.spec.ts`
1. Inicia sesión.
2. Operación › Flota › Grupos.
3. Crea 2 grupos de 7 placas (G1: PRUEBAING7, RNDC001–RNDC006 · G2: RNDC007–RNDC013), con nombre único
   por ejecución (`AUTO-G1-AAAAMMDD-HHMMSS`).
4. Valida cada grupo: mensaje «Grupo creado correctamente.», aparece en la lista con «7 vehículos» y, al
   abrir la edición, están marcadas exactamente sus 7 placas.
5. Limpieza (siempre, aunque falle): elimina los grupos creados.

### `tests/usuarios/crear-usuario-hijo.spec.ts`
Precondición (la crea la misma prueba): 2 grupos de 7 placas.
1. Inicia sesión con el usuario principal.
2. Icono de usuario › Configuración › Usuarios: crea un usuario hijo con nombre único, contraseña generada
   en la ejecución (no se guarda) y todos los permisos; le asigna los 2 grupos. Sin correo, teléfono,
   horario ni caducidad.
3. Valida: mensaje «Usuario creado correctamente», fila en la lista con 14 vehículos y rol «Personalizado»,
   y en la edición los 2 grupos marcados.
4. Inicia sesión como el usuario hijo y valida que ve exactamente las 14 placas (no RNDC014 ni RNDC015).
   Adjunta una captura al reporte.
5. Limpieza (siempre, aunque falle): elimina el usuario y los 2 grupos.

> **Aviso:** en su primer ingreso el portal obliga al usuario hijo a aceptar Términos y Condiciones, el
> Acuerdo de Procesamiento y el tratamiento de datos. La prueba pulsa «Autorizar y continuar» por
> autorización del responsable de QA (1/12/2026). Usar solo con usuarios de prueba.

### `tests/usuarios/filtrar-grupos-usuario-hijo.spec.ts`
Precondición (la crea la misma prueba): 2 grupos de 7 placas y un usuario hijo con ambos.
1. Inicia sesión como el usuario hijo (acepta los acuerdos) y valida sus 14 placas.
2. Filtro de la izquierda (icono `filter_list`) › Grupos: marca ambos grupos, valida «(7)» en cada uno y
   «Mostrar 14 vehículo(s)», aplica y compara la lista con las placas usadas al crear los grupos.
3. Repite filtrando cada grupo por separado: la lista debe tener exactamente sus 7 placas.
4. Adjunta capturas y al final elimina el usuario y los grupos.

## Notas del portal
- Algunos textos del menú están duplicados y ocultos en el DOM: se ubican por rol (`menuitem`, `button`) o por id.
- El campo «Nombre del grupo» tiene una etiqueta accesible incorrecta («Amount (to the nearest dollar)»),
  por eso se ubica por el texto visible de su etiqueta.
- Entrar a una URL interna justo después del login deja la página en blanco: hay que navegar por el menú.
- El aviso inferior «registra tus datos de contacto» tapa botones: se cierra después del login.
- Las casillas propias del portal (`st-checkbox`) marcan su estado con el atributo `active`.
- El portal recuerda la aceptación de términos de un nombre de usuario aunque se borre: usar nombres nuevos.
- Las pruebas usan la misma cuenta y modifican sus datos, por eso corren con un solo worker.
