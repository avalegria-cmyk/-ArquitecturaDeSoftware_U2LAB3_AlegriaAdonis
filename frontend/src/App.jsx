import { useCallback, useEffect, useState } from 'react';
import { borrarSesion, guardarSesion, leerSesion } from './api.js';
import Icon from './components/Icon.jsx';
import Login from './pages/Login.jsx';
import Clientes from './pages/Clientes.jsx';
import Productos from './pages/Productos.jsx';
import Facturas from './pages/Facturas.jsx';

const SECCIONES = [
  { id: 'clientes', nombre: 'Clientes', icono: 'users', Pagina: Clientes },
  { id: 'productos', nombre: 'Productos', icono: 'box', Pagina: Productos },
  { id: 'facturas', nombre: 'Facturación', icono: 'receipt', Pagina: Facturas },
];

export default function App() {
  const [sesion, setSesion] = useState(leerSesion);
  const [seccion, setSeccion] = useState('clientes');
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
    setSeccion('clientes');
    setSesion(datos);
  };

  if (!sesion) return <Login alEntrar={entrar} aviso={aviso?.tipo === 'error' ? aviso.texto : ''} />;

  const actual = SECCIONES.find((s) => s.id === seccion);
  const { Pagina } = actual;
  const inicial = sesion.usuario.slice(0, 1).toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <span className="brand">
          <span className="brand-mark"><Icon name="spark" size={21} /></span>
          <span className="brand-name">Sistema <span>Facturación</span></span>
        </span>

        <div className="sidebar-caption">ESPACIO DE TRABAJO</div>
        <nav className="side-nav" aria-label="Secciones">
          {SECCIONES.map((s) => (
            <button
              key={s.id}
              className={`nav-item ${s.id === seccion ? 'active' : ''}`}
              aria-current={s.id === seccion ? 'page' : undefined}
              onClick={() => setSeccion(s.id)}
            >
              <Icon name={s.icono} size={19} />
              <span>{s.nombre}</span>
              {s.id === seccion && <span className="nav-indicator" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-note">
          <span className="note-icon"><Icon name="shield" size={18} /></span>
          <p>Acceso con JWT y permisos por rol.</p>
          <span>Conexión cifrada con HTTPS.</span>
        </div>

        <div className="sidebar-profile">
          <span className="avatar">{inicial}</span>
          <span className="profile-copy">
            <strong>{sesion.usuario}</strong>
            <small>{sesion.rol}</small>
          </span>
          <button className="icon-button logout-button" onClick={salir} title="Cerrar sesión" aria-label="Cerrar sesión">
            <Icon name="logout" size={18} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs"><span>Espacio de trabajo</span><b>/</b><strong>{actual.nombre}</strong></div>
          <div className="topbar-user">
            <span className="topbar-status"><span /> Sesión activa</span>
            <span className="topbar-divider" />
            <span className="avatar avatar-small">{inicial}</span>
            <span className="topbar-name">{sesion.usuario}</span>
          </div>
        </header>

        <div className="page-content">
          {aviso && (
            <div className={`alert ${aviso.tipo === 'error' ? 'error' : 'success'}`} role="status">
              <Icon name={aviso.tipo === 'error' ? 'alerta' : 'check'} size={18} />
              <span>{aviso.texto}</span>
              <button className="alert-close" onClick={() => setAviso(null)} aria-label="Cerrar aviso">×</button>
            </div>
          )}
          {/* Solo mejora la interfaz: los permisos reales se validan en el backend */}
          <Pagina esAdmin={sesion.rol === 'ADMINISTRADOR'} avisar={avisar} />
        </div>
        <footer className="page-footer"><span>Sistema Facturación · Microservicios</span><span>Gestión comercial</span></footer>
      </main>
    </div>
  );
}
