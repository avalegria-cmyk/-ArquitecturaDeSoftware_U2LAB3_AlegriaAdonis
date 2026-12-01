// Mensajes para cuando la tabla está cargando, vacía o con error
export default function Estado({ lista, vacio }) {
  if (lista.cargando) return <p className="estado">Cargando…</p>;
  if (lista.error) {
    return (
      <p className="estado" role="alert">
        {lista.error} <button className="enlace" onClick={lista.recargar}>Reintentar</button>
      </p>
    );
  }
  return lista.datos.length ? null : <p className="estado">{vacio}</p>;
}
