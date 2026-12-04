import { useCallback, useEffect, useState } from 'react';
import { borrarSesion, guardarSesion, leerSesion } from './api.js';
import { carrito } from './carrito.js';
import BotonCarrito from './components/BotonCarrito.jsx';
import Carrito from './components/Carrito.jsx';
import Icon from './components/Icon.jsx';
import Tienda from './pages/Tienda.jsx';
import Clientes from './pages/Clientes.jsx';
import Productos from './pages/Productos.jsx';
import Facturas from './pages/Facturas.jsx';

// roles: quién ve cada sección. El backend vuelve a revisar los permisos en cada solicitud
const SECCIONES = [
  { id: 'clientes', nombre: 'Clientes', icono: 'users', Pagina: Clientes, roles: ['ADMINISTRADOR', 'USUARIO'] },
  { id: 'productos', nombre: 'Productos', icono: 'box', Pagina: Productos, roles: ['ADMINISTRADOR', 'USUARIO', 'CLIENTE'] },
  { id: 'facturas', nombre: 'Facturación', icono: 'receipt', Pagina: Facturas, roles: ['ADMINISTRADOR', 'USUARIO', 'CLIENTE'] },
];

export default function App() {
  const [sesion, setSesion] = useState(leerSesion);
  const [seccion, setSeccion] = useState('clientes');
  const [aviso, setAviso] = useState(null);
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [version, setVersion] = useState(0); // cambia después de una compra para recargar la sección

  // tipo puede ser "ok" o "error"
  const avisar = useCallback((texto, tipo = 'ok') => setAviso({ texto, tipo }), []);

  const salir = useCallback(() => {
    borrarSesion();
    setCarritoAbierto(false);
    setSesion(null);
  }, []);

  // Al cerrar sesión con el botón también se vacía el carrito, así la siguiente persona no lo ve.
  // Si la sesión solo venció, el carrito se queda para terminar la compra al volver a entrar
  const cerrarSesion = () => {
    carrito.vaciar();
    salir();
  };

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
    // Si el cliente llenó el carrito antes de entrar, se le abre para que termine la compra
    const terminarCompra = datos.rol === 'CLIENTE' && carrito.items().length > 0;
    if (datos.rol === 'CLIENTE') setSeccion(terminarCompra ? 'productos' : 'facturas');
    else setSeccion('clientes');
    setCarritoAbierto(terminarCompra);
    setSesion(datos);
  };

  // Sin sesión se muestra la tienda pública; el login se abre desde su botón de arriba
  if (!sesion) return <Tienda alEntrar={entrar} aviso={aviso?.tipo === 'error' ? aviso.texto : ''} />;

  const permitidas = SECCIONES.filter((s) => s.roles.includes(sesion.rol));
  // Si el rol no tiene secciones (sesión antigua o dañada) se muestra el catálogo
  const actual = permitidas.find((s) => s.id === seccion) ?? permitidas[0] ?? SECCIONES[1];
  const { Pagina } = actual;
  const nombre = sesion.nombre ?? sesion.usuario;
  const inicial = nombre.slice(0, 1).toUpperCase();
  const esCliente = sesion.rol === 'CLIENTE';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <span className="brand">
          <span className="brand-mark"><Icon name="spark" size={21} /></span>
          <span className="brand-name">Sistema <span>Facturación</span></span>
        </span>

        <div className="sidebar-caption">ESPACIO DE TRABAJO</div>
        <nav className="side-nav" aria-label="Secciones">
          {permitidas.map((s) => (
            <button
              key={s.id}
              className={`nav-item ${s.id === actual.id ? 'active' : ''}`}
              aria-current={s.id === actual.id ? 'page' : undefined}
              onClick={() => setSeccion(s.id)}
            >
              <Icon name={s.icono} size={19} />
              <span>{s.nombre}</span>
              {s.id === actual.id && <span className="nav-indicator" />}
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
            <strong>{nombre}</strong>
            <small>{sesion.rol}</small>
          </span>
          <button className="icon-button logout-button" onClick={cerrarSesion} title="Cerrar sesión" aria-label="Cerrar sesión">
            <Icon name="logout" size={18} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs"><span>Espacio de trabajo</span><b>/</b><strong>{actual.nombre}</strong></div>
          <div className="topbar-user">
            {/* Solo una cuenta CLIENTE compra, así que solo ella ve el carrito */}
            {esCliente && <BotonCarrito alAbrir={() => setCarritoAbierto(true)} abierto={carritoAbierto} />}
            {esCliente && <span className="topbar-divider" />}
            <span className="topbar-status"><span /> Sesión activa</span>
            <span className="topbar-divider" />
            <span className="avatar avatar-small">{inicial}</span>
            <span className="topbar-name">{nombre}</span>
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
          <Pagina key={version} esAdmin={sesion.rol === 'ADMINISTRADOR'} rol={sesion.rol} nombre={nombre} avisar={avisar} />
        </div>
        <footer className="page-footer"><span>Sistema Facturación · Microservicios</span><span>Gestión comercial</span></footer>
      </main>

      {carritoAbierto && esCliente && (
        <Carrito
          rol={sesion.rol}
          alCerrar={() => setCarritoAbierto(false)}
          alComprar={() => setVersion((v) => v + 1)}
          alVerFacturas={() => { setCarritoAbierto(false); setSeccion('facturas'); }}
        />
      )}
    </div>
  );
}
