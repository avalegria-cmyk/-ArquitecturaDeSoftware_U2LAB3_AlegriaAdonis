import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';

// Usa <dialog>: maneja el foco y se cierra con Escape
export default function Modal({ titulo, kicker, icono = 'receipt', ancho, alCerrar, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialogo = ref.current;
    dialogo.showModal();
    return () => dialogo.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={ancho ? 'ancho' : undefined}
      aria-label={titulo}
      onCancel={(e) => { e.preventDefault(); alCerrar(); }}
    >
      <header className="panel-heading">
        <div className="modal-title">
          <span className="panel-icon"><Icon name={icono} size={19} /></span>
          <div>{kicker && <span className="panel-kicker">{kicker}</span>}<h2>{titulo}</h2></div>
        </div>
        <button className="icon-button" onClick={alCerrar} title="Cerrar" aria-label="Cerrar">
          <Icon name="close" size={18} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
