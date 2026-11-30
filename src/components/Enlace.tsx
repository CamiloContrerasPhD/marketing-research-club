import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { href, navegar } from '@/lib/rutas';
import { localizar, useIdioma } from '@/lib/idioma';

/**
 * Enlace interno. Se ve y se comporta como un <a> (clic derecho, abrir en
 * pestaña nueva, Ctrl+clic), pero dentro del sitio cambia de página sin
 * recargar. Los enlaces externos se abren en pestaña nueva.
 *
 * `to` se escribe siempre con la ruta en español ("/profesores/x"): el enlace
 * la convierte al idioma de la página abierta ("/en/faculty/x").
 */
export function Enlace({
  to,
  onClick,
  ...resto
}: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const idioma = useIdioma();
  const externo = /^(https?:|mailto:|tel:)/.test(to);
  const destino = localizar(to, idioma);
  if (externo) {
    return <a href={to} target="_blank" rel="noopener noreferrer" onClick={onClick} {...resto} />;
  }
  const alHacerClic = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    navegar(destino);
  };
  return <a href={href(destino)} onClick={alHacerClic} {...resto} />;
}
