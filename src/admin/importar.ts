/**
 * Importar JSON a un archivo de datos, en dos modos:
 *
 * - agregar: suma los elementos nuevos y no toca los que ya existen (los
 *   reconoce por su clave: slug, id, título…). En los destinos con una lista
 *   interna (sesiones de una fase, publicaciones de un profesor) también suma
 *   los elementos internos nuevos de un elemento que ya existe.
 * - reemplazar: el archivo queda con lo que se sube. Antes de guardar se
 *   muestra qué se agrega, qué cambia (y en qué campos) y qué se elimina.
 *
 * Sin acceso a red ni a la página: recibe el archivo actual y el subido y
 * devuelve el resultado con su informe. Lo usa src/admin/herramientas.ts.
 */

type Obj = Record<string, unknown>;

export interface Destino {
  id: string;
  etiqueta: string;
  ruta: string;
  /** Lista del archivo que se importa. */
  lista: string;
  clave: (x: Obj) => string;
  nombre: (x: Obj) => string;
  requeridos: string[];
  /** Lista interna que el modo agregar completa en elementos existentes. */
  anidada?: { lista: string; clave: (x: Obj) => string; nombre: (x: Obj) => string };
  /** Validación extra de un elemento; devuelve los problemas. */
  validar?: (x: Obj, contexto: Contexto) => string[];
  ayuda: string;
}

export interface Contexto {
  profesores: Set<string>;
  categorias: Set<string>;
  temas: Set<string>;
}

