import { dinero } from '../api.js';
import Crud from '../components/Crud.jsx';
import Icon from '../components/Icon.jsx';

const campos = [
  { nombre: 'nombre', etiqueta: 'Nombre del producto', maxLength: 60, placeholder: 'Ej. Teclado' },
  { nombre: 'descripcion', etiqueta: 'Descripción (opcional)', maxLength: 150, placeholder: 'Describe brevemente el producto' },
  { nombre: 'precio', etiqueta: 'Precio', type: 'number', min: '0.01', step: '0.01', prefijo: '$', mitad: true },
  { nombre: 'stock', etiqueta: 'Stock', type: 'number', min: '0', step: '1', mitad: true },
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
    descripcion: 'Organiza tu catálogo, controla existencias y mantén tus precios actualizados.',
  },
  panel: 'Añade la información del producto a tu catálogo.',
  lista: {
    kicker: 'INVENTARIO',
    titulo: 'Catálogo',
    vacio: 'Tu catálogo está vacío',
    detalle: 'Agrega un producto para empezar a organizar tu inventario.',
  },
  campos,
  validar,
  preparar: (v) => ({ ...v, precio: Number(v.precio), stock: Number(v.stock) }),
  nombre: (p) => p.nombre,
  columnas: [
    {
      titulo: 'PRODUCTO',
      valor: (p) => (
        <div className="table-person">
          <span className="product-avatar"><Icon name="box" size={17} /></span>
          <span><strong>{p.nombre}</strong><small>{p.descripcion || 'Sin descripción'}</small></span>
        </div>
      ),
    },
    { titulo: 'PRECIO', clase: 'price-cell', valor: (p) => dinero(p.precio) },
    {
      titulo: 'STOCK',
      valor: (p) => <span className={`stock-pill ${p.stock === 0 ? 'stock-empty' : ''}`}>{p.stock} unidades</span>,
    },
  ],
};

export default function Productos(props) {
  return <Crud config={config} {...props} />;
}
