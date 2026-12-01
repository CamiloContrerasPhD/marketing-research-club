/**
 * Actualiza src/data/ciencia.json: las publicaciones de cada profesor según
 * OpenAlex (catálogo bibliográfico abierto).
 *
 * Qué profesor es quién lo dice src/data/profesores.json, en
 * `ciencia.openalex`: la lista de identificadores de autor (A…). Si OpenAlex
 * partió a una persona en dos registros, van los dos.
 *
 * Dos formas de correrlo:
 *
 *   OPENALEX_API_KEY=… node scripts/actualizar-ciencia.mjs
 *     Consulta la API. Desde febrero de 2026 OpenAlex exige clave; sin ella
 *     las peticiones caen en una bolsa anónima casi siempre agotada (429).
 *     En GitHub Actions la clave va como secreto OPENALEX_API_KEY.
 *
 *   node scripts/actualizar-ciencia.mjs --csv carpeta/
 *     Lee exportaciones CSV de OpenAlex, una por profesor (<slug>.csv).
 *
 * Sin clave ni carpeta no hace nada y deja el archivo como estaba: el sitio
 * nunca se queda sin publicaciones por una falla de red.
 *
 * Lo que es criterio editorial (ocultar una obra mal atribuida, elegir las
 * destacadas, sumar conferencias) NO va aquí sino en
 * src/data/ciencia-manual.json, que este script no toca.
 */
import { readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const RUTA_PROFESORES = join(RAIZ, 'src/data/profesores.json');
const RUTA_SALIDA = join(RAIZ, 'src/data/ciencia.json');
const RUTA_MANUAL = join(RAIZ, 'src/data/ciencia-manual.json');

/*
 * Precauciones (lo que se aprendió revisando los perfiles):
 *
 *  1. Caídas bruscas. Si a un profesor le llegan menos del 80 % de las obras
 *     que tenía, se conserva su versión anterior: suele ser una falla de
 *     OpenAlex o un registro de autor fusionado o borrado.
 *  2. Obras ajenas. Una obra nueva más antigua que la obra más antigua ya
 *     revisada del profesor se retiene (no se publica) y se avisa: así entró
 *     una reseña de 1988 que no era de Andrés. Para publicarla, se agrega su
 *     id o su título a "aceptar" en ciencia-manual.json.
 *  3. Repositorio en vez de revista. Se avisa cuando una obra trae como
 *     revista un repositorio ("White Rose Research Online", "HAL"…) y no
 *     tiene arreglo en "corregir".
 *  4. Registros de autor partidos. Con la API, se buscan registros de autor
 *     con el mismo nombre que no están en "ciencia.openalex" y que comparten
 *     coautores con el profesor o son de la Universidad de los Andes. No se
 *     suman solos (OpenAlex también mezcla personas): se avisa para revisarlos.
 *
 * Los avisos salen en la consola y, en GitHub Actions, en el resumen de la
 * ejecución (pestaña Actions → la ejecución → Summary).
 */
const REPOSITORIO = /research online|ecommons|\bhal\b|instname|repositori|eprints|zenodo|ssrn|dspace|handle\.net/i;
const avisos = [];
const avisar = (texto) => {
  avisos.push(texto);
  console.warn(`! ${texto}`);
};
const claveTitulo = (s) => normalizar(s).replace(/ /g, '');


/** Tipos de OpenAlex → grupos que muestra el sitio. Lo que no está, no se publica. */
const GRUPO = {
  article: 'articulo',
  review: 'articulo',
  letter: 'articulo',
  'data-paper': 'articulo',
  book: 'libro',
  'book-chapter': 'libro',
  'conference-paper': 'conferencia',
  'conference-abstract': 'conferencia',
  editorial: 'editorial',
  'book-review': 'editorial',
};
/** Si una obra aparece dos veces (artículo y capítulo), gana la de menor número. */
const PRIORIDAD = { articulo: 0, libro: 1, conferencia: 2, editorial: 3 };

const normalizar = (t) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

function depurar(obras) {
  const porTitulo = new Map();
  for (const o of obras) {
    const grupo = GRUPO[o.tipoOpenAlex];
    if (!grupo || !o.titulo || !o.anio) continue;
    const clave = normalizar(o.titulo).replace(/ a dataset$/, '');
    const previa = porTitulo.get(clave);
    const nueva = { ...o, tipo: grupo };
    if (
      !previa ||
      PRIORIDAD[grupo] < PRIORIDAD[previa.tipo] ||
      (PRIORIDAD[grupo] === PRIORIDAD[previa.tipo] && o.citas > previa.citas)
    ) {
      porTitulo.set(clave, nueva);
    }
  }
  return [...porTitulo.values()]
    .map(({ tipoOpenAlex: _omitido, ...resto }) => resto)
    .sort((a, b) => b.anio - a.anio || b.citas - a.citas);
}

/* ------------------------------------------------------------- fuentes */

async function desdeApi(ids, clave) {
  const obras = [];
  let cursor = '*';
  while (cursor) {
    const url =
      'https://api.openalex.org/works?' +
      new URLSearchParams({
        filter: `authorships.author.id:${ids.join('|')}`,
        'per-page': '200',
        cursor,
        select: 'id,doi,display_name,publication_year,type,cited_by_count,authorships,primary_location,open_access',
        api_key: clave,
      });
    const r = await fetch(url);
    if (!r.ok) throw new Error(`OpenAlex respondió ${r.status}`);
    const d = await r.json();
    for (const w of d.results) {
      obras.push({
        id: w.id.replace('https://openalex.org/', ''),
        titulo: w.display_name,
        anio: w.publication_year,
        tipoOpenAlex: w.type,
        revista: w.primary_location?.source?.display_name ?? '',
        doi: w.doi ?? '',
        autores: w.authorships.map((a) => a.author.display_name),
        citas: w.cited_by_count ?? 0,
        abierto: Boolean(w.open_access?.is_oa),
      });
    }
    cursor = d.meta.next_cursor;
  }
  return obras;
}

function parsearCsv(texto) {
  const filas = [];
  let fila = [];
  let celda = '';
  let comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') {
        celda += '"';
        i++;
      } else if (c === '"') comillas = false;
      else celda += c;
    } else if (c === '"') comillas = true;
    else if (c === ',') {
      fila.push(celda);
      celda = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      fila.push(celda);
      filas.push(fila);
      fila = [];
      celda = '';
    } else celda += c;
  }
  if (celda || fila.length) filas.push([...fila, celda]);
  return filas.filter((f) => f.some((v) => v.trim()));
}

