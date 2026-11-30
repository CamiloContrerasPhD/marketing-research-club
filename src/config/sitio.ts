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

export type EstadoSeccion = 'activo' | 'pronto' | 'oculto';

export interface EnlaceNav {
  etiqueta: string;
  /** Ruta interna ("/profesores") o ancla de una página ("/#agenda"). */
  destino: string;
}

export const SITIO = {
  /** Identidad textual. */
  nombre: 'Marketing Research Club',
  nombreCorto: 'MRC',
  institucion: 'Universidad de los Andes',
  facultad: 'Facultad de Administración',
  area: 'Área de Mercadeo',
  ciudad: 'Bogotá, Colombia',
  descripcion:
    'Semillero de investigación del Área de Mercadeo de la Facultad de Administración de la Universidad de los Andes. Un espacio de interacción y aprendizaje continuos en investigación de mercados.',
  descripcionCorta:
    'Semillero de investigación en marketing — Universidad de los Andes. Interacción y aprendizaje continuos.',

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
  navegacion: [
    { etiqueta: 'Cómo funciona', destino: '/#como-funciona' },
    { etiqueta: 'Dominios', destino: '/#areas' },
    { etiqueta: 'Agenda', destino: '/#agenda' },
    { etiqueta: 'Nosotros', destino: '/#nosotros' },
    { etiqueta: 'Profesores', destino: '/profesores' },
    { etiqueta: 'Área de Mercadeo', destino: '/#area' },
  ] satisfies EnlaceNav[],

  /** Botón destacado del header. */
  llamadoPrincipal: { corto: 'Únete', largo: 'Únete al Club' },

  /** Pie de página. */
  pie: {
    lineaSecundaria: 'Semillero del Área de Mercadeo',
    /** Enlaces rápidos del pie, además del menú principal. */
    enlaces: [
      { etiqueta: 'Profesores', destino: '/profesores' },
      { etiqueta: 'Agenda', destino: '/#agenda' },
      { etiqueta: 'Únete', destino: '/#unete' },
    ] satisfies EnlaceNav[],
  },

  /**
   * Secciones que se pueden encender y apagar sin tocar código.
   * 'activo' se muestra; 'pronto' aparece como "Próximamente"; 'oculto' no aparece.
   */
  secciones: {
    profesores: 'activo' as EstadoSeccion,
    alMercado: 'activo' as EstadoSeccion,
    ciencia: 'activo' as EstadoSeccion,
  },

  /** Textos de la sección de profesores. */
  profesores: {
    titulo: 'Profesores',
    lema: 'Del paper al mercado',
    /** Titular del directorio de profesores. */
    tituloDirectorio: 'Investigan, enseñan y hablan al mercadeo',
    descripcion:
      'Quienes enseñan en el Marketing Research Club investigan y, además, llevan esa evidencia a la conversación pública: columnas, prensa, radio, escenarios de la industria y espacios culturales.',
    /** Nombre del lado práctico de cada perfil. */
    nombrePractica: 'Al mercado',
    descripcionPractica:
      'Dónde y de qué hablan nuestros profesores fuera de las revistas académicas.',
    nombreCiencia: 'Ciencia',
    descripcionCiencia: 'Publicaciones, conferencias y perfiles científicos.',
    /** Apariciones desde esta fecha (AAAA-MM-DD). */
    desde: '2024-01-01',
  },
} as const;

/** Arma el título de la pestaña: "Profesores | Marketing Research Club". */
export function tituloPagina(titulo?: string) {
  return titulo ? SITIO.plantillaTitulo.replace('%s', titulo) : SITIO.tituloInicio;
}
