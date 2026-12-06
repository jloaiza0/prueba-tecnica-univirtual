// Lógica de la página de la consulta (a): pestañas, carga de datos, filtro por curso y tabla.
//
// Hay dos pestañas que muestran la misma tabla con distinta fuente:
// - "Resultado (JSON)": lee el archivo estático /data/a_inactivos.json.
// - "Base de datos (en vivo)": consulta el endpoint /api/inactivos, que lee de la base.
// La URL de cada pestaña está en su atributo data-url dentro de index.html.
// Cada panel tiene además un filtro por curso, que trabaja sobre los datos ya cargados.

// Columnas de la tabla, en orden: clave de cada objeto del JSON y texto del encabezado.
// Si cambia el SELECT de la consulta, esta lista debe cambiar con él.
// "numero" marca las columnas que se alinean a la derecha.
const COLUMNAS = [
  { clave: 'nombre', titulo: 'Nombre' },
  { clave: 'correo', titulo: 'Correo' },
  { clave: 'curso', titulo: 'Curso' },
  { clave: 'ultimo_acceso', titulo: 'Último acceso' },
  { clave: 'dias_sin_ingresar', titulo: 'Días sin ingresar', numero: true },
];

// Dibuja el contador y la tabla dentro del contenedor, reemplazando lo que hubiera.
// Se construye con createElement/textContent y no con innerHTML: los datos vienen de afuera
// (JSON y base de datos) y así cualquier texto con "<" o "&" se muestra tal cual,
// sin que el navegador lo interprete como HTML.
// Se reutiliza para las dos pestañas y para cada filtro: solo cambian las filas que recibe.
function renderTabla(filas, contenedor) {
  // Vacía el contenedor: quita la tabla anterior antes de dibujar la nueva.
  contenedor.replaceChildren();

  // El singular/plural evita mostrar "1 registros". El conteo es el de las filas recibidas,
  // así que con un filtro activo muestra solo las del curso elegido.
  const contador = document.createElement('p');
  contador.className = 'contador';
  contador.textContent = `${filas.length} ${filas.length === 1 ? 'registro' : 'registros'}`;

  // El div con scroll propio evita que una tabla ancha desborde la página en el móvil.
  const envoltura = document.createElement('div');
  envoltura.className = 'tabla-contenedor';
  const tabla = document.createElement('table');

  // Encabezado. scope="col" le indica a los lectores de pantalla que el th titula una columna.
  const thead = document.createElement('thead');
  const filaEnc = document.createElement('tr');
  for (const col of COLUMNAS) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = col.titulo;
    if (col.numero) th.className = 'numero';
    filaEnc.appendChild(th);
  }
  thead.appendChild(filaEnc);

  // Cuerpo: una fila por matrícula, con las celdas en el orden de COLUMNAS.
  const tbody = document.createElement('tbody');
  for (const fila of filas) {
    const tr = document.createElement('tr');
    for (const col of COLUMNAS) {
      const td = document.createElement('td');
      const valor = fila[col.clave];
      if (col.clave === 'ultimo_acceso' && valor === null) {
        // null significa que el estudiante nunca entró al curso. Se escribe un texto en lugar
        // de dejar la celda vacía, para que no parezca un dato que falta.
        td.textContent = 'Nunca ingresó';
        td.className = 'nunca';
      } else {
        // "?? ''" evita que un valor undefined se muestre como la palabra "undefined".
        td.textContent = String(valor ?? '');
        if (col.numero) td.className = 'numero';
      }
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }

  tabla.append(thead, tbody);
  envoltura.appendChild(tabla);
  contenedor.append(contador, envoltura);
}

// Dibuja en el panel un filtro por curso y, debajo, la tabla.
// El filtro se aplica en el navegador sobre los datos que ya llegaron: cambiar de curso
// no vuelve a consultar el JSON ni la base de datos.
// Las opciones salen de los cursos que aparecen en los datos, no de una lista fija:
// así el filtro sigue funcionando si la consulta devuelve otros cursos.
function mostrarDatos(datos, panel) {
  const filtro = document.createElement('div');
  filtro.className = 'filtro';

  // El id lleva el del panel porque hay un filtro en cada pestaña y los id no pueden repetirse.
  // El label enlazado con htmlFor hace que el select tenga nombre para los lectores de pantalla
  // y que al hacer clic en "Curso" se enfoque el select.
  const idSelect = `${panel.id}-curso`;
  const etiqueta = document.createElement('label');
  etiqueta.htmlFor = idSelect;
  etiqueta.textContent = 'Curso';

  // La primera opción, con valor vacío, significa "sin filtro".
  const select = document.createElement('select');
  select.id = idSelect;
  const todos = document.createElement('option');
  todos.value = '';
  todos.textContent = 'Todos los cursos';
  select.appendChild(todos);

  // Un Set elimina los cursos repetidos (hay una fila por matrícula, no por curso).
  // localeCompare con 'es' ordena bien las tildes: sin él, "Analítica" quedaría fuera de lugar.
  const cursos = [...new Set(datos.map((f) => f.curso))].sort((a, b) => a.localeCompare(b, 'es'));
  for (const curso of cursos) {
    const opcion = document.createElement('option');
    opcion.value = curso;
    opcion.textContent = curso;
    select.appendChild(opcion);
  }

  // El filtro y la tabla van en elementos separados: al cambiar de curso solo se redibuja
  // la tabla (resultado), y el select conserva la opción elegida.
  filtro.append(etiqueta, select);
  const resultado = document.createElement('div');
  panel.replaceChildren(filtro, resultado);

  // filter() conserva el orden original (días sin ingresar de mayor a menor), así que
  // el resultado filtrado sigue ordenado sin tener que ordenar de nuevo.
  const aplicar = () => {
    const filas = select.value ? datos.filter((f) => f.curso === select.value) : datos;
    renderTabla(filas, resultado);
  };
  select.addEventListener('change', aplicar);

  // Primer dibujo: con "Todos los cursos" seleccionado, se muestran todas las filas.
  aplicar();
}

