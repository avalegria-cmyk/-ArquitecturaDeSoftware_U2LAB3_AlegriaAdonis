import { DataTypes } from "sequelize";
import { sequelize } from "../config/database";
import { Rol, ROLES } from "./rol.model";

export const Cliente = sequelize.define(
  "cliente",
  {
    codigo: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    nombre: {
      type: DataTypes.STRING(60),
      allowNull: false,
    },
    apellido: {
      type: DataTypes.STRING(60),
      allowNull: false,
    },
    // unique evita correos repetidos aunque lleguen dos solicitudes a la vez
    correo: {
      type: DataTypes.STRING(120),
      allowNull: false,
      unique: true,
    },
    telefono: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    // Llave foránea hacia la tabla rol. Si no se indica, la cuenta es CLIENTE
    id_rol: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: ROLES.CLIENTE,
      references: { model: "rol", key: "id" },
    },
    // Guarda el hash BCrypt de la contraseña, nunca el texto original
    contrasena_hash: {
      type: DataTypes.STRING(60),
      allowNull: false,
    },
  },
  {
    tableName: "cliente",
    timestamps: false,
    // Las consultas normales no leen el hash; solo el inicio de sesión lo pide
    defaultScope: { attributes: { exclude: ["contrasena_hash"] } },
    scopes: { conContrasena: {} },
  }
);

Cliente.belongsTo(Rol, { foreignKey: "id_rol", as: "rol" });

// Aunque el hash llegue a cargarse, nunca sale en una respuesta JSON
Cliente.prototype.toJSON = function () {
  const datos = { ...this.get() };
  delete datos.contrasena_hash;
  return datos;
};

export default Cliente;