function desdeCsv(ruta) {
  const [cab, ...filas] = parsearCsv(readFileSync(ruta, 'utf8').replace(/^﻿/, ''));
  return filas.map((f) => {
    const v = Object.fromEntries(cab.map((h, i) => [h, f[i] ?? '']));
    return {
      id: v.id,
      titulo: v.titulo,
      anio: Number(v.anio),
      tipoOpenAlex: v.tipo,
      revista: v.revista,
      doi: v.doi,
      autores: v.autores.split(';').map((a) => a.trim()).filter(Boolean),
      citas: Number(v.citas) || 0,
      abierto: v.acceso_abierto === 'True',
    };
  });
}

/** Registros de autor con el mismo nombre que parecen ser el mismo profesor. */
async function buscarRegistrosPartidos(p, ids, obras, clave) {
  const coautores = new Set(
    obras.flatMap((o) => o.autores).map((a) => claveTitulo(a)),
  );
  const nombres = [...new Set([p.nombre, p.ciencia?.nombreCita].filter(Boolean))];
  const vistos = new Set(ids);
  for (const nombre of nombres) {
    const url =
      'https://api.openalex.org/authors?' +
      new URLSearchParams({ search: nombre, 'per-page': '25', select: 'id,display_name,works_count,last_known_institutions', api_key: clave });
    const r = await fetch(url);
    if (!r.ok) return;
    for (const a of (await r.json()).results) {
      const id = a.id.replace('https://openalex.org/', '');
      if (vistos.has(id)) continue;
      vistos.add(id);
      const uniandes = (a.last_known_institutions ?? []).some((i) => /universidad de los andes/i.test(i.display_name));
      const rw = await fetch(
        'https://api.openalex.org/works?' +
          new URLSearchParams({ filter: `authorships.author.id:${id}`, 'per-page': '50', select: 'display_name,authorships', api_key: clave }),
      );
      if (!rw.ok) continue;
      const trabajos = (await rw.json()).results;
      const compartidos = trabajos.filter((w) =>
        w.authorships.some((x) => x.author.id !== a.id && coautores.has(claveTitulo(x.author.display_name))),
      );
      if (uniandes || compartidos.length) {
        avisar(
          `${p.nombre}: posible registro partido ${id} ("${a.display_name}", ${a.works_count} obras${uniandes ? ', Uniandes' : ''}` +
            `${compartidos.length ? `, comparte coautores en "${compartidos[0].display_name}"` : ''}). Si es suyo, agréguelo a ciencia.openalex.`,
        );
      }
    }
  }
}

/* ------------------------------------------------------------- principal */

const clave = process.env.OPENALEX_API_KEY;
const iCsv = process.argv.indexOf('--csv');
const carpetaCsv = iCsv > -1 ? process.argv[iCsv + 1] : '';

if (!clave && !carpetaCsv) {
  console.log('· Sin OPENALEX_API_KEY ni --csv: ciencia.json se deja como está.');
  process.exit(0);
}

