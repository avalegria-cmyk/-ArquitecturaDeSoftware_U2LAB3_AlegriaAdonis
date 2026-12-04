import { useMemo, useRef, useState } from 'react';
import BotonCarrito from '../components/BotonCarrito.jsx';
import Carrito from '../components/Carrito.jsx';
import { contar } from '../components/Encabezado.jsx';
import Estado from '../components/Estado.jsx';
import Icon from '../components/Icon.jsx';
import TarjetaProducto from '../components/TarjetaProducto.jsx';
import useLista from '../components/useLista.js';
import Login from './Login.jsx';

const ANIO = new Date().getFullYear();

// Formas de ordenar el catálogo
const ORDENES = {
  recientes: { texto: 'Más recientes', comparar: (a, b) => b.codigo - a.codigo },
  menor: { texto: 'Precio: menor a mayor', comparar: (a, b) => a.precio - b.precio },
  mayor: { texto: 'Precio: mayor a menor', comparar: (a, b) => b.precio - a.precio },
  nombre: { texto: 'Nombre (A-Z)', comparar: (a, b) => a.nombre.localeCompare(b.nombre, 'es') },
};

// Página pública: cualquiera ve el catálogo y llena el carrito; para comprar hay que iniciar sesión
export default function Tienda({ alEntrar, aviso }) {
  const lista = useLista('/productos');
  const [busqueda, setBusqueda] = useState('');
  const [orden, setOrden] = useState('recientes');
  // Si la sesión venció, el panel aparece abierto con el aviso
  const [loginAbierto, setLoginAbierto] = useState(Boolean(aviso));
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [nota, setNota] = useState(''); // por qué se abrió el login (por ejemplo, para terminar la compra)
  const botonCuenta = useRef(null);

  // Desde el carrito: se cambia al panel de inicio de sesión sin perder lo elegido
  const pedirSesion = () => {
    setCarritoAbierto(false);
    setNota('Inicia sesión con tu cuenta de cliente para terminar la compra.');
    setLoginAbierto(true);
  };

  const productos = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return lista.datos
      .filter((p) => `${p.nombre} ${p.descripcion}`.toLowerCase().includes(texto))
      .sort(ORDENES[orden].comparar);
  }, [lista.datos, busqueda, orden]);

  const total = lista.datos.length;

  return (
    <div className="tienda">
      <header className="tienda-header">
        <div className="tienda-barra">
          <span className="brand">
            <span className="brand-mark"><Icon name="spark" size={21} /></span>
            <span className="brand-name">Sistema <span>Facturación</span></span>
          </span>

          <label className="tienda-buscar">
            <Icon name="search" size={17} />
            <input type="search" placeholder="Buscar productos" aria-label="Buscar productos" maxLength={60}
              value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </label>

          <button ref={botonCuenta} className={`tienda-cuenta ${loginAbierto ? 'activo' : ''}`} onClick={() => setLoginAbierto(true)}
            aria-haspopup="dialog" aria-expanded={loginAbierto}>
            <Icon name="user" size={22} strokeWidth={1.6} />
            <span><small>Hola, identifícate</small><strong>Iniciar sesión</strong></span>
          </button>
          <BotonCarrito alAbrir={() => setCarritoAbierto(true)} abierto={carritoAbierto} />
        </div>
      </header>

      <main className="tienda-main">
        <section className="tienda-hero">
          <span className="panel-kicker">CATÁLOGO EN LÍNEA</span>
          <h1>Tus operaciones, <em>en armonía.</em></h1>
          <p>Mira los productos y arma tu carrito sin iniciar sesión. Para comprar entra con tu cuenta de cliente y la factura se genera al instante.</p>
          <div className="tienda-hero-datos">
            <span><Icon name="box" size={16} /> {contar(total, 'producto', 'productos')}</span>
            <span><Icon name="shield" size={16} /> Conexión segura HTTPS</span>
          </div>
        </section>

        <section className="tienda-catalogo" aria-labelledby="titulo-catalogo">
          <div className="tienda-catalogo-heading">
            <div>
              <h2 id="titulo-catalogo">Inventario disponible</h2>
              <span>{busqueda.trim() ? `${contar(productos.length, 'resultado', 'resultados')} para “${busqueda.trim()}”` : 'Precios en dólares, IVA no incluido'}</span>
            </div>
            <label className="field tienda-orden">
              <span>Ordenar por</span>
              <select value={orden} onChange={(e) => setOrden(e.target.value)}>
                {Object.entries(ORDENES).map(([valor, { texto }]) => <option key={valor} value={valor}>{texto}</option>)}
              </select>
            </label>
          </div>

          <Estado lista={lista} vacio="Todavía no hay productos en el catálogo" />
          {total > 0 && productos.length === 0 && (
            <div className="empty-state">
              <span className="empty-icon"><Icon name="search" size={21} /></span>
              <strong>No encontramos productos con ese nombre</strong>
              <button className="button button-secondary button-small" onClick={() => setBusqueda('')}>Ver todo el catálogo</button>
            </div>
          )}
          {productos.length > 0 && (
            <ul className="tienda-grid">
              {productos.map((p) => <TarjetaProducto key={p.codigo} producto={p} comprable />)}
            </ul>
          )}
        </section>
      </main>

      <footer className="tienda-footer">© {ANIO} Sistema Facturación · Arquitectura de Software</footer>

      {carritoAbierto && <Carrito rol={null} alCerrar={() => setCarritoAbierto(false)} alPedirSesion={pedirSesion} />}

      {loginAbierto && (
        <Login alEntrar={alEntrar} aviso={aviso} nota={nota} anclaRef={botonCuenta}
          alCerrar={() => { setLoginAbierto(false); setNota(''); }} />
      )}
    </div>
  );
}
