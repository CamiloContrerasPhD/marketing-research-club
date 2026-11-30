#!/usr/bin/env node
/**
 * Revisa que la versión en inglés del sitio esté completa y al día con el español.
 *
 * Fuentes en español (el molde):
 *   - src/textos/es.json                    textos de la interfaz
 *   - src/data/profesores.json              cargo y frase de cada profesor visible
 *   - src/data/categorias-al-mercado.json   etiqueta, singular y descripción de cada categoría visible
 *   - src/data/comites-editoriales.json     nombre de cada cargo editorial
 *   - src/data/sessions.json                programa del semestre: día, horario, lugar, ranking,
 *                                           fases y cada sesión (título, fecha, hora, salón, ponente, descripción)
 *   - src/data/al-mercado.csv               fecha_texto de las filas publicadas
 * Traducciones:
 *   - src/textos/en.json                    interfaz
 *   - src/textos/en-datos.json              datos
 * Huellas:
 *   - src/textos/huellas.json               por cada texto, la huella del español del que salió su inglés
 *
 * Uso:
 *   npm run traducciones                         informe; termina con error si algo falta o quedó viejo
 *   npm run traducciones -- --vigente <clave…>   el inglés de esas claves sigue valiendo: renueva su huella
 *   npm run traducciones -- --revisadas          renueva todas las huellas (solo después de revisar todo)
 *
 * La compilación (plugins/sitio.ts) llama a revisar() y se detiene si hay problemas.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ruta = (raiz, r) => resolve(raiz, r);
const leer = (raiz, r) => JSON.parse(readFileSync(ruta(raiz, r), 'utf8').replace(/^﻿/, ''));

export const huella = (texto) => createHash('sha1').update(texto, 'utf8').digest('hex').slice(0, 10);
const espacios = (texto) => [...texto.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

/** { "a.b": "texto" } a partir de un objeto anidado; omite las claves que empiezan con "_". */
function aplanar(obj, prefijo = '', salida = {}) {
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('_')) continue;
    const clave = prefijo ? `${prefijo}.${k}` : k;
    if (v && typeof v === 'object') aplanar(v, clave, salida);
    else salida[clave] = String(v ?? '');
  }
  return salida;
}

/** Lector mínimo de CSV con comillas (el mismo formato que exporta Excel). */
function filasCsv(texto) {
  const filas = [];
  let fila = [];
  let celda = '';
  let comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') { celda += '"'; i++; }
      else if (c === '"') comillas = false;
      else celda += c;
    } else if (c === '"') comillas = true;
    else if (c === ',' || c === ';') { fila.push(celda); celda = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      fila.push(celda); filas.push(fila); fila = []; celda = '';
    } else celda += c;
  }
  if (celda || fila.length) { fila.push(celda); filas.push(fila); }
  const [cab, ...resto] = filas.filter((f) => f.some((x) => x.trim()));
  return resto.map((f) => Object.fromEntries(cab.map((h, i) => [h.trim(), (f[i] ?? '').trim()])));
}

