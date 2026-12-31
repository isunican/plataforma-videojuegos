import { useState } from 'react';
import { useApp } from '../../estado/AppContext';
import { ConfirmModal } from './ConfirmModal';

export function Pie() {
  const { reiniciarDemo } = useApp();
  const [confirmar, setConfirmar] = useState(false);

  return (
    <footer className="pie">
      <div className="contenedor pie-interior">
        <div>
          <strong>PixelVault</strong> · Demo académica de la Plataforma de videojuegos
          <span className="pie-separador">·</span>
          Arquitectura en 3 capas · Datos guardados solo en este navegador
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
