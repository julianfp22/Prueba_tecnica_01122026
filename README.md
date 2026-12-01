# Prueba técnica · Analista de Calidad de Software

Repositorio con las pruebas realizadas sobre el portal **de pruebas** de Satrack.

## Índice

| # | Prueba | Ubicación | Cómo se revisa |
|---|---|---|---|
| 1 | [Automatización web (Playwright + TypeScript)](#1-automatización-web-playwright--typescript) | `tests/`, `pages/`, `data/` | Local o con el botón de GitHub Actions |
| 2 | [API y rendimiento (k6)](#2-api-y-rendimiento-k6) | [`k6-crear-grupo/`](k6-crear-grupo/) | Local con k6; evidencias incluidas |
| 3 | [Consultas SQL](#3-consultas-sql) | [`Pruebas generales/ConsultasSQL.txt`](Pruebas%20generales/ConsultasSQL.txt) | Lectura |
| 4 | [Enunciado de la prueba](#4-enunciado-de-la-prueba) | [`Pruebas generales/`](Pruebas%20generales/) | Lectura (PDF) |

### Correspondencia con los puntos del enunciado

| Punto | Tema | Dónde está |
|---|---|---|
| 4 | Módulo de grupos | Automatización web, caso 1 |
| 5 | Módulo de usuarios | Automatización web, caso 2 |
| 6 | Ingreso del usuario hijo y filtros | Automatización web, caso 3 |
| 7 | API y rendimiento con k6 | `k6-crear-grupo/` |
| 8 | Análisis del informe de recorrido | Respuestas resaltadas en el PDF |
| 10 | SQL | `Pruebas generales/ConsultasSQL.txt` |

## Distribución del repositorio

```
.github/workflows/    Pipeline manual de la automatización web
tests/                1 · Casos de prueba web
pages/                1 · Page Objects (una clase por pantalla)
data/                 1 · Datos de prueba
reporters/            1 · Tabla de resultados para GitHub Actions
scripts/              1 · Revisión de datos sensibles en el reporte
k6-crear-grupo/       2 · Prueba de API y rendimiento
  script.js               Script de k6
  evidencias/             Capturas y salida de consola de una ejecución
Pruebas generales/    3 y 4 · Consultas SQL y enunciado (PDF)
```

Los archivos de la raíz (`package.json`, `playwright.config.ts`, `tsconfig.json`, `.env.example`)
pertenecen a la automatización web.

---

## 1. Automatización web (Playwright + TypeScript)

Pruebas E2E del portal web de pruebas (`testloginwebportal.satrack.com`).

| Caso | Qué valida | Archivo |
|---|---|---|
| 1 | Crear 2 grupos de 7 placas y validar que quedaron creados | `tests/grupos/crear-grupos.spec.ts` |
| 2 | Crear un usuario hijo, asignarle los 2 grupos y validar que quedó creado | `tests/usuarios/crear-usuario-hijo.spec.ts` |
| 3 | Iniciar sesión como usuario hijo, filtrar por grupos y validar las placas | `tests/usuarios/filtrar-grupos-usuario-hijo.spec.ts` |

Cada caso crea sus propios datos y los borra al terminar, así que se pueden ejecutar por separado.

### Requisitos
- Node.js 22 o superior.
- Un usuario principal del portal de pruebas con las placas PRUEBAING7 y RNDC001 a RNDC015.

### Preparación

```bash
npm install
npx playwright install chromium
cp .env.example .env      # y completar SATRACK_USUARIO / SATRACK_CLAVE
```

El `.env` tiene las credenciales y **no se sube a git**.

### Ejecución local

| Comando | Qué hace |
|---|---|
| `npm test` | Ejecuta los 3 casos sin abrir el navegador |
| `npm run test:visible` | Los 3 casos con el navegador visible |
| `npm run test:grupos` | Caso 1 |
| `npm run test:usuarios` | Casos 2 y 3 |
| `npm run reporte` | Abre el reporte HTML de la última ejecución |

Si una prueba falla, quedan captura, video y traza en `test-results/`
(`npx playwright show-trace <ruta>/trace.zip`).

### Pipeline en GitHub Actions (ejecución manual)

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

### Estructura de la automatización web

```
pages/
  LoginPage.ts          Inicio de sesión
  MenuPrincipal.ts      Navegación (Grupos, Usuarios) y cierre del aviso de datos de contacto
  GruposPage.ts         Lista, creación, validación y eliminación de grupos
  UsuariosPage.ts       Lista, creación, detalle y eliminación de usuarios hijo
  PortalUsuarioHijo.ts  Primer ingreso del usuario hijo y sus vehículos
  UbicacionPage.ts      Lista de vehículos y filtro por grupos
  rellenarSecreto.ts    Escritura de datos sensibles sin que queden en el reporte
data/                   Placas, nombres únicos y contraseña desechable
tests/
  grupos/               Caso 1
  usuarios/             Casos 2 y 3
  support/              Preparación y limpieza comunes (grupos y usuario hijo)
```

### Detalle de los casos

#### Caso 1 · Crear grupos
1. Inicia sesión.
2. Operación › Flota › Grupos.
3. Crea 2 grupos de 7 placas (G1: PRUEBAING7, RNDC001–RNDC006 · G2: RNDC007–RNDC013), con nombre único
   por ejecución (`AUTO-G1-AAAAMMDD-HHMMSS`).
4. Valida cada grupo: mensaje «Grupo creado correctamente.», aparece en la lista con «7 vehículos» y, al
   abrir la edición, están marcadas exactamente sus 7 placas.
5. Limpieza (siempre, aunque falle): elimina los grupos creados.

#### Caso 2 · Crear usuario hijo
Precondición (la crea la misma prueba): 2 grupos de 7 placas.
1. Inicia sesión con el usuario principal.
2. Icono de usuario › Configuración › Usuarios: crea un usuario hijo con nombre único, contraseña generada
   en la ejecución (no se guarda en el código) y todos los permisos; le asigna los 2 grupos. Sin correo,
   teléfono, horario ni caducidad.
3. Valida: mensaje «Usuario creado correctamente», fila en la lista con 14 vehículos y rol «Personalizado»,
   y en la edición los 2 grupos marcados.
4. Inicia sesión como el usuario hijo y valida que ve las 14 placas (no RNDC014 ni RNDC015).
5. Limpieza (siempre, aunque falle): elimina el usuario y los 2 grupos.

#### Caso 3 · Filtro por grupos del usuario hijo
Precondición (la crea la misma prueba): 2 grupos de 7 placas y un usuario hijo con ambos.
1. Inicia sesión como el usuario hijo y valida sus 14 placas.
2. Filtro de la izquierda (icono `filter_list`) › Grupos: marca ambos grupos, valida «(7)» en cada uno y
   «Mostrar 14 vehículo(s)», aplica y compara la lista con las placas usadas al crear los grupos.
3. Repite filtrando cada grupo por separado: la lista debe tener exactamente sus 7 placas.
4. Elimina el usuario y los grupos.

> **Aviso:** en su primer ingreso el portal obliga al usuario hijo a aceptar Términos y Condiciones, el
> Acuerdo de Procesamiento y el tratamiento de datos. Los casos 2 y 3 pulsan «Autorizar y continuar» por
> autorización del responsable de QA. Usar solo con usuarios de prueba.

### Observaciones del portal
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

---

## 2. API y rendimiento (k6)

Prueba la creación de grupos por API (`POST /api/v1/Group`), petición capturada con el inspector del
navegador. Carpeta [`k6-crear-grupo/`](k6-crear-grupo/).

**Condiciones del escenario**

| Condición | Configuración |
|---|---|
| Usuarios concurrentes | 2 |
| Duración | 15 iteraciones o 15 segundos, lo que ocurra primero |
| Código de estado | Se muestra en consola el de cada solicitud |

**Cada iteración envía 4 peticiones:** una correcta (espera `201`) y tres negativas (nombre vacío, sin
vehículos y vehículo inexistente; esperan `4xx`).

**Criterios de aprobación (thresholds):** `p95 < 2000 ms` y promedio `< 1000 ms` en la creación correcta,
menos del 5 % de peticiones fallidas y más del 95 % de validaciones correctas.

**Ejecución** (requiere [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/)):

```bash
cd k6-crear-grupo
k6 run script.js
# Si la API llegara a exigir autenticación:
k6 run -e TOKEN=<token> script.js
```

**Resultado registrado** en [`evidencias/`](k6-crear-grupo/evidencias/): 150 de 150 validaciones
correctas y todos los criterios cumplidos.

> **Importante:** el script **no elimina los grupos que crea**. Cada ejecución completa deja hasta 15
> grupos con prefijo `k6-` en la cuenta.

> **Hallazgo de seguridad por confirmar:** en la ejecución registrada, la API respondió `201` a
> peticiones enviadas sin encabezado `Authorization`.

## 3. Consultas SQL

[`Pruebas generales/ConsultasSQL.txt`](Pruebas%20generales/ConsultasSQL.txt): respuestas a las 7
consultas del punto 10. Donde el enunciado no muestra una columna, el archivo anota el supuesto usado.

## 4. Enunciado de la prueba

[PDF del enunciado](Pruebas%20generales/Prueba%20Tecnica%20Analista%20Calidad.pdf), con las respuestas
del punto 8 resaltadas. Contiene credenciales del ambiente de pruebas: no compartir fuera del proceso.
