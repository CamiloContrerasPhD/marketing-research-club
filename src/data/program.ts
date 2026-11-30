import { Award, BookOpen, Sparkles, Target, type LucideIcon } from 'lucide-react';
import datos from './sessions.json';
import { SITIO } from '@/config/sitio';

/**
 * Los contenidos del programa viven en `sessions.json`, no aquí.
 *
 * Los enlaces generales (formularios, correo, Facultad, analítica) viven en
 * `src/config/sitio.ts`; aquí solo se reexportan con sus nombres de siempre.
 *
 * Para cambiar sesiones, fechas, salones, horario o día de reunión, edita ese
 * archivo y haz push: el workflow de GitHub Actions recompila y publica solo.
 * No hace falta tocar este archivo ni ningún componente.
 */

export type SessionType = 'Virtual' | 'Presencial' | 'Híbrido';

export interface ProgramEvent {
  id: number;
  week: number;
  title: string;
  date: string;
  time: string;
  room: string;
  speaker: string;
  type: SessionType;
  description: string;
  image: string;
}

export interface Phase {
  name: string;
  subtitle: string;
  icon: LucideIcon;
  accent: 'blue' | 'blue-light' | 'orange' | 'yellow';
  events: ProgramEvent[];
}

/**
 * Posiciones en el ranking, editables en sessions.json.
 *
 * Alimentan la cápsula del inicio y las tarjetas de Nosotros y Área de
 * Mercadeo. Antes estaban escritas a mano en los tres sitios, y cuando cambió
 * la edición del ranking quedaron cifras viejas sin actualizar.
 */
export const RANKING = datos.ranking;

/** Datos generales del semestre, editables en sessions.json. */
export const PROGRAMA = datos.programa;

/** Los iconos no caben en un JSON: el archivo guarda el nombre y aquí se resuelve. */
const ICONOS: Record<string, LucideIcon> = {
  BookOpen,
  Target,
  Sparkles,
  Award,
};

/** Normaliza la modalidad para tolerar "Hibrido" sin tilde en el JSON. */
function modalidad(valor: string): SessionType {
  const v = valor.trim().toLowerCase();
  if (v.startsWith('h')) return 'Híbrido';
  if (v.startsWith('v')) return 'Virtual';
  return 'Presencial';
}

/**
 * Formulario de inscripción al club (Microsoft Forms, cuenta del semillero).
 *
 * Reemplaza al Google Form anterior, que pertenecía a una cuenta de terceros:
 * las respuestas de los estudiantes llegaban a un buzón fuera de nuestro control.
 */
export const CLUB_FORM_URL = SITIO.enlaces.formularioClub;

/**
 * Formulario de inscripción a una sesión suelta (Microsoft Forms).
 *
 * Pendiente: sustituye al endpoint de Formspree `mpqjrlll`, que pertenecía a
 * una cuenta ajena. Mientras esta constante esté vacía, el sitio dirige a los
 * interesados al formulario del club en vez de enviar datos a ese endpoint.
 */
export const SESSION_FORM_URL: string = SITIO.enlaces.formularioSesion;

/**
 * Identificador de medición de Google Analytics 4 (formato G-XXXXXXXXXX).
 *
 * Es público por diseño: viaja en el HTML y no es un secreto. Déjalo vacío
 * para desactivar la analítica por completo; el banner tampoco aparecerá.
 */
export const GA_MEASUREMENT_ID: string = SITIO.analytics;

/** Manual de Política de Tratamiento de Datos Personales de la Universidad. */
export const POLITICA_DATOS_URL = SITIO.enlaces.politicaDatos;

/** Portal institucional de uso de datos personales. */
export const PORTAL_DATOS_URL = SITIO.enlaces.portalDatos;

/** Buzón del semillero. */
export const EMAIL_RECIPIENT = SITIO.contacto.correo;

/** Ranking QS por materia en Marketing. Se edita en sessions.json. */
export const QS_RANKING_URL = datos.ranking.url;

/** Facultad de Administración: a dónde lleva su logo en el header y el footer. */
export const FACULTAD_URL = SITIO.enlaces.facultad;

export const AREA_URL = SITIO.enlaces.area;

/**
 * Marketing and Creativity Club (MACC): el grupo estudiantil de mercadeo de la
 * Facultad. Es otra puerta de entrada al marketing en Uniandes, distinta del
 * semillero, y se enlaza desde la sección "Otras cosas que debes conocer".
 */
export const MACC = {
  linkedin: 'https://www.linkedin.com/company/macc-uniandes/',
  instagram: 'https://www.instagram.com/maccuniandes/',
  nota: 'https://administracion.uniandes.edu.co/noticias/marketing-and-creativity-club-primer-grupo-estudiantil-de-mercadeo-de-los-andes/',
};

/**
 * Aliados del semillero: firmas de investigación de mercados y el gremio.
 *
 * Para sumar o quitar uno, deja el logo en `public/brand/aliados/` recortado
 * sobre fondo blanco y agrega o borra una línea aquí. La retícula se reacomoda
 * sola; el tamaño lo iguala el CSS, no el archivo.
 */
export const ALIADOS: { nombre: string; archivo: string }[] = [
  { nombre: 'ACEI', archivo: 'acei' },
  { nombre: 'Brandstrat', archivo: 'brandstrat' },
  { nombre: 'B&Optimos', archivo: 'boptimos' },
  { nombre: 'Centro Nacional de Consultoría', archivo: 'cnc' },
  { nombre: 'Cifras & Conceptos', archivo: 'cifras-y-conceptos' },
  { nombre: 'Consenso Investigaciones', archivo: 'consenso' },
  { nombre: 'Netquest', archivo: 'netquest' },
  { nombre: 'Metis', archivo: 'metis' },
  { nombre: 'Provokers', archivo: 'provokers' },
  { nombre: 'Inspira Research', archivo: 'inspira' },
  { nombre: 'Invamer', archivo: 'invamer' },
  { nombre: 'Ipsos', archivo: 'ipsos' },
  { nombre: 'Marketteam', archivo: 'marketteam' },
  { nombre: 'Target Insights', archivo: 'target-insights' },
  { nombre: 'NIQ', archivo: 'niq' },
  { nombre: 'Offerwise', archivo: 'offerwise' },
  { nombre: 'Gloria Gallego Sigmados', archivo: 'sigmados' },
  { nombre: 'Sinnetic', archivo: 'sinnetic' },
  { nombre: 'Insights & Archetypes', archivo: 'insights-archetypes' },
  { nombre: 'Yanhaas', archivo: 'yanhaas' },
];

export const phases: Phase[] = datos.fases.map((fase, indiceFase) => ({
  name: fase.nombre,
  subtitle: fase.subtitulo,
  icon: ICONOS[fase.icono] ?? BookOpen,
  accent: fase.acento as Phase['accent'],
  events: fase.sesiones.map((s, indiceSesion) => ({
    id: indiceFase * 100 + indiceSesion + 1,
    week: s.semana,
    title: s.titulo,
    date: s.fecha,
    time: s.hora,
    room: s.salon ?? '',
    speaker: s.ponente,
    type: modalidad(s.modalidad),
    description: s.descripcion,
    image: s.imagen,
  })),
}));

export const allEvents: ProgramEvent[] = phases.flatMap((phase) => phase.events);
