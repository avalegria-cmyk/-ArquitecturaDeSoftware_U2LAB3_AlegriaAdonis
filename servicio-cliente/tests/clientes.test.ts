import { afterAll, afterEach, beforeAll, describe, expect, mock, spyOn, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exportSPKI, generateKeyPair, SignJWT } from "jose";
import { UniqueConstraintError } from "sequelize";
import { crearApp } from "../src/app";
import { Cliente } from "../src/models/cliente.model";

const datos = { nombre: "Ana", apellido: "Perez", correo: "ana@example.com", telefono: "0991234567" };
const nuevo = { ...datos, contrasena: "ClaveSegura1" };
const carpeta = mkdtempSync(join(tmpdir(), "jwt-"));
let claves: Awaited<ReturnType<typeof generateKeyPair>>;
let admin = "";
let usuario = "";

const crearToken = (rol: string, clave = claves.privateKey, audience = "microservicios", exp = "5m") =>
  new SignJWT({ rol, codigo: 1 })
    .setProtectedHeader({ alg: "RS256" })
    .setSubject("prueba@example.com")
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
    expect((await pedir("/api/clientes", "POST", nuevo, usuario)).statusCode).toBe(403);
    expect((await pedir("/api/clientes/1", "DELETE", undefined, usuario)).statusCode).toBe(403);
    expect(crear).not.toHaveBeenCalled();
  });

  test("CLIENTE no ve las demás cuentas", async () => {
    const buscar = spyOn(Cliente, "findAll").mockResolvedValue([]);
    const cliente = await crearToken("CLIENTE");
    expect((await pedir("/api/clientes", "GET", undefined, cliente)).statusCode).toBe(403);
    expect(buscar).not.toHaveBeenCalled();
  });

  test("rechaza un rol desconocido", async () => {
    const token = await crearToken("INVITADO");
    expect((await pedir("/api/clientes", "GET", undefined, token)).statusCode).toBe(403);
  });

  test("nunca devuelve el hash de la contraseña", async () => {
    spyOn(Cliente, "findAll").mockResolvedValue([
      Cliente.build({ codigo: 1, ...datos, id_rol: 2, contrasena_hash: "$2b$10$secreto" }),
    ]);
    const respuesta = await pedir("/api/clientes");
    expect(respuesta.statusCode).toBe(200);
    expect(respuesta.body).not.toContain("contrasena_hash");
    expect(respuesta.body).not.toContain("secreto");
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

  test("crea un cliente, limpia los datos y guarda la contraseña cifrada", async () => {
    const guardado = Cliente.build({ codigo: 5, ...datos, id_rol: 2 });
    const crear = spyOn(Cliente, "create").mockResolvedValue(guardado);
    spyOn(Cliente, "findByPk").mockResolvedValue(guardado);
    const respuesta = await pedir("/api/clientes", "POST", { ...nuevo, nombre: " Ana ", correo: "ANA@example.com" });
    expect(respuesta.statusCode).toBe(201);

    const enviado = crear.mock.calls[0]![0] as Record<string, string>;
    expect(enviado).toMatchObject(datos);
    expect(enviado.contrasena).toBeUndefined();
    expect(enviado.contrasena_hash).toStartWith("$2");
    expect(await Bun.password.verify(nuevo.contrasena, enviado.contrasena_hash!)).toBe(true);
    expect(respuesta.body).not.toContain("contrasena");
  });

  test("rechaza datos inválidos, HTML y campos extra", async () => {
    const crear = spyOn(Cliente, "create");
    const invalidos = [
      {}, [], { ...nuevo, nombre: " " }, { ...nuevo, telefono: "123" },
      { ...nuevo, correo: "no-es-correo" }, { ...nuevo, nombre: "<script>" },
      { ...nuevo, codigo: 99 }, { ...nuevo, constructor: "x" },
      datos, { ...nuevo, contrasena: "corta" }, { ...nuevo, contrasena: "x".repeat(73) },
      { ...nuevo, id_rol: 9 }, { ...nuevo, id_rol: "1" }, { ...nuevo, contrasena_hash: "$2b$10$falso" },
    ];
    for (const body of invalidos) {
      expect((await pedir("/api/clientes", "POST", body)).statusCode).toBe(400);
    }
    expect(crear).not.toHaveBeenCalled();
  });

  test("devuelve 409 si el correo ya existe", async () => {
    spyOn(Cliente, "create").mockRejectedValue(new UniqueConstraintError({}));
    expect((await pedir("/api/clientes", "POST", nuevo)).statusCode).toBe(409);
  });

  test("PATCH cambia solo los campos enviados y cifra la nueva contraseña", async () => {
    const cliente = Cliente.build({ codigo: 2, ...datos, id_rol: 2 });
    spyOn(Cliente, "findByPk").mockResolvedValue(cliente);
    const update = spyOn(cliente, "update").mockResolvedValue(cliente);
    expect((await pedir("/api/clientes/2", "PATCH", { nombre: "Eva" })).statusCode).toBe(200);
    expect(update).toHaveBeenCalledWith({ nombre: "Eva" });

    expect((await pedir("/api/clientes/2", "PATCH", { contrasena: "OtraClave99" })).statusCode).toBe(200);
    const cambios = update.mock.calls[1]![0] as Record<string, string>;
    expect(cambios.contrasena).toBeUndefined();
    expect(await Bun.password.verify("OtraClave99", cambios.contrasena_hash!)).toBe(true);
    expect((await pedir("/api/clientes/2", "PATCH", {})).statusCode).toBe(400);
  });

  test("el administrador no puede eliminarse ni quitarse el rol", async () => {
    const buscar = spyOn(Cliente, "findByPk");
    expect((await pedir("/api/clientes/1", "DELETE")).statusCode).toBe(400);
    expect((await pedir("/api/clientes/1", "PATCH", { id_rol: 2 })).statusCode).toBe(400);
    expect(buscar).not.toHaveBeenCalled();
  });

  test("oculta los detalles de los errores internos", async () => {
    spyOn(Cliente, "findAll").mockRejectedValue(new Error("detalle privado"));
    const respuesta = await pedir("/api/clientes");
    expect(respuesta.statusCode).toBe(500);
    expect(respuesta.json()).toEqual({ error: "Error interno del servidor" });
  });
});

