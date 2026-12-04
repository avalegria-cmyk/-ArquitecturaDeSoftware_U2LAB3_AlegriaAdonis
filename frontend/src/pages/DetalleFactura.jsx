import { useState } from 'react';
import { api, dinero } from '../api.js';
import Icon from '../components/Icon.jsx';
import Totales from '../components/Totales.jsx';

// soloLectura: el CLIENTE ve el detalle, pero no puede cambiar cantidades ni agregar productos
export default function DetalleFactura({ factura, clientes, productos, nombreCliente, esAdmin, soloLectura, alCambiar }) {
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
    productos.find((p) => p.codigo === codigo)?.nombre ?? `Producto #${codigo}`;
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
    <div className="detail-view">
      {esAdmin ? (
        <form className="detail-form" onSubmit={actualizar} noValidate>
          <label className="field"><span>Cliente</span>
            <select value={datos.cod_cliente} onChange={(e) => setDatos({ ...datos, cod_cliente: e.target.value })}>
              {!clientes.some((c) => c.codigo === factura.cod_cliente) && (
                <option value={factura.cod_cliente}>{nombreCliente}</option>
              )}
              {clientes.map((c) => <option key={c.codigo} value={c.codigo}>{c.nombre} {c.apellido}</option>)}
            </select>
          </label>
          <label className="field"><span>Fecha</span>
            <input type="date" value={datos.fecha} onChange={(e) => setDatos({ ...datos, fecha: e.target.value })} />
          </label>
          <label className="field"><span>Descuento</span>
            <div className="input-affix"><span>$</span>
              <input type="number" min="0" step="0.01" value={datos.descuento}
                onChange={(e) => setDatos({ ...datos, descuento: e.target.value })} />
            </div>
          </label>
          <button type="submit" className="button button-secondary" disabled={enviando}>
            <Icon name="check" size={16} />Actualizar
          </button>
        </form>
      ) : (
        <div className="invoice-client"><span>CLIENTE Y FECHA</span><strong>{nombreCliente} · {factura.fecha.slice(0, 10)}</strong></div>
      )}

      {factura.detalles_facturas.length === 0 ? (
        <div className="empty-state compact"><strong>Esta factura no tiene productos.</strong></div>
      ) : (
        <div className="table-wrap detail-table">
          <table>
            <thead>
              <tr>
                <th>PRODUCTO</th><th className="numero">PRECIO</th><th className="numero">CANTIDAD</th>
                <th className="numero">SUBTOTAL</th>{!soloLectura && <th className="actions-heading">ACCIONES</th>}
              </tr>
            </thead>
            <tbody>
              {factura.detalles_facturas.map((d) => (
                <tr key={d.codigo}>
                  <td>
                    <div className="table-person">
                      <span className="product-avatar"><Icon name="box" size={16} /></span>
                      <span><strong>{nombreProducto(d.cod_producto)}</strong></span>
                    </div>
                  </td>
                  <td className="numero">{dinero(d.precio)}</td>
                  <td className="numero">
                    {edicion?.codigo === d.codigo ? (
                      <input className="qty-input" type="number" min="1" step="1" aria-label="Cantidad"
                        value={edicion.cantidad} onChange={(e) => setEdicion({ ...edicion, cantidad: e.target.value })} />
                    ) : d.cantidad}
                  </td>
                  <td className="numero price-cell">{dinero(d.subtotal)}</td>
                  {!soloLectura && <td>
                    <div className="row-actions">
                      {edicion?.codigo === d.codigo ? (
                        <button className="icon-button edit-action" title="Guardar" aria-label="Guardar cantidad"
                          disabled={enviando} onClick={guardarCantidad}>
                          <Icon name="check" size={16} />
                        </button>
                      ) : (
                        <button className="icon-button edit-action" title="Editar cantidad"
                          aria-label={`Editar cantidad de ${nombreProducto(d.cod_producto)}`}
                          onClick={() => setEdicion({ codigo: d.codigo, cantidad: String(d.cantidad) })}>
                          <Icon name="edit" size={16} />
                        </button>
                      )}
                      {esAdmin && (
                        <button className="icon-button delete-action" title="Quitar producto"
                          aria-label={`Quitar ${nombreProducto(d.cod_producto)}`} disabled={enviando}
                          onClick={() => ejecutar(`${ruta}/detalle/${d.codigo}`, { method: 'DELETE' }, 'Producto quitado de la factura')}>
                          <Icon name="trash" size={16} />
                        </button>
                      )}
                    </div>
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!soloLectura && <form className="invoice-draft-line detail-add" onSubmit={agregar} noValidate>
        <label className="field"><span>Agregar producto</span>
          <select value={linea.cod_producto} onChange={(e) => setLinea({ ...linea, cod_producto: e.target.value })}>
            <option value="">Selecciona un producto</option>
            {productos.map((p) => <option key={p.codigo} value={p.codigo}>{p.nombre} · {dinero(p.precio)}</option>)}
          </select>
        </label>
        <label className="field"><span>Cantidad</span>
          <input type="number" min="1" step="1" value={linea.cantidad}
            onChange={(e) => setLinea({ ...linea, cantidad: e.target.value })} />
        </label>
        <button type="submit" className="icon-button add-action" title="Agregar" aria-label="Agregar" disabled={enviando}>
          <Icon name="plus" size={17} />
        </button>
      </form>}

      <Totales {...factura} />
      {mensaje && (
        <div className={`alert ${mensaje.error ? 'error' : 'success'}`} role="status">
          <Icon name={mensaje.error ? 'alerta' : 'check'} size={18} />{mensaje.texto}
        </div>
      )}
    </div>
  );
}
