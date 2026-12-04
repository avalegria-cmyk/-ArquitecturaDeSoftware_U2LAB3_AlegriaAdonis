import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Producto } from '../models/producto.model.js';
import { consultarServicio } from './consultar-servicio.js';

export type Movimiento = { codigo: number; cantidad: number };
export type ProductoVendido = Pick<Producto, 'codigo' | 'nombre' | 'precio' | 'stock'>;

@Injectable()
export class ProductoClienteService {
    constructor(private readonly config: ConfigService) {}

    private get url() {
        return this.config.getOrThrow<string>('PRODUCTO_SERVICE_URL');
    }

    consultar(codigo: number, auth: string) {
        return consultarServicio<Producto>(`${this.url}/${codigo}`, 'producto', auth);
    }

    // Rutas internas del servicio Producto (/interno/stock/...): el gateway no las publica
    descontar(productos: Movimiento[], auth: string) {
        return consultarServicio<ProductoVendido[]>(new URL('/interno/stock/descontar', this.url).href, 'producto', auth, {
            method: 'POST',
            body: { productos },
        });
    }

    reponer(productos: Movimiento[], auth: string) {
        return consultarServicio<unknown>(new URL('/interno/stock/reponer', this.url).href, 'producto', auth, {
            method: 'POST',
            body: { productos },
        });
    }
}
