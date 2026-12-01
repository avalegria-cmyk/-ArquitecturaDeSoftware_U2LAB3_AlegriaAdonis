import { DataTypes } from "sequelize";
import { sequelize } from "../config/database";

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
  },
  {
    tableName: "cliente",
    timestamps: false,
  }
);

export default Cliente;
