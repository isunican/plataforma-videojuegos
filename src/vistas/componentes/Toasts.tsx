import { useApp } from '../../estado/AppContext';

const ICONOS = {
  exito: '✓',
  error: '!',
  info: 'i',
} as const;

export function Toasts() {
  const { toasts, descartarToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="toasts" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.tipo}`} role="status">
          <span className="toast-icono" aria-hidden="true">
            {ICONOS[toast.tipo]}
          </span>
          <span className="toast-mensaje">{toast.mensaje}</span>
          <button
            type="button"
            className="toast-cerrar"
            onClick={() => descartarToast(toast.id)}
            aria-label="Cerrar notificación"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
