import { useState } from 'react';
import { useApp } from '../../estado/AppContext';
import { ConfirmModal } from './ConfirmModal';

export function Pie() {
  const { reiniciarDemo, juegos } = useApp();
  const [confirmar, setConfirmar] = useState(false);

  return (
    <footer className="pie">
      <div className="contenedor pie-interior">
        <div>
          <span>
            <strong>PixelVault</strong> · Demo académica de la Plataforma de videojuegos
            <span className="pie-separador">·</span>
            Arquitectura en 3 capas · Datos guardados solo en este navegador
            {juegos.some((juego) => juego.igdbId) && (
              <>
                <span className="pie-separador">·</span>
                Datos de videojuegos proporcionados por{' '}
                <a href="https://www.igdb.com" target="_blank" rel="noreferrer">
                  IGDB
                </a>
              </>
            )}
          </span>
        </div>
        <button
          type="button"
          className="boton boton-fantasma boton-pequeno"
          onClick={() => setConfirmar(true)}
        >
          Reiniciar datos de demo
        </button>
      </div>

      <ConfirmModal
        abierto={confirmar}
        titulo="Reiniciar datos de la demo"
        peligro
        textoConfirmar="Sí, reiniciar"
        onCancelar={() => setConfirmar(false)}
        onConfirmar={() => {
          setConfirmar(false);
          reiniciarDemo();
        }}
      >
        <p>
          Se borrarán todos los cambios que hayas hecho (usuarios, compras, alquileres,
          juegos y pagos) y se restaurarán los datos iniciales de la demo.
        </p>
      </ConfirmModal>
    </footer>
  );
}
