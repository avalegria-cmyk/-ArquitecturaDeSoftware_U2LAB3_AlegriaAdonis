import { crearApp } from "./src/app";
import { sequelize } from "./src/config/database";
import { prepararBase } from "./src/config/preparar";
import { cargarClave } from "./src/middlewares/auth";

const app = crearApp(true);

const iniciar = async () => {
  try {
    await cargarClave();
    await sequelize.authenticate();
    await prepararBase(); // Tablas, roles y cuentas iniciales
    await app.listen({
      port: Number(process.env.PORT) || 3001,
      host: "0.0.0.0", // Necesario para recibir solicitudes dentro de Docker
    });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
};

iniciar();
