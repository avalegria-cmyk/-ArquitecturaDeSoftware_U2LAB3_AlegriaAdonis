// Datos que aparecen en la documentación
export const swaggerConfig = {
  openapi: {
    info: {
      title: "Servicio Cliente",
      description: "API para gestionar clientes",
      version: "2.0.0",
    },
    components: {
      securitySchemes: {
        bearerAuth: { type: "http" as const, scheme: "bearer", bearerFormat: "JWT" },
      },
    },
  },
};

const security = [{ bearerAuth: [] }];
const properties = {
  nombre: { type: "string", example: "Ana" },
  apellido: { type: "string", example: "Perez" },
  correo: { type: "string", example: "ana@example.com" },
  telefono: { type: "string", example: "0991234567" },
};

export const rutaSchema = { schema: { security } };

export const clienteSchema = {
  schema: {
    security,
    body: {
      type: "object",
      required: ["nombre", "apellido", "correo", "telefono"],
      properties,
    },
  },
};

export const actualizarSchema = {
  schema: { security, body: { type: "object", properties } },
};
