import { useState } from 'react';
import { api, dinero } from '../api.js';
import Confirmar from '../components/Confirmar.jsx';
import Estado from '../components/Estado.jsx';
import Modal from '../components/Modal.jsx';
import useLista from '../components/useLista.js';
import DetalleFactura from './DetalleFactura.jsx';
import NuevaFactura from './NuevaFactura.jsx';

export default function Facturas({ esAdmin, avisar }) {
  const lista = useLista('/facturas');
  const clientes = useLista('/clientes');
  const productos = useLista('/productos');
  const [creando, setCreando] = useState(false);
  const [abierta, setAbierta] = useState(null);
  const [eliminando, setEliminando] = useState(null);

  const nombreCliente = (codigo) => {
    const cliente = clientes.datos.find((c) => c.codigo === codigo);
    return cliente ? `${cliente.nombre} ${cliente.apellido}` : `Cliente ${codigo}`;
  };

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

  return (
    <section>
      <div className="titulo">
        <h1>Facturas</h1>
        <button onClick={() => setCreando(true)}>Nueva factura</button>
      </div>

      {errorDatos && <p className="error-general" role="alert">{errorDatos}</p>}
      <Estado lista={lista} vacio="Todavía no hay facturas registradas." />
      {lista.datos.length > 0 && (
        <div className="tabla">
          <table>
            <thead>
              <tr>
                <th>Código</th><th>Fecha</th><th>Cliente</th>
                <th className="numero">Total a pagar</th>
                <th><span className="oculto">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {lista.datos.map((f) => (
                <tr key={f.codigo}>
                  <td>{f.codigo}</td>
                  <td>{f.fecha.slice(0, 10)}</td>
                  <td>{nombreCliente(f.cod_cliente)}</td>
                  <td className="numero">{dinero(f.total_a_pagar)}</td>
                  <td className="opciones">
                    <button className="enlace" onClick={() => setAbierta(f.codigo)}>Ver detalle</button>
                    {esAdmin && <button className="enlace rojo" onClick={() => setEliminando(f)}>Eliminar</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creando && (
        <Modal titulo="Nueva factura" ancho alCerrar={() => setCreando(false)}>
          <NuevaFactura
            clientes={clientes.datos}
            productos={productos.datos}
            alCerrar={() => setCreando(false)}
            alCrear={() => {
              setCreando(false);
              avisar('Factura registrada correctamente');
              lista.recargar();
            }}
          />
        </Modal>
      )}
      {factura && (
        <Modal titulo={`Factura ${factura.codigo}`} ancho alCerrar={() => setAbierta(null)}>
          <DetalleFactura
            factura={factura}
            clientes={clientes.datos}
            productos={productos.datos}
            nombreCliente={nombreCliente(factura.cod_cliente)}
            esAdmin={esAdmin}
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
