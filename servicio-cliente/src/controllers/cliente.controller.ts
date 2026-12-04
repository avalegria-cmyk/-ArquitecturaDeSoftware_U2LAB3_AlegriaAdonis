import { randomUUID } from "node:crypto";
import { UniqueConstraintError } from "sequelize";
import { Cliente } from "../models/cliente.model";
import { Rol, ROLES } from "../models/rol.model";
import { ErrorHttp } from "../errores";
import type { Cuenta } from "../middlewares/auth";
import { validarCliente, validarCredenciales } from "../validaciones";

// Cada respuesta incluye el nombre del rol (JOIN con la tabla rol)
const conRol = { include: [{ model: Rol, as: "rol", attributes: ["nombre"] }] };

// BCrypt con costo 10, igual que las cuentas creadas por generar-secretos.ts
const cifrar = (contrasena: string) => Bun.password.hash(contrasena, { algorithm: "bcrypt", cost: 10 });

export const listarClientes = async () => {
  return Cliente.findAll({ ...conRol, order: [["codigo", "ASC"]] });
};

export const obtenerCliente = async (codigo: number) => {
  const cliente = await Cliente.findByPk(codigo, conRol);
  if (!cliente) {
    throw new ErrorHttp(404, "Cliente no encontrado");
  }
  return cliente;
};

// La base tiene un índice único en correo; aquí se traduce ese error a 409
const guardar = async <T>(operacion: () => Promise<T>) => {
  try {
    return await operacion();
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw new ErrorHttp(409, "Ya existe un cliente con ese correo");
    }
    throw error;
  }
};

// ORM Sequelize: las consultas van parametrizadas, sin concatenar SQL
export const crearCliente = async (data: unknown) => {
  const { contrasena, ...datos } = validarCliente(data);
  const contrasena_hash = await cifrar(contrasena!);
  const cliente = await guardar(() => Cliente.create({ ...datos, contrasena_hash }));
  return obtenerCliente(cliente.get("codigo") as number);
};

export const actualizarCliente = async (codigo: number, data: unknown, cuenta?: Cuenta) => {
  const { contrasena, ...datos } = validarCliente(data, true);
  // Evita que el administrador se quite el acceso a sí mismo
  if (cuenta?.codigo === codigo && datos.id_rol !== undefined && datos.id_rol !== ROLES.ADMINISTRADOR) {
    throw new ErrorHttp(400, "No puedes quitarte el rol de administrador");
  }
  const cliente = await obtenerCliente(codigo);
  const cambios = contrasena ? { ...datos, contrasena_hash: await cifrar(contrasena) } : datos;
  await guardar(() => cliente.update(cambios));
  return obtenerCliente(codigo);
};

export const eliminarCliente = async (codigo: number, cuenta?: Cuenta) => {
  if (cuenta?.codigo === codigo) {
    throw new ErrorHttp(400, "No puedes eliminar tu propia cuenta");
  }
  const cliente = await obtenerCliente(codigo);
  await cliente.destroy();
  return { mensaje: "Cliente eliminado correctamente" };
};

// Hash de un texto aleatorio que nadie conoce. Se usa cuando el correo no existe
let hashFalso: Promise<string> | undefined;

// Lo usa el gateway para iniciar sesión. Devuelve los datos de la cuenta, nunca el hash
export const autenticar = async (data: unknown) => {
  const credenciales = validarCredenciales(data);
  const cliente = credenciales
    ? await Cliente.scope("conContrasena").findOne({ ...conRol, where: { correo: credenciales.correo } })
    : null;
  const fila = cliente?.get({ plain: true }) as
    | { codigo: number; correo: string; nombre: string; apellido: string; contrasena_hash: string; rol?: { nombre: string } }
    | undefined;

  // Se compara aunque el correo no exista, para que el tiempo de respuesta no revele qué cuentas hay.
  // Una cuenta con '!' (sin contraseña asignada) tampoco puede entrar
  const tieneHash = Boolean(fila?.contrasena_hash.startsWith("$2"));
  const hash = tieneHash ? fila!.contrasena_hash : await (hashFalso ??= cifrar(randomUUID()));
  const coincide = await Bun.password.verify(credenciales?.contrasena ?? "", hash);
  if (!fila || !tieneHash || !coincide || !fila.rol) {
    throw new ErrorHttp(401, "Correo o contraseña incorrectos");
  }
  return {
    codigo: fila.codigo,
    correo: fila.correo,
    nombre: `${fila.nombre} ${fila.apellido}`,
    rol: fila.rol.nombre,
  };
};
