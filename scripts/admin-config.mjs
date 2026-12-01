/**
 * Configuración del panel de edición (Decap CMS), generada desde los datos.
 *
 * El panel no tiene una configuración escrita a mano: este archivo la arma a
 * partir de los archivos de datos y de src/textos/es.json, así que un texto
 * nuevo de la interfaz aparece solo en el panel y un profesor nuevo queda
 * disponible en todas las listas de selección. plugins/sitio.ts la escribe en
 * dist/admin/config.json y dist/editor/config.json al compilar, y la sirve en
 * desarrollo.
 *
 * Dos roles:
 *   admin   todo, incluidos los textos de la interfaz.
 *   editor  agenda, apariciones, publicaciones manuales, comités, aliados y
 *           traducciones de datos. Sus cambios quedan como propuesta (pull
 *           request) y los publica un administrador; eso lo garantiza la
 *           protección de la rama principal en GitHub, no la interfaz.
 *
 * Para sumar una sección al panel: una entrada en COLECCIONES y, si es solo
 * para administradores, su nombre en SOLO_ADMIN.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const leer = (raiz, ruta) => JSON.parse(readFileSync(resolve(raiz, ruta), 'utf8').replace(/^﻿/, ''));

/* ------------------------------------------------------------ campos */

const opcional = { required: false };
const str = (name, label, extra = {}) => ({ name, label, widget: 'string', ...extra });
const txt = (name, label, extra = {}) => ({ name, label, widget: 'text', ...extra });
const num = (name, label, extra = {}) => ({ name, label, widget: 'number', value_type: 'int', ...extra });
const bool = (name, label, extra = {}) => ({ name, label, widget: 'boolean', default: true, ...extra });
const oculto = (name) => ({ name, label: name, widget: 'hidden', required: false });
const sel = (name, label, options, extra = {}) => ({ name, label, widget: 'select', options, ...extra });
const obj = (name, label, fields, extra = {}) => ({ name, label, widget: 'object', collapsed: true, fields, ...extra });
const lista = (name, label, fields, extra = {}) => ({ name, label, widget: 'list', collapsed: true, fields, ...extra });
const listaTexto = (name, label, extra = {}) => ({
  name,
  label,
  widget: 'list',
  field: { name: 'valor', label: 'Valor', widget: 'string' },
  required: false,
  ...extra,
});
const url = (name, label, extra = {}) =>
  str(name, label, {
    required: false,
    pattern: ['^$|^https?://', 'Debe empezar por https://'],
    ...extra,
  });

/** Selección de un profesor por su slug (muestra el nombre). */
const profesor = (name = 'profesor', label = 'Profesor', extra = {}) => ({
  name,
  label,
  widget: 'relation',
  collection: 'profesores',
  file: 'profesores',
  search_fields: ['profesores.*.nombre'],
  value_field: 'profesores.*.slug',
  display_fields: ['profesores.*.nombre'],
  ...extra,
});

/** Temas del catálogo de profesores.json (muestra la etiqueta). */
const temas = (name = 'temas', label = 'Temas') => ({
  name,
  label,
  widget: 'relation',
  collection: 'profesores',
  file: 'profesores',
  search_fields: ['temas.*.etiqueta', 'temas.*.id'],
  value_field: 'temas.*.id',
  display_fields: ['temas.*.etiqueta'],
  multiple: true,
  required: false,
});

const categoria = {
  name: 'categoria',
  label: 'Categoría',
  widget: 'relation',
  collection: 'categorias',
  file: 'categorias',
  search_fields: ['categorias.*.etiqueta', 'categorias.*.id'],
  value_field: 'categorias.*.id',
  display_fields: ['categorias.*.etiqueta'],
};

const TIPOS_OBRA = [
  { label: 'Artículo', value: 'articulo' },
  { label: 'Libro o capítulo', value: 'libro' },
  { label: 'Conferencia', value: 'conferencia' },
  { label: 'Editorial o reseña', value: 'editorial' },
];
const ACENTOS = ['blue', 'blue-deep', 'blue-light', 'blue-ink', 'blue-mist', 'yellow', 'yellow-deep', 'orange', 'orange-deep'];

/**
 * Campos de un archivo de textos (es.json / en.json) a partir de su forma:
 * objetos → grupos plegables, textos largos → caja de texto, listas → listas.
 */
