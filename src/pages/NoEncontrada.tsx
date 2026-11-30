import { ArrowRight } from 'lucide-react';
import { HeroInterno } from '@/components/HeroInterno';
import { Enlace } from '@/components/Enlace';
import { useMetaPagina } from '@/lib/rutas';
import { useT } from '@/lib/idioma';

/** Cualquier dirección que no existe. GitHub Pages la sirve desde 404.html. */
export default function NoEncontrada() {
  const { t } = useT();
  const T = t.noEncontrada;
  useMetaPagina(T.titulo);
  return (
    <HeroInterno>
      <p className="text-[0.7rem] font-bold uppercase tracking-[0.28em] text-mrc-yellow sm:text-xs">{T.error}</p>
      <h1 className="mt-5 max-w-3xl text-[2.6rem] font-black leading-[0.98] tracking-tight text-white sm:text-6xl">
        {T.encabezadoAntes} <span className="mrc-subrayado-vivo">{T.encabezadoResaltado}</span>
      </h1>
      <p className="mt-6 max-w-xl text-base font-medium text-white/75 sm:text-lg">
        {T.texto}
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Enlace
          to="/"
          className="btn-reveal inline-flex items-center justify-center gap-2 rounded-xl bg-mrc-yellow px-8 py-4 text-base font-bold uppercase tracking-wide text-mrc-blue-deep transition-colors hover:bg-mrc-yellow-deep"
        >
          {T.inicio}
        </Enlace>
        <Enlace
          to="/profesores"
          className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-white/40 px-8 py-4 text-base font-bold uppercase tracking-wide text-white transition-colors hover:border-white hover:bg-white hover:text-mrc-blue-deep"
        >
          {T.profesores} <ArrowRight className="h-5 w-5" />
        </Enlace>
      </div>
    </HeroInterno>
  );
}
