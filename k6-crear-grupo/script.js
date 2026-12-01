// =====================================================================
// PUNTO 7: Automatización de API y pruebas de rendimiento con k6
// API probada: creación de un grupo (POST /api/v1/Group)
// Petición capturada con el inspector del navegador (F12 -> Network)
// =====================================================================
import http from 'k6/http';
import { check, group } from 'k6';

// ---------------------------------------------------------------------
// CONFIGURACIÓN: aquí se cumplen las CONDICIONES DE K6
// ---------------------------------------------------------------------
export const options = {
  scenarios: {
    crear_grupo: {
      executor: 'shared-iterations',
      vus: 2,             // CONDICIÓN 1: únicamente 2 usuarios concurrentes
      iterations: 15,     // CONDICIÓN 2: termina al completar 15 iteraciones...
      maxDuration: '15s', // ...o a los 15 segundos, lo que ocurra primero
    },
  },
  thresholds: {
    // PERFORMANCE: tiempos de respuesta de la creación correcta del grupo
    'http_req_duration{tipo:positivo}': ['p(95)<2000', 'avg<1000'],
    // NO FUNCIONAL: ninguna petición debe terminar en error de servidor
    // (los 4xx de las pruebas negativas se declaran como esperados más abajo)
    http_req_failed: ['rate<0.05'],
    // Al menos el 95 % de las validaciones deben pasar
    checks: ['rate>0.95'],
  },
};

// ---------------------------------------------------------------------
// DATOS (tomados de Headers y Payload en el inspector)
// ---------------------------------------------------------------------
const URL = 'https://testusermanagerapi.satrack.com/api/v1/Group';
const RUN_ID = Date.now().toString().slice(-6); // evita nombres repetidos entre ejecuciones

const HEADERS = {
  'Content-Type': 'application/json',
  Accept: 'application/json, text/plain, */*',
};
// La captura no mostró header Authorization. Si algún día se exige:
// k6 run -e TOKEN=xxxx script.js
if (__ENV.TOKEN) {
  HEADERS.Authorization = `Bearer ${__ENV.TOKEN}`;
}

// Arma el body de un grupo; "cambios" permite modificar campos para las pruebas negativas
function cuerpo(nombre, cambios) {
  return JSON.stringify(
    Object.assign(
      {
        customerId: 42,
        id: 0,
        name: nombre,
        userName: 'pruebaingenieria',
        users: ['pruebaingenieria'],
        vehicles: ['PRUEBAING7'],
      },
      cambios || {}
    )
  );
}

// Muestra en consola el status de CADA solicitud (CONDICIÓN 3)
function mostrar(etiqueta, res) {
  console.log(
    `VU ${__VU} | iter ${__ITER} | ${etiqueta} | status ${res.status} | ${Math.round(res.timings.duration)} ms`
  );
}

// Las pruebas negativas esperan un error del cliente (400 a 499).
// Así k6 no los cuenta como "fallos" en http_req_failed.
const ERROR_CLIENTE = http.expectedStatuses({ min: 400, max: 499 });

// ---------------------------------------------------------------------
// CADA ITERACIÓN EJECUTA 4 PETICIONES (1 positiva + 3 negativas)
// ---------------------------------------------------------------------
export default function () {
  const nombre = `k6-${RUN_ID}-${__VU}-${__ITER}`;

  // ===== PRUEBA FUNCIONAL + PERFORMANCE: crear un grupo correctamente =====
  group('Funcional - crear grupo correctamente', () => {
    const res = http.post(URL, cuerpo(nombre), {
      headers: HEADERS,
      tags: { tipo: 'positivo' },
    });
    mostrar('crear grupo OK', res);

    check(res, {
      'FUNC: status es 201 (Created)': (r) => r.status === 201,
      'FUNC: la respuesta no está vacía': (r) => r.body && r.body.length > 0,
      'NO FUNC: Content-Type es JSON': (r) =>
        (r.headers['Content-Type'] || '').includes('json'),
      'NO FUNC: responde en menos de 2 s': (r) => r.timings.duration < 2000,
    });
  });

  // ===== PRUEBA FUNCIONAL NEGATIVA 1: nombre vacío =====
  group('Funcional negativa - nombre vacío', () => {
    const res = http.post(URL, cuerpo('', {}), {
      headers: HEADERS,
      tags: { tipo: 'negativo' },
      responseCallback: ERROR_CLIENTE,
    });
    mostrar('nombre vacío', res);

    check(res, {
      'FUNC: rechaza el nombre vacío (4xx)': (r) => r.status >= 400 && r.status < 500,
      'NO FUNC: no devuelve error de servidor (5xx)': (r) => r.status < 500,
    });
  });

  // ===== PRUEBA FUNCIONAL NEGATIVA 2: grupo sin vehículos =====
  // (el formulario del portal exige al menos un vehículo)
  group('Funcional negativa - sin vehículos', () => {
    const res = http.post(URL, cuerpo(`${nombre}-sinveh`, { vehicles: [] }), {
      headers: HEADERS,
      tags: { tipo: 'negativo' },
      responseCallback: ERROR_CLIENTE,
    });
    mostrar('sin vehículos', res);

    check(res, {
      'FUNC: rechaza grupo sin vehículos (4xx)': (r) => r.status >= 400 && r.status < 500,
      'NO FUNC: no devuelve error de servidor (5xx)': (r) => r.status < 500,
    });
  });

  // ===== PRUEBA FUNCIONAL NEGATIVA 3: vehículo que no existe =====
  group('Funcional negativa - vehículo inexistente', () => {
    const res = http.post(URL, cuerpo(`${nombre}-noexiste`, { vehicles: ['NOEXISTE999'] }), {
      headers: HEADERS,
      tags: { tipo: 'negativo' },
      responseCallback: ERROR_CLIENTE,
    });
    mostrar('vehículo inexistente', res);

    check(res, {
      'FUNC: rechaza vehículo inexistente (4xx)': (r) => r.status >= 400 && r.status < 500,
      'NO FUNC: no devuelve error de servidor (5xx)': (r) => r.status < 500,
    });
  });
}