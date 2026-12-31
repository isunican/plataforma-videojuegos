import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  idDeActor,
  obtenerCasoDemo,
  type ObjetivoDemo,
  type PasoDemo,
} from '../../demo/casosDemo';
import {
  CLAVE_SIMULACION,
  lanzarSimulacionCaso,
} from '../../demo/controlSimulacion';
import { useApp } from '../../estado/AppContext';

function dormir(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function esVisible(elemento: Element): elemento is HTMLElement {
  if (!(elemento instanceof HTMLElement)) return false;
  const estilo = window.getComputedStyle(elemento);
  return (
    estilo.display !== 'none' &&
    estilo.visibility !== 'hidden' &&
    elemento.getClientRects().length > 0
  );
}

function resolverRaiz(dentro?: string): ParentNode {
  return (dentro && document.querySelector(dentro)) || document;
}

function buscarCampo(
  campo: string,
  dentro?: string,
): HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null {
  const raiz = resolverRaiz(dentro);
  const buscado = normalizar(campo);
  const controles = Array.from(
    raiz.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
      'input:not([type="checkbox"]):not([type="radio"]), textarea, select',
    ),
  ).filter(esVisible);

  // Primero buscamos por la etiqueta (<label>) que envuelve al control.
  for (const etiqueta of Array.from(raiz.querySelectorAll<HTMLLabelElement>('label'))) {
    if (!esVisible(etiqueta)) continue;
    if (!normalizar(etiqueta.textContent ?? '').includes(buscado)) continue;
    const control = etiqueta.querySelector<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >('input:not([type="checkbox"]):not([type="radio"]), textarea, select');
    if (control && esVisible(control)) return control;
  }

  // Después por aria-label o placeholder (buscadores sin etiqueta visible).
  return (
    controles.find((control) => {
      const aria = normalizar(control.getAttribute('aria-label') ?? '');
      const placeholder = normalizar(control.getAttribute('placeholder') ?? '');
      return aria.includes(buscado) || placeholder.includes(buscado);
    }) ?? null
  );
}

function buscarElemento(objetivo: ObjetivoDemo): HTMLElement | null {
  const raiz = resolverRaiz(objetivo.dentro);

  if (objetivo.selector) {
    const elemento = raiz.querySelector(objetivo.selector);
    if (elemento instanceof HTMLElement && esVisible(elemento)) return elemento;
  }

  if (objetivo.texto) {
    const texto = normalizar(objetivo.texto);
    const candidatos = Array.from(
      raiz.querySelectorAll<HTMLElement>(
        'button, a, label, [role="button"], summary, input[type="checkbox"], input[type="radio"]',
      ),
    );
    const encontrado = candidatos.find(
      (elemento) => esVisible(elemento) && normalizar(elemento.textContent ?? '').includes(texto),
    );
    if (encontrado) return encontrado;
  }

  if (objetivo.campo) return buscarCampo(objetivo.campo, objetivo.dentro);
  return null;
}

function elementoParaResaltar(objetivo: ObjetivoDemo): HTMLElement | null {
  if (objetivo.selector || objetivo.texto) return buscarElemento(objetivo);
  if (objetivo.campo) {
    const control = buscarCampo(objetivo.campo, objetivo.dentro);
    return (control?.closest('label') as HTMLElement | null) ?? control;
  }
  return null;
}

function asignarValor(
  control: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  valor: string,
): void {
  const prototipo =
    control instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : control instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototipo, 'value')?.set;
  setter?.call(control, valor);
  control.dispatchEvent(new Event('input', { bubbles: true }));
  control.dispatchEvent(new Event('change', { bubbles: true }));
}

async function esperarEncontrado<T extends HTMLElement>(
  buscador: () => T | null,
  tiempoMaximo = 1600,
): Promise<T | null> {
  const fin = Date.now() + tiempoMaximo;
  while (Date.now() < fin) {
    const encontrado = buscador();
    if (encontrado) return encontrado;
    await dormir(50);
  }
  return null;
}

let elementoResaltado: HTMLElement | null = null;

