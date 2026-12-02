import { useState } from 'react';
import Icon from './Icon.jsx';
import Modal from './Modal.jsx';

export default function Confirmar({ titulo, texto, alConfirmar, alCerrar }) {
  const [enviando, setEnviando] = useState(false);

  const confirmar = async () => {
    setEnviando(true);
    await alConfirmar();
    setEnviando(false);
  };

  return (
    <Modal titulo={titulo} kicker="CONFIRMACIÓN" icono="trash" alCerrar={alCerrar}>
      <p className="panel-description">{texto}</p>
      <div className="form-actions end">
        <button className="button button-secondary" onClick={alCerrar}>Cancelar</button>
        <button className="button button-danger" onClick={confirmar} disabled={enviando}>
          <Icon name="trash" size={16} />Eliminar
        </button>
      </div>
    </Modal>
  );
}
