import { crearApp } from "./src/app";
import { sequelize } from "./src/config/database";
import { cargarClave } from "./src/middlewares/auth";

const app = crearApp(true);

const iniciar = async () => {
  try {
    await cargarClave();
    await sequelize.authenticate();
    await sequelize.sync(); // Sincroniza los modelos con la base de datos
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
