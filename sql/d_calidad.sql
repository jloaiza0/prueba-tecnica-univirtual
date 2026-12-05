-- (d) Calidad de los datos.
-- Cada bloque es una verificación. Los que devuelven filas son hallazgos; los que dan 0, reglas que se cumplen.
-- Las correcciones se proponen al final, comentadas: no se ejecutan sobre el extracto.

-- 1. Correos que no están normalizados (mayúsculas o espacios alrededor).
--    Hallazgo: id 59 (en mayúsculas y con espacios) e id 60 (D mayúscula).
SELECT id_estudiante, nombres, apellidos, '[' || correo || ']' AS correo_original
FROM estudiantes
WHERE correo <> LOWER(TRIM(correo));

-- 2. Estudiantes duplicados: mismo correo una vez normalizado.
--    Hallazgo: 5 y 59 (Miguel Cardona), 18 y 60 (Daniela López). Coinciden nombre y ciudad.
--    Comparando el correo tal cual no se detectan, porque en PostgreSQL el texto distingue mayúsculas.
SELECT LOWER(TRIM(correo))                         AS correo_normalizado,
       STRING_AGG(id_estudiante::text, ', ' ORDER BY id_estudiante) AS ids,
       STRING_AGG(DISTINCT nombres || ' ' || apellidos || ' (' || ciudad || ')', ' | ') AS personas
FROM estudiantes
GROUP BY LOWER(TRIM(correo))
HAVING COUNT(*) > 1;

-- 3. Matrículas de los registros duplicados: las que habría que reasignar al id original.
--    Hallazgo: 132 y 133 (id 59) y 134 (id 60). Ninguna choca con un curso del id original.
SELECT m.*
FROM matriculas m
WHERE m.id_estudiante IN (59, 60)
ORDER BY m.id_matricula;

-- 4. Nota registrada sin que el estudiante haya ingresado nunca al curso.
--    Hallazgo: 14 matrículas. O falta el último acceso, o la nota se cargó por error.
--    No se puede saber cuál desde el extracto: se reporta para revisarlo con el docente.
SELECT m.id_matricula, m.id_estudiante, c.codigo, m.fecha_matricula, m.nota_actual
FROM matriculas m
JOIN cursos c ON c.id_curso = m.id_curso
WHERE m.ultimo_acceso IS NULL
  AND m.nota_actual IS NOT NULL
ORDER BY m.id_matricula;

-- 5. Reglas que se cumplen (todas deben dar 0).
SELECT 'acceso anterior a la matrícula' AS regla, COUNT(*) AS filas FROM matriculas WHERE ultimo_acceso < fecha_matricula
UNION ALL SELECT 'acceso posterior al corte',    COUNT(*) FROM matriculas WHERE ultimo_acceso   > DATE '2026-11-15'
UNION ALL SELECT 'matrícula posterior al corte', COUNT(*) FROM matriculas WHERE fecha_matricula > DATE '2026-11-15'
UNION ALL SELECT 'nota fuera de 0.0 a 5.0',      COUNT(*) FROM matriculas WHERE nota_actual NOT BETWEEN 0 AND 5
UNION ALL SELECT 'estudiante repetido en un curso', COUNT(*) FROM (
              SELECT 1 FROM matriculas GROUP BY id_estudiante, id_curso HAVING COUNT(*) > 1) x
UNION ALL SELECT 'código de curso repetido',     COUNT(*) FROM (
              SELECT 1 FROM cursos GROUP BY codigo HAVING COUNT(*) > 1) x
UNION ALL SELECT 'espacios en nombres o ciudad', COUNT(*) FROM estudiantes
              WHERE nombres <> TRIM(nombres) OR apellidos <> TRIM(apellidos) OR ciudad <> TRIM(ciudad);

-- 6. Corrección propuesta:
-- BEGIN;
-- UPDATE matriculas SET id_estudiante = 5  WHERE id_estudiante = 59;
-- UPDATE matriculas SET id_estudiante = 18 WHERE id_estudiante = 60;
-- DELETE FROM estudiantes WHERE id_estudiante IN (59, 60);
-- UPDATE estudiantes SET correo = LOWER(TRIM(correo));
-- CREATE UNIQUE INDEX estudiantes_correo_unico ON estudiantes (LOWER(TRIM(correo)));
-- COMMIT;
