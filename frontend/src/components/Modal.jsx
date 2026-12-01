import { useEffect, useRef } from 'react';

// Usa <dialog>: maneja el foco y se cierra con Escape
export default function Modal({ titulo, ancho, alCerrar, children }) {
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
      <header>
        <h2>{titulo}</h2>
        <button className="enlace" onClick={alCerrar}>Cerrar</button>
      </header>
      {children}
    </dialog>
  );
}
