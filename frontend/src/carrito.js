import { useSyncExternalStore } from 'react';

// Carrito de compras. Se guarda en sessionStorage, igual que la sesión: se borra al cerrar la pestaña.
// Solo se guarda el código y la cantidad; el nombre, el precio y la foto se leen siempre del catálogo
const CLAVE = 'carrito';
const MAXIMO_PRODUCTOS = 50; // el servicio Factura acepta hasta 50 productos distintos por compra

const valido = (item) =>
  Number.isInteger(item?.codigo) && item.codigo > 0 && Number.isInteger(item.cantidad) && item.cantidad > 0;

const leer = () => {
  try {
    const datos = JSON.parse(sessionStorage.getItem(CLAVE));
    return Array.isArray(datos) ? datos.filter(valido) : [];
  } catch {
    return [];
  }
};

let items = leer();
const oyentes = new Set();

const guardar = (nuevos) => {
  items = nuevos;
  sessionStorage.setItem(CLAVE, JSON.stringify(items));
  oyentes.forEach((avisar) => avisar());
};

export const carrito = {
  // Suma una unidad sin pasar del stock disponible
  agregar(producto) {
    const actual = items.find((i) => i.codigo === producto.codigo);
    if (actual) {
      carrito.cambiar(producto.codigo, actual.cantidad + 1, producto.stock);
    } else if (producto.stock > 0 && items.length < MAXIMO_PRODUCTOS) {
      guardar([...items, { codigo: producto.codigo, cantidad: 1 }]);
    }
  },
  // Si la cantidad llega a 0 el producto sale del carrito
  cambiar(codigo, cantidad, stock) {
    const nueva = Math.min(cantidad, stock);
    if (nueva < 1) carrito.quitar(codigo);
    else guardar(items.map((i) => (i.codigo === codigo ? { ...i, cantidad: nueva } : i)));
  },
  quitar(codigo) {
    guardar(items.filter((i) => i.codigo !== codigo));
  },
  vaciar() {
    guardar([]);
  },
  // Lectura sin hook, por ejemplo justo al iniciar sesión
  items: () => items,
};

const suscribir = (avisar) => {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
};

// Los componentes que usan el carrito se vuelven a dibujar cada vez que cambia
export const useCarrito = () => useSyncExternalStore(suscribir, () => items);

export const unidades = (lista) => lista.reduce((suma, item) => suma + item.cantidad, 0);
