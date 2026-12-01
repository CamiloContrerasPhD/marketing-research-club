/**
 * Seguimiento detallado: qué secciones se miran, cuánto tiempo y qué se toca.
 *
 * Funciona sobre la analítica existente (src/lib/analytics.ts): sin
 * consentimiento del visitante no se envía nada. No hace falta marcar cada
 * botón; un solo escucha de clics y un solo observador de secciones cubren
 * todo el sitio. Lo que sí conviene es darle nombre estable a lo importante:
 *
 *   data-seccion="agenda"          nombre de una sección (no cambia con el idioma)
 *   data-seguimiento="pestana-x"   nombre de un elemento que se puede tocar
 *
 * Eventos que se envían a GA4 (los parámetros hay que registrarlos como
 * definiciones personalizadas; ver docs/seguimiento.md):
 *
 *   ver_seccion          una sección sumó al menos 1 s a la vista
 *                        { seccion }
 *   tiempo_seccion       segundos que estuvo a la vista, al salir de la página
 *                        o al cambiar de pestaña del navegador
 *                        { seccion, segundos, rango }
 *   clic_elemento        cualquier enlace, botón, pestaña o filtro
 *                        { elemento, seccion, tipo, destino }
 *   clic_inscripcion     enlace al formulario de inscripción al club
 *                        { seccion }
 *   inscripcion_sesion   envío del formulario de una sesión suelta
 *                        { sesion }  (lo llama Inicio.tsx)
 *   profundidad_lectura  25, 50, 75 y 100 % de la página recorridos
 *                        { porcentaje }
 */
import { alCambiarDeVista, registrarEvento } from '@/lib/analytics';
import { CLUB_FORM_URL } from '@/data/program';

/** Formulario de inscripción, normalizado como lo da `a.href`. */
const FORMULARIO = (() => {
  try {
    return CLUB_FORM_URL ? new URL(CLUB_FORM_URL).href : '';
  } catch {
    return '';
  }
})();

/** Tiempo mínimo a la vista para contar una sección como vista. */
const MINIMO_MS = 1000;

const recortar = (t: string, n: number) => {
  const limpio = t.replace(/\s+/g, ' ').trim();
  return limpio.length > n ? `${limpio.slice(0, n - 1)}…` : limpio;
};

/** Nombre de la sección donde está un elemento. */
function seccionDe(el: Element): string {
  const marcada = el.closest<HTMLElement>('[data-seccion]');
  if (marcada) return marcada.dataset.seccion!;
  if (el.closest('header')) return 'encabezado';
  if (el.closest('footer')) return 'pie';
  if (el.closest('[role=dialog]')) return 'ventana';
  return 'pagina';
}

/** Nombre legible de un elemento tocado: su marca, su etiqueta o su texto. */
function nombreDe(el: HTMLElement): string {
  const marca = el.dataset.seguimiento;
  if (marca) return recortar(marca, 100);
  const etiqueta = el.getAttribute('aria-label') || el.getAttribute('title');
  if (etiqueta) return recortar(etiqueta, 100);
  const titulo = el.querySelector('h1, h2, h3, h4, strong')?.textContent;
  if (titulo?.trim()) return recortar(titulo, 100);
  // textContent y no innerText: el texto tal como está escrito, sin las
  // mayúsculas que pone el estilo.
  const texto = el.textContent || '';
  if (texto.trim()) return recortar(texto, 100);
  return recortar(el.querySelector('img')?.getAttribute('alt') || el.tagName.toLowerCase(), 100);
}

