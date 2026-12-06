// Convierte el resultado de la consulta (a), guardado por psql como tabla de texto,
// en un archivo JSON que la página puede leer.
//
// Uso (desde la raíz del repositorio): node scripts/txt_a_json.mjs
// Entrada: resultados/a_inactivos.txt
// Salida:  public/data/a_inactivos.json

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// resolve() parte de la carpeta desde donde se ejecuta el comando, no de la del script:
// por eso hay que correrlo desde la raíz del repositorio.
const entrada = resolve('resultados', 'a_inactivos.txt');
const salida = resolve('public', 'data', 'a_inactivos.json');

// Nombres de las propiedades del JSON, en el mismo orden que las columnas de la consulta.
// Si cambia el SELECT de sql/a_inactivos.sql, esta lista debe cambiar con él.
const claves = ['nombre', 'correo', 'curso', 'ultimo_acceso', 'dias_sin_ingresar'];

// Lectura del archivo en tres pasos:
// - 'utf8' conserva las tildes y la ñ.
// - El BOM (\uFEFF) es un carácter invisible que algunos programas de Windows ponen al inicio
//   del archivo; si queda, se pega al primer nombre. Se escribe con su código para que se vea.
// - \r?\n separa líneas tanto en Windows (\r\n) como en Linux y Mac (\n); sin el \r?,
//   la última columna de cada línea quedaría con un \r invisible.
const lineas = readFileSync(entrada, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);

const filas = lineas
  // Las dos primeras líneas son el encabezado de columnas y la línea de guiones de psql.
  .slice(2)
  // Se descartan las líneas vacías y el pie "(47 rows)": no son datos.
  .filter((linea) => linea.trim() !== '' && !linea.trim().startsWith('('))
  .map((linea, i) => {
    // psql separa las columnas con "|" y rellena con espacios para alinearlas: el trim los quita.
    const celdas = linea.split('|').map((c) => c.trim());

    // Si el conteo no coincide, el archivo no es la salida esperada (o fue editado a mano).
    // Es mejor detenerse que escribir un JSON con las columnas corridas.
    // El +3 compensa las dos líneas saltadas y que las líneas se numeran desde 1.
    if (celdas.length !== claves.length) {
      throw new Error(
        `Línea ${i + 3}: se esperaban ${claves.length} columnas y hay ${celdas.length}: "${linea}"`
      );
    }

    // Une cada clave con su celda: ['nombre', 'correo', ...] + ['Ana', 'ana@...', ...]
    // se convierte en { nombre: 'Ana', correo: 'ana@...', ... }.
    const fila = Object.fromEntries(claves.map((clave, j) => [clave, celdas[j]]));

    // psql muestra el NULL como una celda vacía. Aquí significa que el estudiante nunca ingresó,
    // y en JSON se representa con null: así la página lo distingue de una fecha.
    fila.ultimo_acceso = fila.ultimo_acceso === '' ? null : fila.ultimo_acceso;

    // Todo en el .txt es texto; los días deben ser un número para poder ordenar y comparar.
    fila.dias_sin_ingresar = Number(fila.dias_sin_ingresar);

    return fila;
  });

// recursive: true crea public/data/ si no existe y no falla si ya existe.
// El salto de línea final es una convención de los archivos de texto.
mkdirSync(dirname(salida), { recursive: true });
writeFileSync(salida, JSON.stringify(filas, null, 2) + '\n', 'utf8');

// Este número debe coincidir con el pie del .txt (47 rows); si no, se perdieron filas.
console.log(`${filas.length} filas escritas en ${salida}`);