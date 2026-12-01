import { BadRequestException } from '@nestjs/common';
import type { DetalleFactura } from '../models/detalle-factura.model.js';

export const IVA = 0.15;

// toFixed corrige los decimales de JavaScript (255.5 * 0.15 da 38.3249999... y no 38.325)
export const redondear = (valor: number) => Math.round(Number((valor * 100).toFixed(4))) / 100;

// total = suma de subtotales; el IVA se aplica después del descuento
export const calcularTotales = (detalles: readonly DetalleFactura[], descuento: number) => {
    const total = redondear(detalles.reduce((suma, d) => suma + d.subtotal, 0));
    if (descuento > total) {
        throw new BadRequestException('El descuento no puede superar el total de la factura');
    }
    const iva = redondear((total - descuento) * IVA);
    return { total, descuento, iva, total_a_pagar: redondear(total - descuento + iva) };
};