describe("Inicio de sesión interno", () => {
  const hash = Bun.password.hashSync("ClaveSegura1", { algorithm: "bcrypt", cost: 4 });
  const cuenta = (contrasena_hash: string) =>
    Cliente.build(
      { codigo: 7, ...datos, id_rol: 2, contrasena_hash, rol: { nombre: "CLIENTE" } },
      { include: [{ association: "rol" }] }
    );
  const buscarCon = (resultado: unknown) =>
    spyOn(Cliente, "scope").mockReturnValue({ findOne: mock().mockResolvedValue(resultado) } as never);
  const entrar = (body: unknown) => pedir("/interno/autenticar", "POST", body, "");

  test("devuelve la cuenta y el rol si la contraseña es correcta", async () => {
    buscarCon(cuenta(hash));
    const respuesta = await entrar({ correo: "ANA@example.com", contrasena: "ClaveSegura1" });
    expect(respuesta.statusCode).toBe(200);
    expect(respuesta.json()).toEqual({ codigo: 7, correo: "ana@example.com", nombre: "Ana Perez", rol: "CLIENTE" });
  });

  test("responde 401 igual en todos los casos de error", async () => {
    buscarCon(cuenta(hash));
    expect((await entrar({ correo: datos.correo, contrasena: "incorrecta" })).statusCode).toBe(401);
    mock.restore();
    buscarCon(cuenta("!")); // cuenta sin contraseña asignada
    expect((await entrar({ correo: datos.correo, contrasena: "!" })).statusCode).toBe(401);
    mock.restore();
    buscarCon(null); // el correo no existe
    expect((await entrar({ correo: "nadie@example.com", contrasena: "ClaveSegura1" })).statusCode).toBe(401);
    for (const body of [{}, { correo: "x" }, { correo: 1, contrasena: 2 }]) {
      expect((await entrar(body)).statusCode).toBe(401);
    }
  });
});
