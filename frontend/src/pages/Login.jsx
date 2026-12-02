import { useState } from 'react';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';

const ANIO = new Date().getFullYear();

export default function Login({ alEntrar, aviso }) {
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

  const mensaje = error || aviso;

  return (
    <main className="login-page">
      <section className="login-showcase">
        <span className="brand">
          <span className="brand-mark"><Icon name="spark" size={21} /></span>
          <span className="brand-name">Sistema <span>Facturación</span></span>
        </span>
        <div className="showcase-content">
          <div className="showcase-kicker"><span /> CLIENTES · PRODUCTOS · FACTURAS</div>
          <h1>Tus operaciones,<br />en <em>armonía.</em></h1>
          <p>Gestiona clientes, productos y facturas desde un mismo lugar, a través del API Gateway.</p>
          <div className="showcase-card">
            <div className="showcase-card-icon"><Icon name="receipt" size={20} /></div>
            <div><strong>Totales calculados en el servidor</strong><span>El IVA y el total no se pueden modificar.</span></div>
            <Icon name="check" size={18} />
          </div>
        </div>
        <div className="showcase-footnote"><span>03</span> Práctica de microservicios con contenedores</div>
      </section>

      <section className="login-panel">
        <div className="login-form-wrap">
          <div className="login-mobile-brand brand">
            <span className="brand-mark"><Icon name="spark" size={21} /></span>
            <span className="brand-name">Sistema <span>Facturación</span></span>
          </div>
          <div className="login-heading-icon"><Icon name="shield" size={21} /></div>
          <p className="eyebrow">ACCESO AL SISTEMA</p>
          <h2>Inicia sesión</h2>
          <p className="login-subtitle">Ingresa tus credenciales para gestionar clientes, productos y facturas.</p>

          <form className="login-form" onSubmit={enviar} noValidate>
            <label className="field">
              <span>Usuario</span>
              <input name="usuario" autoComplete="username" maxLength={50} placeholder="Tu nombre de usuario"
                value={datos.usuario} onChange={cambiar} autoFocus />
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
        <div className="login-bottom">© {ANIO} Sistema Facturación · Arquitectura de Software</div>
      </section>
    </main>
  );
}
