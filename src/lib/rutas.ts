/**
 * Navegación entre páginas sin recargar, sin dependencias externas.
 *
 * El sitio tiene pocas rutas y no justifica una librería de enrutamiento:
 * bastan la History API del navegador y un componente <Enlace>. Las rutas
 * reales (/profesores, /profesores/<slug>) existen también como archivos HTML
 * generados al compilar (ver plugins/sitio.ts), así que un enlace compartido
 * abre directo y con sus propios metadatos, sin depender de un 404.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { tituloPagina } from '@/config/sitio';
import { registrarVista } from '@/lib/analytics';

/** Carpeta de publicación ("/" o "/repo/"), la misma que usa Vite. */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

const EVENTO = 'mrc:navegar';

/** Ruta actual sin la carpeta base ni la barra final: "/", "/profesores", ... */
function leerRuta() {
  let ruta = window.location.pathname;
  if (BASE && ruta.startsWith(BASE)) ruta = ruta.slice(BASE.length);
  ruta = ruta.replace(/\/index\.html$/, '').replace(/\/+$/, '');
  return ruta || '/';
}

function suscribir(avisar: () => void) {
  window.addEventListener('popstate', avisar);
  window.addEventListener(EVENTO, avisar);
  return () => {
    window.removeEventListener('popstate', avisar);
    window.removeEventListener(EVENTO, avisar);
  };
}

export function useRuta() {
  return useSyncExternalStore(suscribir, leerRuta, () => '/');
}

/** Convierte "/profesores" o "/#agenda" en la URL publicada, con la base. */
export function href(destino: string) {
  if (/^(https?:|mailto:|tel:)/.test(destino)) return destino;
  return `${BASE}${destino.startsWith('/') ? destino : `/${destino}`}`;
}

/** Ruta pública de un recurso de /public ("brand/logo.svg"). */
export function recurso(ruta: string) {
  return `${BASE}/${ruta.replace(/^\.?\//, '')}`;
}

function irAlAncla(ancla: string, suave: boolean) {
  // Dos cuadros: el primero monta la página nueva, el segundo ya tiene alto.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const destino = document.getElementById(ancla);
      if (destino) destino.scrollIntoView({ behavior: suave ? 'smooth' : 'auto' });
    }),
  );
}

/** Navega a una ruta interna. Mantiene el comportamiento normal de las anclas. */
export function navegar(destino: string) {
  const [ruta, ancla] = destino.split('#');
  const rutaDestino = ruta || leerRuta();
  const misma = rutaDestino === leerRuta();

  if (!misma || (ancla && window.location.hash !== `#${ancla}`)) {
    window.history.pushState({}, '', href(destino));
    window.dispatchEvent(new Event(EVENTO));
  }
  if (ancla) irAlAncla(ancla, misma);
  else window.scrollTo({ top: 0, behavior: misma ? 'smooth' : 'auto' });
}

/**
 * Al abrir una dirección con ancla (/#agenda) el navegador intenta saltar
 * antes de que React pinte la sección, y no la encuentra. Esto repite el
 * salto una vez montada la página.
 */
export function useAnclaInicial() {
  useEffect(() => {
    const ancla = decodeURIComponent(window.location.hash.slice(1));
    if (ancla) irAlAncla(ancla, false);
  }, []);
}

/** Título de la pestaña y descripción de la página activa. */
export function useMetaPagina(titulo?: string, descripcion?: string) {
  useEffect(() => {
    document.title = tituloPagina(titulo);
    if (descripcion) {
      document.querySelector('meta[name="description"]')?.setAttribute('content', descripcion);
    }
    registrarVista();
  }, [titulo, descripcion]);
}

/** Ruta actual sin suscribirse a sus cambios (para usar fuera de React). */
export const rutaActual = () => leerRuta();

/** Cambia la dirección sin mover la página (por ejemplo, al cambiar de idioma). */
export function cambiarRuta(destino: string) {
  window.history.pushState({}, '', href(destino));
  window.dispatchEvent(new Event(EVENTO));
}
