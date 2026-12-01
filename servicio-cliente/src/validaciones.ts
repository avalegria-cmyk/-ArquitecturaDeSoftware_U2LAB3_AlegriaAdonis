import { ErrorHttp } from "./errores";

const LIMITES: Record<string, number> = {
  nombre: 60,
  apellido: 60,
  correo: 120,
  telefono: 10,
};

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

// parcial = true se usa en PATCH: solo revisa los campos enviados
export const validarCliente = (data: any, parcial = false) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new ErrorHttp(400, "Debes enviar los datos del cliente");
  }
  const desconocido = Object.keys(data).find((campo) => !Object.hasOwn(LIMITES, campo));
  if (desconocido) {
    throw new ErrorHttp(400, "La solicitud contiene campos no permitidos");
  }

  const datos: Record<string, string> = {};
  for (const campo of Object.keys(LIMITES)) {
    if (parcial && data[campo] === undefined) continue;
    datos[campo] = limpiarTexto(campo, data[campo]);
  }
  if (Object.keys(datos).length === 0) {
    throw new ErrorHttp(400, "Debes enviar al menos un campo para actualizar");
  }
  if (datos.correo !== undefined) {
    datos.correo = datos.correo.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(datos.correo)) {
      throw new ErrorHttp(400, "El correo no tiene un formato válido");
    }
  }
  if (datos.telefono !== undefined && !/^\d{10}$/.test(datos.telefono)) {
    throw new ErrorHttp(400, "El teléfono debe tener exactamente 10 dígitos");
  }
  return datos;
};

export const validarCodigo = (valor: string) => {
  const codigo = Number(valor);
  if (!/^\d+$/.test(valor) || codigo < 1 || codigo > 2147483647) {
    throw new ErrorHttp(400, "El código debe ser un número entero positivo");
  }
  return codigo;
};
