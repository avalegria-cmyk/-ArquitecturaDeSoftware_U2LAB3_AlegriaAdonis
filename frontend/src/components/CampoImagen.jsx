import { useState } from 'react';
import { comprimirImagen, pesoKb } from '../imagenes.js';
import Icon from './Icon.jsx';

// Campo para elegir la foto del producto: muestra la vista previa y cuánto pesa ya comprimida
export default function CampoImagen({ nombre, etiqueta, valor, error, alCambiar }) {
  const [procesando, setProcesando] = useState(false);
  const [aviso, setAviso] = useState('');

  const elegir = async (e) => {
    const archivo = e.target.files[0];
    e.target.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;
    setProcesando(true);
    setAviso('');
    try {
      alCambiar(await comprimirImagen(archivo));
    } catch (fallo) {
      setAviso(fallo.message);
    } finally {
      setProcesando(false);
    }
  };

  const mensaje = aviso || error;

  return (
    <div className="field completo">
      <span id={`etiqueta-${nombre}`}>{etiqueta}</span>
      <div className="imagen-campo">
        <span className="imagen-vista">
          {valor ? <img src={valor} alt="Vista previa del producto" /> : <Icon name="imagen" size={22} />}
        </span>
        <div className="imagen-acciones">
          <div className="imagen-botones">
            <label className="button button-secondary button-small imagen-elegir">
              <Icon name="upload" size={15} />
              {procesando ? 'Comprimiendo…' : valor ? 'Cambiar imagen' : 'Elegir imagen'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-labelledby={`etiqueta-${nombre}`}
                aria-describedby={mensaje ? `error-${nombre}` : undefined}
                disabled={procesando}
                onChange={elegir}
              />
            </label>
            {valor && (
              <button type="button" className="button button-secondary button-small" onClick={() => alCambiar('')}>
                Quitar
              </button>
            )}
          </div>
          <small>{valor ? `Lista para guardar · ${pesoKb(valor)} KB` : 'PNG, JPG o WebP. Se reduce a 800 px antes de enviarse.'}</small>
        </div>
      </div>
      {mensaje && <small id={`error-${nombre}`} className="field-error">{mensaje}</small>}
    </div>
  );
}
