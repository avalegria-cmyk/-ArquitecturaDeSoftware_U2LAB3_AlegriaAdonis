import { dinero } from '../api.js';
import { carrito, useCarrito } from '../carrito.js';
import Icon from './Icon.jsx';

// Botón "Agregar al carrito": muestra cuántas unidades ya tienes y no deja pasar del stock
function BotonAgregar({ producto: p }) {
  const enCarrito = useCarrito().find((i) => i.codigo === p.codigo)?.cantidad ?? 0;
  const tope = enCarrito >= p.stock;
  let texto = 'Agregar al carrito';
  if (p.stock === 0) texto = 'Agotado';
  else if (tope) texto = 'No hay más stock';
  return (
    <button type="button" className={`producto-agregar ${enCarrito ? 'en-carrito' : ''}`} disabled={tope}
      onClick={() => carrito.agregar(p)}
      aria-label={`Agregar ${p.nombre} al carrito${enCarrito ? `, ya tienes ${enCarrito}` : ''}`}>
      <Icon name="cart" size={15} />
      <span>{texto}</span>
      {enCarrito > 0 && <span key={enCarrito} className="producto-agregar-cantidad">{enCarrito}</span>}
    </button>
  );
}

// Tarjeta de un producto con su foto. Se usa en la tienda y en la sección Productos.
// "acciones" son botones opcionales (editar y eliminar) que se muestran sobre la foto.
// "comprable" agrega el botón del carrito (visitantes y cuentas CLIENTE)
export default function TarjetaProducto({ producto: p, acciones, activo, comprable }) {
  const agotado = p.stock === 0;
  return (
    <li className={`producto-card ${agotado ? 'agotado' : ''} ${activo ? 'activo' : ''}`}>
      <div className="producto-foto">
        {p.imagen
          ? <img src={p.imagen} alt={p.nombre} loading="lazy" />
          : <span className="producto-sin-foto"><Icon name="box" size={34} strokeWidth={1.4} /></span>}
        {agotado && <span className="producto-etiqueta">Agotado</span>}
        {acciones && <div className="producto-acciones">{acciones}</div>}
      </div>
      <div className="producto-info">
        <h3>{p.nombre}</h3>
        <p>{p.descripcion || 'Sin descripción'}</p>
        <div className="producto-pie">
          <strong className="producto-precio">{dinero(p.precio)}</strong>
          <span className={`stock-pill ${agotado ? 'stock-empty' : ''}`}>
            {agotado ? 'Sin stock' : `${p.stock} disponibles`}
          </span>
        </div>
        {comprable && <BotonAgregar producto={p} />}
      </div>
    </li>
  );
}
