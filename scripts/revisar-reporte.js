// Busca secretos dentro del reporte HTML antes de publicarlo. Sale con error si encuentra alguno.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const buscados = [
  ['SATRACK_USUARIO', process.env.SATRACK_USUARIO],
  ['SATRACK_CLAVE', process.env.SATRACK_CLAVE],
].filter(([, valor]) => valor);
const hallazgos = [];

function revisar(nombre, contenido) {
  const texto = contenido.toString('utf8');
  for (const [secreto, valor] of buscados) {
    if (texto.toLowerCase().includes(valor.toLowerCase())) hallazgos.push(`${secreto} en ${nombre}`);
  }
  if (/[?&]data=eyJ|eyJ[\w-]{20,}\.eyJ/.test(texto)) hallazgos.push(`token de sesión en ${nombre}`);
}

/** El reporte guarda sus datos como un ZIP en base64 dentro de index.html. */
function revisarZip(zip) {
  const fin = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let pos = zip.readUInt32LE(fin + 16);
  for (let i = 0; i < zip.readUInt16LE(fin + 10); i++) {
    const metodo = zip.readUInt16LE(pos + 10);
    const tam = zip.readUInt32LE(pos + 20);
    const largoNombre = zip.readUInt16LE(pos + 28);
    const local = zip.readUInt32LE(pos + 42);
    const nombre = zip.toString('utf8', pos + 46, pos + 46 + largoNombre);
    const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const datos = zip.subarray(inicio, inicio + tam);
    revisar(nombre, metodo === 8 ? zlib.inflateRawSync(datos) : datos);
    pos += 46 + largoNombre + zip.readUInt16LE(pos + 30) + zip.readUInt16LE(pos + 32);
  }
}

function recorrer(carpeta) {
  for (const entrada of fs.readdirSync(carpeta, { withFileTypes: true })) {
    const ruta = path.join(carpeta, entrada.name);
    if (entrada.isDirectory()) recorrer(ruta);
    else if (!/\.(png|webm|jpe?g)$/i.test(ruta)) revisar(ruta, fs.readFileSync(ruta));
  }
}

const reporte = process.argv[2] ?? 'playwright-report';
const index = fs.readFileSync(path.join(reporte, 'index.html'), 'utf8');
// Playwright lo incrusta en una etiqueta <template> o en una variable de script, según la versión.
const incrustado = index.match(/data:application\/zip;base64,([A-Za-z0-9+/=]+)/);
if (!incrustado) {
  console.error('No se pudo leer el contenido del reporte: no se publica.');
  process.exit(1);
}
revisarZip(Buffer.from(incrustado[1], 'base64'));
recorrer(reporte);

if (hallazgos.length) {
  console.error('El reporte contiene datos sensibles:\n- ' + [...new Set(hallazgos)].join('\n- '));
  process.exit(1);
}
console.log('Reporte revisado: sin usuario, contraseña ni tokens de sesión.');
