import { useCallback, useEffect, useState } from 'react';
import { borrarSesion, guardarSesion, leerSesion } from './api.js';
import Login from './pages/Login.jsx';
import Clientes from './pages/Clientes.jsx';
import Productos from './pages/Productos.jsx';
import Facturas from './pages/Facturas.jsx';

const SECCIONES = { Facturas, Clientes, Productos };

export default function App() {
  const [sesion, setSesion] = useState(leerSesion);
  const [seccion, setSeccion] = useState('Facturas');
  const [aviso, setAviso] = useState(null);

  // tipo puede ser "ok" o "error"
  const avisar = useCallback((texto, tipo = 'ok') => setAviso({ texto, tipo }), []);

  const salir = useCallback(() => {
    borrarSesion();
    setSesion(null);
  }, []);

  useEffect(() => {
    const vencida = () => {
      salir();
      avisar('Tu sesión venció. Inicia sesión de nuevo.', 'error');
    };
    window.addEventListener('sesion-vencida', vencida);
    return () => window.removeEventListener('sesion-vencida', vencida);
  }, [salir, avisar]);

  useEffect(() => {
    if (!aviso) return undefined;
    const tiempo = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(tiempo);
  }, [aviso]);

  const entrar = (datos) => {
    guardarSesion(datos);
    setAviso(null);
    setSeccion('Facturas');
    setSesion(datos);
  };

  const Pagina = SECCIONES[seccion];

  return (
    <>
      {!sesion ? (
        <Login alEntrar={entrar} />
      ) : (
        <div className="app">
          <header className="barra">
            <strong className="marca">Facturación</strong>
            <nav aria-label="Secciones">
              {Object.keys(SECCIONES).map((nombre) => (
                <button
                  key={nombre}
                  className="pestana"
                  aria-current={nombre === seccion ? 'page' : undefined}
                  onClick={() => setSeccion(nombre)}
                >
                  {nombre}
                </button>
              ))}
            </nav>
            <div className="cuenta">
              <span>
                {sesion.usuario} <small>{sesion.rol}</small>
              </span>
              <button className="enlace" onClick={salir}>Cerrar sesión</button>
            </div>
          </header>
          <main>
            {/* Solo mejora la interfaz: los permisos reales se validan en el backend */}
            <Pagina esAdmin={sesion.rol === 'ADMINISTRADOR'} avisar={avisar} />
          </main>
        </div>
      )}
      <div className="avisos" role="status" aria-live="polite">
        {aviso && <p className={`aviso ${aviso.tipo}`}>{aviso.texto}</p>}
      </div>
    </>
  );
}
