import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../prisma/db.js';
import type { DetalleFactura } from '../models/detalle-factura.model.js';
import { ProductoClienteService } from '../service/producto-cliente.js';
import { ClienteService } from '../service/cliente-service.js';
import { calcularTotales, redondear } from './calculos.js';
import type { ActualizarDetalleDto, ActualizarFacturaDto, CrearDetalleDto, CrearFacturaDto } from './dto/factura.dto.js';

// auth es el encabezado Authorization: se reenvía a Cliente y Producto
@Injectable()
export class FacturaService {
    constructor(
        private readonly productoCliente: ProductoClienteService,
        private readonly clienteService: ClienteService,
    ) {}

    async crear(data: CrearFacturaDto, auth: string) {
        const existente = await db.orm.facturas.where({ codigo: data.codigo }).first();
        if (existente) {
            throw new ConflictException('Código ya existente');
        }
        await this.clienteService.consultar(data.cod_cliente, auth);

        const detalles: DetalleFactura[] = [];
        for (const detalle of data.detalles_facturas) {
            detalles.push(await this.armarDetalle(detalles.length + 1, detalle, auth));
        }

        return db.orm.facturas.create({
            codigo: data.codigo,
            fecha: new Date(data.fecha),
            cod_cliente: data.cod_cliente,
            detalles_facturas: detalles,
            ...calcularTotales(detalles, data.descuento ?? 0),
        });
    }

    async listar() {
        return db.orm.facturas.all();
    }

    async consultar(codigo: string) {
        const factura = await db.orm.facturas.where({ codigo }).first();
        if (!factura) {
            throw new NotFoundException('Factura no encontrada');
        }
        return factura;
    }

    async actualizar(codigo: string, data: ActualizarFacturaDto, auth: string) {
        if (Object.values(data).every((valor) => valor === undefined)) {
            throw new BadRequestException('Debes enviar al menos un campo para actualizar');
        }
        const factura = await this.consultar(codigo);
        if (data.cod_cliente !== undefined) {
            await this.clienteService.consultar(data.cod_cliente, auth);
        }
        return db.orm.facturas.where({ id: factura.id }).update({
            fecha: data.fecha ? new Date(data.fecha) : factura.fecha,
            cod_cliente: data.cod_cliente ?? factura.cod_cliente,
            ...calcularTotales(factura.detalles_facturas, data.descuento ?? factura.descuento),
        });
    }

    async eliminar(codigo: string) {
        const factura = await this.consultar(codigo);
        await db.orm.facturas.where({ id: factura.id }).delete();
        return { mensaje: 'Factura eliminada correctamente' };
    }

    // ---------- Detalles de la factura ----------
    async listarDetalles(codigo: string) {
        return (await this.consultar(codigo)).detalles_facturas;
    }

    async agregarDetalle(codigo: string, data: CrearDetalleDto, auth: string) {
        const factura = await this.consultar(codigo);
        const siguiente = Math.max(0, ...factura.detalles_facturas.map((d) => d.codigo)) + 1;
        const nuevo = await this.armarDetalle(siguiente, data, auth);
        return this.guardarDetalles(factura, [...factura.detalles_facturas, nuevo]);
    }

    async actualizarDetalle(codigo: string, detalleId: number, data: ActualizarDetalleDto, auth: string) {
        if (data.cod_producto === undefined && data.cantidad === undefined) {
            throw new BadRequestException('Debes enviar al menos un campo para actualizar');
        }
        const factura = await this.consultar(codigo);
        const detalle = factura.detalles_facturas.find((d) => d.codigo === detalleId);
        if (!detalle) {
            throw new NotFoundException('Detalle no encontrado');
        }
        const actualizado = await this.armarDetalle(detalleId, {
            cod_producto: data.cod_producto ?? detalle.cod_producto,
            cantidad: data.cantidad ?? detalle.cantidad,
        }, auth);
        return this.guardarDetalles(
            factura,
            factura.detalles_facturas.map((d) => (d.codigo === detalleId ? actualizado : d)),
        );
    }

    async eliminarDetalle(codigo: string, detalleId: number) {
        const factura = await this.consultar(codigo);
        const detalles = factura.detalles_facturas.filter((d) => d.codigo !== detalleId);
        if (detalles.length === factura.detalles_facturas.length) {
            throw new NotFoundException('Detalle no encontrado');
        }
        return this.guardarDetalles(factura, detalles);
    }

    // El precio siempre sale del servicio Producto, nunca de la solicitud
    private async armarDetalle(codigo: number, data: CrearDetalleDto, auth: string): Promise<DetalleFactura> {
        const producto = await this.productoCliente.consultar(data.cod_producto, auth);
        return {
            codigo,
            cod_producto: data.cod_producto,
            cantidad: data.cantidad,
            precio: producto.precio,
            subtotal: redondear(data.cantidad * producto.precio),
        };
    }

    // Cada cambio en los detalles vuelve a calcular los totales
    private guardarDetalles(factura: { id: any; descuento: number }, detalles: DetalleFactura[]) {
        return db.orm.facturas.where({ id: factura.id }).update({
            detalles_facturas: detalles,
            ...calcularTotales(detalles, factura.descuento),
        });
    }
}
