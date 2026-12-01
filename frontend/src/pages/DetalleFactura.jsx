import { useState } from 'react';
import { api, dinero } from '../api.js';
import Totales from '../components/Totales.jsx';

export default function DetalleFactura({ factura, clientes, productos, nombreCliente, esAdmin, alCambiar }) {
  const ruta = `/facturas/${factura.codigo}`;
  const [datos, setDatos] = useState({
    fecha: factura.fecha.slice(0, 10),
    cod_cliente: String(factura.cod_cliente),
    descuento: String(factura.descuento),
  });
  const [linea, setLinea] = useState({ cod_producto: '', cantidad: '1' });
  const [edicion, setEdicion] = useState(null); // { codigo, cantidad }
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const nombreProducto = (codigo) =>
    productos.find((p) => p.codigo === codigo)?.nombre ?? `Producto ${codigo}`;
  const cantidadValida = (valor) => Number.isInteger(Number(valor)) && Number(valor) >= 1 && Number(valor) <= 10000;
  const mostrarError = (texto) => setMensaje({ texto, error: true });

  // Los avisos van dentro de la ventana para que no queden detrás de ella
  const ejecutar = async (url, opciones, texto, alTerminar) => {
    setEnviando(true);
    try {
      await api(url, opciones);
      await alCambiar();
      setMensaje({ texto });
      alTerminar?.();
    } catch (error) {
      mostrarError(error.message);
    }
    setEnviando(false);
  };

  const actualizar = (e) => {
    e.preventDefault();
    const descuento = Number(datos.descuento);
    if (!datos.fecha) return mostrarError('Selecciona la fecha');
    if (datos.descuento === '' || descuento < 0 || descuento > factura.total) {
      return mostrarError('El descuento debe estar entre 0 y el total de productos');
    }
    const body = { fecha: datos.fecha, cod_cliente: Number(datos.cod_cliente), descuento };
    return ejecutar(ruta, { method: 'PATCH', body }, 'Factura actualizada correctamente');
  };

  const agregar = (e) => {
    e.preventDefault();
    if (!linea.cod_producto) return mostrarError('Selecciona un producto');
    if (!cantidadValida(linea.cantidad)) return mostrarError('La cantidad debe ser un entero entre 1 y 10000');
    const body = { cod_producto: Number(linea.cod_producto), cantidad: Number(linea.cantidad) };
    return ejecutar(`${ruta}/detalle`, { method: 'POST', body }, 'Producto agregado',
      () => setLinea({ cod_producto: '', cantidad: '1' }));
  };

  const guardarCantidad = () => {
    if (!cantidadValida(edicion.cantidad)) return mostrarError('La cantidad debe ser un entero entre 1 y 10000');
    return ejecutar(`${ruta}/detalle/${edicion.codigo}`,
      { method: 'PATCH', body: { cantidad: Number(edicion.cantidad) } },
      'Cantidad actualizada', () => setEdicion(null));
  };

  return (
    <>
      {esAdmin ? (
        <form className="linea" onSubmit={actualizar} noValidate>
          <label>
            Cliente
            <select value={datos.cod_cliente} onChange={(e) => setDatos({ ...datos, cod_cliente: e.target.value })}>
              {!clientes.some((c) => c.codigo === factura.cod_cliente) && (
                <option value={factura.cod_cliente}>{nombreCliente}</option>
              )}
              {clientes.map((c) => <option key={c.codigo} value={c.codigo}>{c.nombre} {c.apellido}</option>)}
            </select>
          </label>
          <label>
            Fecha
            <input type="date" value={datos.fecha} onChange={(e) => setDatos({ ...datos, fecha: e.target.value })} />
          </label>
          <label>
            Descuento
            <input
              type="number" min="0" step="0.01" value={datos.descuento}
              onChange={(e) => setDatos({ ...datos, descuento: e.target.value })}
            />
          </label>
          <button type="submit" className="secundario" disabled={enviando}>Actualizar</button>
        </form>
      ) : (
        <p>{nombreCliente}, {factura.fecha.slice(0, 10)}</p>
      )}

      {factura.detalles_facturas.length === 0 && <p className="estado">Esta factura no tiene productos.</p>}
      {factura.detalles_facturas.length > 0 && (
        <div className="tabla">
          <table>
            <thead>
              <tr>
                <th>Producto</th><th className="numero">Precio</th><th className="numero">Cantidad</th>
                <th className="numero">Subtotal</th><th><span className="oculto">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {factura.detalles_facturas.map((d) => (
                <tr key={d.codigo}>
                  <td>{nombreProducto(d.cod_producto)}</td>
                  <td className="numero">{dinero(d.precio)}</td>
                  <td className="numero">
                    {edicion?.codigo === d.codigo ? (
                      <input
                        className="corto" type="number" min="1" step="1" aria-label="Cantidad"
                        value={edicion.cantidad}
                        onChange={(e) => setEdicion({ ...edicion, cantidad: e.target.value })}
                      />
                    ) : d.cantidad}
                  </td>
                  <td className="numero">{dinero(d.subtotal)}</td>
                  <td className="opciones">
                    {edicion?.codigo === d.codigo ? (
                      <button className="enlace" disabled={enviando} onClick={guardarCantidad}>Guardar</button>
                    ) : (
                      <button className="enlace" onClick={() => setEdicion({ codigo: d.codigo, cantidad: String(d.cantidad) })}>
                        Editar
                      </button>
                    )}
                    {esAdmin && (
                      <button
                        className="enlace rojo" disabled={enviando}
                        onClick={() => ejecutar(`${ruta}/detalle/${d.codigo}`, { method: 'DELETE' }, 'Producto quitado de la factura')}
                      >
                        Quitar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form className="linea" onSubmit={agregar} noValidate>
        <label>
          Agregar producto
          <select value={linea.cod_producto} onChange={(e) => setLinea({ ...linea, cod_producto: e.target.value })}>
            <option value="">Selecciona un producto</option>
            {productos.map((p) => <option key={p.codigo} value={p.codigo}>{p.nombre} ({dinero(p.precio)})</option>)}
          </select>
        </label>
        <label>
          Cantidad
          <input
            type="number" min="1" step="1" value={linea.cantidad}
            onChange={(e) => setLinea({ ...linea, cantidad: e.target.value })}
          />
        </label>
        <button type="submit" className="secundario" disabled={enviando}>Agregar</button>
      </form>

      <Totales {...factura} />
      {mensaje && (
        <p className={mensaje.error ? 'error-general' : 'ok-general'} role="status">{mensaje.texto}</p>
      )}
    </>
  );
}
