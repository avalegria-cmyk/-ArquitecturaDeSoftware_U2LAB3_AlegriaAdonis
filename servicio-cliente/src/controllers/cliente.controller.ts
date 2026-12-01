import { UniqueConstraintError } from "sequelize";
import { Cliente } from "../models/cliente.model";
import { ErrorHttp } from "../errores";
import { validarCliente } from "../validaciones";

export const listarClientes = async () => {
  return Cliente.findAll({ order: [["codigo", "ASC"]] });
};

export const obtenerCliente = async (codigo: number) => {
  const cliente = await Cliente.findByPk(codigo);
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
  const datos = validarCliente(data);
  return guardar(() => Cliente.create(datos));
};

export const actualizarCliente = async (codigo: number, data: unknown) => {
  const datos = validarCliente(data, true);
  const cliente = await obtenerCliente(codigo);
  return guardar(() => cliente.update(datos));
};

export const eliminarCliente = async (codigo: number) => {
  const cliente = await obtenerCliente(codigo);
  await cliente.destroy();
  return { mensaje: "Cliente eliminado correctamente" };
};
