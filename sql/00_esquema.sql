-- Esquema de la base: estudiantes, cursos y matrículas.


-- Los DROP permiten volver a ejecutar el script: Sin ellos, CREATE TABLE falla si la tabla ya existe.
-- Van en orden inverso a los CREATE: matriculas primero, porque sus FK dependen de las otras dos tablas.
DROP TABLE IF EXISTS matriculas;
DROP TABLE IF EXISTS cursos;
DROP TABLE IF EXISTS estudiantes;

-- Límite de VARCHAR: El largo máximo encontrado en el CSV más la mitad de ese mismo.
-- Los datos se cargan tal cual llegan: los errores (como correos duplicados) no se corrigen aquí,
-- se reportan en la respuesta de la pregunta d.

CREATE TABLE estudiantes (
    id_estudiante INTEGER     PRIMARY KEY,
    nombres       VARCHAR(14) NOT NULL,
    apellidos     VARCHAR(14) NOT NULL,
    correo        VARCHAR(45) NOT NULL,
    ciudad        VARCHAR(29) NOT NULL
);


CREATE TABLE cursos (
    id_curso INTEGER     PRIMARY KEY,
    codigo   VARCHAR(11) NOT NULL,
    nombre   VARCHAR(41) NOT NULL,
    programa VARCHAR(12) NOT NULL,
    docente  VARCHAR(21) NOT NULL
);

-- Tabla que resuelve la relación muchos a muchos entre estudiantes y cursos.
-- ultimo_acceso NULL = El estudiante nunca ingresó al curso.
-- nota_actual NULL   = El docente aún no ha registrado la nota del estudiante.
-- id_estudiante y id_curso son claves foráneas que referencian a las tablas estudiantes y cursos respectivamente.
CREATE TABLE matriculas (
    id_matricula    INTEGER      PRIMARY KEY,
    id_estudiante   INTEGER      NOT NULL REFERENCES estudiantes (id_estudiante),
    id_curso        INTEGER      NOT NULL REFERENCES cursos (id_curso),
    fecha_matricula DATE         NOT NULL,
    ultimo_acceso   DATE,
    nota_actual     NUMERIC(2,1)
);
