import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

// Carga una lista desde el gateway y permite actualizarla. Con ruta null no consulta nada
export default function useLista(ruta) {
  const [datos, setDatos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const recargar = useCallback(async () => {
    if (!ruta) {
      setCargando(false);
      return;
    }
    try {
      setDatos(await api(ruta));
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, [ruta]);

  useEffect(() => { recargar(); }, [recargar]);

  return { datos, cargando, error, recargar };
}
