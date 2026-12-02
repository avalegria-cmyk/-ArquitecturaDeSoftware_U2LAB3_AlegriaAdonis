import Icon from './Icon.jsx';

// Mensajes para cuando la lista está cargando, vacía o con error
export default function Estado({ lista, vacio, detalle }) {
  if (lista.cargando) return <div className="empty-state"><span>Cargando…</span></div>;
  if (lista.error) {
    return (
      <div className="empty-state" role="alert">
        <span className="empty-icon error-icon"><Icon name="alerta" size={21} /></span>
        <strong>{lista.error}</strong>
        <button className="button button-secondary button-small" onClick={lista.recargar}>Reintentar</button>
      </div>
    );
  }
  if (lista.datos.length) return null;
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name="spark" size={21} /></span>
      <strong>{vacio}</strong>
      {detalle && <span>{detalle}</span>}
    </div>
  );
}
