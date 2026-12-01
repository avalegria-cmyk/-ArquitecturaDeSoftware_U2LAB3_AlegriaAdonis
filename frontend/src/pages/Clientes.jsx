import Crud from '../components/Crud.jsx';

const campos = [
  { nombre: 'nombre', etiqueta: 'Nombre', maxLength: 60 },
  { nombre: 'apellido', etiqueta: 'Apellido', maxLength: 60 },
  { nombre: 'correo', etiqueta: 'Correo', type: 'email', maxLength: 120, completo: true },
  { nombre: 'telefono', etiqueta: 'Teléfono (10 dígitos)', inputMode: 'numeric', maxLength: 10, completo: true },
];

const validar = (valores) => {
  const errores = {};
  campos.forEach(({ nombre }) => {
    if (!valores[nombre].trim()) errores[nombre] = 'Este campo es obligatorio';
    else if (/[<>]/.test(valores[nombre])) errores[nombre] = 'No se permiten los caracteres < y >';
  });
  if (!errores.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valores.correo.trim())) {
    errores.correo = 'Escribe un correo válido';
  }
  if (!errores.telefono && !/^\d{10}$/.test(valores.telefono.trim())) {
    errores.telefono = 'El teléfono debe tener 10 dígitos';
  }
  return errores;
};

const config = {
  ruta: '/clientes',
  titulo: 'Clientes',
  singular: 'Cliente',
  vacio: 'Todavía no hay clientes registrados.',
  campos,
  validar,
  preparar: (valores) => valores,
  nombre: (c) => `a ${c.nombre} ${c.apellido}`,
  columnas: [
    { titulo: 'Nombre', valor: (c) => `${c.nombre} ${c.apellido}` },
    { titulo: 'Correo', valor: (c) => c.correo },
    { titulo: 'Teléfono', valor: (c) => c.telefono },
  ],
};

export default function Clientes(props) {
  return <Crud config={config} {...props} />;
}