const { profesores } = JSON.parse(readFileSync(RUTA_PROFESORES, 'utf8'));
// ciencia-manual.json guarda una lista por profesor y "corregir" como lista de { obra, … }.
const manualArchivo = existsSync(RUTA_MANUAL) ? JSON.parse(readFileSync(RUTA_MANUAL, 'utf8')) : { profesores: [] };
const manual = {
  profesores: Object.fromEntries(
    (manualArchivo.profesores ?? []).map(({ slug, corregir, ...resto }) => [
      slug,
      { ...resto, corregir: Object.fromEntries((corregir ?? []).map(({ obra, ...c }) => [obra, c])) },
    ]),
  ),
};
const previo = existsSync(RUTA_SALIDA) ? JSON.parse(readFileSync(RUTA_SALIDA, 'utf8')) : { profesores: {} };
const salida = {
  _instrucciones:
    'Archivo GENERADO por scripts/actualizar-ciencia.mjs desde OpenAlex. No se edita a mano: los cambios se pierden en la próxima actualización. Para ocultar una obra mal atribuida, elegir destacadas o sumar conferencias, edita src/data/ciencia-manual.json.',
  fuente: 'OpenAlex',
  actualizado: new Date().toISOString().slice(0, 10),
  profesores: {},
};

let fallas = 0;
for (const p of profesores) {
  const ids = p.ciencia?.openalex ?? [];
  if (!ids.length) continue;
  try {
    const crudas = clave
      ? await desdeApi(ids, clave)
      : existsSync(join(carpetaCsv, `${p.slug}.csv`))
        ? desdeCsv(join(carpetaCsv, `${p.slug}.csv`))
        : null;
    if (!crudas) throw new Error('no hay CSV para este profesor');
    const nuevas = depurar(crudas);
    const anteriores = previo.profesores?.[p.slug]?.publicaciones ?? [];
    const m = manual.profesores?.[p.slug] ?? {};
    const marcada = (lista, o) =>
      (lista ?? []).some((k) => k === o.id || (o.doi && k === o.doi) || claveTitulo(k) === claveTitulo(o.titulo));

    // 1. Caídas bruscas
    if (anteriores.length >= 5 && nuevas.length < anteriores.length * 0.8) {
      throw new Error(`llegaron ${nuevas.length} obras y había ${anteriores.length}; puede ser una falla de OpenAlex`);
    }

    // 2. Obras nuevas más antiguas que todo lo revisado
    const yaVistas = new Set(anteriores.map((o) => o.id));
    const piso = anteriores.length ? Math.min(...anteriores.map((o) => o.anio)) : -Infinity;
    const publicables = nuevas.filter((o) => {
      if (yaVistas.has(o.id) || o.anio >= piso || marcada(m.aceptar, o) || marcada(m.ocultar, o)) return true;
      avisar(`${p.nombre}: se retiene "${o.titulo}" (${o.anio}, ${o.id}); es anterior a todo lo revisado. Si es suya, agréguela a "aceptar".`);
      return false;
    });

    // 3. Repositorio en vez de revista
    publicables
      .filter((o) => REPOSITORIO.test(o.revista) && !Object.keys(m.corregir ?? {}).some((k) => marcada([k], o)) && !marcada(m.ocultar, o))
      .forEach((o) => avisar(`${p.nombre}: "${o.titulo}" (${o.id}) trae como revista "${o.revista}". Si se publicó en una revista, agréguela en "corregir".`));

    // 4. Registros de autor partidos
    if (clave) await buscarRegistrosPartidos(p, ids, publicables, clave);

    salida.profesores[p.slug] = { openalex: ids, publicaciones: publicables };
    console.log(`✓ ${p.nombre}: ${publicables.length} publicaciones`);
  } catch (e) {
    fallas++;
    // Ante una falla se conserva lo que había para ese profesor.
    if (previo.profesores?.[p.slug]) salida.profesores[p.slug] = previo.profesores[p.slug];
    avisar(`${p.nombre}: ${e.message}. Se conserva la versión anterior.`);
  }
}

const conIds = profesores.filter((p) => p.ciencia?.openalex?.length).length;
if (fallas === conIds) {
  console.warn('\nNingún profesor se pudo actualizar: ciencia.json se deja como estaba.');
  process.exit(0);
}
// La fecha solo avanza si todo salió bien; si no, refleja la última vez completa.
if (fallas) salida.actualizado = previo.actualizado ?? salida.actualizado;
writeFileSync(RUTA_SALIDA, `${JSON.stringify(salida, null, 2)}\n`);
console.log(`\nciencia.json actualizado (${fallas} falla(s), ${avisos.length} aviso(s)).`);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `## Publicaciones (OpenAlex)\n\n${fallas} falla(s), ${avisos.length} aviso(s).\n\n` +
      (avisos.length ? avisos.map((a) => `- ${a}`).join('\n') + '\n' : 'Sin avisos.\n'),
  );
}
