// Servidor local para ver la página completa sin Vercel ni cuenta: sirve public/ y ejecuta
// api/inactivos.js, la misma función que Vercel ejecutaría en producción.
//
// Uso (desde la raíz del repositorio): node scripts/servidor_local.mjs
// Luego abrir http://localhost:3000
// Necesita el archivo .env en la raíz, con DATABASE_URL, y haber corrido npm install.
//
// Solo es para desarrollo: en Vercel este archivo no se usa.

import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve, sep } from 'node:path';

const PUERTO = Number(process.env.PORT) || 3000;
const RAIZ = resolve('.');
const PUBLIC = join(RAIZ, 'public');

// Carga del .env a mano. Node 20.6+ tiene --env-file y 21.7+ tiene process.loadEnvFile,
// pero el driver de Neon solo exige Node 19: así funciona en cualquier versión.
// Se quitan las comillas del valor (en el .env van para que Git Bash no interprete el "&").
// Una variable que ya exista en el entorno no se pisa.
const archivoEnv = join(RAIZ, '.env');
if (existsSync(archivoEnv)) {
  for (const linea of readFileSync(archivoEnv, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || linea.trim().startsWith('#')) continue;
    const valor = m[2].replace(/^(['"])(.*)\1$/, '$2');
    if (!(m[1] in process.env)) process.env[m[1]] = valor;
  }
} else {
  console.warn('Aviso: no se encontró .env; /api/inactivos responderá 500.');
}

// api/inactivos.js usa module.exports (CommonJS) porque package.json no declara "type": "module".
// createRequire permite cargarlo desde este archivo, que es ESM por su extensión .mjs.
const require = createRequire(import.meta.url);
const inactivos = require(join(RAIZ, 'api', 'inactivos.js'));

// Tipos de contenido de los archivos que sirve la página. Sin esto el navegador
// no interpretaría bien el CSS, el JS ni el JSON.
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, `http://${req.headers.host}`);

  // Ruta del endpoint. Vercel agrega a res los métodos status() y json() antes de llamar
  // a la función; aquí se imitan, porque el servidor de Node no los trae.
  if (pathname === '/api/inactivos') {
    res.status = (codigo) => {
      res.statusCode = codigo;
      return res;
    };
    res.json = (datos) => res.end(JSON.stringify(datos));
    try {
      return await inactivos(req, res);
    } catch (err) {
      // Si la función lanzara un error sin atraparlo, Vercel respondería 500; aquí igual.
      console.error(err);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.end(JSON.stringify({ error: 'Error interno' }));
    }
  }

  // Archivos estáticos. La raíz "/" entrega index.html, como en Vercel.
  const relativa = pathname === '/' ? 'index.html' : decodeURIComponent(pathname);
  const archivo = normalize(join(PUBLIC, relativa));

  // Protección: normalize resuelve los "../", y esta comprobación impide que una ruta como
  // /../.env salga de public/ y entregue archivos del proyecto (el .env, por ejemplo).
  if (archivo !== PUBLIC && !archivo.startsWith(PUBLIC + sep)) {
    res.statusCode = 403;
    return res.end('Prohibido');
  }

  if (!existsSync(archivo) || !statSync(archivo).isFile()) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('No encontrado');
  }

  res.setHeader('Content-Type', TIPOS[extname(archivo)] || 'application/octet-stream');
  createReadStream(archivo).pipe(res);
}).listen(PUERTO, () => {
  console.log(`Servidor local en http://localhost:${PUERTO}`);
  console.log('Para detenerlo: Ctrl + C');
});
