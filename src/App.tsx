import { useEffect } from 'react';
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { AppProvider } from './estado/AppContext';
import { Cabecera } from './vistas/componentes/Cabecera';
import { DemoRunner } from './vistas/componentes/DemoRunner';
import { Pie } from './vistas/componentes/Pie';
import { RutaProtegida } from './vistas/componentes/RutaProtegida';
import { Toasts } from './vistas/componentes/Toasts';
import { AdminPage } from './vistas/paginas/AdminPage';
import { BibliotecaPage } from './vistas/paginas/BibliotecaPage';
import { CasosUsoPage } from './vistas/paginas/CasosUsoPage';
import { CatalogoPage } from './vistas/paginas/CatalogoPage';
import { DeseadosPage } from './vistas/paginas/DeseadosPage';
import { JuegoDetallePage } from './vistas/paginas/JuegoDetallePage';
import { LoginPage } from './vistas/paginas/LoginPage';
import { PerfilPage } from './vistas/paginas/PerfilPage';

function DesplazarArriba() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <HashRouter>
      <AppProvider>
        <div className="app-shell">
          <DesplazarArriba />
          <Cabecera />
          <main className="contenido-principal">
            <Routes>
              <Route path="/" element={<CatalogoPage />} />
              <Route path="/juego/:id" element={<JuegoDetallePage />} />
              <Route path="/casos-de-uso" element={<CasosUsoPage />} />
              <Route path="/login" element={<LoginPage modo="login" />} />
              <Route path="/registro" element={<LoginPage modo="registro" />} />
              <Route
                path="/biblioteca"
                element={
                  <RutaProtegida>
                    <BibliotecaPage />
                  </RutaProtegida>
                }
              />
              <Route
                path="/deseados"
                element={
                  <RutaProtegida>
                    <DeseadosPage />
                  </RutaProtegida>
                }
              />
              <Route
                path="/perfil"
                element={
                  <RutaProtegida>
                    <PerfilPage />
                  </RutaProtegida>
                }
              />
              <Route path="/admin" element={<Navigate to="/admin/juegos" replace />} />
              <Route
                path="/admin/:seccion"
                element={
                  <RutaProtegida soloAdmin>
                    <AdminPage />
                  </RutaProtegida>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Pie />
          <Toasts />
          <DemoRunner />
        </div>
      </AppProvider>
    </HashRouter>
  );
}
