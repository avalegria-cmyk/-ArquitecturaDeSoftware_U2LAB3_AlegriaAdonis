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
  contrasena: { type: "string", format: "password", minLength: 8, example: "ClaveSegura2026" },
  id_rol: { type: "integer", enum: [1, 2, 3], description: "1 ADMINISTRADOR, 2 CLIENTE, 3 USUARIO" },
};

export const rutaSchema = { schema: { security } };

export const clienteSchema = {
  schema: {
    security,
    body: {
      type: "object",
      required: ["nombre", "apellido", "correo", "telefono", "contrasena"],
      properties,
    },
  },
};

export const actualizarSchema = {
  schema: { security, body: { type: "object", properties } },
};

export const loginSchema = {
  schema: {
    hide: true, // Ruta interna: no aparece en la documentación
    body: {
      type: "object",
      required: ["correo", "contrasena"],
      properties: { correo: properties.correo, contrasena: properties.contrasena },
    },
  },
};