function camposDe(valor, nombre) {
  if (Array.isArray(valor)) {
    const muestra = valor[0];
    if (muestra && typeof muestra === 'object') {
      return lista(nombre, nombre, Object.entries(muestra).map(([k, v]) => camposDe(v, k)), { required: false });
    }
    return listaTexto(nombre, nombre);
  }
  if (valor && typeof valor === 'object') {
    return obj(
      nombre,
      nombre,
      Object.entries(valor).map(([k, v]) => (k.startsWith('_') ? oculto(k) : camposDe(v, k))),
    );
  }
  const largo = String(valor ?? '').length > 70;
  return (largo ? txt : str)(nombre, nombre, { required: false });
}

/* ------------------------------------------------------- colecciones */

function colecciones(raiz) {
  const es = leer(raiz, 'src/textos/es.json');
  const camposTextos = Object.entries(es).map(([k, v]) => (k.startsWith('_') ? oculto(k) : camposDe(v, k)));
  const archivo = (name, label, file, fields, description) => ({
    name,
    label,
    description,
    // Sin vista previa: los datos no son páginas y la vista cruda confunde.
    editor: { preview: false },
    files: [{ name, label, file, fields: [oculto('_instrucciones'), ...fields] }],
  });

  return [
    archivo(
      'agenda',
      'Agenda del semestre',
      'src/data/sessions.json',
      [
        obj('programa', 'Programa', [
          num('anio', 'Año'),
          str('dia', 'Día de reunión (ej. Lunes)'),
          str('horario', 'Horario (ej. 15:30 - 17:00)'),
          str('lugar', 'Lugar (ej. Bogotá · presencial y virtual)'),
        ]),
        obj('ranking', 'Ranking QS', [
          str('fuente', 'Fuente (ej. Marketing QS 2026)'),
          url('url', 'Enlace al ranking', { required: true }),
          lista('posiciones', 'Posiciones', [str('puesto', 'Puesto (ej. #1)'), str('donde', 'Dónde (ej. Colombia)')], {
            summary: '{{fields.puesto}} {{fields.donde}}',
          }),
        ]),
        lista(
          'fases',
          'Fases',
          [
            str('nombre', 'Nombre (ej. Fase 1)'),
            str('subtitulo', 'Subtítulo'),
            sel('icono', 'Icono', ['BookOpen', 'Target', 'Sparkles', 'Award']),
            sel('acento', 'Color', ['blue', 'blue-light', 'orange', 'yellow']),
            lista(
              'sesiones',
              'Sesiones',
              [
                num('semana', 'Semana'),
                str('titulo', 'Título'),
                str('fecha', 'Fecha (ej. Lunes 26 de enero)'),
                str('hora', 'Hora'),
                str('salon', 'Salón', opcional),
                str('ponente', 'Ponente'),
                sel('modalidad', 'Modalidad', ['Presencial', 'Virtual', 'Híbrido']),
                txt('descripcion', 'Descripción'),
                url('imagen', 'Imagen (enlace)', { required: true }),
              ],
              { summary: 'Semana {{fields.semana}}: {{fields.titulo}}' },
            ),
          ],
          { summary: '{{fields.nombre}} · {{fields.subtitulo}}' },
        ),
      ],
      'Sesiones, fechas y ranking. Cada texto nuevo o cambiado necesita su inglés en "Traducciones de datos" (o en Herramientas → Traducciones).',
    ),
    archivo(
      'profesores',
      'Profesores',
      'src/data/profesores.json',
      [
        lista('temas', 'Catálogo de temas', [str('id', 'Id (minúsculas y guiones)'), str('etiqueta', 'Etiqueta (en inglés)')], {
          summary: '{{fields.etiqueta}}',
        }),
        lista(
          'profesores',
          'Profesores',
          [
            str('slug', 'Slug (minúsculas y guiones; es la dirección del perfil)', { pattern: ['^[a-z0-9-]+$', 'Solo minúsculas, números y guiones'] }),
            str('nombre', 'Nombre'),
            str('apellidos', 'Apellidos (para ordenar)', opcional),
            str('cargo', 'Cargo'),
            {
              name: 'foto',
              label: 'Foto',
              widget: 'image',
              required: false,
              media_folder: '/public/profesores',
              public_folder: 'profesores',
            },
            txt('frase', 'Frase'),
            temas(),
            url('perfilFacultad', 'Perfil en la Facultad'),
            obj('enlaces', 'Enlaces', ['web', 'linkedin', 'instagram', 'youtube', 'github'].map((k) => url(k, k)), opcional),
            obj('ciencia', 'Ciencia', [
              listaTexto('openalex', 'Ids de autor en OpenAlex (A…)'),
              obj('perfiles', 'Perfiles', ['googleScholar', 'orcid', 'researchgate', 'scopus', 'cvlac', 'pubmed'].map((k) => url(k, k)), opcional),
              str('nombreCita', 'Cómo firma sus publicaciones', opcional),
            ]),
            num('orden', 'Orden (ya no se usa)', opcional),
            bool('visible', 'Visible en el sitio'),
          ],
          { summary: '{{fields.nombre}}' },
        ),
      ],
      'Quiénes son, temas y enlaces. Cargo y frase necesitan su inglés en "Traducciones de datos".',
    ),
    archivo(
      'al-mercado',
      'Al mercado: apariciones',
      'src/data/al-mercado.json',
      [
        lista(
          'apariciones',
          'Apariciones',
          [
            profesor(),
            str('fecha', 'Fecha (AAAA, AAAA-MM o AAAA-MM-DD)', {
              pattern: ['^\\d{4}(-\\d{2}(-\\d{2})?)?$', 'Usa AAAA, AAAA-MM o AAAA-MM-DD'],
            }),
            str('fechaTexto', 'Fecha en texto (reemplaza la fecha visible)', opcional),
            categoria,
            str('medio', 'Medio o escenario'),
            str('seccion', 'Sección o programa', opcional),
            str('formato', 'Formato', opcional),
            str('titulo', 'Título'),
            str('tema', 'Tema (texto libre)', opcional),
            temas(),
            url('url', 'Enlace'),
            bool('publicar', 'Publicar'),
            str('verificacion', 'Verificación (nota interna)', opcional),
          ],
          { summary: '{{fields.fecha}} · {{fields.titulo}}' },
        ),
      ],
      'Columnas, prensa, radio y escenarios de cada profesor.',
    ),
    archivo(
      'categorias',
      'Al mercado: categorías',
      'src/data/categorias-al-mercado.json',
      [
        lista(
          'categorias',
          'Categorías',
          [
            str('id', 'Id'),
            str('etiqueta', 'Etiqueta (plural)'),
            str('singular', 'Singular'),
            txt('descripcion', 'Descripción'),
            sel('acento', 'Color', ACENTOS),
            str('icono', 'Icono (nombre de lucide-react, ej. Newspaper)'),
            bool('visible', 'Visible'),
          ],
          { summary: '{{fields.etiqueta}}' },
        ),
      ],
    ),
    archivo(
      'ciencia-manual',
      'Ciencia: publicaciones manuales',
      'src/data/ciencia-manual.json',
      [
        lista(
          'profesores',
          'Por profesor',
          [
            profesor('slug', 'Profesor'),
            lista(
              'extras',
              'Publicaciones y conferencias que OpenAlex no tiene',
              [
                str('titulo', 'Título (en su idioma original)'),
                num('anio', 'Año'),
                sel('tipo', 'Tipo', TIPOS_OBRA),
                str('revista', 'Revista o evento'),
                url('url', 'Enlace (programa, actas o resumen)'),
                str('doi', 'DOI', opcional),
                listaTexto('autores', 'Autores'),
              ],
              { required: false, summary: '{{fields.anio}} · {{fields.titulo}}' },
            ),
            listaTexto('ocultar', 'Ocultar (id W…, DOI o título)'),
            listaTexto('destacadas', 'Destacadas (hasta tres ids W…)'),
            listaTexto('aceptar', 'Aceptar obras retenidas (id, DOI o título)'),
            lista(
              'corregir',
              'Corregir obras de OpenAlex',
              [
                str('obra', 'Obra (id W…, DOI o título)'),
                str('revista', 'Revista', opcional),
                url('url', 'Enlace'),
                str('titulo', 'Título', opcional),
                num('anio', 'Año', opcional),
                sel('tipo', 'Tipo', TIPOS_OBRA, opcional),
              ],
              { required: false, summary: '{{fields.obra}}' },
            ),
          ],
          { summary: '{{fields.slug}}' },
        ),
      ],
      'Una obra cargada a mano solo se publica si tiene enlace (o DOI).',
    ),
    archivo(
      'comites',
      'Comités editoriales',
      'src/data/comites-editoriales.json',
      [
        lista(
          'revistas',
          'Revistas',
          [
            str('revista', 'Revista'),
            str('editorial', 'Editorial'),
            sel('tipo', 'Tipo', [
              { label: 'Comité', value: 'comite' },
              { label: 'Número especial', value: 'especial' },
            ]),
            str('numero', 'Nombre del número especial', opcional),
            num('anio', 'Año', opcional),
            obj(
              'sjr',
              'SJR (Scimago)',
              [sel('cuartil', 'Cuartil', ['Q1', 'Q2', 'Q3', 'Q4']), str('categoria', 'Categoría'), num('anio', 'Año'), url('url', 'Enlace en Scimago')],
              opcional,
            ),
            lista('cargos', 'Cargos', [profesor(), str('rol', 'Rol'), url('url', 'Enlace que lo respalda')], {
              summary: '{{fields.profesor}} · {{fields.rol}}',
            }),
          ],
          { summary: '{{fields.revista}}' },
        ),
      ],
      'Un cargo solo se publica si tiene enlace. Cada rol nuevo necesita su inglés en "Traducciones de datos".',
    ),
    archivo(
      'aliados',
      'Aliados',
      'src/data/aliados.json',
      [
        lista(
          'aliados',
          'Aliados',
          [
            str('nombre', 'Nombre'),
            {
              name: 'logo',
              label: 'Logo (fondo blanco, recortado)',
              widget: 'image',
              media_folder: '/public/brand/aliados',
              public_folder: 'brand/aliados',
            },
            bool('visible', 'Visible'),
          ],
          { summary: '{{fields.nombre}}' },
        ),
      ],
    ),
    archivo(
      'traducciones-datos',
      'Traducciones de datos (inglés)',
      'src/textos/en-datos.json',
      [
        lista('profesores', 'Profesores', [profesor('slug', 'Profesor'), str('cargo', 'Cargo (inglés)'), txt('frase', 'Frase (inglés)')], {
          summary: '{{fields.slug}}',
        }),
        lista(
          'categorias',
          'Categorías de Al mercado',
          [str('id', 'Id'), str('etiqueta', 'Etiqueta'), str('singular', 'Singular'), txt('descripcion', 'Descripción')],
          { summary: '{{fields.etiqueta}}' },
        ),
        lista('frases', 'Frases', [txt('es', 'Español (exacto, como en los datos)'), txt('en', 'Inglés')], {
          summary: '{{fields.en}}',
        }),
      ],
      'Inglés de lo que vive en los datos. Después de corregir un texto, márquelo como revisado en Herramientas → Traducciones.',
    ),
    archivo('textos-es', 'Textos del sitio (español)', 'src/textos/es.json', camposTextos.filter((c) => c.name !== '_instrucciones'), 'El español manda: un cambio aquí pide revisar el inglés.'),
    archivo('textos-en', 'Textos del sitio (inglés)', 'src/textos/en.json', camposTextos.filter((c) => c.name !== '_instrucciones')),
  ];
}

