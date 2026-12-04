// Crea las claves RSA, las contraseñas aleatorias y los archivos .env
// Uso: bun scripts/generar-secretos.ts
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const raiz = join(import.meta.dir, "..");
const ruta = (...partes: string[]) => join(raiz, ...partes);

// Evita cambiar claves que ya usan las bases de datos
if (existsSync(ruta(".env"))) {
  console.error("Ya existe el archivo .env. No se cambió nada.");
  process.exit(1);
}

const clave = (bytes = 24) => randomBytes(bytes).toString("hex");
const hash = (texto: string) => Bun.password.hashSync(texto, { algorithm: "bcrypt", cost: 10 });
const guardar = (archivo: string, lineas: string[], mode = 0o600) =>
  writeFileSync(ruta(archivo), lineas.join("\n") + "\n", { mode });

const postgres = clave();
const mongo = clave();
const admin = clave(8);
const usuario = clave(8);
const hashAdmin = hash(admin);
const hashUsuario = hash(usuario);

// 1. Claves RSA: la privada firma los tokens y la pública los verifica
mkdirSync(ruta("secrets"), { recursive: true, mode: 0o700 });
const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
// 644: los contenedores sin root necesitan leerlas. La carpeta (700) las protege en el equipo
writeFileSync(ruta("secrets/jwt_private.pem"), privateKey, { mode: 0o644 });
writeFileSync(ruta("secrets/jwt_public.pem"), publicKey, { mode: 0o644 });
// Las cuentas se guardan en la tabla cliente; este archivo solo te recuerda las contraseñas de prueba
guardar("secrets/credenciales_demo.txt", [
  `ADMINISTRADOR -> correo: admin@facturacion.local | contraseña: ${admin}`,
  `USUARIO       -> correo: usuario@facturacion.local | contraseña: ${usuario}`,
]);

// 2. .env principal (Docker Compose). Las comillas evitan que se interprete el $ del hash
guardar(".env", [
  `POSTGRES_PASSWORD=${postgres}`,
  `MONGO_PASSWORD=${mongo}`,
  `ADMIN_PASSWORD_HASH='${hashAdmin}'`,
  `USUARIO_PASSWORD_HASH='${hashUsuario}'`,
  "CORS_ALLOWED_ORIGIN=https://localhost:8080",
]);

// 3. .env de cada proyecto (ejecución local, sin Docker)
const publica = "JWT_PUBLIC_KEY_FILE=../secrets/jwt_public.pem";
// Comillas simples: Bun no intenta reemplazar los $ del hash como si fueran variables
guardar("servicio-cliente/.env", [
  "PORT=3001", "DB_HOST=localhost", "DB_PORT=5433", "DB_NAME=cliente",
  "DB_USER=postgres", `DB_PASSWORD=${postgres}`, publica,
  `ADMIN_PASSWORD_HASH='${hashAdmin}'`,
  `USUARIO_PASSWORD_HASH='${hashUsuario}'`,
]);
guardar("servicio-producto/.env", ["DATABASE_URL=sqlite:///./data/db_producto.db", publica]);
guardar("servicio-factura/.env", [
  "PORT=3003",
  `DATABASE_URL="mongodb://root:${mongo}@localhost:27017/factura?authSource=admin"`,
  "CLIENTE_SERVICE_URL=http://localhost:3001/api/clientes",
  "PRODUCTO_SERVICE_URL=http://localhost:3002/api/productos",
  publica,
]);
guardar("api-gateway/.env", [
  "JWT_PRIVATE_KEY_FILE=../secrets/jwt_private.pem",
  publica,
]);

console.log("Listo. Las credenciales de prueba están en secrets/credenciales_demo.txt");
