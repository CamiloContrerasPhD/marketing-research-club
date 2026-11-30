import { Layout } from '@/components/Layout';
import { SITIO } from '@/config/sitio';
import { useEffect } from 'react';
import { useAnclaInicial, useRuta } from '@/lib/rutas';
import { analizarRuta } from '@/lib/idioma';
import Inicio from '@/pages/Inicio';
import Profesores from '@/pages/Profesores';
import PerfilProfesor from '@/pages/PerfilProfesor';
import NoEncontrada from '@/pages/NoEncontrada';

/**
 * Tabla de rutas del sitio. Para sumar una página: crear el componente en
 * src/pages/ y agregar una línea aquí (y, si debe tener su propio HTML con
 * metadatos al compartirse, su ruta en plugins/sitio.ts).
 *
 * Recibe la ruta en español: /en/faculty/x llega como /profesores/x (ver
 * src/lib/idioma.ts), así cada página existe una sola vez para los dos idiomas.
 */
function Pagina({ ruta }: { ruta: string }) {
  if (ruta === '/') return <Inicio />;

  if (SITIO.secciones.profesores !== 'oculto') {
    if (ruta === '/profesores') return <Profesores />;
    const perfil = ruta.match(/^\/profesores\/([a-z0-9-]+)$/);
    if (perfil) return <PerfilProfesor slug={perfil[1]} />;
  }

  return <NoEncontrada />;
}

export default function App() {
  const { idioma, canonica } = analizarRuta(useRuta());
  useAnclaInicial();
  useEffect(() => {
    document.documentElement.lang = idioma === 'en' ? 'en-US' : 'es-CO';
  }, [idioma]);
  return (
    <Layout>
      {/* key: cada cambio de página monta de nuevo y reinicia sus animaciones.
          Es la ruta en español, así cambiar de idioma no reinicia la página:
          se conservan la posición, la pestaña y los filtros. */}
      <div key={canonica} className="mrc-pagina">
        <Pagina ruta={canonica} />
      </div>
    </Layout>
  );
}
