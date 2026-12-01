import { useState } from 'react';
import Modal from './Modal.jsx';

export default function Confirmar({ titulo, texto, alConfirmar, alCerrar }) {
  const [enviando, setEnviando] = useState(false);

  const confirmar = async () => {
    setEnviando(true);
    await alConfirmar();
    setEnviando(false);
  };

  return (
    <Modal titulo={titulo} alCerrar={alCerrar}>
      <p>{texto}</p>
      <div className="acciones">
        <button className="secundario" onClick={alCerrar}>Cancelar</button>
        <button className="peligro" onClick={confirmar} disabled={enviando}>Eliminar</button>
      </div>
    </Modal>
  );
}