// Muestra un mensaje de una línea en el panel: "Cargando..." (clase "estado") o un error
// (clase "error"). El role="alert" hace que los lectores de pantalla anuncien el error
// en el momento en que aparece.
function mostrarMensaje(contenedor, texto, clase) {
  const p = document.createElement('p');
  p.className = clase;
  p.textContent = texto;
  if (clase === 'error') p.setAttribute('role', 'alert');
  contenedor.replaceChildren(p);
}

// Pide los datos a la URL y los dibuja en el panel. Devuelve true si todo salió bien y false
// si falló, para que quien la llama decida si hay que reintentar.
// El try/catch está aquí dentro a propósito: un error en un panel (por ejemplo, la base caída)
// se muestra en ese panel y no afecta al otro.
async function cargarPanel(url, panel) {
  mostrarMensaje(panel, 'Cargando...', 'estado');
  try {
    const resp = await fetch(url, { headers: { Accept: 'application/json' } });

    // El .catch(() => null) cubre las respuestas que no son JSON (una página de error de
    // Vercel, por ejemplo): en ese caso datos queda en null y el error usa el código HTTP.
    const datos = await resp.json().catch(() => null);

    // fetch no lanza error con un 404 o un 500: hay que revisar resp.ok a mano.
    // Si el endpoint mandó { error: "..." }, se muestra ese mensaje.
    if (!resp.ok) {
      const detalle = datos && datos.error ? datos.error : `HTTP ${resp.status}`;
      throw new Error(detalle);
    }

    // Se valida el formato antes de dibujar: la respuesta debe ser un arreglo de filas.
    if (!Array.isArray(datos)) throw new Error('La respuesta no tiene el formato esperado');

    mostrarDatos(datos, panel);
    return true;
  } catch (err) {
    mostrarMensaje(panel, `No se pudieron cargar los datos: ${err.message}`, 'error');
    return false;
  }
}

// --- Pestañas ---
// Siguen el patrón de accesibilidad ARIA para pestañas: cada botón tiene role="tab" y
// apunta a su panel con aria-controls. Así el teclado y los lectores de pantalla las entienden.
const pestanas = Array.from(document.querySelectorAll('[role="tab"]'));

// Ids de los paneles que ya cargaron bien (o están cargando), para no repetir el fetch
// cada vez que el usuario cambia de pestaña.
const cargados = new Set();

// Deja una pestaña como activa y oculta las demás. darFoco se usa al navegar con teclado,
// para que el foco acompañe a la pestaña elegida.
function activar(pestana, darFoco) {
  for (const p of pestanas) {
    const activa = p === pestana;
    p.setAttribute('aria-selected', String(activa));
    // tabIndex 0 solo en la activa: con Tab se entra al grupo de pestañas una vez,
    // y dentro de él se mueve con las flechas.
    p.tabIndex = activa ? 0 : -1;
    document.getElementById(p.getAttribute('aria-controls')).hidden = !activa;
  }
  if (darFoco) pestana.focus();

  // Carga perezosa: cada pestaña pide sus datos la primera vez que se abre.
  // Así la pestaña de la base de datos no consulta nada hasta que alguien la necesita.
  const panel = document.getElementById(pestana.getAttribute('aria-controls'));
  if (!cargados.has(panel.id)) {
    // Se marca antes del fetch para que un doble clic rápido no lance dos peticiones.
    cargados.add(panel.id);
    // Si falla, se desmarca: al volver a abrir la pestaña se reintenta.
    cargarPanel(pestana.dataset.url, panel).then((ok) => {
      if (!ok) cargados.delete(panel.id);
    });
  }
}

pestanas.forEach((pestana, i) => {
  pestana.addEventListener('click', () => activar(pestana, false));

  // Navegación con teclado, como indica el patrón ARIA: flechas para ir a la anterior o a la
  // siguiente (con el módulo, la última da la vuelta a la primera), Inicio y Fin para los extremos.
  pestana.addEventListener('keydown', (e) => {
    let destino = null;
    if (e.key === 'ArrowRight') destino = pestanas[(i + 1) % pestanas.length];
    else if (e.key === 'ArrowLeft') destino = pestanas[(i - 1 + pestanas.length) % pestanas.length];
    else if (e.key === 'Home') destino = pestanas[0];
    else if (e.key === 'End') destino = pestanas[pestanas.length - 1];
    if (destino) {
      // Evita que la flecha o Inicio/Fin también desplacen la página.
      e.preventDefault();
      activar(destino, true);
    }
  });
});

// Al abrir la página se activa la primera pestaña, que dispara su carga.
activar(pestanas[0], false);