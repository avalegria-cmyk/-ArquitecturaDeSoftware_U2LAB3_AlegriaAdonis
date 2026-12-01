import { readFileSync } from "node:fs";
import type { FastifyRequest } from "fastify";
import { importSPKI, jwtVerify } from "jose";
import { ErrorHttp } from "../errores";

const ROLES = ["ADMINISTRADOR", "USUARIO"];

// El servicio solo tiene la clave pública: puede verificar tokens, pero no crearlos
let clavePublica: Promise<CryptoKey> | undefined;
const obtenerClave = () => {
  clavePublica ??= importSPKI(
    readFileSync(process.env.JWT_PUBLIC_KEY_FILE as string, "utf8"),
    "RS256"
  ) as Promise<CryptoKey>;
  return clavePublica;
};

// Se llama al iniciar: si falta la clave, el servicio no arranca
export const cargarClave = async () => {
  await obtenerClave();
};

// Autenticación y RBAC: este servicio no confía en que el gateway ya validó
export const autorizar = async (req: FastifyRequest) => {
  const [tipo, token] = (req.headers.authorization ?? "").split(" ");
  if (tipo !== "Bearer" || !token) {
    throw new ErrorHttp(401, "Debes iniciar sesión");
  }

  const clave = await obtenerClave();
  let rol: unknown;
  try {
    const { payload } = await jwtVerify(token, clave, {
      algorithms: ["RS256"],
      issuer: "api-gateway",
      audience: "microservicios",
      requiredClaims: ["exp", "sub"],
    });
    rol = payload.rol;
  } catch {
    throw new ErrorHttp(401, "El token no es válido o ya expiró");
  }

  if (typeof rol !== "string" || !ROLES.includes(rol)) {
    throw new ErrorHttp(403, "Tu rol no está autorizado");
  }
  // USUARIO solo puede consultar clientes
  if (req.method !== "GET" && req.method !== "HEAD" && rol !== "ADMINISTRADOR") {
    throw new ErrorHttp(403, "No tienes permiso para realizar esta operación");
  }
};
