import { ConflictException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FacturaService } from './factura.service.js';
import { calcularTotales } from './calculos.js';
import { consultarServicio } from '../service/consultar-servicio.js';

const { orm } = vi.hoisted(() => ({
    orm: { first: vi.fn(), create: vi.fn(), update: vi.fn(), where: vi.fn(), all: vi.fn() },
}));
vi.mock('../prisma/db.js', () => ({
    db: {
        orm: {
            facturas: {
                // orm.where guarda el filtro para revisar qué se consultó
                where: (filtro: unknown) => {
                    orm.where(filtro);
                    return { first: orm.first, update: orm.update, all: orm.all };
                },
                all: orm.all,
                create: orm.create,
            },
        },
    },
}));

const linea = (codigo: number, subtotal: number) => ({ codigo, cod_producto: 1, cantidad: 1, precio: subtotal, subtotal });

describe('FacturaService', () => {
    const producto = { consultar: vi.fn(), descontar: vi.fn(), reponer: vi.fn() };
    const cliente = { consultar: vi.fn() };
    const service = new FacturaService(producto as any, cliente as any);
    const ana = { rol: 'CLIENTE' as const, codigo: 4 };
    const nueva = { codigo: 'F1', fecha: '2026-12-01', cod_cliente: 1, descuento: 5, detalles_facturas: [{ cod_producto: 7, cantidad: 3 }] };

    beforeEach(() => {
        vi.resetAllMocks();
        orm.create.mockImplementation((data) => Promise.resolve(data));
        orm.update.mockImplementation((data) => Promise.resolve(data));
        producto.consultar.mockResolvedValue({ precio: 10 });
    });
    afterEach(() => vi.unstubAllGlobals());

    it('calcula los totales y reenvía el token', async () => {
        orm.first.mockResolvedValue(null);
        const factura = await service.crear(nueva, 'Bearer abc');
        expect(factura).toMatchObject({ total: 30, descuento: 5, iva: 3.75, total_a_pagar: 28.75 });
        expect(factura.detalles_facturas).toEqual([{ codigo: 1, cod_producto: 7, cantidad: 3, precio: 10, subtotal: 30 }]);
        expect(cliente.consultar).toHaveBeenCalledWith(1, 'Bearer abc');
        expect(producto.consultar).toHaveBeenCalledWith(7, 'Bearer abc');
    });

    it('muestra al CLIENTE solo sus facturas', async () => {
        orm.all.mockReturnValue([]);
        await service.listar({ rol: 'CLIENTE', codigo: 7 });
        expect(orm.where).toHaveBeenCalledWith({ cod_cliente: 7 });

        orm.first.mockResolvedValue({ codigo: 'F2', cod_cliente: 8, detalles_facturas: [] });
        await expect(service.consultar('F2', { rol: 'CLIENTE', codigo: 7 })).rejects.toMatchObject({ status: 404 });
        await expect(service.listarDetalles('F2', { rol: 'CLIENTE', codigo: 7 })).rejects.toMatchObject({ status: 404 });
        await expect(service.consultar('F2', { rol: 'CLIENTE', codigo: 8 })).resolves.toMatchObject({ codigo: 'F2' });
        await expect(service.consultar('F2', { rol: 'USUARIO' })).resolves.toMatchObject({ codigo: 'F2' });
    });

    it('no crea la factura si el código se repite o el producto no existe', async () => {
        orm.first.mockResolvedValueOnce({ codigo: 'F1' });
        await expect(service.crear(nueva, '')).rejects.toMatchObject({ status: 409 });
        orm.first.mockResolvedValueOnce(null);
        producto.consultar.mockRejectedValueOnce(new Error('Producto no encontrado'));
        await expect(service.crear(nueva, '')).rejects.toThrow('Producto no encontrado');
        expect(orm.create).not.toHaveBeenCalled();
    });

    it('recalcula los totales al agregar y eliminar detalles', async () => {
        orm.first.mockResolvedValue({ id: 'x', descuento: 0, detalles_facturas: [linea(1, 20), linea(4, 5)] });
        const agregada = await service.agregarDetalle('F1', { cod_producto: 7, cantidad: 1 }, '');
        expect(agregada).toMatchObject({ total: 35, iva: 5.25, total_a_pagar: 40.25 });
        expect(orm.update.mock.calls[0]![0].detalles_facturas[2].codigo).toBe(5);
        expect(await service.eliminarDetalle('F1', 4)).toMatchObject({ total: 20, total_a_pagar: 23 });
        await expect(service.eliminarDetalle('F1', 99)).rejects.toMatchObject({ status: 404 });
    });

    it('el CLIENTE compra a su nombre con los precios de Producto', async () => {
        orm.first.mockResolvedValue(null);
        producto.descontar.mockResolvedValue([
            { codigo: 7, nombre: 'Mouse', precio: 10, stock: 1 },
            { codigo: 9, nombre: 'Teclado', precio: 2.5, stock: 0 },
        ]);
        const compra = { productos: [{ cod_producto: 7, cantidad: 3 }, { cod_producto: 9, cantidad: 2 }] };
        const factura = await service.comprar(compra, ana, 'Bearer abc');
        expect(producto.descontar).toHaveBeenCalledWith([{ codigo: 7, cantidad: 3 }, { codigo: 9, cantidad: 2 }], 'Bearer abc');
        expect(factura).toMatchObject({ cod_cliente: 4, total: 35, descuento: 0, iva: 5.25, total_a_pagar: 40.25 });
        expect(factura.codigo).toMatch(/^WEB-\d{8}-[0-9A-F]{6}$/);
        expect(factura.detalles_facturas[1]).toEqual({ codigo: 2, cod_producto: 9, cantidad: 2, precio: 2.5, subtotal: 5 });
        expect(producto.reponer).not.toHaveBeenCalled();
    });

    it('devuelve el stock si la factura no se pudo guardar', async () => {
        orm.first.mockResolvedValue(null);
        producto.descontar.mockResolvedValue([{ codigo: 7, precio: 10 }]);
        producto.reponer.mockResolvedValue({});
        orm.create.mockRejectedValueOnce(new Error('Mongo no responde'));
        await expect(service.comprar({ productos: [{ cod_producto: 7, cantidad: 1 }] }, ana, 'Bearer abc'))
            .rejects.toThrow('Mongo no responde');
        expect(producto.reponer).toHaveBeenCalledWith([{ codigo: 7, cantidad: 1 }], 'Bearer abc');
    });

    it('no crea la factura si falta stock o el carrito repite un producto', async () => {
        producto.descontar.mockRejectedValueOnce(new ConflictException('No hay stock suficiente de Mouse: quedan 1'));
        await expect(service.comprar({ productos: [{ cod_producto: 7, cantidad: 5 }] }, ana, ''))
            .rejects.toMatchObject({ status: 409 });
        const repetido = { productos: [{ cod_producto: 7, cantidad: 1 }, { cod_producto: 7, cantidad: 2 }] };
        await expect(service.comprar(repetido, ana, '')).rejects.toMatchObject({ status: 400 });
        expect(producto.descontar).toHaveBeenCalledTimes(1);
        expect(orm.create).not.toHaveBeenCalled();
        expect(producto.reponer).not.toHaveBeenCalled();
    });

    it('redondea bien los centavos', () => {
        expect(calcularTotales([linea(1, 261)], 5.5)).toMatchObject({ iva: 38.33, total_a_pagar: 293.83 });
    });

    it('rechaza un descuento mayor al total', () => {
        expect(() => calcularTotales([linea(1, 10)], 11)).toThrow('descuento');
    });

    it('traduce los errores de los otros servicios', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
        await expect(consultarServicio('http://x', 'cliente', '')).rejects.toMatchObject({ status: 404 });
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 409, json: async () => ({ detail: 'No hay stock suficiente' }) }));
        await expect(consultarServicio('http://x', 'producto', '', { method: 'POST', body: {} })).rejects.toThrow('No hay stock suficiente');
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('sin red')));
        await expect(consultarServicio('http://x', 'cliente', '')).rejects.toMatchObject({ status: 503 });
    });
});
