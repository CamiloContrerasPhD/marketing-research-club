/**
 * Revisión de traducciones en el navegador: la misma regla que la
 * compilación (scripts/traducciones-nucleo.mjs) sobre los archivos de una
 * rama, y la escritura del inglés corregido en en.json o en-datos.json.
 */
import { recolectarDe, renovarHuellas, revisarDe, type Archivos, type Textos } from '../../scripts/traducciones-nucleo.mjs';

type Obj = Record<string, unknown>;

export const RUTAS = {
  es: 'src/textos/es.json',
  en: 'src/textos/en.json',
  datos: 'src/textos/en-datos.json',
  profesores: 'src/data/profesores.json',
  categorias: 'src/data/categorias-al-mercado.json',
  comites: 'src/data/comites-editoriales.json',
  programa: 'src/data/sessions.json',
  alMercado: 'src/data/al-mercado.json',
  huellas: 'src/textos/huellas.json',
} as const;

/** SHA-1 en hexadecimal, primeros 10 caracteres (igual que en Node). */
async function sha1(texto: string) {
  const bytes = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(texto));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 10);
}

/** Las huellas se calculan antes (son asíncronas) y el núcleo las consulta. */
async function tablaDeHuellas(textos: Textos) {
  const tabla = new Map<string, string>();
  await Promise.all(Object.values(textos).map(async ({ es }) => tabla.set(es, await sha1(es))));
  return (texto: string) => tabla.get(texto) ?? '';
}

export async function revisarArchivos(a: Archivos) {
  const { textos } = recolectarDe(a);
  const huella = await tablaDeHuellas(textos);
  return { ...revisarDe(a, huella), huella };
}

/** Motivo legible. */
export const MOTIVO = {
  falta: 'Falta el inglés',
  cambio: 'El español cambió',
  nuevo: 'Texto nuevo',
} as const;

/** Escribe el inglés de una clave en el archivo que corresponde. */
function escribirIngles(a: Archivos, clave: string, en: string, es: string) {
  if (clave.startsWith('ui.')) {
    const partes = clave.slice(3).split('.');
    let nodo = a.en as Obj;
    partes.slice(0, -1).forEach((p) => {
      if (nodo[p] === undefined || nodo[p] === null) nodo[p] = /^\d+$/.test(p) ? [] : {};
      nodo = nodo[p] as Obj;
    });
    nodo[partes.at(-1)!] = en;
    return;
  }
  const datos = a.datos as { profesores?: Obj[]; categorias?: Obj[]; frases?: Obj[] };
  if (clave.startsWith('frases.')) {
    datos.frases ??= [];
    const f = datos.frases.find((x) => String(x.es).trim() === es.trim());
    if (f) f.en = en;
    else datos.frases.push({ es, en });
    return;
  }
  const [grupo, id, campo] = clave.split('.');
  if (grupo === 'profesores' || grupo === 'categorias') {
    const campoId = grupo === 'profesores' ? 'slug' : 'id';
    const lista = (datos[grupo] ??= []);
    let fila = lista.find((x) => x[campoId] === id);
    if (!fila) {
      fila = { [campoId]: id };
      lista.push(fila);
    }
    fila[campo] = en;
  }
}

/**
 * Aplica el inglés revisado y renueva las huellas de esas claves. Devuelve
 * los archivos que cambiaron (ruta → contenido nuevo).
 */
export async function aplicarRevision(a: Archivos, revisados: { clave: string; en: string }[]) {
  const copia = structuredClone(a) as Archivos;
  const { textos } = recolectarDe(copia);
  for (const r of revisados) {
    const t = textos[r.clave];
    if (t) escribirIngles(copia, r.clave, r.en.trim(), t.es);
  }
  const nuevos = recolectarDe(copia);
  const huella = await tablaDeHuellas(nuevos.textos);
  copia.huellas = renovarHuellas(nuevos.textos, copia.huellas, revisados.map((r) => r.clave), huella);
  const texto = (o: unknown) => `${JSON.stringify(o, null, 2)}\n`;
  const cambios: { ruta: string; texto: string }[] = [];
  if (JSON.stringify(copia.en) !== JSON.stringify(a.en)) cambios.push({ ruta: RUTAS.en, texto: texto(copia.en) });
  if (JSON.stringify(copia.datos) !== JSON.stringify(a.datos)) cambios.push({ ruta: RUTAS.datos, texto: texto(copia.datos) });
  if (JSON.stringify(copia.huellas) !== JSON.stringify(a.huellas)) cambios.push({ ruta: RUTAS.huellas, texto: texto(copia.huellas) });
  return cambios;
}
