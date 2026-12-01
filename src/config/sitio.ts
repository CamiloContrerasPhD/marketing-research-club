/**
 * Configuración general del sitio: identidad, navegación, pie de página,
 * enlaces institucionales, metadatos y secciones activas.
 *
 * Todo lo que es "del sitio" y no de una página vive aquí. El header, el
 * footer, el <head> de cada página, el sitemap y las páginas estáticas por
 * ruta leen este archivo; ningún componente repite estos textos ni enlaces.
 *
 * Los colores y la tipografía NO están aquí: viven en `marca.json`.
 * Los contenidos que cambian cada semestre (sesiones, ranking) siguen en
 * `src/data/sessions.json`; los profesores en `src/data/profesores.json`;
 * sus apariciones "Al mercado" en `src/data/al-mercado.csv`.
 *
 * Este archivo lo leen también vite.config.ts y el plugin de compilación,
 * así que no debe importar nada del navegador ni usar el alias "@/".
 */

import ES from '../textos/es.json';

export type EstadoSeccion = 'activo' | 'pronto' | 'oculto';

export interface EnlaceNav {
  /** Clave del texto en src/textos/es.json → "navegacion" (y en en.json). */
  clave: keyof typeof ES.navegacion;
  /** Texto en español, tomado de es.json. */
  etiqueta: string;
  /** Ruta interna ("/profesores") o ancla de una página ("/#agenda"). */
  destino: string;
}

export const SITIO = {
  /** Identidad textual. */
  nombre: 'Marketing Research Club',
  nombreCorto: 'MRC',
  institucion: 'Universidad de los Andes',
  // Los textos del sitio se editan en src/textos/es.json (y su inglés en en.json).
  facultad: ES.sitio.facultad,
  area: ES.sitio.area,
  ciudad: ES.sitio.ciudad,
  descripcion: ES.sitio.descripcion,
  descripcionCorta: ES.sitio.descripcionCorta,

  /**
   * Dirección pública. Se usa en enlaces canónicos, Open Graph y el sitemap.
   * `base` es la carpeta donde se publica: "/" en un dominio propio. Si algún
   * día el sitio vive en un subdirectorio (usuario.github.io/repo/), se cambia
   * aquí a "/repo/" y todo lo demás se ajusta solo.
   */
  url: 'https://marketingresearchclub.uniandes.edu.co',
  base: '/',

  /** Plantilla del título de cada pestaña. %s es el título de la página. */
  plantillaTitulo: '%s | Marketing Research Club',
  tituloInicio: 'Marketing Research Club | Universidad de los Andes',

  contacto: {
    correo: 'semillero_marketing_uniandes@uniandes.onmicrosoft.com',
  },

  /**
   * Panel de edición (/admin para administradores, /editor para editores).
   * `autenticacion` es la dirección del Worker de Cloudflare que hace el
   * inicio de sesión con GitHub (ver docs/panel-admin.md). Mientras esté
   * vacía, el panel explica cómo configurarlo y no deja entrar.
   */
  admin: {
    repo: 'CamiloContrerasPhD/marketing-research-club',
    rama: 'main',
    autenticacion: 'https://sveltia-cms-auth.knroconu.workers.dev',
  },

  enlaces: {
    facultad: 'https://administracion.uniandes.edu.co/programas/pregrados/',
    area: 'https://administracion.uniandes.edu.co/profesores/areas-academicas/mercadeo/',
    formularioClub:
      'https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=fAS9-kj_KkmLu4-YufucytggQ1-camhDgyReX9xj2UVUMERQVFhSTlRQS0VUNU9PVVVMSVBKVDY0Si4u',
    /** Vacío mientras no exista el formulario propio de sesiones sueltas. */
    formularioSesion: '',
    politicaDatos:
      'https://secretariageneral.uniandes.edu.co/images/documents/Manual-Politica-Tratamiento-Datos-Personales-2020-Uniandes.pdf',
    portalDatos: 'https://usodedatospersonales.uniandes.edu.co/es/',
  },

  /** Google Analytics 4. Vacío desactiva la analítica y el banner de cookies. */
  analytics: 'G-TQV1GV9NDB',

  /**
   * Menú principal. Se muestra igual en escritorio y en móvil, en este orden.
   * Las anclas de la página de inicio se escriben "/#ancla" para que funcionen
   * también desde otras páginas.
   */
  navegacion: (
    [
      ['como-funciona', '/#como-funciona'],
      ['areas', '/#areas'],
      ['agenda', '/#agenda'],
      ['nosotros', '/#nosotros'],
      ['profesores', '/profesores'],
      ['area', '/#area'],
    ] as const
  ).map(([clave, destino]): EnlaceNav => ({ clave, etiqueta: ES.navegacion[clave], destino })),

  /**
   * Segmentos de ruta que cambian de nombre en la versión en inglés:
   * /profesores/x se publica como /en/faculty/x.
   */
  rutasIngles: { profesores: 'faculty' } as Record<string, string>,

  /** Botón destacado del header. */
  llamadoPrincipal: ES.llamado,

  /** Pie de página. */
  pie: {
    lineaSecundaria: ES.pie.lineaSecundaria,
    /** Enlaces rápidos del pie, además del menú principal. */
    enlaces: (
      [
        ['profesores', '/profesores'],
        ['agenda', '/#agenda'],
        ['unete', '/#unete'],
      ] as const
    ).map(([clave, destino]): EnlaceNav => ({ clave, etiqueta: ES.navegacion[clave], destino })),
  },

  /**
   * Secciones que se pueden encender y apagar sin tocar código.
   * 'activo' se muestra; 'pronto' aparece como "Próximamente"; 'oculto' no aparece.
   */
  secciones: {
    profesores: 'activo' as EstadoSeccion,
    alMercado: 'activo' as EstadoSeccion,
    ciencia: 'activo' as EstadoSeccion,
    /** Versión en inglés (/en). 'oculto' la apaga mientras se completa la traducción. */
    ingles: 'activo' as EstadoSeccion,
  },

  /** Textos de la sección de profesores. */
  profesores: {
    // Textos en src/textos/es.json → "profesores".
    titulo: ES.profesores.titulo,
    lema: ES.profesores.lema,
    tituloDirectorio: ES.profesores.tituloDirectorio,
    descripcion: ES.profesores.descripcion,
    nombrePractica: ES.profesores.nombrePractica,
    descripcionPractica: ES.profesores.descripcionPractica,
    nombreCiencia: ES.profesores.nombreCiencia,
    descripcionCiencia: ES.profesores.descripcionCiencia,
    /** Apariciones desde esta fecha (AAAA-MM-DD). */
    desde: '2024-01-01',
  },
} as const;

/** Arma el título de la pestaña: "Profesores | Marketing Research Club". */
export function tituloPagina(titulo?: string) {
  return titulo ? SITIO.plantillaTitulo.replace('%s', titulo) : SITIO.tituloInicio;
}