function limpiarResaltado(): void {
  if (elementoResaltado) {
    elementoResaltado.classList.remove('demo-resaltado');
    elementoResaltado = null;
  }
  document
    .querySelectorAll('.demo-resaltado')
    .forEach((elemento) => elemento.classList.remove('demo-resaltado'));
}

function marcarResaltado(elemento: HTMLElement | null): void {
  limpiarResaltado();
  if (!elemento) return;
  elementoResaltado = elemento;
  elemento.classList.add('demo-resaltado');
  elemento.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/**
 * Ejecutor de la demo interactiva de casos de uso.
 * Vive fuera de las rutas para que el panel de narración y la simulación
 * continúen mientras la aplicación navega entre páginas.
 */
export function DemoRunner() {
  const api = useApp();
  const navigate = useNavigate();

  const [casoId, setCasoId] = useState<string | null>(() => {
    try {
      const id = sessionStorage.getItem(CLAVE_SIMULACION);
      return id && obtenerCasoDemo(id) ? id : null;
    } catch {
      return null;
    }
  });
  const caso = obtenerCasoDemo(casoId) ?? null;
  const [indice, setIndice] = useState(0);
  const [completado, setCompletado] = useState(false);

  const apiRef = useRef(api);
  apiRef.current = api;
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const avanzarRef = useRef<(() => void) | null>(null);

  const esperarAvance = (ms: number): Promise<void> =>
    new Promise((resolve) => {
      let terminado = false;
      const terminar = () => {
        if (terminado) return;
        terminado = true;
        window.clearTimeout(temporizador);
        if (avanzarRef.current === terminar) avanzarRef.current = null;
        resolve();
      };
      const temporizador = window.setTimeout(terminar, ms);
      avanzarRef.current = terminar;
    });

  const ejecutarPaso = async (paso: PasoDemo): Promise<void> => {
    limpiarResaltado();

    if (paso.sesion) {
      if (paso.sesion === 'anonimo') {
        apiRef.current.cerrarSesion();
        navigateRef.current('/');
      } else {
        const id = idDeActor(paso.sesion);
        if (id) apiRef.current.abrirSesion(id);
      }
      await dormir(180);
    }

    if (paso.ruta) {
      navigateRef.current(paso.ruta);
      await dormir(320);
    }

    const escrituras = paso.escribir
      ? Array.isArray(paso.escribir)
        ? paso.escribir
        : [paso.escribir]
      : [];

    for (const escritura of escrituras) {
      const campo = await esperarEncontrado(() =>
        buscarCampo(escritura.campo, escritura.dentro),
      );
      if (campo) {
        asignarValor(campo, escritura.valor);
        await dormir(90);
      } else {
        console.warn('[demo] No se encontró el campo', escritura.campo);
      }
    }
    if (escrituras.length > 0) await dormir(80);

    if (paso.seleccionar) {
      const seleccion = paso.seleccionar;
      const campo = await esperarEncontrado(
        () => buscarCampo(seleccion.campo, seleccion.dentro) as HTMLSelectElement | null,
      );
      if (campo) {
        asignarValor(campo, seleccion.valor);
        await dormir(140);
      } else {
        console.warn('[demo] No se encontró el selector', seleccion.campo);
      }
    }

    if (paso.resaltar) {
      const objetivo =
        typeof paso.resaltar === 'string' ? { selector: paso.resaltar } : paso.resaltar;
      const elemento = await esperarEncontrado(() => elementoParaResaltar(objetivo));
      marcarResaltado(elemento);
      await dormir(200);
    }

    if (paso.click) {
      const objetivo = paso.click;
      const elemento = await esperarEncontrado(() => buscarElemento(objetivo));
      if (elemento) {
        marcarResaltado(elemento);
        await dormir(140);
        elemento.click();
        await dormir(460);
      } else {
        console.warn('[demo] No se encontró el elemento para pulsar', objetivo);
      }
    }

    if (paso.accion) {
      const actual = apiRef.current;
      const resultado = paso.accion({ servicios: actual.servicios });
      if (resultado && !paso.silencio) {
        if (resultado.ok) actual.exito(resultado.mensaje);
        else actual.error(resultado.mensaje);
      }
      actual.recargar();
      await dormir(240);
    }
  };

  useEffect(() => {
    if (!caso) return;
    let cancelado = false;
    setIndice(0);
    setCompletado(false);

    const ejecutar = async () => {
      for (let i = 0; i < caso.pasos.length; i += 1) {
        if (cancelado) return;
        setIndice(i);
        await dormir(280);
        if (cancelado) return;
        await ejecutarPaso(caso.pasos[i]);
        if (cancelado) return;
        await esperarAvance(caso.pasos[i].espera ?? 1400);
        if (cancelado) return;
      }
      limpiarResaltado();
      setIndice(caso.pasos.length);
      setCompletado(true);
      try {
        sessionStorage.removeItem(CLAVE_SIMULACION);
      } catch {
        // Ignorar.
      }
    };

    void ejecutar();

    return () => {
      cancelado = true;
      const resolver = avanzarRef.current;
      avanzarRef.current = null;
      resolver?.();
      limpiarResaltado();
    };
    // Solo reiniciamos el guion cuando cambia el caso seleccionado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [casoId]);

  if (!caso) return null;

  const detener = () => {
    try {
      sessionStorage.removeItem(CLAVE_SIMULACION);
    } catch {
      // Ignorar.
    }
    setCasoId(null);
    setCompletado(false);
  };

  const verMasCasos = () => {
    navigate('/casos-de-uso');
    detener();
  };

  const progreso = caso.pasos.length > 0 ? (indice / caso.pasos.length) * 100 : 0;

  return (
    <aside className="demo-panel" aria-live="polite" aria-label="Simulación de caso de uso">
      <div className="demo-panel-cabecera">
        <span className="demo-badge">Caso de uso en directo</span>
        <button
          type="button"
          className="boton-icono demo-cerrar"
          onClick={detener}
          aria-label="Detener simulación"
        >
          ✕
        </button>
      </div>
      <h3>{caso.nombre}</h3>

      {completado ? (
        <>
          <p className="demo-completado">✓ Caso de uso completado</p>
          <p className="demo-narracion">{caso.resumen}</p>
        </>
      ) : (
        <p className="demo-paso">
          Paso {indice + 1} de {caso.pasos.length} · {caso.actor}
        </p>
      )}

      <ol className="demo-pasos" aria-label="Pasos del caso de uso">
        {caso.pasos.map((paso, i) => {
          const estado = completado || i < indice ? 'hecho' : i === indice ? 'actual' : 'pendiente';
          return (
            <li
              key={`${caso.id}-paso-${i}`}
              className={`demo-paso-item demo-paso-${estado}`}
              aria-current={estado === 'actual' ? 'step' : undefined}
            >
              <span className="demo-paso-marca" aria-hidden="true">
                {estado === 'hecho' ? '✓' : i + 1}
              </span>
              <span className="demo-paso-texto">{paso.narracion}</span>
            </li>
          );
        })}
      </ol>

      {!completado && (
        <div
          className="demo-progreso"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progreso)}
        >
          <span style={{ width: `${progreso}%` }} />
        </div>
      )}

      {completado ? (
        <div className="demo-controles">
          <button
            type="button"
            className="boton boton-primario boton-pequeno"
            onClick={() => lanzarSimulacionCaso(caso.id)}
          >
            Repetir
          </button>
          <button
            type="button"
            className="boton boton-secundario boton-pequeno"
            onClick={verMasCasos}
          >
            Ver más casos
          </button>
        </div>
      ) : (
        <div className="demo-controles">
          <button
            type="button"
            className="boton boton-primario boton-pequeno"
            onClick={() => avanzarRef.current?.()}
          >
            Siguiente →
          </button>
          <button
            type="button"
            className="boton boton-fantasma boton-pequeno"
            onClick={detener}
          >
            Detener
          </button>
        </div>
      )}
    </aside>
  );
}
