import type { CSSProperties, ReactNode } from 'react';
import { Isotipo } from '@/components/brand/Isotipo';

/**
 * Cabecera de las páginas internas. Repite la receta del héroe del inicio
 * (degradado azul, trama isométrica, acentos amarillo y naranja en menor
 * proporción que el azul, isotipo gigante tenue) para que cualquier página
 * nueva nazca con la misma identidad sin copiar estilos.
 */
export function HeroInterno({
  children,
  pie,
  compacto = false,
}: {
  children: ReactNode;
  /** Franja inferior a todo el ancho (por ejemplo, el cintillo). */
  pie?: ReactNode;
  compacto?: boolean;
}) {
  return (
    <section data-seccion="portada" className="relative overflow-hidden bg-mrc-blue-deep">
      <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_15%_0%,var(--mrc-blue-light)_0%,var(--mrc-blue)_42%,var(--mrc-blue-deep)_100%)]" />
      <div className="mrc-iso-grid mrc-iso-deriva absolute inset-0 opacity-35" />
      <div className="pointer-events-none absolute -left-20 bottom-10 h-64 w-64 rounded-full bg-mrc-yellow/10 blur-[110px]" />
      <Isotipo
        variant="blanco"
        className="pointer-events-none absolute -right-16 bottom-0 h-[55%] w-auto opacity-[0.035] lg:-right-10 lg:h-[85%] lg:opacity-[0.04]"
      />
      <div
        className={`relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-6 ${
          compacto ? 'pb-12 pt-28 lg:pt-32' : 'pb-16 pt-32 lg:pb-20 lg:pt-40'
        }`}
      >
        {children}
      </div>
      {pie && <div className="relative z-10">{pie}</div>}
    </section>
  );
}

/** Titular con palabras que suben desde una máscara, una tras otra. */
export function TitularCinetico({
  palabras,
  resaltar,
  className = '',
}: {
  palabras: string[];
  /** Índice de la palabra que lleva el subrayado amarillo que se pinta. */
  resaltar?: number;
  className?: string;
}) {
  return (
    <h1 className={className}>
      {palabras.map((p, i) => (
        <span key={`${p}-${i}`}>
          <span className="mrc-palabra pb-[0.08em]">
            <span style={{ '--i': i } as CSSProperties}>
              {/* El subrayado va en un span propio: si compartiera elemento con
                  la animación de subida, una animación anularía a la otra. */}
              {i === resaltar ? <span className="mrc-subrayado-vivo">{p}</span> : p}
            </span>
          </span>
          {i < palabras.length - 1 ? ' ' : ''}
        </span>
      ))}
    </h1>
  );
}
