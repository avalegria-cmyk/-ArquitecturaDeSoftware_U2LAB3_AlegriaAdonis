import Crud from '../components/Crud.jsx';

// Deben coincidir con la tabla rol del servicio Cliente
export const ROLES = [
  { valor: '1', texto: 'ADMINISTRADOR' },
  { valor: '2', texto: 'CLIENTE' },
  { valor: '3', texto: 'USUARIO' },
];
export const ROL_CLIENTE = 2;

const TEXTOS = ['nombre', 'apellido', 'correo', 'telefono'];

const campos = [
  { nombre: 'nombre', etiqueta: 'Nombre', maxLength: 60, placeholder: 'Ej. María', mitad: true },
  { nombre: 'apellido', etiqueta: 'Apellido', maxLength: 60, placeholder: 'Ej. García', mitad: true },
  { nombre: 'correo', etiqueta: 'Correo electrónico', type: 'email', maxLength: 120, placeholder: 'nombre@empresa.com' },
  { nombre: 'telefono', etiqueta: 'Teléfono (10 dígitos)', inputMode: 'numeric', maxLength: 10, placeholder: '0991234567' },
  {
    nombre: 'contrasena', etiqueta: 'Contraseña', type: 'password', autoComplete: 'new-password', maxLength: 72,
    placeholder: 'Mínimo 8 caracteres', placeholderEdicion: 'Vacía = no cambiar', mitad: true,
  },
  { nombre: 'id_rol', etiqueta: 'Rol', opciones: ROLES, inicial: String(ROL_CLIENTE), mitad: true },
];

// Al editar, la contraseña es opcional: si queda vacía no se cambia
const validar = (valores, editando) => {
  const errores = {};
  TEXTOS.forEach((nombre) => {
    if (!valores[nombre].trim()) errores[nombre] = 'Este campo es obligatorio';
    else if (/[<>]/.test(valores[nombre])) errores[nombre] = 'No se permiten los caracteres < y >';
  });
  if (!errores.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valores.correo.trim())) {
    errores.correo = 'Escribe un correo válido';
  }
  if (!errores.telefono && !/^\d{10}$/.test(valores.telefono.trim())) {
    errores.telefono = 'El teléfono debe tener 10 dígitos';
  }
  if ((!editando || valores.contrasena) && (valores.contrasena.length < 8 || valores.contrasena.length > 72)) {
    errores.contrasena = 'Debe tener entre 8 y 72 caracteres';
  }
  return errores;
};

// La contraseña viaja en texto solo por HTTPS; el servicio Cliente guarda su hash BCrypt
const preparar = ({ contrasena, id_rol, ...datos }) => ({
  ...datos,
  id_rol: Number(id_rol),
  ...(contrasena ? { contrasena } : {}),
});

const config = {
  ruta: '/clientes',
  singular: 'Cliente',
  plural: 'clientes',
  encabezado: {
    icono: 'users',
    kicker: 'RELACIONES Y CONTACTOS',
    titulo: 'Clientes',
    descripcion: 'Administra las cuentas: datos de contacto, contraseña de acceso y rol de cada una.',
  },
  panel: 'Completa los datos de contacto, la contraseña y el rol de la cuenta.',
  lista: {
    kicker: 'DIRECTORIO',
    titulo: 'Tu cartera',
    vacio: 'Aún no hay clientes',
    detalle: 'Cuando registres un cliente, aparecerá aquí.',
  },
  campos,
  validar,
  preparar,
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
    {
      titulo: 'ROL',
      valor: (c) => <span className={`rol-pill rol-${c.id_rol}`}>{c.rol?.nombre ?? `Rol ${c.id_rol}`}</span>,
    },
  ],
};

export default function Clientes(props) {
  return <Crud config={config} {...props} />;
}
