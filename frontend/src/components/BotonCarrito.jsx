import { unidades, useCarrito } from '../carrito.js';
import { contar } from './Encabezado.jsx';
import Icon from './Icon.jsx';

// Botón del carrito con el número de unidades. Va en la cabecera de la tienda y del panel del cliente
export default function BotonCarrito({ alAbrir, abierto }) {
  const total = unidades(useCarrito());
  return (
    <button className={`boton-carrito ${abierto ? 'activo' : ''}`} onClick={alAbrir} aria-haspopup="dialog"
      aria-expanded={abierto} aria-label={`Abrir carrito, ${contar(total, 'producto', 'productos')}`}>
      <span className="boton-carrito-icono">
        <Icon name="cart" size={22} strokeWidth={1.6} />
        {/* key hace que el número "salte" cada vez que cambia */}
        {total > 0 && <span key={total} className="carrito-contador">{total > 99 ? '99+' : total}</span>}
      </span>
      <strong>Carrito</strong>
    </button>
  );
}
