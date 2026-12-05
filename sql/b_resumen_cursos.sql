-- (b) Por cada curso: número de matriculados, nota promedio y cuántos estudiantes no tienen nota.
-- LEFT JOIN desde cursos para que aparezcan también los cursos sin matrículas
-- (CON-030 Introducción a Python tiene 0).
-- COUNT(m.id_matricula) cuenta 0 en esos cursos; COUNT(*) contaría 1 por la fila vacía del LEFT JOIN.
-- AVG ignora los NULL: el promedio es sobre las notas registradas. Sin notas, queda NULL.

SELECT
    c.codigo,
    c.nombre                                         AS curso,
    COUNT(m.id_matricula)                            AS matriculados,
    ROUND(AVG(m.nota_actual), 2)                     AS nota_promedio,
    COUNT(m.id_matricula) - COUNT(m.nota_actual)     AS sin_nota
FROM cursos c
LEFT JOIN matriculas m ON m.id_curso = c.id_curso
GROUP BY c.id_curso, c.codigo, c.nombre
ORDER BY c.codigo;
