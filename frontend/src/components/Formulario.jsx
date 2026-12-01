import { useState } from 'react';

// Formulario reutilizable: "campos" define cada entrada y "validar" devuelve los errores
export default function Formulario({ campos, inicial, validar, alGuardar, alCerrar }) {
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
    <form onSubmit={enviar} noValidate>
      <div className="campos">
        {campos.map(({ nombre, etiqueta, completo, ...props }) => (
          <label key={nombre} className={completo ? 'completo' : undefined}>
            {etiqueta}
            <input
              {...props}
              name={nombre}
              value={valores[nombre]}
              aria-invalid={Boolean(errores[nombre])}
              aria-describedby={errores[nombre] ? `error-${nombre}` : undefined}
              onChange={(e) => setValores({ ...valores, [nombre]: e.target.value })}
            />
            {errores[nombre] && <span id={`error-${nombre}`} className="error">{errores[nombre]}</span>}
          </label>
        ))}
      </div>
      {errorApi && <p className="error-general" role="alert">{errorApi}</p>}
      <div className="acciones">
        <button type="button" className="secundario" onClick={alCerrar}>Cancelar</button>
        <button type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  );
}
