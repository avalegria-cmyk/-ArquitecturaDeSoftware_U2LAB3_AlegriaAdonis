import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Cliente } from '../models/cliente.model.js';
import { consultarServicio } from './consultar-servicio.js';

@Injectable()
export class ClienteService {
    constructor(private readonly config: ConfigService) {}

    consultar(codigo: number, auth: string) {
        const url = this.config.getOrThrow<string>('CLIENTE_SERVICE_URL');
        return consultarServicio<Cliente>(`${url}/${codigo}`, 'cliente', auth);
    }
}
