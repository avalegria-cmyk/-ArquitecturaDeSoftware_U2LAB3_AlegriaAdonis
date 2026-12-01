import { Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';

const logger = new Logger('ConsultarServicio');

// Consulta otro microservicio reenviando el token del usuario (máximo 5 segundos)
export async function consultarServicio<T>(url: string, nombre: string, auth: string): Promise<T> {
    let respuesta: Response;
    try {
        respuesta = await fetch(url, {
            headers: { Authorization: auth },
            signal: AbortSignal.timeout(5000),
        });
    } catch (error) {
        logger.error(`No se pudo consultar ${nombre}: ${error}`);
        throw new ServiceUnavailableException(`Servicio de ${nombre}s no disponible`);
    }

    if (respuesta.status === 404) {
        throw new NotFoundException(`${nombre === 'cliente' ? 'Cliente' : 'Producto'} no encontrado`);
    }
    if (!respuesta.ok) {
        logger.error(`El servicio de ${nombre}s respondió ${respuesta.status}`);
        throw new ServiceUnavailableException(`Servicio de ${nombre}s no disponible`);
    }
    return (await respuesta.json()) as T;
}
