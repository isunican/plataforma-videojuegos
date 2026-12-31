import type { Juego } from '../../dominio/tipos';
import { ETIQUETA_GENERO } from '../../dominio/tipos';

function hashTexto(texto: string): number {
  let hash = 0;
  for (let i = 0; i < texto.length; i += 1) {
    hash = (hash * 31 + texto.charCodeAt(i)) % 360;
  }
  return hash;
}

interface PortadaJuegoProps {
  juego: Juego;
  variante?: number;
  etiqueta?: string;
  compacta?: boolean;
}

/**
 * Portada generada con CSS (sin imágenes externas) para que la demo sea
 * completamente autocontenida en GitHub Pages.
 */
export function PortadaJuego({ juego, variante = 0, etiqueta, compacta = false }: PortadaJuegoProps) {
  const tono = (hashTexto(juego.nombre) + variante * 43) % 360;
  const tono2 = (tono + 75) % 360;
  const iniciales = juego.nombre
    .split(/\s+/)
    .map((parte) => parte[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const textoEtiqueta =
    etiqueta ??
    (variante === 0
      ? juego.nombre
      : variante <= juego.capturas.length
        ? `Captura ${variante}`
        : `Vídeo ${variante - juego.capturas.length}`);

  return (
    <div
      className={`portada ${compacta ? 'portada-compacta' : ''}`}
      style={{
        background: `linear-gradient(135deg, hsl(${tono} 72% 34%) 0%, hsl(${tono2} 70% 13%) 100%)`,
      }}
      aria-hidden="true"
    >
      <span className="portada-brillo" />
      <span className="portada-rejilla" />
      {!compacta && <span className="portada-iniciales">{iniciales}</span>}
      <span className="portada-etiqueta">{textoEtiqueta}</span>
      {!compacta && (
        <span className="portada-genero">{ETIQUETA_GENERO[juego.generos[0]]}</span>
      )}
    </div>
  );
}
