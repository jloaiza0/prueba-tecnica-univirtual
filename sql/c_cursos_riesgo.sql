-- (c) Los 3 cursos con mayor porcentaje de estudiantes en riesgo.
-- En riesgo: nota < 3.0, o la condición de (a) (más de 14 días sin ingresar o nunca ingresó).
-- Sin nota registrada (NULL) no cuenta como riesgo por nota: solo puede estar en riesgo por acceso.
-- Porcentaje = en riesgo / matriculados del curso. Un curso sin matrículas no tiene porcentaje y no entra.
-- WITH TIES: si hay empate en el tercer puesto, se muestran todos los empatados.

WITH estado AS (
    SELECT
        m.id_curso,
        (   m.nota_actual < 3.0
         OR m.ultimo_acceso IS NULL
         OR DATE '2026-11-15' - m.ultimo_acceso > 14
        ) IS TRUE AS en_riesgo   -- IS TRUE convierte un NULL (nota sin registrar) en falso
    FROM matriculas m
)
SELECT
    c.codigo,
    c.nombre                                                   AS curso,
    COUNT(*)                                                   AS matriculados,
    COUNT(*) FILTER (WHERE s.en_riesgo)                        AS en_riesgo,
    ROUND(100.0 * COUNT(*) FILTER (WHERE s.en_riesgo) / COUNT(*), 1) AS porcentaje_riesgo
FROM estado s
JOIN cursos c ON c.id_curso = s.id_curso
GROUP BY c.id_curso, c.codigo, c.nombre
ORDER BY porcentaje_riesgo DESC
FETCH FIRST 3 ROWS WITH TIES;
