import { useState } from 'react';
import { api } from '../api.js';

export default function Login({ alEntrar }) {
  const [datos, setDatos] = useState({ usuario: '', contrasena: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    if (!datos.usuario.trim() || !datos.contrasena) {
      setError('Escribe tu usuario y contraseña');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      alEntrar(await api('/auth/login', { method: 'POST', body: datos }));
    } catch (fallo) {
      setError(fallo.message);
      setEnviando(false);
    }
  };

  return (
    <main className="login">
      <form onSubmit={enviar} noValidate>
        <h1>Facturación</h1>
        <p>Inicia sesión para gestionar clientes, productos y facturas.</p>
        <label>
          Usuario
          <input name="usuario" autoComplete="username" maxLength={50} value={datos.usuario} onChange={cambiar} autoFocus />
        </label>
        <label>
          Contraseña
          <input name="contrasena" type="password" autoComplete="current-password" maxLength={72} value={datos.contrasena} onChange={cambiar} />
        </label>
        {error && <p className="error-general" role="alert">{error}</p>}
        <button type="submit" disabled={enviando}>{enviando ? 'Ingresando…' : 'Iniciar sesión'}</button>
      </form>
    </main>
  );
}
