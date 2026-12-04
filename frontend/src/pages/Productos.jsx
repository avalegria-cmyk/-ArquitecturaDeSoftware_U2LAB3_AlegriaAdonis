import Crud from '../components/Crud.jsx';
import TarjetaProducto from '../components/TarjetaProducto.jsx';

const campos = [
  { nombre: 'nombre', etiqueta: 'Nombre del producto', maxLength: 60, placeholder: 'Ej. Teclado' },
  { nombre: 'descripcion', etiqueta: 'Descripción (opcional)', maxLength: 150, placeholder: 'Describe brevemente el producto' },
  { nombre: 'precio', etiqueta: 'Precio', type: 'number', min: '0.01', step: '0.01', prefijo: '$', mitad: true },
  { nombre: 'stock', etiqueta: 'Stock', type: 'number', min: '0', step: '1', mitad: true },
  { nombre: 'imagen', etiqueta: 'Imagen del producto (opcional)', tipo: 'imagen' },
];

const validar = ({ nombre, descripcion, precio, stock }) => {
  const errores = {};
  if (!nombre.trim()) errores.nombre = 'Este campo es obligatorio';
  else if (/[<>]/.test(nombre)) errores.nombre = 'No se permiten los caracteres < y >';
  if (/[<>]/.test(descripcion)) errores.descripcion = 'No se permiten los caracteres < y >';
  if (!(Number(precio) > 0 && Number(precio) <= 1000000)) errores.precio = 'El precio debe ser mayor a 0';
  if (stock === '' || !Number.isInteger(Number(stock)) || Number(stock) < 0 || Number(stock) > 1000000) {
    errores.stock = 'El stock debe ser un entero desde 0';
  }
  return errores;
};

const config = {
  ruta: '/productos',
  singular: 'Producto',
  plural: 'productos',
  encabezado: {
    icono: 'box',
    kicker: 'CATÁLOGO COMERCIAL',
    titulo: 'Productos',
    descripcion: 'Organiza tu catálogo, controla existencias, mantén tus precios actualizados y sube la foto de cada producto.',
  },
  panel: 'Añade la información y la foto del producto a tu catálogo.',
  lista: {
    kicker: 'INVENTARIO',
    titulo: 'Catálogo',
    vacio: 'Tu catálogo está vacío',
    detalle: 'Agrega un producto para empezar a organizar tu inventario.',
  },
  campos,
  validar,
  // La imagen solo se envía si se agregó, se cambió o se quitó (null la borra)
  preparar: ({ imagen, ...v }, original) => ({
    ...v,
    precio: Number(v.precio),
    stock: Number(v.stock),
    ...(imagen !== (original?.imagen ?? '') ? { imagen: imagen || null } : {}),
  }),
  nombre: (p) => p.nombre,
  // Cada producto se ve en una tarjeta con su foto, igual que en la tienda
  tarjeta: (p, acciones, activo) => <TarjetaProducto key={p.codigo} producto={p} acciones={acciones} activo={activo} />,
};

// Para una cuenta CLIENTE la sección funciona como tienda: cada tarjeta tiene "Agregar al carrito"
const configCliente = {
  ...config,
  encabezado: {
    ...config.encabezado,
    kicker: 'TIENDA',
    descripcion: 'Elige tus productos y agrégalos al carrito. Al comprar, tu factura se genera al instante.',
  },
  tarjeta: (p) => <TarjetaProducto key={p.codigo} producto={p} comprable />,
};

export default function Productos(props) {
  return <Crud config={props.rol === 'CLIENTE' ? configCliente : config} {...props} />;
}
