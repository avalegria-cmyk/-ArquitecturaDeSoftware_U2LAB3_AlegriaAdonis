import type { FastifyInstance } from "fastify";
import {
  actualizarSchema,
  consultarSchema,
  crearSchema,
  eliminarSchema,
  listarSchema,
  loginSchema,
} from "../config/swagger";
import { autorizar } from "../middlewares/auth";
import { validarCodigo } from "../validaciones";
import {
  listarClientes,
  obtenerCliente,
  crearCliente,
  actualizarCliente,
  eliminarCliente,
  autenticar,
} from "../controllers/cliente.controller";

type Params = { Params: { codigo: string } };

export const clienteRouter = async (app: FastifyInstance) => {
  // Protege todas las rutas de clientes
  app.addHook("onRequest", autorizar);

  app.get("/clientes", listarSchema, async () => listarClientes());

  app.get<Params>("/clientes/:codigo", consultarSchema, async (req) =>
    obtenerCliente(validarCodigo(req.params.codigo))
  );

  app.post("/clientes", crearSchema, async (req, res) => {
    const cliente = await crearCliente(req.body);
    return res.code(201).send(cliente);
  });

  app.patch<Params>("/clientes/:codigo", actualizarSchema, async (req) =>
    actualizarCliente(validarCodigo(req.params.codigo), req.body, req.cuenta)
  );

  app.delete<Params>("/clientes/:codigo", eliminarSchema, async (req) =>
    eliminarCliente(validarCodigo(req.params.codigo), req.cuenta)
  );
};

// Ruta interna para el inicio de sesión. No empieza con /api/clientes,
// así que el gateway no la publica: solo se llega a ella desde la red privada de Docker
export const internoRouter = async (app: FastifyInstance) => {
  app.post("/interno/autenticar", loginSchema, async (req) => autenticar(req.body));
};
