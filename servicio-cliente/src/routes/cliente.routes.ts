import type { FastifyInstance } from "fastify";
import { actualizarSchema, clienteSchema, rutaSchema } from "../config/swagger";
import { autorizar } from "../middlewares/auth";
import { validarCodigo } from "../validaciones";
import {
  listarClientes,
  obtenerCliente,
  crearCliente,
  actualizarCliente,
  eliminarCliente,
} from "../controllers/cliente.controller";

type Params = { Params: { codigo: string } };

export const clienteRouter = async (app: FastifyInstance) => {
  // Protege todas las rutas de clientes
  app.addHook("onRequest", autorizar);

  app.get("/clientes", rutaSchema, async () => listarClientes());

  app.get<Params>("/clientes/:codigo", rutaSchema, async (req) =>
    obtenerCliente(validarCodigo(req.params.codigo))
  );

  app.post("/clientes", clienteSchema, async (req, res) => {
    const cliente = await crearCliente(req.body);
    return res.code(201).send(cliente);
  });

  app.patch<Params>("/clientes/:codigo", actualizarSchema, async (req) =>
    actualizarCliente(validarCodigo(req.params.codigo), req.body)
  );

  app.delete<Params>("/clientes/:codigo", rutaSchema, async (req) =>
    eliminarCliente(validarCodigo(req.params.codigo))
  );
};
