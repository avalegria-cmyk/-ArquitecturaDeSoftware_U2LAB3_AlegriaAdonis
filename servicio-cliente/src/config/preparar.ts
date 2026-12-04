import { sequelize } from "./database";
import { Cliente } from "../models/cliente.model";
import { Rol, ROLES } from "../models/rol.model";

// Cuentas iniciales. El hash BCrypt llega desde el .env; la contraseña nunca está en el código
const CUENTAS = [
  { correo: "admin@facturacion.local", nombre: "Administrador", apellido: "del sistema",
    telefono: "0990000001", id_rol: ROLES.ADMINISTRADOR, variable: "ADMIN_PASSWORD_HASH" },
  { correo: "usuario@facturacion.local", nombre: "Usuario", apellido: "de consulta",
    telefono: "0990000002", id_rol: ROLES.USUARIO, variable: "USUARIO_PASSWORD_HASH" },
];

// Bases creadas antes de agregar roles y contraseñas: sync() no cambia tablas que ya existen
const actualizarTablaCliente = async () => {
  const columnas = await sequelize.getQueryInterface().describeTable("cliente");
  if (!columnas.id_rol) {
    await sequelize.query(
      `ALTER TABLE cliente ADD COLUMN id_rol INTEGER NOT NULL DEFAULT ${ROLES.CLIENTE} REFERENCES rol(id)`
    );
  }
  if (!columnas.contrasena_hash) {
    // '!' no es un hash válido: esas cuentas no pueden entrar hasta que el administrador les asigne una contraseña
    await sequelize.query("ALTER TABLE cliente ADD COLUMN contrasena_hash VARCHAR(60) NOT NULL DEFAULT '!'");
    await sequelize.query("ALTER TABLE cliente ALTER COLUMN contrasena_hash DROP DEFAULT");
  }
};

export const prepararBase = async () => {
  await sequelize.sync(); // Crea las tablas rol y cliente si no existen
  await Rol.bulkCreate(
    Object.entries(ROLES).map(([nombre, id]) => ({ id, nombre })),
    { ignoreDuplicates: true }
  );
  await actualizarTablaCliente();

  // Solo se crean si no existen, para no cambiar una contraseña que el administrador ya modificó
  for (const { variable, ...cuenta } of CUENTAS) {
    const hash = process.env[variable];
    if (!hash) throw new Error(`Falta la variable ${variable}`);
    await Cliente.findOrCreate({
      where: { correo: cuenta.correo },
      defaults: { ...cuenta, contrasena_hash: hash },
    });
  }
};
