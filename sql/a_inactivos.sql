-- (a) Estudiantes con más de 14 días sin ingresar a alguno de sus cursos,
--     o que nunca han ingresado.
-- Columnas: nombre, correo, curso, último acceso y días sin ingresar.
-- Fecha de corte: 2026-11-15.
-- Una fila por matrícula: un estudiante aparece una vez por cada curso en el que cumple la condición.
-- Nunca ingresó (ultimo_acceso NULL): los días se cuentan desde la fecha de matrícula.
-- El correo se muestra normalizado (minúsculas, sin espacios); el dato original se reporta en (d).

SELECT
    e.nombres || ' ' || e.apellidos                                   AS nombre,
    LOWER(TRIM(e.correo))                                             AS correo,
    c.nombre                                                          AS curso,
    m.ultimo_acceso,
    DATE '2026-11-15' - COALESCE(m.ultimo_acceso, m.fecha_matricula)  AS dias_sin_ingresar
FROM matriculas m
JOIN estudiantes e ON e.id_estudiante = m.id_estudiante
JOIN cursos c      ON c.id_curso      = m.id_curso
-- El IS NULL va aparte: con NULL, la resta da NULL y la comparación no deja pasar la fila.
WHERE m.ultimo_acceso IS NULL
   OR DATE '2026-11-15' - m.ultimo_acceso > 14
ORDER BY dias_sin_ingresar DESC, nombre, curso;
