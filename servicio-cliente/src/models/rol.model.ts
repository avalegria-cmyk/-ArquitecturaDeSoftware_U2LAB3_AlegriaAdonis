import { DataTypes } from "sequelize";
import { sequelize } from "../config/database";

// Códigos fijos de la tabla rol
export const ROLES = {
  ADMINISTRADOR: 1,
  CLIENTE: 2,
  USUARIO: 3,
} as const;

export type NombreRol = keyof typeof ROLES;

export const Rol = sequelize.define(
  "rol",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
    },
    nombre: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true,
    },
  },
  {
    tableName: "rol",
    timestamps: false,
  }
);

export default Rol;
