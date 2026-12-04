import { ErrorHttp } from "./errores";
import { ROLES } from "./models/rol.model";

const LIMITES: Record<string, number> = {
  nombre: 60,
  apellido: 60,
  correo: 120,
  telefono: 10,
};
const PERMITIDOS = [...Object.keys(LIMITES), "contrasena", "id_rol"];
const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type DatosCliente = {
  nombre?: string;
  apellido?: string;
  correo?: string;
  telefono?: string;
  contrasena?: string;
  id_rol?: number;
};

const esObjeto = (data: unknown): data is Record<string, unknown> =>
  Boolean(data) && typeof data === "object" && !Array.isArray(data);

// Limpia el texto: quita espacios sobrantes y rechaza etiquetas o caracteres de control
const limpiarTexto = (campo: string, valor: unknown) => {
  if (typeof valor !== "string" || !valor.trim()) {
    throw new ErrorHttp(400, `El campo ${campo} es obligatorio y no puede estar vacío`);
  }
  const texto = valor.trim().replace(/ +/g, " ");
  if (/[<>\u0000-\u001f\u007f]/.test(texto)) {
    throw new ErrorHttp(400, `El campo ${campo} contiene caracteres no permitidos`);
  }
  if (texto.length > LIMITES[campo]!) {
    throw new ErrorHttp(400, `El campo ${campo} admite máximo ${LIMITES[campo]} caracteres`);
  }
  return texto;
};

// BCrypt solo usa los primeros 72 bytes, por eso se limita el tamaño
export const validarContrasena = (valor: unknown) => {
  if (typeof valor !== "string" || valor.length < 8 || Buffer.byteLength(valor) > 72) {
    throw new ErrorHttp(400, "La contraseña debe tener entre 8 y 72 caracteres");
  }
  return valor;
};

const validarRol = (valor: unknown) => {
  if (!Object.values(ROLES).includes(valor as never)) {
    throw new ErrorHttp(400, "El rol debe ser 1 (ADMINISTRADOR), 2 (CLIENTE) o 3 (USUARIO)");
  }
  return valor as number;
};

// parcial = true se usa en PATCH: solo revisa los campos enviados
export const validarCliente = (data: unknown, parcial = false): DatosCliente => {
  if (!esObjeto(data)) {
    throw new ErrorHttp(400, "Debes enviar los datos del cliente");
  }
  // Así nadie puede enviar contrasena_hash o codigo directamente
  if (Object.keys(data).some((campo) => !PERMITIDOS.includes(campo))) {
    throw new ErrorHttp(400, "La solicitud contiene campos no permitidos");
  }

  const datos: Record<string, string | number> = {};
  for (const campo of Object.keys(LIMITES)) {
    if (parcial && data[campo] === undefined) continue;
    datos[campo] = limpiarTexto(campo, data[campo]);
  }
  if (!parcial || data.contrasena !== undefined) {
    datos.contrasena = validarContrasena(data.contrasena);
  }
  if (data.id_rol !== undefined) {
    datos.id_rol = validarRol(data.id_rol);
  }
  if (Object.keys(datos).length === 0) {
    throw new ErrorHttp(400, "Debes enviar al menos un campo para actualizar");
  }
  if (typeof datos.correo === "string") {
    datos.correo = datos.correo.toLowerCase();
    if (!FORMATO_CORREO.test(datos.correo)) {
      throw new ErrorHttp(400, "El correo no tiene un formato válido");
    }
  }
  if (datos.telefono !== undefined && !/^\d{10}$/.test(String(datos.telefono))) {
    throw new ErrorHttp(400, "El teléfono debe tener exactamente 10 dígitos");
  }
  return datos as DatosCliente;
};

// Datos del inicio de sesión. Un error aquí se responde igual que una contraseña incorrecta
export const validarCredenciales = (data: unknown) => {
  if (!esObjeto(data) || typeof data.correo !== "string" || typeof data.contrasena !== "string") {
    return null;
  }
  const correo = data.correo.trim().toLowerCase();
  if (!FORMATO_CORREO.test(correo) || correo.length > 120 || Buffer.byteLength(data.contrasena) > 72) {
    return null;
  }
  return { correo, contrasena: data.contrasena };
};

export const validarCodigo = (valor: string) => {
  const codigo = Number(valor);
  if (!/^\d+$/.test(valor) || codigo < 1 || codigo > 2147483647) {
    throw new ErrorHttp(400, "El código debe ser un número entero positivo");
  }
  return codigo;
};
