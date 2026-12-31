import {
  AREAS_DEMO,
  CASOS_DEMO,
} from '../../demo/casosDemo';
import { lanzarSimulacionCaso } from '../../demo/controlSimulacion';

export function CasosUsoPage() {
  return (
    <div className="pagina pagina-casos">
      <div className="pagina-cabecera">
        <div>
          <span className="sobrelinea">Demo interactiva</span>
          <h1>Casos de uso en directo</h1>
          <p>
            Elige cualquiera de los 34 casos de uso del diseño y la propia aplicación lo
            ejecutará delante de ti: navegará por sus pantallas, rellenará formularios, pulsará
            botones y mostrará el resultado como si un usuario real estuviera usando la web.
          </p>
        </div>
      </div>

      <div className="tarjeta seccion casos-aviso">
        <p>
          <strong>Cómo funciona:</strong> al iniciar una simulación se reinician los datos de
          demo, se inicia sesión con el actor que corresponda y un panel flotante va narrando
          cada paso. Puedes pulsar <strong>«Siguiente»</strong> para avanzar más rápido o{' '}
          <strong>«Detener»</strong> en cualquier momento.
        </p>
      </div>

      {AREAS_DEMO.map((area) => {
        const casos = CASOS_DEMO.filter((caso) => caso.area === area);
        return (
          <section key={area} className="casos-grupo">
            <div className="seccion-cabecera seccion-cabecera-suelta">
              <h2>{area}</h2>
              <span className="seccion-subtitulo">
                {casos.length} {casos.length === 1 ? 'caso de uso' : 'casos de uso'}
              </span>
            </div>
            <div className="rejilla-casos">
              {casos.map((caso) => {
                const numero = CASOS_DEMO.findIndex((c) => c.id === caso.id) + 1;
                return (
                  <article key={caso.id} className="tarjeta caso-card">
                    <div className="caso-cabecera">
                      <span className="caso-numero">{String(numero).padStart(2, '0')}</span>
                      <span className="etiqueta etiqueta-suave">{caso.actor}</span>
                    </div>
                    <h3>{caso.nombre}</h3>
                    <p>{caso.descripcion}</p>
                    <button
                      type="button"
                      className="boton boton-primario boton-pequeno caso-boton"
                      data-demo-caso={caso.id}
                      onClick={() => lanzarSimulacionCaso(caso.id)}
                    >
                      ▶ Simular caso de uso
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
