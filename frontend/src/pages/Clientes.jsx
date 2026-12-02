import Crud from '../components/Crud.jsx';

const campos = [
  { nombre: 'nombre', etiqueta: 'Nombre', maxLength: 60, placeholder: 'Ej. María', mitad: true },
  { nombre: 'apellido', etiqueta: 'Apellido', maxLength: 60, placeholder: 'Ej. García', mitad: true },
  { nombre: 'correo', etiqueta: 'Correo electrónico', type: 'email', maxLength: 120, placeholder: 'nombre@empresa.com' },
  { nombre: 'telefono', etiqueta: 'Teléfono (10 dígitos)', inputMode: 'numeric', maxLength: 10, placeholder: '0991234567' },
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
  singular: 'Cliente',
  plural: 'clientes',
  encabezado: {
    icono: 'users',
    kicker: 'RELACIONES Y CONTACTOS',
    titulo: 'Clientes',
    descripcion: 'Administra tu cartera de clientes y mantén su información siempre al día.',
  },
  panel: 'Completa los datos de contacto para guardar el registro.',
  lista: {
    kicker: 'DIRECTORIO',
    titulo: 'Tu cartera',
    vacio: 'Aún no hay clientes',
    detalle: 'Cuando registres un cliente, aparecerá aquí.',
  },
  campos,
  validar,
  preparar: (valores) => valores,
  nombre: (c) => `${c.nombre} ${c.apellido}`,
  columnas: [
    {
      titulo: 'CLIENTE',
      valor: (c) => (
        <div className="table-person">
          <span className="table-avatar">{c.nombre.slice(0, 1).toUpperCase()}</span>
          <span><strong>{c.nombre} {c.apellido}</strong><small>Registro #{c.codigo}</small></span>
        </div>
      ),
    },
    { titulo: 'CORREO ELECTRÓNICO', clase: 'muted-cell', valor: (c) => c.correo },
    { titulo: 'TELÉFONO', clase: 'muted-cell', valor: (c) => c.telefono },
  ],
};

export default function Clientes(props) {
  return <Crud config={config} {...props} />;
}
