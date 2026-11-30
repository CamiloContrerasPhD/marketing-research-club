/**
 * Estilos compartidos de la sección Al mercado (sin componentes, para que
 * la recarga en caliente de Vite funcione en los archivos de componentes).
 */
import { Building2, Github, Globe, Instagram, Linkedin, Youtube, type LucideIcon } from 'lucide-react';
import type { Acento } from '@/data/al-mercado';

/** Iconos de los enlaces personales de un profesor (campo "enlaces"). */
export const ICONOS_ENLACE: Record<string, { icono: LucideIcon; nombre: string }> = {
  linkedin: { icono: Linkedin, nombre: 'LinkedIn' },
  instagram: { icono: Instagram, nombre: 'Instagram' },
  youtube: { icono: Youtube, nombre: 'YouTube' },
  github: { icono: Github, nombre: 'GitHub' },
  web: { icono: Globe, nombre: 'Sitio web' },
  facultad: { icono: Building2, nombre: 'Perfil en la Facultad' },
};

/* ------------------------------------------------------------- acentos */

/** Acentos claros: sobre blanco no se leen como texto, la tinta pasa a azul profundo. */
export const AMARILLOS: Acento[] = ['yellow', 'yellow-deep', 'blue-mist'];

/** Estilos de un acento de categoría: fondo suave, tinta legible y color pleno. */
export function acento(a: Acento) {
  const pleno = `var(--mrc-${a})`;
  return {
    pleno,
    // El amarillo no se lee como texto sobre blanco: la tinta pasa a azul profundo.
    tinta: AMARILLOS.includes(a) ? 'var(--mrc-blue-deep)' : a === 'orange' ? 'var(--mrc-orange-deep)' : pleno,
    suave: `color-mix(in srgb, ${pleno} ${a === 'blue-mist' ? 55 : AMARILLOS.includes(a) ? 22 : 11}%, white)`,
  };
}
