-- Carga de los CSV de data/ en las tablas de 00_esquema.sql.
-- Las rutas son relativas a la raíz del repositorio.
-- Ejecución: psql "$DATABASE_URL" -f sql/01_carga.sql

-- Transacción: si un archivo falla, se deshace toda la carga.
BEGIN;

-- Vacía las tablas para que la carga se pueda repetir sin duplicar filas.
TRUNCATE matriculas, cursos, estudiantes;

-- \copy lee el archivo en el equipo local; COPY lo buscaría en el servidor.
-- Primero las tablas a las que apuntan las llaves foráneas.
-- En formato csv, una celda vacía se guarda como NULL.
-- ENCODING 'UTF8' conserva las tildes y la ñ.
\copy estudiantes FROM 'data/estudiantes.csv' WITH (FORMAT csv, HEADER true, ENCODING 'UTF8')
\copy cursos      FROM 'data/cursos.csv'      WITH (FORMAT csv, HEADER true, ENCODING 'UTF8')
\copy matriculas  FROM 'data/matriculas.csv'  WITH (FORMAT csv, HEADER true, ENCODING 'UTF8')

COMMIT;

-- Conteo de filas cargadas (esperado: 60, 8 y 134).
SELECT 'estudiantes' AS tabla, COUNT(*) AS filas FROM estudiantes
UNION ALL
SELECT 'cursos', COUNT(*) FROM cursos
UNION ALL
SELECT 'matriculas', COUNT(*) FROM matriculas;