const norm = (v: unknown) =>
  String(v ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ');

const profesorExiste = (campo: string) => (x: Obj, c: Contexto) =>
  x[campo] && !c.profesores.has(String(x[campo])) ? [`el profesor "${x[campo]}" no está en profesores.json`] : [];

export const DESTINOS: Destino[] = [
  {
    id: 'al-mercado',
    etiqueta: 'Al mercado: apariciones',
    ruta: 'src/data/al-mercado.json',
    lista: 'apariciones',
    clave: (x) => `${norm(x.profesor)}|${norm(x.fecha)}|${norm(x.titulo)}`,
    nombre: (x) => `${x.fecha ?? '?'} · ${x.titulo ?? '(sin título)'}`,
    requeridos: ['profesor', 'fecha', 'categoria', 'medio', 'titulo'],
    validar: (x, c) => [
      ...profesorExiste('profesor')(x, c),
      ...(typeof x.publicar !== 'boolean' ? ['"publicar" debe ser true o false'] : []),
      ...(!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(String(x.fecha ?? '')) ? [`"fecha" debe ser AAAA, AAAA-MM o AAAA-MM-DD`] : []),
      ...(x.categoria && !c.categorias.has(String(x.categoria)) ? [`la categoría "${x.categoria}" no existe`] : []),
      ...((Array.isArray(x.temas) ? x.temas : []) as string[])
        .filter((t) => !c.temas.has(t))
        .map((t) => `el tema "${t}" no está en el catálogo`),
      ...(x.url && !/^https?:\/\//.test(String(x.url)) ? ['"url" debe empezar por https://'] : []),
    ],
    ayuda: 'Clave: profesor + fecha + título.',
  },
  {
    id: 'ciencia-manual',
    etiqueta: 'Ciencia: publicaciones manuales',
    ruta: 'src/data/ciencia-manual.json',
    lista: 'profesores',
    clave: (x) => String(x.slug ?? ''),
    nombre: (x) => String(x.slug ?? '?'),
    requeridos: ['slug'],
    anidada: {
      lista: 'extras',
      clave: (x) => norm(x.titulo),
      nombre: (x) => `${x.anio ?? '?'} · ${x.titulo ?? '(sin título)'}`,
    },
    validar: (x, c) => [
      ...profesorExiste('slug')(x, c),
      ...((Array.isArray(x.extras) ? x.extras : []) as Obj[]).flatMap((e) => [
        ...(!e.titulo || !e.anio ? [`una publicación sin título o año`] : []),
        ...(!e.url && !e.doi ? [`«${String(e.titulo ?? '').slice(0, 40)}» no tiene enlace ni DOI: no se publicará`] : []),
      ]),
    ],
    ayuda: 'Clave: slug del profesor. En modo agregar se suman sus publicaciones nuevas (por título).',
  },
  {
    id: 'agenda',
    etiqueta: 'Agenda del semestre',
    ruta: 'src/data/sessions.json',
    lista: 'fases',
    clave: (x) => norm(x.nombre),
    nombre: (x) => `${x.nombre ?? '?'} · ${x.subtitulo ?? ''}`,
    requeridos: ['nombre', 'subtitulo', 'icono', 'acento', 'sesiones'],
    anidada: {
      lista: 'sesiones',
      clave: (x) => String(x.semana ?? ''),
      nombre: (x) => `Semana ${x.semana ?? '?'}: ${x.titulo ?? ''}`,
    },
    ayuda: 'Clave: nombre de la fase; dentro, el número de semana. En modo reemplazar también se reemplazan "programa" y "ranking" si vienen en el archivo.',
  },
  {
    id: 'comites',
    etiqueta: 'Comités editoriales',
    ruta: 'src/data/comites-editoriales.json',
    lista: 'revistas',
    clave: (x) => `${norm(x.revista)}|${norm(x.numero)}`,
    nombre: (x) => `${x.revista ?? '?'}${x.numero ? ` · ${x.numero}` : ''}`,
    requeridos: ['revista', 'editorial', 'tipo', 'cargos'],
    validar: (x, c) => ((Array.isArray(x.cargos) ? x.cargos : []) as Obj[]).flatMap((k) => profesorExiste('profesor')(k, c)),
    ayuda: 'Clave: revista (y número especial, si lo tiene).',
  },
  {
    id: 'aliados',
    etiqueta: 'Aliados',
    ruta: 'src/data/aliados.json',
    lista: 'aliados',
    clave: (x) => norm(x.nombre),
    nombre: (x) => String(x.nombre ?? '?'),
    requeridos: ['nombre', 'logo'],
    ayuda: 'Clave: nombre. El logo es una ruta dentro de public/ (súbalo desde el panel).',
  },
  {
    id: 'profesores',
    etiqueta: 'Profesores',
    ruta: 'src/data/profesores.json',
    lista: 'profesores',
    clave: (x) => String(x.slug ?? ''),
    nombre: (x) => String(x.nombre ?? x.slug ?? '?'),
    requeridos: ['slug', 'nombre', 'cargo', 'frase'],
    validar: (x) => (x.slug && !/^[a-z0-9-]+$/.test(String(x.slug)) ? ['"slug" solo admite minúsculas, números y guiones'] : []),
    ayuda: 'Clave: slug.',
  },
  {
    id: 'temas',
    etiqueta: 'Catálogo de temas',
    ruta: 'src/data/profesores.json',
    lista: 'temas',
    clave: (x) => String(x.id ?? ''),
    nombre: (x) => `${x.etiqueta ?? '?'} (${x.id ?? '?'})`,
    requeridos: ['id', 'etiqueta'],
    ayuda: 'Clave: id.',
  },
  {
    id: 'categorias',
    etiqueta: 'Al mercado: categorías',
    ruta: 'src/data/categorias-al-mercado.json',
    lista: 'categorias',
    clave: (x) => String(x.id ?? ''),
    nombre: (x) => String(x.etiqueta ?? x.id ?? '?'),
    requeridos: ['id', 'etiqueta', 'singular', 'descripcion', 'acento', 'icono'],
    ayuda: 'Clave: id.',
  },
  {
    id: 'frases',
    etiqueta: 'Traducciones de datos: frases',
    ruta: 'src/textos/en-datos.json',
    lista: 'frases',
    clave: (x) => String(x.es ?? '').trim(),
    nombre: (x) => `${String(x.es ?? '').slice(0, 60)} → ${String(x.en ?? '').slice(0, 60)}`,
    requeridos: ['es', 'en'],
    ayuda: 'Clave: el texto en español. Después, marque las frases como revisadas en la pestaña Traducciones.',
  },
];

export type Modo = 'agregar' | 'reemplazar';

export interface Informe {
  nuevos: string[];
  /** agregar: existentes que no se tocan; reemplazar: existentes sin cambios. */
  iguales: string[];
  /** reemplazar: existentes que cambian y en qué campos. */
  cambian: { nombre: string; campos: string[] }[];
  /** reemplazar: los que ya no estarán. */
  eliminados: string[];
  /** agregar: elementos internos nuevos dentro de existentes. */
  internosNuevos: string[];
  /** Otras partes del archivo que cambian (reemplazar). */
  otrasPartes: string[];
  problemas: string[];
  duplicados: string[];
}

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Saca la lista del JSON subido: el archivo completo o solo la lista. */
export function listaSubida(destino: Destino, subido: unknown): { lista: Obj[]; resto: Obj } {
  if (Array.isArray(subido)) return { lista: subido as Obj[], resto: {} };
  if (subido && typeof subido === 'object' && Array.isArray((subido as Obj)[destino.lista])) {
    const { [destino.lista]: lista, ...resto } = subido as Obj;
    return { lista: lista as Obj[], resto };
  }
  throw new Error(
    `El JSON debe ser una lista de elementos o un objeto con la lista "${destino.lista}" (como el archivo ${destino.ruta}).`,
  );
}

/** Calcula el archivo resultante y su informe. No modifica `actual`. */
export function combinar(destino: Destino, actual: Obj, subido: unknown, modo: Modo, contexto: Contexto) {
  const { lista: nuevaLista, resto } = listaSubida(destino, subido);
  const listaActual = (Array.isArray(actual[destino.lista]) ? actual[destino.lista] : []) as Obj[];
  const porClave = new Map(listaActual.map((x) => [destino.clave(x), x]));
  const informe: Informe = {
    nuevos: [],
    iguales: [],
    cambian: [],
    eliminados: [],
    internosNuevos: [],
    otrasPartes: [],
    problemas: [],
    duplicados: [],
  };

  // Validación de lo subido.
  const vistas = new Set<string>();
  nuevaLista.forEach((x, i) => {
    if (!x || typeof x !== 'object' || Array.isArray(x)) {
      informe.problemas.push(`elemento ${i + 1}: no es un objeto`);
      return;
    }
    const k = destino.clave(x);
    const cual = destino.nombre(x);
    if (!k.replace(/\|/g, '')) informe.problemas.push(`elemento ${i + 1}: no tiene los campos de su clave (${destino.ayuda})`);
    if (vistas.has(k)) informe.duplicados.push(cual);
    vistas.add(k);
    const faltan = destino.requeridos.filter((c) => x[c] === undefined || x[c] === null || x[c] === '');
    if (faltan.length) informe.problemas.push(`${cual}: faltan ${faltan.join(', ')}`);
    destino.validar?.(x, contexto).forEach((p) => informe.problemas.push(`${cual}: ${p}`));
  });
  if (informe.duplicados.length) {
    informe.problemas.push(`hay elementos repetidos en el archivo subido: ${informe.duplicados.join('; ')}`);
  }

  let resultadoLista: Obj[];
  const resultado: Obj = { ...actual };

  if (modo === 'agregar') {
    resultadoLista = listaActual.map((x) => ({ ...x }));
    const indice = new Map(resultadoLista.map((x, i) => [destino.clave(x), i]));
    for (const x of nuevaLista) {
      const k = destino.clave(x);
      if (!indice.has(k)) {
        informe.nuevos.push(destino.nombre(x));
        indice.set(k, resultadoLista.length);
        resultadoLista.push(x);
        continue;
      }
      informe.iguales.push(destino.nombre(x));
      // Lista interna: se suman los elementos internos nuevos.
      const a = destino.anidada;
      if (a && Array.isArray(x[a.lista])) {
        const existente = resultadoLista[indice.get(k)!];
        const interna = (Array.isArray(existente[a.lista]) ? existente[a.lista] : []) as Obj[];
        const claves = new Set(interna.map(a.clave));
        const agregados = (x[a.lista] as Obj[]).filter((y) => !claves.has(a.clave(y)));
        if (agregados.length) {
          existente[a.lista] = [...interna, ...agregados];
          agregados.forEach((y) => informe.internosNuevos.push(`${destino.nombre(existente)} → ${a.nombre(y)}`));
        }
      }
    }
  } else {
    resultadoLista = nuevaLista;
    const claveNueva = new Set(nuevaLista.map(destino.clave));
    for (const x of nuevaLista) {
      const anterior = porClave.get(destino.clave(x));
      if (!anterior) informe.nuevos.push(destino.nombre(x));
      else if (igual(anterior, x)) informe.iguales.push(destino.nombre(x));
      else {
        const campos = [...new Set([...Object.keys(anterior), ...Object.keys(x)])].filter((c) => !igual(anterior[c], x[c]));
        informe.cambian.push({ nombre: destino.nombre(x), campos });
      }
    }
    listaActual.filter((x) => !claveNueva.has(destino.clave(x))).forEach((x) => informe.eliminados.push(destino.nombre(x)));
    // Otras partes del archivo que vienen en lo subido (programa, ranking…).
    for (const [k, v] of Object.entries(resto)) {
      if (k.startsWith('_')) continue;
      if (!igual(actual[k], v)) {
        informe.otrasPartes.push(k);
        resultado[k] = v;
      }
    }
  }

  resultado[destino.lista] = resultadoLista;
  return { resultado, informe };
}

/** Texto del archivo, con el mismo formato que el repositorio. */
export const comoTexto = (o: unknown) => `${JSON.stringify(o, null, 2)}\n`;
