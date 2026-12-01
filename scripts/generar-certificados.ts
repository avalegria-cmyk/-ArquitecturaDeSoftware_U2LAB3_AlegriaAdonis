// Crea una autoridad certificadora (CA) local y el certificado HTTPS de localhost
// Necesita OpenSSL. Uso: bun scripts/generar-certificados.ts
import { execFileSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const secretos = join(import.meta.dir, "..", "secrets");
const archivos = ["tls_ca.pem", "tls_cert.pem", "tls_key.pem"];

// No reemplaza certificados que ya están en uso
if (archivos.some((archivo) => existsSync(join(secretos, archivo)))) {
  console.error("Ya existen certificados en secrets. No se cambió nada.");
  process.exit(1);
}
mkdirSync(secretos, { recursive: true, mode: 0o700 });

// La clave de la CA solo existe en esta carpeta temporal, que se borra al final
const temporal = mkdtempSync(join(tmpdir(), "certificados-"));
const openssl = (...opciones: string[]) =>
  execFileSync("openssl", opciones, { cwd: temporal, stdio: "pipe" });

try {
  writeFileSync(join(temporal, "ca.cnf"), `[req]
distinguished_name = nombre
x509_extensions = ca
prompt = no
[nombre]
CN = CA local microservicios
[ca]
basicConstraints = critical, CA:true
keyUsage = critical, keyCertSign, cRLSign
subjectKeyIdentifier = hash
`);
  writeFileSync(join(temporal, "servidor.cnf"), `[req]
distinguished_name = nombre
prompt = no
[nombre]
CN = localhost
[servidor]
basicConstraints = critical, CA:false
keyUsage = critical, digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth
subjectAltName = DNS:localhost, IP:127.0.0.1
`);

  // 1. La CA local
  openssl("req", "-x509", "-newkey", "rsa:2048", "-sha256", "-nodes", "-days", "365",
    "-config", "ca.cnf", "-keyout", "ca.key", "-out", "tls_ca.pem");
  // 2. El certificado de localhost, firmado por la CA
  openssl("req", "-new", "-newkey", "rsa:2048", "-sha256", "-nodes",
    "-config", "servidor.cnf", "-keyout", "tls_key.pem", "-out", "servidor.csr");
  openssl("x509", "-req", "-sha256", "-days", "365", "-in", "servidor.csr",
    "-CA", "tls_ca.pem", "-CAkey", "ca.key", "-CAcreateserial",
    "-extfile", "servidor.cnf", "-extensions", "servidor", "-out", "tls_cert.pem");

  // 644: los contenedores sin root necesitan leerlos. La carpeta secrets (700) los protege
  for (const archivo of archivos) {
    copyFileSync(join(temporal, archivo), join(secretos, archivo));
    chmodSync(join(secretos, archivo), 0o644);
  }
} finally {
  rmSync(temporal, { recursive: true, force: true });
}

console.log("Listo. El certificado dura un año y solo sirve para localhost.");
