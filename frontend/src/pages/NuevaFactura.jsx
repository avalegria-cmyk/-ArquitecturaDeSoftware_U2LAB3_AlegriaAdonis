import { useState } from 'react';
import { api, dinero } from '../api.js';
import Icon from '../components/Icon.jsx';
import Totales from '../components/Totales.jsx';

const IVA = 0.15;
const redondear = (valor) => Math.round(Number((valor * 100).toFixed(4))) / 100;
const hoy = () => {
  const f = new Date();
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
};
const lineaVacia = (id) => ({ id, cod_producto: '', cantidad: '1' });

export default function NuevaFactura({ clientes, productos, alCrear }) {
  const [datos, setDatos] = useState({ codigo: '', fecha: hoy(), cod_cliente: '', descuento: '0' });
  const [lineas, setLineas] = useState([lineaVacia(1)]);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiar = (e) => {
    setError('');
    setDatos({ ...datos, [e.target.name]: e.target.value });
  };
  const cambiarLinea = (id, cambios) => {
    setError('');
    setLineas(lineas.map((l) => (l.id === id ? { ...l, ...cambios } : l)));
  };
  const agregarLinea = () => setLineas([...lineas, lineaVacia(Math.max(...lineas.map((l) => l.id)) + 1)]);
  const quitarLinea = (id) => setLineas(lineas.length > 1 ? lineas.filter((l) => l.id !== id) : lineas);

  const producto = (codigo) => productos.find((p) => p.codigo === Number(codigo));
  const subtotal = (l) => redondear((producto(l.cod_producto)?.precio ?? 0) * (Number(l.cantidad) || 0));

  // Vista previa: el servidor vuelve a calcular estos valores al guardar
  const total = redondear(lineas.reduce((suma, l) => suma + subtotal(l), 0));
  const descuento = Number(datos.descuento) || 0;
  const iva = redondear(Math.max(0, total - descuento) * IVA);
  const pagar = redondear(Math.max(0, total - descuento) + iva);

  const validar = () => {
    if (!/^[A-Za-z0-9-]{1,20}$/.test(datos.codigo)) return 'El código solo admite letras, números y guiones';
    if (!datos.fecha) return 'Selecciona la fecha';
    if (!datos.cod_cliente) return 'Selecciona un cliente';
    const lineaMala = lineas.some((l) => {
      const cantidad = Number(l.cantidad);
      return !producto(l.cod_producto) || !Number.isInteger(cantidad) || cantidad < 1 || cantidad > 10000;
    });
    if (lineaMala) return 'Selecciona un producto y una cantidad entera entre 1 y 10000 en cada fila';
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
          detalles_facturas: lineas.map((l) => ({ cod_producto: Number(l.cod_producto), cantidad: Number(l.cantidad) })),
        },
      });
      alCrear();
    } catch (fallo) {
      setError(fallo.message);
      setEnviando(false);
    }
  };

  return (
    <section className="surface invoice-create">
      <div className="panel-heading">
        <div><span className="panel-kicker">DOCUMENTO Y ARTÍCULOS</span><h2>Nueva factura</h2></div>
        <span className="panel-icon"><Icon name="receipt" size={19} /></span>
      </div>
      <form className="invoice-form" onSubmit={guardar} noValidate>
        <label className="field"><span>Código de factura</span>
          <input name="codigo" placeholder="Ej. F001" maxLength={20} value={datos.codigo} onChange={cambiar} />
        </label>
        <label className="field"><span>Fecha</span>
          <div className="input-affix input-date"><Icon name="calendar" size={16} />
            <input name="fecha" type="date" value={datos.fecha} onChange={cambiar} />
          </div>
        </label>
        <label className="field"><span>Cliente</span>
          <select name="cod_cliente" value={datos.cod_cliente} onChange={cambiar}>
            <option value="">Selecciona un cliente</option>
            {clientes.map((c) => <option key={c.codigo} value={c.codigo}>{c.nombre} {c.apellido}</option>)}
          </select>
        </label>
        <label className="field"><span>Descuento (USD)</span>
          <div className="input-affix"><span>$</span>
            <input name="descuento" type="number" min="0" step="0.01" value={datos.descuento} onChange={cambiar} />
          </div>
        </label>

        <div className="invoice-draft-items">
          <div className="invoice-draft-heading">
            <strong>Productos de la factura</strong>
            <button className="button button-secondary invoice-add-line" type="button" onClick={agregarLinea}>
              <Icon name="plus" size={15} />Agregar producto
            </button>
          </div>
          {lineas.map((l, i) => (
            <div className="invoice-draft-line" key={l.id}>
              <label className="field"><span>Producto {i + 1}</span>
                <select value={l.cod_producto} onChange={(e) => cambiarLinea(l.id, { cod_producto: e.target.value })}>
                  <option value="">Selecciona un producto</option>
                  {productos.map((p) => <option key={p.codigo} value={p.codigo}>{p.nombre} · {dinero(p.precio)}</option>)}
                </select>
              </label>
              <label className="field"><span>Cantidad</span>
                <input type="number" min="1" step="1" value={l.cantidad}
                  onChange={(e) => cambiarLinea(l.id, { cantidad: e.target.value })} />
              </label>
              <button className="icon-button delete-action" type="button" title={`Quitar producto ${i + 1}`}
                aria-label={`Quitar producto ${i + 1}`} disabled={lineas.length === 1} onClick={() => quitarLinea(l.id)}>
                <Icon name="trash" size={15} />
              </button>
            </div>
          ))}
        </div>

        <div className="invoice-tax-note">
          <span className="invoice-tax-rate">15%</span>
          <span><strong>IVA automático</strong><small>Se calcula sobre el subtotal menos el descuento. El servidor lo vuelve a calcular al guardar.</small></span>
        </div>
        <Totales total={total} descuento={descuento} iva={iva} total_a_pagar={pagar} estimado />
        {error && <div className="login-error" role="alert"><Icon name="alerta" size={17} />{error}</div>}
        <button className="button button-primary" type="submit" disabled={enviando}>
          <Icon name="plus" size={17} />{enviando ? 'Guardando…' : 'Guardar factura'}
        </button>
      </form>
    </section>
  );
}
