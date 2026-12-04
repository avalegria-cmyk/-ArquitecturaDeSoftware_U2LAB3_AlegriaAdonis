import { useState } from 'react';
import { api, dinero } from '../api.js';
import Confirmar from '../components/Confirmar.jsx';
import Encabezado, { contar } from '../components/Encabezado.jsx';
import Estado from '../components/Estado.jsx';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import useLista from '../components/useLista.js';
import DetalleFactura from './DetalleFactura.jsx';
import NuevaFactura from './NuevaFactura.jsx';
import { ROL_CLIENTE } from './Clientes.jsx';

// El CLIENTE solo consulta: el servicio Factura le devuelve únicamente sus facturas
export default function Facturas({ esAdmin, rol, nombre, avisar }) {
  const esCliente = rol === 'CLIENTE';
  const lista = useLista('/facturas');
  const clientes = useLista(esCliente ? null : '/clientes'); // CLIENTE no puede ver otras cuentas
  const productos = useLista('/productos');
  const [version, setVersion] = useState(0); // cambia para limpiar el formulario
  const [abierta, setAbierta] = useState(null);
  const [eliminando, setEliminando] = useState(null);

  // Las facturas solo se emiten a cuentas con rol CLIENTE
  const cuentasCliente = clientes.datos.filter((c) => c.id_rol === ROL_CLIENTE);
  const nombreCliente = (codigo) => {
    if (esCliente) return nombre;
    const cliente = clientes.datos.find((c) => c.codigo === codigo);
    return cliente ? `${cliente.nombre} ${cliente.apellido}` : `Cliente #${codigo}`;
  };
  const nombreProducto = (codigo) =>
    productos.datos.find((p) => p.codigo === codigo)?.nombre ?? `Producto #${codigo}`;

  const eliminar = async () => {
    try {
      await api(`/facturas/${eliminando.codigo}`, { method: 'DELETE' });
      avisar('Factura eliminada correctamente');
      lista.recargar();
    } catch (error) {
      avisar(error.message, 'error');
    }
    setEliminando(null);
  };

  const factura = lista.datos.find((f) => f.codigo === abierta);
  const errorDatos = clientes.error || productos.error;
  const n = lista.datos.length;

  return (
    <section className="section-view">
      <Encabezado
        icono="receipt"
        kicker="VENTAS Y DOCUMENTOS"
        titulo={esCliente ? 'Mis facturas' : 'Facturación'}
        descripcion={esCliente
          ? 'Consulta las facturas emitidas a tu nombre con sus productos y totales.'
          : 'Registra facturas con sus productos y revisa automáticamente impuestos y totales.'}
        metrica={contar(n, 'factura', 'facturas')}
      />
      {errorDatos && <div className="alert error" role="alert"><Icon name="alerta" size={18} />{errorDatos}</div>}

      {!esCliente && (
        <div className="invoice-tools">
          <NuevaFactura
            key={version}
            clientes={cuentasCliente}
            productos={productos.datos}
            alCrear={() => {
              setVersion((v) => v + 1);
              avisar('Factura registrada correctamente');
              lista.recargar();
            }}
          />
        </div>
      )}

      <div className="invoice-list-heading">
        <div><span className="panel-kicker">ACTIVIDAD RECIENTE</span><h2>Facturas registradas</h2></div>
        <span className="count-pill">{contar(n, 'documento', 'documentos')}</span>
      </div>
      {n === 0 ? (
        <section className="surface invoice-empty">
          <Estado
            lista={lista}
            vacio={esCliente ? 'Aún no tienes facturas' : 'Aún no hay facturas'}
            detalle={esCliente
              ? 'Cuando se emita una factura a tu nombre, aparecerá aquí.'
              : 'Registra una factura con al menos un producto.'}
          />
        </section>
      ) : (
        <div className="invoice-grid">
          {lista.datos.map((f) => (
            <article className="surface invoice-card" key={f.codigo}>
              <div className="invoice-card-head">
                <span className="invoice-symbol"><Icon name="receipt" size={18} /></span>
                <div className="invoice-title">
                  <strong>{f.codigo}</strong>
                  <span><Icon name="calendar" size={13} /> {f.fecha.slice(0, 10)}</span>
                </div>
                {esAdmin && (
                  <button className="icon-button delete-action invoice-delete" title="Eliminar factura"
                    aria-label={`Eliminar factura ${f.codigo}`} onClick={() => setEliminando(f)}>
                    <Icon name="trash" size={16} />
                  </button>
                )}
              </div>
              <div className="invoice-client"><span>CLIENTE</span><strong>{nombreCliente(f.cod_cliente)}</strong></div>
              <div className="invoice-items">
                {f.detalles_facturas.length ? f.detalles_facturas.map((d) => (
                  <div className="invoice-line" key={d.codigo}>
                    <span>{nombreProducto(d.cod_producto)} <small>× {d.cantidad}</small></span>
                    <strong>{dinero(d.subtotal)}</strong>
                  </div>
                )) : <span className="no-items">Sin productos todavía</span>}
              </div>
              <div className="invoice-breakdown">
                <div><span>Subtotal</span><strong>{dinero(f.total)}</strong></div>
                <div><span>Descuento aplicado</span><strong>-{dinero(f.descuento)}</strong></div>
                <div><span>IVA (15 %)</span><strong>{dinero(f.iva)}</strong></div>
              </div>
              <div className="invoice-total"><span>Total a pagar</span><strong>{dinero(f.total_a_pagar)}</strong></div>
              <button className="button button-secondary invoice-open" onClick={() => setAbierta(f.codigo)}>
                <Icon name="eye" size={16} />Ver detalle
              </button>
            </article>
          ))}
        </div>
      )}

      {factura && (
        <Modal titulo={`Factura ${factura.codigo}`} kicker="DETALLE DE LA FACTURA" ancho alCerrar={() => setAbierta(null)}>
          <DetalleFactura
            factura={factura}
            clientes={cuentasCliente}
            productos={productos.datos}
            nombreCliente={nombreCliente(factura.cod_cliente)}
            esAdmin={esAdmin}
            soloLectura={esCliente}
            alCambiar={lista.recargar}
          />
        </Modal>
      )}
      {eliminando && (
        <Confirmar
          titulo="Eliminar factura"
          texto={`Se eliminará la factura ${eliminando.codigo}. Esta acción no se puede deshacer.`}
          alConfirmar={eliminar}
          alCerrar={() => setEliminando(null)}
        />
      )}
    </section>
  );
}
