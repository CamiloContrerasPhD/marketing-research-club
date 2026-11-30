/**
 * Utilidades de movimiento, sin librerías.
 *
 * Todo el motion del sitio pasa por aquí o por las clases `mrc-*` de
 * index.css, y respeta la preferencia del sistema "reducir movimiento":
 * quien la tiene activa ve el estado final sin animación.
 */
import { useEffect, useRef, useState } from 'react';

export function prefiereMenosMovimiento() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Devuelve [ref, visible]. `visible` pasa a true la primera vez que el
 * elemento entra en pantalla y se queda así (las entradas no se repiten).
 */
export function useEnVista<T extends Element>(margen = '0px 0px -12% 0px') {
  const ref = useRef<T>(null);
  // Sin animaciones (o sin IntersectionObserver), todo nace visible.
  const [visible, setVisible] = useState(
    () => prefiereMenosMovimiento() || typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    const obs = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: margen },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [margen, visible]);

  return [ref, visible] as const;
}

/** Cuenta de 0 al valor cuando `activo` pasa a true (curva que frena al final). */
export function useConteo(valor: number, activo: boolean, duracion = 1400) {
  const [actual, setActual] = useState(0);
  const quieto = prefiereMenosMovimiento();

  useEffect(() => {
    if (!activo || quieto) return;
    let cuadro = 0;
    const inicio = performance.now();
    const paso = (ahora: number) => {
      const t = Math.min(1, (ahora - inicio) / duracion);
      setActual(Math.round(valor * (1 - Math.pow(1 - t, 4))));
      if (t < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [valor, activo, duracion, quieto]);

  return quieto ? valor : actual;
}

/**
 * Progreso de 0 a 1 de un elemento mientras se recorre con el scroll.
 * Lo usa la línea de tiempo para "dibujarse" a medida que se baja.
 */
export function useProgresoScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [progreso, setProgreso] = useState(() => (prefiereMenosMovimiento() ? 1 : 0));

  useEffect(() => {
    if (prefiereMenosMovimiento()) return;
    let cuadro = 0;
    const medir = () => {
      cuadro = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const alto = window.innerHeight;
      const p = (alto * 0.75 - r.top) / Math.max(1, r.height);
      setProgreso(Math.max(0, Math.min(1, p)));
    };
    const alMover = () => {
      if (!cuadro) cuadro = requestAnimationFrame(medir);
    };
    alMover();
    window.addEventListener('scroll', alMover, { passive: true });
    window.addEventListener('resize', alMover);
    return () => {
      window.removeEventListener('scroll', alMover);
      window.removeEventListener('resize', alMover);
      cancelAnimationFrame(cuadro);
    };
  }, []);

  return [ref, progreso] as const;
}

/* ------------------------------------------------------------------------ */
/*  Apariciones al hacer scroll, para todo el sitio                         */
/* ------------------------------------------------------------------------ */

/**
 * Activa el movimiento de entrada de cualquier elemento marcado con
 * `data-aparecer` (ver index.css, bloque "Motion general"):
 *
 *   data-aparecer             sube y aparece
 *   data-aparecer="regla"     la barra tricolor se dibuja de izquierda a derecha
 *   data-aparecer="imagen"    la imagen se descubre con una cortina
 *   data-aparecer="iso"       el isotipo entra girando apenas
 *   data-aparecer="hijos"     cada hijo directo entra en cascada
 *   data-orden="1…8"          retrasa la entrada (encabezado, título, barra, texto…)
 *
 * La clase `mov` en <html> es la que esconde lo que aún no entra: si este
 * código no corre (sin JavaScript, navegador viejo) o la persona pidió
 * "reducir movimiento", nada se esconde y todo se ve quieto. Un solo
 * observador sirve a toda la página y sigue los elementos que aparecen
 * después (cambio de página, filtros, pestañas).
 */
export function activarMovimiento() {
  if (typeof window === 'undefined' || prefiereMenosMovimiento()) return;
  if (typeof IntersectionObserver === 'undefined' || typeof MutationObserver === 'undefined') return;
  const raiz = document.documentElement;
  raiz.classList.add('mov');

  const observador = new IntersectionObserver(
    (entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        if (el.dataset.aparecer === 'hijos') {
          Array.from(el.children).forEach((hijo, i) =>
            (hijo as HTMLElement).style.setProperty('--i', String(Math.min(i, 12))),
          );
        }
        el.classList.add('is-visible');
        observador.unobserve(el);
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );

  const vigilar = (base: ParentNode) =>
    base.querySelectorAll<HTMLElement>('[data-aparecer]:not(.is-visible)').forEach((el) => observador.observe(el));

  vigilar(document);
  new MutationObserver((cambios) => {
    for (const c of cambios) {
      c.addedNodes.forEach((n) => {
        if (!(n instanceof HTMLElement)) return;
        if (n.matches('[data-aparecer]:not(.is-visible)')) observador.observe(n);
        vigilar(n);
      });
    }
  }).observe(document.body, { childList: true, subtree: true });
}

/** Avance de la lectura de la página, de 0 a 1 (barra bajo el encabezado). */
export function useAvanceLectura() {
  const [avance, setAvance] = useState(0);
  useEffect(() => {
    let cuadro = 0;
    const medir = () => {
      cuadro = 0;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setAvance(total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0);
    };
    const pedir = () => {
      if (!cuadro) cuadro = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener('scroll', pedir);
      window.removeEventListener('resize', pedir);
    };
  }, []);
  return avance;
}

/**
 * Héroe que se despide al bajar: escribe en el elemento la variable --p
 * (0 arriba, 1 cuando el héroe salió de la pantalla). index.css la usa
 * para que el texto suba y se desvanezca y el fondo se quede atrás.
 */
export function useHeroeAlScroll<T extends HTMLElement = HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefiereMenosMovimiento()) return;
    let cuadro = 0;
    const medir = () => {
      cuadro = 0;
      const alto = el.offsetHeight || window.innerHeight;
      el.style.setProperty('--p', String(Math.min(1, Math.max(0, window.scrollY / alto))));
    };
    const pedir = () => {
      if (!cuadro) cuadro = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener('scroll', pedir, { passive: true });
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener('scroll', pedir);
    };
  }, []);
  return ref;
}

/**
 * Luz que sigue al puntero sobre las tarjetas oscuras (.mrc-foco), solo en
 * pantallas con mouse. Un único oyente para todo el sitio.
 */
export function activarFoco() {
  if (typeof window === 'undefined' || prefiereMenosMovimiento()) return;
  if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
  document.addEventListener(
    'pointermove',
    (e) => {
      const el = (e.target as Element | null)?.closest?.('.mrc-foco') as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    },
    { passive: true },
  );
}
