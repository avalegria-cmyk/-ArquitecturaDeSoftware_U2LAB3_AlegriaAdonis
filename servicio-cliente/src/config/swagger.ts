// Documentación OpenAPI del servicio. Los schemas solo describen la API:
// las validaciones reales están en validaciones.ts
export const swaggerConfig = {
  openapi: {
    openapi: "3.0.3",
    info: {
      title: "API Servicio Cliente",
      description:
        "Gestiona las cuentas del sistema (clientes, administradores y usuarios de consulta) " +
        "guardadas en PostgreSQL. Todas las rutas piden un token JWT; solo el ADMINISTRADOR " +
        "puede crear, modificar o eliminar cuentas.",
      version: "2.0.0",
    },
    // El primer servidor es el gateway: desde ahí se prueban las rutas con HTTPS
    servers: [
      { url: "https://localhost:3000", description: "API Gateway (HTTPS)" },
      { url: "http://localhost:3001", description: "Servicio directo (solo ejecución local)" },
    ],
    tags: [{ name: "Clientes", description: "Registro, consulta, actualización y eliminación de cuentas" }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http" as const, scheme: "bearer", bearerFormat: "JWT" },
      },
    },
  },
  // Usa el $id de cada modelo como su nombre en components.schemas
  refResolver: {
    buildLocalReference: (json: { $id?: unknown }, _base: unknown, _fragmento: unknown, i: number) =>
      typeof json.$id === "string" ? json.$id : `def-${i}`,
  },
};

const campos = {
  nombre: { type: "string", maxLength: 60, example: "Ana" },
  apellido: { type: "string", maxLength: 60, example: "Pérez" },
  correo: { type: "string", format: "email", maxLength: 120, example: "ana.perez@example.com" },
  telefono: { type: "string", pattern: "^\\d{10}$", example: "0991234567" },
  contrasena: { type: "string", format: "password", minLength: 8, maxLength: 72, example: "ClaveSegura2026" },
  id_rol: {
    type: "integer",
    enum: [1, 2, 3],
    default: 2,
    description: "1 ADMINISTRADOR, 2 CLIENTE, 3 USUARIO",
  },
};

// Modelos reutilizables: aparecen en la sección Schemas de Swagger UI
export const modelos = [
  {
    $id: "Cliente",
    type: "object",
    description: "Cuenta guardada. La contraseña nunca sale en las respuestas",
    properties: {
      codigo: { type: "integer", example: 4 },
      nombre: campos.nombre,
      apellido: campos.apellido,
      correo: campos.correo,
      telefono: campos.telefono,
      id_rol: campos.id_rol,
      rol: {
        type: "object",
        properties: { nombre: { type: "string", enum: ["ADMINISTRADOR", "CLIENTE", "USUARIO"], example: "CLIENTE" } },
      },
    },
  },
  {
    $id: "ClienteNuevo",
    type: "object",
    required: ["nombre", "apellido", "correo", "telefono", "contrasena"],
    additionalProperties: false,
    properties: campos,
  },
  {
    $id: "ClienteCambios",
    type: "object",
    description: "Se envían solo los campos que cambian",
    minProperties: 1,
    additionalProperties: false,
    properties: campos,
  },
];

// Respuestas de error: todas tienen la forma { "error": "mensaje" }
const error = (description: string, ejemplo: string) => ({
  description,
  type: "object",
  properties: { error: { type: "string", example: ejemplo } },
});

const sinSesion = error("Falta el token o no es válido", "Debes iniciar sesión");
const sinPermiso = error("El rol de la cuenta no permite esta operación", "No tienes permiso para realizar esta operación");
const noExiste = error("No hay un cliente con ese código", "Cliente no encontrado");
const codigoMalo = error("El código no es un entero positivo", "El código debe ser un número entero positivo");
const correoRepetido = error("Otra cuenta ya usa ese correo", "Ya existe un cliente con ese correo");

const params = {
  type: "object",
  required: ["codigo"],
  properties: { codigo: { type: "integer", minimum: 1, description: "Código del cliente" } },
};

const base = { tags: ["Clientes"], security: [{ bearerAuth: [] }] };

export const listarSchema = {
  schema: {
    ...base,
    summary: "Listar clientes",
    description: "Devuelve todas las cuentas ordenadas por código, con el nombre de su rol. Roles: ADMINISTRADOR y USUARIO.",
    response: {
      200: { description: "Lista de clientes", type: "array", items: { $ref: "Cliente#" } },
      401: sinSesion,
      403: sinPermiso,
    },
  },
};

export const consultarSchema = {
  schema: {
    ...base,
    summary: "Consultar un cliente",
    description: "Busca una cuenta por su código. Roles: ADMINISTRADOR y USUARIO.",
    params,
    response: {
      200: { description: "Cliente encontrado", $ref: "Cliente#" },
      400: codigoMalo,
      401: sinSesion,
      403: sinPermiso,
      404: noExiste,
    },
  },
};

export const crearSchema = {
  schema: {
    ...base,
    summary: "Registrar un cliente",
    description:
      "Crea una cuenta y guarda su contraseña como hash BCrypt. Si no se envía id_rol, la cuenta es CLIENTE. " +
      "Rol: ADMINISTRADOR.",
    body: { $ref: "ClienteNuevo#" },
    response: {
      201: { description: "Cliente registrado correctamente", $ref: "Cliente#" },
      400: error("Faltan datos o no cumplen el formato", "El teléfono debe tener exactamente 10 dígitos"),
      401: sinSesion,
      403: sinPermiso,
      409: correoRepetido,
    },
  },
};

export const actualizarSchema = {
  schema: {
    ...base,
    summary: "Actualizar un cliente",
    description:
      "Cambia solo los campos enviados. Si llega una contraseña nueva se vuelve a cifrar. " +
      "El administrador no puede quitarse su propio rol. Rol: ADMINISTRADOR.",
    params,
    body: { $ref: "ClienteCambios#" },
    response: {
      200: { description: "Cliente actualizado", $ref: "Cliente#" },
      400: error("Datos inválidos o cuerpo vacío", "Debes enviar al menos un campo para actualizar"),
      401: sinSesion,
      403: sinPermiso,
      404: noExiste,
      409: correoRepetido,
    },
  },
};

export const eliminarSchema = {
  schema: {
    ...base,
    summary: "Eliminar un cliente",
    description: "Borra la cuenta. El administrador no puede eliminar su propia cuenta. Rol: ADMINISTRADOR.",
    params,
    response: {
      200: {
        description: "Cliente eliminado",
        type: "object",
        properties: { mensaje: { type: "string", example: "Cliente eliminado correctamente" } },
      },
      400: error("Código inválido o intento de borrar la propia cuenta", "No puedes eliminar tu propia cuenta"),
      401: sinSesion,
      403: sinPermiso,
      404: noExiste,
    },
  },
};

export const loginSchema = {
  schema: {
    hide: true, // Ruta interna: no aparece en la documentación
    body: {
      type: "object",
      required: ["correo", "contrasena"],
      properties: { correo: campos.correo, contrasena: campos.contrasena },
    },
  },
};
