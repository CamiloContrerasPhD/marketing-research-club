import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { href, navegar } from '@/lib/rutas';

/**
 * Enlace interno. Se ve y se comporta como un <a> (clic derecho, abrir en
 * pestaña nueva, Ctrl+clic), pero dentro del sitio cambia de página sin
 * recargar. Los enlaces externos se abren en pestaña nueva.
 */
export function Enlace({
  to,
  onClick,
  ...resto
}: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const externo = /^(https?:|mailto:|tel:)/.test(to);
  if (externo) {
    return <a href={to} target="_blank" rel="noopener noreferrer" onClick={onClick} {...resto} />;
  }
  const alHacerClic = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    navegar(to);
  };
  return <a href={href(to)} onClick={alHacerClic} {...resto} />;
}