function alClic(e: MouseEvent) {
  const el = (e.target as Element | null)?.closest<HTMLElement>(
    'a[href], button, [role=tab], [role=button], summary, [data-seguimiento]',
  );
  if (!el) return;
  const seccion = seccionDe(el);
  const enlace = el instanceof HTMLAnchorElement ? el : null;
  const href = enlace?.href ?? '';

  if (href && FORMULARIO && href === FORMULARIO) {
    registrarEvento('clic_inscripcion', { seccion });
  }

  let tipo = 'boton';
  let destino = '';
  if (href.startsWith('mailto:')) {
    tipo = 'correo';
    destino = 'correo';
  } else if (href) {
    const url = new URL(href, location.href);
    const propio = url.origin === location.origin;
    tipo = propio ? 'interno' : 'externo';
    destino = recortar(propio ? url.pathname + url.hash : url.hostname + url.pathname, 100);
  } else if (el.getAttribute('role') === 'tab') {
    tipo = 'pestana';
  } else if (el.hasAttribute('aria-pressed')) {
    tipo = 'filtro';
  }
  registrarEvento('clic_elemento', { elemento: nombreDe(el), seccion, tipo, destino });
}

/* ------------------------------------------------- secciones a la vista */

interface Estado {
  nombre: string;
  /** Desde cuándo está a la vista (0 si no lo está). */
  desde: number;
}
const estados = new Map<Element, Estado>();
/** Milisegundos acumulados por sección en la vista de página actual. */
const acumulado = new Map<string, number>();
/** Secciones que ya enviaron ver_seccion en esta vista de página. */
const vistas = new Set<string>();
/** Dirección de la vista en curso: el tiempo se atribuye a ella. */
let paginaVista = typeof location === 'undefined' ? '' : location.href;
const temporizadores = new Map<string, number>();

/** Milisegundos que lleva a la vista una sección: lo acumulado más lo que corre. */
function total(nombre: string) {
  const ahora = performance.now();
  let ms = acumulado.get(nombre) ?? 0;
  for (const s of estados.values()) if (s.nombre === nombre && s.desde) ms += ahora - s.desde;
  return ms;
}

/**
 * Envía ver_seccion cuando la sección suma el mínimo a la vista (aunque sea
 * en varios ratos); si aún no lo suma y sigue a la vista, vuelve a revisar
 * cuando le falte.
 */
function revisarVista(nombre: string) {
  if (vistas.has(nombre)) return;
  const ms = total(nombre);
  if (ms >= MINIMO_MS) {
    vistas.add(nombre);
    registrarEvento('ver_seccion', { seccion: nombre });
    return;
  }
  const sigue = [...estados.values()].some((s) => s.nombre === nombre && s.desde);
  if (!sigue || temporizadores.has(nombre)) return;
  temporizadores.set(
    nombre,
    window.setTimeout(() => {
      temporizadores.delete(nombre);
      revisarVista(nombre);
    }, MINIMO_MS - ms + 20),
  );
}

function sumar(nombre: string, ms: number) {
  acumulado.set(nombre, (acumulado.get(nombre) ?? 0) + ms);
}

/**
 * Una sección está "a la vista" cuando lo que se ve de ella ocupa al menos
 * el 40 % de la pantalla, o cuando se ve al menos el 60 % de ella (para las
 * secciones cortas, que nunca llenan la pantalla).
 */
function aLaVista(e: IntersectionObserverEntry) {
  if (!e.isIntersecting || !e.target.isConnected) return false;
  const visible = e.intersectionRect.height;
  const pantalla = e.rootBounds?.height || window.innerHeight;
  return visible >= pantalla * 0.4 || visible >= e.boundingClientRect.height * 0.6;
}

let observador: IntersectionObserver | null = null;

function alCambiarVisibilidad(entradas: IntersectionObserverEntry[]) {
  const ahora = performance.now();
  for (const e of entradas) {
    const s = estados.get(e.target);
    if (!s) continue;
    const vista = document.visibilityState === 'visible' && aLaVista(e);
    if (vista && !s.desde) {
      s.desde = ahora;
      revisarVista(s.nombre);
    } else if (!vista && s.desde) {
      sumar(s.nombre, ahora - s.desde);
      s.desde = 0;
      revisarVista(s.nombre);
    }
  }
}

