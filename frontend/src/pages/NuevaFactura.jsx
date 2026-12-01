import { useState } from 'react';
import { api, dinero } from '../api.js';
import Totales from '../components/Totales.jsx';

const IVA = 0.15;
const redondear = (valor) => Math.round(Number((valor * 100).toFixed(4))) / 100;
const hoy = () => {
  const f = new Date();
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
};

export default function NuevaFactura({ clientes, productos, alCrear, alCerrar }) {
  const [datos, setDatos] = useState({ codigo: '', fecha: hoy(), cod_cliente: '', descuento: '0' });
  const [linea, setLinea] = useState({ cod_producto: '', cantidad: '1' });
  const [detalles, setDetalles] = useState([]);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiar = (e) => {
    setError('');
    setDatos({ ...datos, [e.target.name]: e.target.value });
  };
  const producto = (codigo) => productos.find((p) => p.codigo === codigo);
  const subtotal = (d) => redondear((producto(d.cod_producto)?.precio ?? 0) * d.cantidad);

  // Vista previa: el servidor vuelve a calcular estos valores al guardar
  const total = redondear(detalles.reduce((suma, d) => suma + subtotal(d), 0));
  const descuento = Number(datos.descuento) || 0;
  const iva = redondear(Math.max(0, total - descuento) * IVA);
  const pagar = redondear(Math.max(0, total - descuento) + iva);

  const agregar = () => {
    const cantidad = Number(linea.cantidad);
    if (!linea.cod_producto) return setError('Selecciona un producto');
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 10000) {
      return setError('La cantidad debe ser un entero entre 1 y 10000');
    }
    setError('');
    setDetalles([...detalles, { cod_producto: Number(linea.cod_producto), cantidad }]);
    return setLinea({ cod_producto: '', cantidad: '1' });
  };

  const validar = () => {
    if (!/^[A-Za-z0-9-]{1,20}$/.test(datos.codigo)) return 'El código solo admite letras, números y guiones';
    if (!datos.fecha) return 'Selecciona la fecha';
    if (!datos.cod_cliente) return 'Selecciona un cliente';
    if (!detalles.length) return 'Agrega al menos un producto';
    if (descuento < 0 || descuento > total) return 'El descuento debe estar entre 0 y el total de productos';
    return '';
  };

  const guardar = async (e) => {
    e.preventDefault();
    const encontrado = validar();
    setError(encontrado);
    if (encontrado) return;

    setEnviando(true);
    try {
      await api('/facturas', {
        method: 'POST',
        body: {
          codigo: datos.codigo,
          fecha: datos.fecha,
          cod_cliente: Number(datos.cod_cliente),
          descuento: redondear(descuento),
          detalles_facturas: detalles,
        },
      });
      alCrear();
    } catch (fallo) {
      setError(fallo.message);
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={guardar} noValidate>
      <div className="campos">
        <label>Código<input name="codigo" placeholder="F001" maxLength={20} value={datos.codigo} onChange={cambiar} /></label>
        <label>Fecha<input name="fecha" type="date" value={datos.fecha} onChange={cambiar} /></label>
        <label>
          Cliente
          <select name="cod_cliente" value={datos.cod_cliente} onChange={cambiar}>
            <option value="">Selecciona un cliente</option>
            {clientes.map((c) => <option key={c.codigo} value={c.codigo}>{c.nombre} {c.apellido}</option>)}
          </select>
        </label>
        <label>Descuento (USD)<input name="descuento" type="number" min="0" step="0.01" value={datos.descuento} onChange={cambiar} /></label>
      </div>

      <div className="linea">
        <label>
          Producto
          <select
            name="cod_producto"
            value={linea.cod_producto}
            onChange={(e) => setLinea({ ...linea, cod_producto: e.target.value })}
          >
            <option value="">Selecciona un producto</option>
            {productos.map((p) => <option key={p.codigo} value={p.codigo}>{p.nombre} ({dinero(p.precio)})</option>)}
          </select>
        </label>
        <label>
          Cantidad
          <input
            name="cantidad" type="number" min="1" step="1"
            value={linea.cantidad}
            onChange={(e) => setLinea({ ...linea, cantidad: e.target.value })}
          />
        </label>
        <button type="button" className="secundario" onClick={agregar}>Agregar</button>
      </div>

      {detalles.length > 0 && (
        <div className="tabla">
          <table>
            <thead>
              <tr>
                <th>Producto</th><th className="numero">Cantidad</th><th className="numero">Subtotal</th>
                <th><span className="oculto">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {detalles.map((d, i) => (
                <tr key={i}>
                  <td>{producto(d.cod_producto)?.nombre}</td>
                  <td className="numero">{d.cantidad}</td>
                  <td className="numero">{dinero(subtotal(d))}</td>
                  <td className="opciones">
                    <button type="button" className="enlace rojo" onClick={() => setDetalles(detalles.filter((_, j) => j !== i))}>
                      Quitar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Totales total={total} descuento={descuento} iva={iva} total_a_pagar={pagar} />
      {error && <p className="error-general" role="alert">{error}</p>}
      <div className="acciones">
        <button type="button" className="secundario" onClick={alCerrar}>Cancelar</button>
        <button type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar factura'}</button>
      </div>
    </form>
  );
}