/** Todos los textos a traducir: { clave: { es, en } }. */
export function recolectar(raiz = RAIZ) {
  const textos = {};
  const es = aplanar(leer(raiz, 'src/textos/es.json'));
  const en = aplanar(leer(raiz, 'src/textos/en.json'));
  for (const [k, v] of Object.entries(es)) textos[`ui.${k}`] = { es: v, en: en[k] };
  const sobrantes = Object.keys(en).filter((k) => !(k in es)).map((k) => `ui.${k}`);

  const datos = leer(raiz, 'src/textos/en-datos.json');
  const { profesores } = leer(raiz, 'src/data/profesores.json');
  for (const p of profesores.filter((x) => x.visible !== false)) {
    for (const campo of ['cargo', 'frase']) {
      if (p[campo]) textos[`profesores.${p.slug}.${campo}`] = { es: p[campo], en: datos.profesores?.[p.slug]?.[campo] };
    }
  }
  const { categorias } = leer(raiz, 'src/data/categorias-al-mercado.json');
  for (const c of categorias.filter((x) => x.visible !== false)) {
    for (const campo of ['etiqueta', 'singular', 'descripcion']) {
      if (c[campo]) textos[`categorias.${c.id}.${campo}`] = { es: c[campo], en: datos.categorias?.[c.id]?.[campo] };
    }
  }
  const frases = new Set();
  const comites = leer(raiz, 'src/data/comites-editoriales.json');
  comites.revistas.forEach((r) => r.cargos.forEach((c) => c.url && frases.add(c.rol)));
  const programa = leer(raiz, 'src/data/sessions.json');
  const sumar = (...valores) => valores.forEach((v) => typeof v === 'string' && v.trim() && frases.add(v.trim()));
  sumar(programa.programa.dia, programa.programa.horario, programa.programa.lugar, programa.ranking.fuente);
  programa.ranking.posiciones.forEach((r) => sumar(r.donde));
  for (const fase of programa.fases) {
    sumar(fase.nombre, fase.subtitulo);
    fase.sesiones.forEach((s) => sumar(s.titulo, s.fecha, s.hora, s.salon, s.ponente, s.descripcion));
  }
  const csv = ruta(raiz, 'src/data/al-mercado.csv');
  if (existsSync(csv)) {
    filasCsv(readFileSync(csv, 'utf8').replace(/^﻿/, ''))
      .filter((f) => /^s[ií]$/i.test(f.publicar ?? '') && f.fecha_texto)
      .forEach((f) => frases.add(f.fecha_texto));
  }
  for (const f of frases) textos[`frases.${f}`] = { es: f, en: datos.frases?.[f] };
  return { textos, sobrantes };
}

/** Problemas que impiden publicar y avisos que no. */
export function revisar(raiz = RAIZ) {
  const { textos, sobrantes } = recolectar(raiz);
  const huellas = existsSync(ruta(raiz, 'src/textos/huellas.json')) ? leer(raiz, 'src/textos/huellas.json') : {};
  const faltan = [];
  const viejas = [];
  const espaciosMal = [];
  for (const [clave, { es, en }] of Object.entries(textos)) {
    if (es && !en) { faltan.push(clave); continue; }
    if (!es && !en) continue;
    if (espacios(es) !== espacios(en)) espaciosMal.push(`${clave}: el español usa {${espacios(es)}} y el inglés {${espacios(en)}}`);
    if (huellas[clave] !== huella(es)) viejas.push(clave);
  }
  const problemas = [
    ...faltan.map((c) => `falta el inglés de ${c}`),
    ...viejas.map((c) =>
      huellas[c]
        ? `el español de ${c} cambió desde que se tradujo: revise el inglés y luego márquelo con --vigente "${c}"`
        : `${c} es nuevo: revise el inglés y márquelo con --vigente "${c}"`,
    ),
    ...espaciosMal,
  ];
  const avisos = sobrantes.map((c) => `${c} está en en.json pero ya no en es.json: se puede borrar`);
  return { problemas, avisos, textos, huellas };
}

function guardarHuellas(raiz, huellas) {
  const ordenadas = Object.fromEntries(Object.entries(huellas).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(ruta(raiz, 'src/textos/huellas.json'), `${JSON.stringify(ordenadas, null, 2)}\n`);
}

// Uso desde la terminal.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const { problemas, avisos, textos, huellas } = revisar();
  if (args[0] === '--vigente' || args[0] === '--revisadas') {
    const claves = args[0] === '--revisadas' ? Object.keys(textos) : args.slice(1);
    const nuevas = { ...huellas };
    for (const c of claves) {
      if (!textos[c]) { console.error(`✖ ${c} no existe`); process.exitCode = 1; continue; }
      if (textos[c].es && !textos[c].en) { console.error(`✖ ${c} aún no tiene inglés`); process.exitCode = 1; continue; }
      nuevas[c] = huella(textos[c].es);
    }
    // Las huellas de textos que ya no existen se descartan.
    for (const c of Object.keys(nuevas)) if (!textos[c]) delete nuevas[c];
    guardarHuellas(RAIZ, nuevas);
    console.log(`✓ Huellas actualizadas (${claves.length}).`);
  } else {
    avisos.forEach((a) => console.log(`! ${a}`));
    if (problemas.length) {
      console.error(`✖ Traducciones pendientes (${problemas.length}):`);
      problemas.forEach((p) => console.error(`  · ${p}`));
      process.exitCode = 1;
    } else console.log(`✓ Inglés completo y al día (${Object.keys(textos).length} textos).`);
  }
}
