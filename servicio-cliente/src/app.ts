import fastify, { type FastifyError } from "fastify";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { modelos, swaggerConfig } from "./config/swagger";
import { clienteRouter, internoRouter } from "./routes/cliente.routes";

export const crearApp = (logger = false) => {
  // bodyLimit: rechaza cuerpos mayores a 16 KB
  const app = fastify({ logger, bodyLimit: 16 * 1024 });

  // Los schemas solo documentan: no validan la entrada (eso está en validaciones.ts)
  // ni recortan la respuesta, que sale tal como la arma el controlador
  app.setValidatorCompiler(() => () => true);
  app.setSerializerCompiler(() => (datos) => JSON.stringify(datos));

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
  for (const modelo of modelos) app.addSchema(modelo);
  app.register(swagger, swaggerConfig);
  // La especificación queda en /docs/json; el gateway la publica en /docs/cliente/json
  app.register(swaggerUi, { routePrefix: "/docs" });
  app.register(clienteRouter, { prefix: "/api" });
  app.register(internoRouter);

  return app;
};
