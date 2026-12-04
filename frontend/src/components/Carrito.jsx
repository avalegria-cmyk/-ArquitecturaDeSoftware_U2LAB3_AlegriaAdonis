import { useEffect, useRef, useState } from 'react';
import { api, dinero } from '../api.js';
import { carrito, unidades, useCarrito } from '../carrito.js';
import { contar } from './Encabezado.jsx';
import Icon from './Icon.jsx';
import useLista from './useLista.js';

const IVA = 0.15; // el mismo porcentaje que usa el servicio Factura
const redondear = (valor) => Math.round(valor * 100) / 100;
const sinAnimaciones = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Panel del carrito que entra desde la derecha.
// rol: null si nadie inició sesión. Solo una cuenta CLIENTE puede comprar
export default function Carrito({ rol, alCerrar, alPedirSesion, alComprar, alVerFacturas }) {
  const dialogo = useRef(null);
  const items = useCarrito();
  const catalogo = useLista('/productos'); // precios y stock de este momento
  const [cerrando, setCerrando] = useState(false);
  const [comprando, setComprando] = useState(false);
  const [error, setError] = useState('');
  const [factura, setFactura] = useState(null); // la compra ya terminó

  useEffect(() => {
    const panel = dialogo.current;
    panel.showModal();
    return () => panel.close();
  }, []);

  // Si un producto se eliminó del catálogo, también sale del carrito
  const { cargando, error: errorCatalogo, datos } = catalogo;
  useEffect(() => {
    if (cargando || errorCatalogo) return;
    items.filter((i) => !datos.some((p) => p.codigo === i.codigo)).forEach((i) => carrito.quitar(i.codigo));
  }, [cargando, errorCatalogo, datos, items]);

  const cerrar = () => (sinAnimaciones() ? alCerrar() : setCerrando(true));

  // Une cada producto del carrito con sus datos actuales
  const lineas = items
    .map((item) => ({ ...item, producto: datos.find((p) => p.codigo === item.codigo) }))
    .filter((linea) => linea.producto);
  const subtotal = redondear(lineas.reduce((suma, l) => suma + l.cantidad * l.producto.precio, 0));
  const iva = redondear(subtotal * IVA);
  const total = redondear(subtotal + iva);
  const faltaStock = lineas.some((l) => l.cantidad > l.producto.stock);

  const comprar = async () => {
    setComprando(true);
    setError('');
    try {
      const nueva = await api('/facturas/compras', {
        method: 'POST',
        // Solo se envían códigos y cantidades: el precio lo pone el servidor
        body: { productos: lineas.map((l) => ({ cod_producto: l.codigo, cantidad: l.cantidad })) },
      });
      carrito.vaciar();
      setFactura(nueva);
      alComprar?.(nueva);
    } catch (fallo) {
      setError(fallo.message);
      catalogo.recargar(); // el stock pudo cambiar mientras el cliente elegía
    } finally {
      setComprando(false);
    }
  };

  let contenido;
  if (factura) {
    contenido = (
      <div className="carrito-exito" role="status">
        <span className="carrito-exito-icono"><Icon name="check" size={30} strokeWidth={2.2} /></span>
        <h3>¡Compra realizada!</h3>
        <p>Se generó la factura <strong>{factura.codigo}</strong> por <strong>{dinero(factura.total_a_pagar)}</strong> (IVA incluido).</p>
        <button className="button button-primary" onClick={alVerFacturas}>
          <Icon name="receipt" size={16} /> Ver mis facturas
        </button>
        <button className="button button-secondary" onClick={cerrar}>Seguir comprando</button>
      </div>
    );
  } else if (cargando && items.length > 0) {
    contenido = <div className="empty-state"><span>Cargando tu carrito…</span></div>;
  } else if (lineas.length === 0) {
    contenido = (
      <div className="empty-state carrito-vacio">
        <span className="empty-icon"><Icon name="cart" size={22} /></span>
        <strong>Tu carrito está vacío</strong>
        <span>Agrega productos desde el catálogo.</span>
        <button className="button button-secondary button-small" onClick={cerrar}>Ver productos</button>
      </div>
    );
  } else {
    contenido = (
      <>
        <ul className="carrito-lista">
          {lineas.map(({ codigo, cantidad, producto: p }) => (
            <li key={codigo} className="carrito-item">
              <span className="carrito-foto">
                {p.imagen ? <img src={p.imagen} alt="" /> : <Icon name="box" size={22} strokeWidth={1.4} />}
              </span>
              <div className="carrito-datos">
                <strong>{p.nombre}</strong>
                <span>{dinero(p.precio)} c/u</span>
                {cantidad > p.stock && (
                  <small className="carrito-aviso">{p.stock ? `Solo quedan ${p.stock}, baja la cantidad` : 'Se agotó, quítalo del carrito'}</small>
                )}
                <div className="carrito-cantidad">
                  <button className="icon-button" aria-label={`Quitar una unidad de ${p.nombre}`}
                    onClick={() => carrito.cambiar(codigo, cantidad - 1, p.stock)}>
                    <Icon name={cantidad === 1 ? 'trash' : 'minus'} size={14} />
                  </button>
                  <span aria-label={`Cantidad: ${cantidad}`}>{cantidad}</span>
                  <button className="icon-button" aria-label={`Agregar una unidad de ${p.nombre}`}
                    disabled={cantidad >= p.stock} onClick={() => carrito.cambiar(codigo, cantidad + 1, p.stock)}>
                    <Icon name="plus" size={14} />
                  </button>
                </div>
              </div>
              <div className="carrito-linea-fin">
                <strong>{dinero(cantidad * p.precio)}</strong>
                <button className="icon-button delete-action" title="Quitar del carrito" aria-label={`Quitar ${p.nombre} del carrito`}
                  onClick={() => carrito.quitar(codigo)}>
                  <Icon name="close" size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>

        <footer className="carrito-resumen">
          <div><span>Subtotal</span><span>{dinero(subtotal)}</span></div>
          <div><span>IVA 15%</span><span>{dinero(iva)}</span></div>
          <div className="carrito-total"><span>Total</span><strong>{dinero(total)}</strong></div>
          {(error || errorCatalogo) && (
            <div className="login-error" role="alert"><Icon name="alerta" size={16} />{error || errorCatalogo}</div>
          )}
          {!rol && (
            <button className="button button-primary carrito-boton" onClick={alPedirSesion}>
              <Icon name="login" size={17} /> Inicia sesión para comprar
            </button>
          )}
          {rol === 'CLIENTE' && (
            <button className="button button-primary carrito-boton" onClick={comprar} disabled={comprando || faltaStock}>
              {comprando ? 'Procesando compra…' : <><Icon name="check" size={17} /> Comprar · {dinero(total)}</>}
            </button>
          )}
          {rol && rol !== 'CLIENTE' && (
            <button className="button button-primary carrito-boton" disabled>Solo las cuentas de cliente pueden comprar</button>
          )}
          <small className="carrito-nota">
            {rol ? 'El precio final lo confirma el servidor al momento de comprar.' : 'Necesitas una cuenta de cliente. Tu carrito se guarda mientras inicias sesión.'}
          </small>
        </footer>
      </>
    );
  }

  // Un clic fuera del panel (sobre el fondo oscuro) también lo cierra
  return (
    <dialog
      ref={dialogo}
      className={`carrito-dialog ${cerrando ? 'cerrando' : ''}`}
      aria-labelledby="titulo-carrito"
      onCancel={(e) => { e.preventDefault(); cerrar(); }}
      onClick={(e) => e.target === e.currentTarget && cerrar()}
      onAnimationEnd={(e) => cerrando && e.target === e.currentTarget && alCerrar()}
    >
      <div className="carrito-panel">
        <header className="carrito-cabecera">
          <div>
            <h2 id="titulo-carrito">Tu carrito</h2>
            <span>{factura ? 'Compra terminada' : contar(unidades(items), 'producto', 'productos')}</span>
          </div>
          <button className="icon-button" onClick={cerrar} title="Cerrar" aria-label="Cerrar carrito">
            <Icon name="close" size={18} />
          </button>
        </header>
        {contenido}
      </div>
    </dialog>
  );
}
