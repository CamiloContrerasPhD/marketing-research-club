#!/usr/bin/env node
/**
 * Revisa que la versión en inglés del sitio esté completa y al día con el español.
 *
 * Fuentes en español (el molde):
 *   - src/textos/es.json                    textos de la interfaz
 *   - src/data/profesores.json              cargo y frase de cada profesor visible
 *   - src/data/categorias-al-mercado.json   etiqueta, singular y descripción de cada categoría visible
 *   - src/data/comites-editoriales.json     nombre de cada cargo editorial
 *   - src/data/sessions.json                programa del semestre
 *   - src/data/al-mercado.json              fechaTexto de las apariciones publicadas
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
 * La lógica vive en scripts/traducciones-nucleo.mjs, que también usa el panel /admin.
 */
import { createHash } from 'node:crypto';
import { recolectarDe, renovarHuellas, revisarDe } from './traducciones-nucleo.mjs';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ruta = (raiz, r) => resolve(raiz, r);
const leer = (raiz, r) => JSON.parse(readFileSync(ruta(raiz, r), 'utf8').replace(/^﻿/, ''));

export const huella = (texto) => createHash('sha1').update(texto, 'utf8').digest('hex').slice(0, 10);

/** Lee del disco los archivos que necesita el núcleo. */
export function archivos(raiz = RAIZ) {
  const huellas = existsSync(ruta(raiz, 'src/textos/huellas.json')) ? leer(raiz, 'src/textos/huellas.json') : {};
  return {
    es: leer(raiz, 'src/textos/es.json'),
    en: leer(raiz, 'src/textos/en.json'),
    datos: leer(raiz, 'src/textos/en-datos.json'),
    profesores: leer(raiz, 'src/data/profesores.json'),
    categorias: leer(raiz, 'src/data/categorias-al-mercado.json'),
    comites: leer(raiz, 'src/data/comites-editoriales.json'),
    programa: leer(raiz, 'src/data/sessions.json'),
    alMercado: existsSync(ruta(raiz, 'src/data/al-mercado.json')) ? leer(raiz, 'src/data/al-mercado.json') : { apariciones: [] },
    huellas,
  };
}

export const recolectar = (raiz = RAIZ) => recolectarDe(archivos(raiz));
export const revisar = (raiz = RAIZ) => revisarDe(archivos(raiz), huella);

function guardarHuellas(raiz, huellas) {
  writeFileSync(ruta(raiz, 'src/textos/huellas.json'), `${JSON.stringify(huellas, null, 2)}\n`);
}

// Uso desde la terminal.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const { problemas, avisos, textos, huellas } = revisar();
  if (args[0] === '--vigente' || args[0] === '--revisadas') {
    const claves = args[0] === '--revisadas' ? Object.keys(textos) : args.slice(1);
    for (const c of claves) {
      if (!textos[c]) { console.error(`✖ ${c} no existe`); process.exitCode = 1; }
      else if (textos[c].es && !textos[c].en) { console.error(`✖ ${c} aún no tiene inglés`); process.exitCode = 1; }
    }
    guardarHuellas(RAIZ, renovarHuellas(textos, huellas, claves, huella));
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
