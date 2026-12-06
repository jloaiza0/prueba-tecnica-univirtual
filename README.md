# Prueba técnica Univirtual: estudiantes, cursos y matrículas

**Página publicada:** https://prueba-tecnica-univirtual.vercel.app/

Base PostgreSQL (Neon) con los tres CSV de `data/`, las cuatro consultas pedidas (`sql/a…d`) con su resultado en `resultados/`, y una página que muestra la consulta (a) de dos formas: desde un JSON estático y en vivo desde la base (`/api/inactivos`).

## Ejecutar en local

**Requisitos:** Node 20 o superior. `psql` solo hace falta si quieres correr las consultas de `sql/` desde la terminal.

1. **Configurar la conexión.** Si todavía no tienes el archivo `.env`, copia la plantilla:

   ```bash
   cp .env.example .env
   ```

   `.env.example` incluye la cadena de conexión de la base de datos de esta prueba, que ya tiene el esquema y los datos cargados, con el único fin de que se pueda ejecutar y revisar sin configuración adicional.

2. **Instalar las dependencias:**

   ```bash
   npm install
   ```

3. **Iniciar el servidor local:**

   ```bash
   node scripts/servidor_local.mjs
   ```

4. **Abrir la página** en `http://localhost:3000`:
   - La pestaña «Resultado (JSON)» lee `public/data/a_inactivos.json`.
   - La pestaña «Base de datos (en vivo)» consulta `http://localhost:3000/api/inactivos`.

   Para detener el servidor: `Ctrl + C`. Si cambias el `.env`, reinícialo, porque solo lo lee al arrancar.

> **Nota sobre las credenciales:** la cadena de `.env.example` se incluye a propósito para facilitar la revisión de esta prueba técnica. En un entorno real, las credenciales nunca se versionan: cada persona usa su propio `.env`, que está en el `.gitignore`.

## Consultas y resultados (opcional)

Desde la raíz del repositorio, en Git Bash:

```bash
set -a; source .env; set +a                                                 # carga DATABASE_URL
psql "$DATABASE_URL" -f sql/a_inactivos.sql -o resultados/a_inactivos.txt   # igual con b, c y d
node scripts/txt_a_json.mjs                                                 # resultados/a_inactivos.txt -> public/data/a_inactivos.json
```

## Despliegue

El repositorio está conectado a Vercel: `public/` se sirve como sitio estático y `api/inactivos.js` como función serverless. En Vercel, la cadena de conexión está en la variable de entorno `DATABASE_URL`; además se incluye en `.env.example` para poder correr el proyecto en un servidor local sin usar Vercel. Neon y las funciones de Vercel están en la misma región (us-east-1 / iad1).

## Decisiones y por qué

- **Datos cargados tal cual, errores reportados en (d).** No hay CHECK de reglas de negocio ni UNIQUE en el correo: así ninguna fila se pierde en la carga sin que nadie se entere. En Postgres, un UNIQUE simple no detecta `Daniela.lopez52@…` frente a `daniela.lopez52@…` (distingue mayúsculas), así que solo daría una falsa seguridad. La corrección propuesta (reasignar matrículas, borrar los duplicados y crear un índice único sobre `LOWER(TRIM(correo))`) está al final de `d_calidad.sql`, sin ejecutar.
- **Fecha de corte fija `DATE '2026-11-15'`** en lugar de `CURRENT_DATE`, para que los resultados sean reproducibles.
- **«Nunca ingresó»** (`ultimo_acceso` NULL) cuenta como inactivo, y los días se miden desde la fecha de matrícula.
- **(b)** usa `LEFT JOIN` desde `cursos`, para que aparezca CON-030, que no tiene matrículas. `AVG` promedia solo las notas registradas.
- **(c)** una nota NULL no cuenta como riesgo por nota. Se usa `FETCH FIRST 3 ROWS WITH TIES` para no cortar un empate en el tercer puesto.
- **`nota_actual NUMERIC(2,1)`**: escala de 0.0 a 5.0 con un decimal.
- **Columnas de texto:** `VARCHAR` con un margen del 50 % sobre el valor más largo del CSV.
- **Carga con `\copy`** (lee el archivo en el PC, no en el servidor), dentro de una transacción con `TRUNCATE`: se puede repetir sin duplicar filas y, si falla, no deja datos a medias.
- **Endpoint:** usa el driver HTTP de Neon (sin pool, encaja con serverless) y devuelve el mismo formato que el JSON estático. Al navegador solo le llega un mensaje de error genérico; el detalle queda en los logs de Vercel.
- **Página:** la tabla se construye con `textContent` (no con `innerHTML`) para que los datos no se interpreten como HTML. El filtro por curso trabaja sobre los datos ya cargados.

**Hallazgos de calidad (d):** los estudiantes 59 y 60 son duplicados del 5 y del 18 (correo con mayúsculas o espacios) y tienen las matrículas 132, 133 y 134. Además, 14 matrículas tienen nota pero nunca registraron un acceso.

## Lo más difícil y qué haría distinto

Lo más difícil fue encontrarle coherencia a la cantidad de datos que recibí y, a partir de eso, tomar decisiones para construir el proyecto. Con base en mi conocimiento de cómo funciona una plataforma universitaria, tuve que definir varios aspectos por mi cuenta, además de usar tecnologías nuevas para mí en la resolución de la prueba.

**Con más tiempo:**
- Implementaría la normalización de los datos en la base, que dejé planteada en `d_calidad.sql`.
- Incluiría en la página web la visualización de los puntos (b), (c) e incluso (d).
- Mejoraría el diseño para hacerla más amigable con el usuario.

## Uso de IA

Usé Claude, específicamente el modelo Opus 5.5, para estas tareas:

- **PostgreSQL:** me ayudó a adoptar una tecnología nueva para mí, ya que siempre había trabajado con MySQL y hay diferencias.
- **Scripts:** la ejecución en local y la conversión del resultado a JSON. Elegí JSON porque es un formato más universal que el CSV y me permitió manejar los datos de mejor forma.
- **Vercel:** apoyo en una parte menor, porque ya tenía cierta experiencia.

Hice seguimiento de cada paso para corregir errores de concepto, porque el modelo del sistema lo tenía yo en la cabeza. Planteé los diagramas y las relaciones entre tablas y, cuando Claude confirmaba que estaban bien, entendía cómo se relacionaban las tablas y cómo funcionaba el sistema al escribir las consultas.

## Tiempo

5 horas.