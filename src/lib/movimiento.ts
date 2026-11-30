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