function observarSecciones() {
  if (!observador) return;
  document.querySelectorAll<HTMLElement>('[data-seccion]').forEach((el) => {
    if (estados.has(el)) return;
    estados.set(el, { nombre: el.dataset.seccion!, desde: 0 });
    observador!.observe(el);
  });
  // Secciones que salieron de la página (cambio de pestaña interna o de página).
  const ahora = performance.now();
  for (const [el, s] of estados) {
    if (el.isConnected) continue;
    if (s.desde) sumar(s.nombre, ahora - s.desde);
    observador.unobserve(el);
    estados.delete(el);
  }
}

/**
 * Tramo de tiempo, para ver la distribución en GA4 (un promedio solo lo
 * suben unas pocas visitas largas).
 */
function rangoDe(s: number) {
  if (s < 5) return '01-04 s';
  if (s < 15) return '05-14 s';
  if (s < 30) return '15-29 s';
  if (s < 60) return '30-59 s';
  return '60 s o más';
}

/** Envía el tiempo acumulado de cada sección y deja los contadores en cero. */
function enviarTiempos() {
  const ahora = performance.now();
  for (const s of estados.values()) {
    if (s.desde) {
      sumar(s.nombre, ahora - s.desde);
      s.desde = ahora;
    }
  }
  for (const [seccion, ms] of acumulado) {
    if (ms >= MINIMO_MS) {
      revisarVista(seccion);
      const segundos = Math.round(ms / 1000);
      registrarEvento('tiempo_seccion', { seccion, segundos, rango: rangoDe(segundos), page_location: paginaVista });
    }
  }
  acumulado.clear();
}

/* ---------------------------------------------------- profundidad */

const PORCENTAJES = [25, 50, 75, 100];
const alcanzados = new Set<number>();
let pendienteScroll = false;

function medirProfundidad() {
  pendienteScroll = false;
  const alto = document.documentElement.scrollHeight - window.innerHeight;
  if (alto <= 0) return;
  const recorrido = (window.scrollY / alto) * 100;
  for (const p of PORCENTAJES) {
    if (recorrido >= p - 1 && !alcanzados.has(p)) {
      alcanzados.add(p);
      registrarEvento('profundidad_lectura', { porcentaje: p });
    }
  }
}

/* ---------------------------------------------------- arranque */

let activo = false;

/** Se llama una vez al arrancar; sin consentimiento, los eventos no salen. */
export function activarSeguimiento() {
  if (activo || typeof window === 'undefined' || !('IntersectionObserver' in window)) return;
  activo = true;

  document.addEventListener('click', alClic, { capture: true, passive: true });

  observador = new IntersectionObserver(alCambiarVisibilidad, {
    threshold: Array.from({ length: 21 }, (_, i) => i / 20),
  });
  observarSecciones();
  new MutationObserver(observarSecciones).observe(document.body, { childList: true, subtree: true });

  window.addEventListener(
    'scroll',
    () => {
      if (pendienteScroll) return;
      pendienteScroll = true;
      requestAnimationFrame(medirProfundidad);
    },
    { passive: true },
  );

  // Al ocultar la pestaña del navegador se cierra el conteo; al volver, se
  // reanuda con lo que esté a la vista.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      enviarTiempos();
      for (const s of estados.values()) s.desde = 0;
    } else if (observador) {
      for (const el of estados.keys()) {
        observador.unobserve(el);
        observador.observe(el);
      }
    }
  });

  // Cambio de página dentro del sitio: se cierra la vista anterior.
  alCambiarDeVista(() => {
    enviarTiempos();
    vistas.clear();
    alcanzados.clear();
    temporizadores.forEach((t) => clearTimeout(t));
    temporizadores.clear();
    paginaVista = location.href;
    // Las secciones que siguen montadas empiezan de cero en la página nueva.
    if (observador) {
      for (const [el, s] of estados) {
        s.desde = 0;
        observador.unobserve(el);
        observador.observe(el);
      }
    }
  });
}
