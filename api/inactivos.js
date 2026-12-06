// Endpoint serverless de Vercel: GET /api/inactivos
// Ejecuta la consulta (a) en vivo contra PostgreSQL (Neon) y devuelve el resultado como JSON,
// con el mismo formato que public/data/a_inactivos.json: así la página dibuja las dos
// pestañas con la misma función.
//
// Vercel convierte cada archivo de api/ en una ruta: api/inactivos.js responde en /api/inactivos.
// Este código corre en el servidor, nunca en el navegador: por eso puede usar DATABASE_URL.

// require (y no import) porque package.json no declara "type": "module".
const { neon } = require('@neondatabase/serverless');

// Consulta (a): es la misma de sql/a_inactivos.sql, sin los comentarios.
// Si se cambia allá (la fecha de corte, por ejemplo), hay que cambiarla también aquí.
// TO_CHAR devuelve la fecha como texto ('2026-09-06'): si el driver la entregara como
// objeto Date, la zona horaria podría correrla un día.
const CONSULTA = `
SELECT
  e.nombres || ' ' || e.apellidos AS nombre,
  LOWER(TRIM(e.correo)) AS correo,
  c.nombre AS curso,
  TO_CHAR(m.ultimo_acceso, 'YYYY-MM-DD') AS ultimo_acceso,
  DATE '2026-11-15' - COALESCE(m.ultimo_acceso, m.fecha_matricula) AS dias_sin_ingresar
FROM matriculas m
JOIN estudiantes e ON e.id_estudiante = m.id_estudiante
JOIN cursos c ON c.id_curso = m.id_curso
WHERE m.ultimo_acceso IS NULL
   OR DATE '2026-11-15' - m.ultimo_acceso > 14
ORDER BY dias_sin_ingresar DESC, nombre, curso;
`;

// Vercel ejecuta esta función en cada petición. req trae lo que pide el navegador
// y res sirve para armar la respuesta.
module.exports = async function handler(req, res) {
  // Todas las respuestas, incluidos los errores, salen como JSON: así app.js puede leer
  // el mensaje de error con resp.json() sin importar qué pasó.
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  // Este endpoint solo lee datos, así que solo acepta GET.
  // El 405 va con el encabezado Allow, que le indica al cliente qué método sí puede usar.
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Método no permitido' });
  }

  try {
    // La cadena de conexión (con usuario y clave) vive solo en la variable de entorno de
    // Vercel (o en el .env local), nunca en el código. Se comprueba dentro del try para que
    // una variable ausente termine en la misma respuesta genérica que cualquier otro fallo.
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL no está definida');
    }

    // neon() se conecta por HTTP, no por una conexión permanente: encaja con las funciones
    // serverless, que se crean y se destruyen todo el tiempo, y no hace falta manejar un pool.
    const sql = neon(process.env.DATABASE_URL);

    // sql.query() recibe la consulta como texto normal. Se usa en lugar de la forma
    // sql`...` (plantilla), que está pensada para insertar valores y no para un texto fijo.
    const filas = await sql.query(CONSULTA);

    // Se arma el objeto campo por campo, en vez de devolver las filas tal como llegan,
    // para que el formato no dependa de cómo el driver tipifique cada columna:
    // - ultimo_acceso: texto o null (null = nunca ingresó).
    // - dias_sin_ingresar: Number() lo vuelve entero aunque el driver lo entregue como texto.
    const datos = filas.map((f) => ({
      nombre: f.nombre,
      correo: f.correo,
      curso: f.curso,
      ultimo_acceso: f.ultimo_acceso ?? null,
      dias_sin_ingresar: Number(f.dias_sin_ingresar),
    }));

    return res.status(200).json(datos);
  } catch (err) {
    // El detalle completo (que puede incluir el host o el usuario de la base) solo queda en
    // el log del servidor, visible en Vercel > Logs. Al navegador sale un mensaje genérico:
    // un error técnico no debe filtrar información de la conexión.
    console.error('Error en /api/inactivos:', err);
    return res.status(500).json({ error: 'No se pudo consultar la base de datos' });
  }
};