import { useState } from 'react';
import Icon from './Icon.jsx';

// Formulario reutilizable: "campos" define cada entrada y "validar" devuelve los errores
export default function Formulario({ campos, inicial, validar, alGuardar, alCancelar, editando }) {
  const [valores, setValores] = useState(inicial);
  const [errores, setErrores] = useState({});
  const [errorApi, setErrorApi] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    const encontrados = validar(valores);
    setErrores(encontrados);
    setErrorApi('');
    if (Object.keys(encontrados).length) return;

    setEnviando(true);
    try {
      await alGuardar(valores);
    } catch (error) {
      setErrorApi(error.message);
      setEnviando(false);
    }
  };

  return (
    <form className="stack-form" onSubmit={enviar} noValidate>
      <div className="field-grid">
        {campos.map(({ nombre, etiqueta, mitad, prefijo, ...props }) => (
          <label key={nombre} className={`field ${mitad ? '' : 'completo'}`}>
            <span>{etiqueta}</span>
            <div className={prefijo ? 'input-affix' : undefined}>
              {prefijo && <span>{prefijo}</span>}
              <input
                {...props}
                name={nombre}
                value={valores[nombre]}
                aria-invalid={Boolean(errores[nombre])}
                aria-describedby={errores[nombre] ? `error-${nombre}` : undefined}
                onChange={(e) => setValores({ ...valores, [nombre]: e.target.value })}
              />
            </div>
            {errores[nombre] && <small id={`error-${nombre}`} className="field-error">{errores[nombre]}</small>}
          </label>
        ))}
      </div>
      {errorApi && <div className="login-error" role="alert"><Icon name="alerta" size={17} />{errorApi}</div>}
      <div className="form-actions">
        <button className="button button-primary" type="submit" disabled={enviando}>
          <Icon name={editando ? 'check' : 'plus'} size={17} />
          {enviando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Guardar'}
        </button>
        {editando && <button type="button" className="button button-secondary" onClick={alCancelar}>Cancelar</button>}
      </div>
    </form>
  );
}
