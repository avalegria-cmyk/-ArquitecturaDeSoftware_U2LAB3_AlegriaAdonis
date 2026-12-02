import { dinero } from '../api.js';

// Resumen de valores. En la factura nueva es una vista previa: el servidor los vuelve a calcular
export default function Totales({ total, descuento, iva, total_a_pagar: pagar, estimado }) {
  return (
    <dl className="invoice-preview">
      <div><dt>{estimado ? 'Subtotal estimado' : 'Subtotal'}</dt><dd>{dinero(total)}</dd></div>
      <div><dt>Descuento aplicado</dt><dd>-{dinero(descuento)}</dd></div>
      <div><dt>IVA (15 %)</dt><dd>{dinero(iva)}</dd></div>
      <div className="invoice-preview-total"><dt>{estimado ? 'Total estimado' : 'Total a pagar'}</dt><dd>{dinero(pagar)}</dd></div>
    </dl>
  );
}
