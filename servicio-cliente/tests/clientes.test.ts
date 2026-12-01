import { afterAll, afterEach, beforeAll, describe, expect, mock, spyOn, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exportSPKI, generateKeyPair, SignJWT } from "jose";
import { UniqueConstraintError } from "sequelize";
import { crearApp } from "../src/app";
import { Cliente } from "../src/models/cliente.model";

const datos = { nombre: "Ana", apellido: "Perez", correo: "ana@example.com", telefono: "0991234567" };
const carpeta = mkdtempSync(join(tmpdir(), "jwt-"));
let claves: Awaited<ReturnType<typeof generateKeyPair>>;
let admin = "";
let usuario = "";

const crearToken = (rol: string, clave = claves.privateKey, audience = "microservicios", exp = "5m") =>
  new SignJWT({ rol })
    .setProtectedHeader({ alg: "RS256" })
    .setSubject("prueba")
    .setIssuer("api-gateway")
    .setAudience(audience)
    .setExpirationTime(exp)
    .sign(clave);

const pedir = async (url: string, method = "GET", payload?: unknown, token = admin) => {
  const app = crearApp();
  try {
    return await app.inject({
      method: method as "GET",
      url,
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(payload === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }),
    });
  } finally {
    await app.close();
  }
};

beforeAll(async () => {
  claves = await generateKeyPair("RS256", { extractable: true });
  const archivo = join(carpeta, "publica.pem");
  writeFileSync(archivo, await exportSPKI(claves.publicKey));
  process.env.JWT_PUBLIC_KEY_FILE = archivo;
  admin = await crearToken("ADMINISTRADOR");
  usuario = await crearToken("USUARIO");
});
afterEach(() => mock.restore());
afterAll(() => rmSync(carpeta, { recursive: true }));

describe("Seguridad", () => {
  test("rechaza solicitudes sin token o con token inválido", async () => {
    const otras = await generateKeyPair("RS256");
    expect((await pedir("/api/clientes", "GET", undefined, "")).statusCode).toBe(401);
    expect((await pedir("/api/clientes", "GET", undefined, "abc")).statusCode).toBe(401);
    const falsos = [
      await crearToken("ADMINISTRADOR", otras.privateKey),
      await crearToken("ADMINISTRADOR", claves.privateKey, "otra-app"),
      await crearToken("ADMINISTRADOR", claves.privateKey, "microservicios", "-1m"),
    ];
    for (const token of falsos) {
      expect((await pedir("/api/clientes", "GET", undefined, token)).statusCode).toBe(401);
    }
  });

  test("USUARIO consulta, pero no modifica", async () => {
    spyOn(Cliente, "findAll").mockResolvedValue([]);
    const crear = spyOn(Cliente, "create");
    expect((await pedir("/api/clientes", "GET", undefined, usuario)).statusCode).toBe(200);
    expect((await pedir("/api/clientes", "POST", datos, usuario)).statusCode).toBe(403);
    expect((await pedir("/api/clientes/1", "DELETE", undefined, usuario)).statusCode).toBe(403);
    expect(crear).not.toHaveBeenCalled();
  });

  test("rechaza un rol desconocido", async () => {
    const token = await crearToken("INVITADO");
    expect((await pedir("/api/clientes", "GET", undefined, token)).statusCode).toBe(403);
  });
});

describe("CRUD de clientes", () => {
  test("devuelve 404 si no existe y 400 si el código es inválido", async () => {
    spyOn(Cliente, "findByPk").mockResolvedValue(null);
    expect((await pedir("/api/clientes/2")).statusCode).toBe(404);
    expect((await pedir("/api/clientes/2", "PATCH", { nombre: "Eva" })).statusCode).toBe(404);
    expect((await pedir("/api/clientes/2", "DELETE")).statusCode).toBe(404);
    for (const codigo of ["abc", "0", "-1", "1.5", "9999999999"]) {
      expect((await pedir(`/api/clientes/${codigo}`)).statusCode).toBe(400);
    }
  });

  test("crea un cliente y limpia los datos", async () => {
    const crear = spyOn(Cliente, "create").mockResolvedValue(Cliente.build({ codigo: 1, ...datos }));
    const respuesta = await pedir("/api/clientes", "POST", { ...datos, nombre: " Ana ", correo: "ANA@example.com" });
    expect(respuesta.statusCode).toBe(201);
    expect(crear).toHaveBeenCalledWith(datos);
  });

  test("rechaza datos inválidos, HTML y campos extra", async () => {
    const crear = spyOn(Cliente, "create");
    const invalidos = [
      {}, [], { ...datos, nombre: " " }, { ...datos, telefono: "123" },
      { ...datos, correo: "no-es-correo" }, { ...datos, nombre: "<script>" },
      { ...datos, codigo: 99 }, { ...datos, constructor: "x" },
    ];
    for (const body of invalidos) {
      expect((await pedir("/api/clientes", "POST", body)).statusCode).toBe(400);
    }
    expect(crear).not.toHaveBeenCalled();
  });

  test("devuelve 409 si el correo ya existe", async () => {
    spyOn(Cliente, "create").mockRejectedValue(new UniqueConstraintError({}));
    expect((await pedir("/api/clientes", "POST", datos)).statusCode).toBe(409);
  });

  test("PATCH cambia solo los campos enviados", async () => {
    const cliente = Cliente.build({ codigo: 1, ...datos });
    spyOn(Cliente, "findByPk").mockResolvedValue(cliente);
    const update = spyOn(cliente, "update").mockResolvedValue(cliente);
    expect((await pedir("/api/clientes/1", "PATCH", { nombre: "Eva" })).statusCode).toBe(200);
    expect(update).toHaveBeenCalledWith({ nombre: "Eva" });
    expect((await pedir("/api/clientes/1", "PATCH", {})).statusCode).toBe(400);
  });

  test("oculta los detalles de los errores internos", async () => {
    spyOn(Cliente, "findAll").mockRejectedValue(new Error("detalle privado"));
    const respuesta = await pedir("/api/clientes");
    expect(respuesta.statusCode).toBe(500);
    expect(respuesta.json()).toEqual({ error: "Error interno del servidor" });
  });
});
