import fastify, { type FastifyError } from "fastify";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { swaggerConfig } from "./config/swagger";
import { clienteRouter, internoRouter } from "./routes/cliente.routes";

export const crearApp = (logger = false) => {
  // bodyLimit: rechaza cuerpos mayores a 16 KB
  const app = fastify({ logger, bodyLimit: 16 * 1024 });

  // Los schemas solo documentan; las validaciones están en validaciones.ts
  app.setValidatorCompiler(() => () => true);

  // Los errores internos se registran, pero no se muestran al cliente
  app.setErrorHandler((error: FastifyError, req, res) => {
    const estado = error.statusCode ?? 500;
    if (estado >= 500) {
      req.log.error(error);
      return res.code(500).send({ error: "Error interno del servidor" });
    }
    return res.code(estado).send({ error: error.message });
  });

  // Swagger va antes de las rutas para poder documentarlas
  app.register(swagger, swaggerConfig);
  app.register(swaggerUi, { routePrefix: "/docs" });
  app.register(clienteRouter, { prefix: "/api" });
  app.register(internoRouter);

  return app;
};
