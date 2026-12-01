// Todas las solicitudes pasan por el API Gateway
const API_URL = import.meta.env.VITE_API_URL || 'https://localhost:3000';
const CLAVE = 'sesion';

// sessionStorage se borra al cerrar la pestaña
export const leerSesion = () => {
  try {
    return JSON.parse(sessionStorage.getItem(CLAVE));
  } catch {
    return null;
  }
};
export const guardarSesion = (sesion) => sessionStorage.setItem(CLAVE, JSON.stringify(sesion));
export const borrarSesion = () => sessionStorage.removeItem(CLAVE);

// Cada microservicio devuelve los errores con un formato distinto
const leerError = (datos, estado) => {
  const error = datos?.message ?? datos?.detail ?? datos?.error;
  if (Array.isArray(error)) return error.map((e) => e.msg ?? e).join('. ');
  return error || `No se pudo completar la operación (código ${estado})`;
};

export const api = async (ruta, { method = 'GET', body } = {}) => {
  const sesion = leerSesion();
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}/api${ruta}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(sesion ? { Authorization: `Bearer ${sesion.token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error('No se pudo conectar con el API Gateway');
  }

  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    // Si el token venció, se cierra la sesión
    if (respuesta.status === 401 && sesion) {
      window.dispatchEvent(new Event('sesion-vencida'));
    }
    throw new Error(leerError(datos, respuesta.status));
  }
  return datos;
};

export const dinero = (valor) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(valor || 0);
