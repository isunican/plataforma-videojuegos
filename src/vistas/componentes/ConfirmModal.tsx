import { useState, type ReactNode } from 'react';
import { Modal } from './Modal';

interface ConfirmModalProps {
  abierto: boolean;
  titulo: string;
  children: ReactNode;
  textoConfirmar?: string;
  textoCancelar?: string;
  peligro?: boolean;
  onConfirmar: () => void | Promise<void>;
  onCancelar: () => void;
}

/**
 * Diálogo de confirmación reutilizable. La acción original del usuario más la
 * confirmación en este diálogo constituyen la doble confirmación de las
 * operaciones críticas (pagos y eliminaciones, RNF 05).
 */
export function ConfirmModal({
  abierto,
  titulo,
  children,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  peligro = false,
  onConfirmar,
  onCancelar,
}: ConfirmModalProps) {
  const [ocupado, setOcupado] = useState(false);

  const confirmar = async () => {
    if (ocupado) return;
    setOcupado(true);
    try {
      await onConfirmar();
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Modal
      abierto={abierto}
      titulo={titulo}
      onCerrar={() => {
        if (!ocupado) onCancelar();
      }}
      pie={
        <>
          <button
            type="button"
            className="boton boton-secundario"
            onClick={onCancelar}
            disabled={ocupado}
          >
            {textoCancelar}
          </button>
          <button
            type="button"
            className={`boton ${peligro ? 'boton-peligro' : 'boton-primario'}`}
            onClick={confirmar}
            disabled={ocupado}
          >
            {ocupado ? 'Procesando…' : textoConfirmar}
          </button>
        </>
      }
    >
      <div className="confirmacion-contenido">{children}</div>
    </Modal>
  );
}
