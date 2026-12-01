import { dinero } from '../api.js';

export default function Totales({ total, descuento, iva, total_a_pagar: pagar }) {
  return (
    <dl className="totales">
      <div><dt>Total de productos</dt><dd>{dinero(total)}</dd></div>
      <div><dt>Descuento</dt><dd>{dinero(descuento)}</dd></div>
      <div><dt>IVA 15 %</dt><dd>{dinero(iva)}</dd></div>
      <div className="pagar"><dt>Total a pagar</dt><dd>{dinero(pagar)}</dd></div>
    </dl>
  );
}
