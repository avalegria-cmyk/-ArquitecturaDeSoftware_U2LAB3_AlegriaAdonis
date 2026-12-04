import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';

const sinAnimaciones = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Panel de inicio de sesión que se despliega debajo del botón "Iniciar sesión" de la tienda.
// Usa <dialog>: bloquea el resto de la página, maneja el foco y se cierra con Escape
export default function Login({ alEntrar, aviso, nota, alCerrar, anclaRef }) {
  const dialogo = useRef(null);
  const correo = useRef(null);
  const [datos, setDatos] = useState({ correo: '', contrasena: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [cerrando, setCerrando] = useState(false);

  useEffect(() => {
    const panel = dialogo.current;
    // Coloca el panel justo debajo del botón que lo abrió
    const ubicar = () => {
      const boton = anclaRef?.current?.getBoundingClientRect();
      if (!boton) return;
      panel.style.setProperty('--ancla-arriba', `${boton.bottom + 12}px`);
      panel.style.setProperty('--ancla-derecha', `${document.documentElement.clientWidth - boton.right}px`);
    };
    ubicar();
    panel.showModal();
    correo.current.focus();
    window.addEventListener('resize', ubicar);
    return () => {
      window.removeEventListener('resize', ubicar);
      panel.close();
    };
  }, [anclaRef]);

  // Primero corre la animación de cierre y al terminar se quita el panel
  const cerrar = () => (sinAnimaciones() ? alCerrar() : setCerrando(true));

  const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    if (!datos.correo.trim() || !datos.contrasena) {
      setError('Escribe tu correo y tu contraseña');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      alEntrar(await api('/auth/login', { method: 'POST', body: { ...datos, correo: datos.correo.trim() } }));
    } catch (fallo) {
      setError(fallo.message);
      setEnviando(false);
    }
  };

  const mensaje = error || aviso;

  // Un clic fuera del panel (sobre el fondo oscuro) también lo cierra
  return (
    <dialog
      ref={dialogo}
      className={`login-dialog ${cerrando ? 'cerrando' : ''}`}
      aria-labelledby="titulo-login"
      onCancel={(e) => { e.preventDefault(); cerrar(); }}
      onClick={(e) => e.target === e.currentTarget && cerrar()}
      onAnimationEnd={(e) => cerrando && e.target === e.currentTarget && alCerrar()}
    >
      <div className="login-contenido">
        <div className="login-cabecera">
          <span className="login-heading-icon"><Icon name="shield" size={21} /></span>
          <button type="button" className="icon-button" onClick={cerrar} title="Cerrar" aria-label="Cerrar inicio de sesión">
            <Icon name="close" size={18} />
          </button>
        </div>
        <h2 id="titulo-login">Inicia sesión</h2>
        <p className="login-subtitle">Entra con tu cuenta para comprar, ver tus facturas o administrar el sistema.</p>
        {nota && <p className="login-nota"><Icon name="cart" size={16} />{nota}</p>}

        <form className="login-form" onSubmit={enviar} noValidate>
          <label className="field">
            <span>Correo electrónico</span>
            <input ref={correo} name="correo" type="email" autoComplete="username" maxLength={120} placeholder="nombre@empresa.com"
              value={datos.correo} onChange={cambiar} />
          </label>
          <label className="field">
            <span>Contraseña</span>
            <input name="contrasena" type="password" autoComplete="current-password" maxLength={72}
              placeholder="Ingresa tu contraseña" value={datos.contrasena} onChange={cambiar} />
          </label>
          {mensaje && <div className="login-error" role="alert"><Icon name="alerta" size={17} />{mensaje}</div>}
          <button className="button button-primary login-submit" type="submit" disabled={enviando}>
            <span>{enviando ? 'Validando acceso…' : 'Iniciar sesión'}</span>
            <Icon name="login" size={18} />
          </button>
        </form>
        <div className="login-security"><Icon name="shield" size={15} /> Conexión HTTPS · Sesión con JWT de 30 minutos</div>
      </div>
    </dialog>
  );
}
