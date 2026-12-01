import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Producto } from '../models/producto.model.js';
import { consultarServicio } from './consultar-servicio.js';

@Injectable()
export class ProductoClienteService {
    constructor(private readonly config: ConfigService) {}

    consultar(codigo: number, auth: string) {
        const url = this.config.getOrThrow<string>('PRODUCTO_SERVICE_URL');
        return consultarServicio<Producto>(`${url}/${codigo}`, 'producto', auth);
    }
}