const SOLO_ADMIN = new Set(['profesores', 'categorias', 'textos-es', 'textos-en']);

/**
 * Configuración completa de Decap para un rol.
 * `local`: en desarrollo, edita los archivos del disco con `npx decap-server`.
 */
export function configPanel({ raiz, rol, local = false, admin, sitioUrl }) {
  const todas = colecciones(raiz);
  return {
    load_config_file: false,
    locale: 'es',
    site_url: sitioUrl,
    display_url: sitioUrl,
    logo_url: `${sitioUrl}/brand/logo-principal.svg`,
    backend: {
      name: 'github',
      repo: admin.repo,
      branch: admin.rama,
      ...(admin.autenticacion ? { base_url: admin.autenticacion } : {}),
      squash_merges: true,
      commit_messages: {
        create: 'Panel: crea {{collection}} «{{slug}}»',
        update: 'Panel: actualiza {{collection}} «{{slug}}»',
        delete: 'Panel: borra {{collection}} «{{slug}}»',
        uploadMedia: 'Panel: sube {{path}}',
        deleteMedia: 'Panel: borra {{path}}',
      },
    },
    ...(local ? { local_backend: true } : {}),
    // En local, decap-server solo escribe directo al disco (sin borradores).
    publish_mode: local ? 'simple' : 'editorial_workflow',
    media_folder: 'public/uploads',
    public_folder: 'uploads',
    collections: rol === 'admin' ? todas : todas.filter((c) => !SOLO_ADMIN.has(c.name)),
  };
}
