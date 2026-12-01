import { dinero } from '../api.js';
import Crud from '../components/Crud.jsx';

const campos = [
  { nombre: 'nombre', etiqueta: 'Nombre', maxLength: 60, completo: true },
  { nombre: 'descripcion', etiqueta: 'Descripción (opcional)', maxLength: 150, completo: true },
  { nombre: 'precio', etiqueta: 'Precio', type: 'number', min: '0.01', step: '0.01' },
  { nombre: 'stock', etiqueta: 'Stock', type: 'number', min: '0', step: '1' },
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
  titulo: 'Productos',
  singular: 'Producto',
  vacio: 'Todavía no hay productos registrados.',
  campos,
  validar,
  preparar: (v) => ({ ...v, precio: Number(v.precio), stock: Number(v.stock) }),
  nombre: (p) => p.nombre,
  columnas: [
    { titulo: 'Nombre', valor: (p) => p.nombre },
    { titulo: 'Descripción', valor: (p) => p.descripcion || '—' },
    { titulo: 'Precio', numero: true, valor: (p) => dinero(p.precio) },
    { titulo: 'Stock', numero: true, valor: (p) => p.stock },
  ],
};

export default function Productos(props) {
  return <Crud config={config} {...props} />;
}
