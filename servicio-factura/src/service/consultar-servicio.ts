import { ConflictException, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';

const logger = new Logger('ConsultarServicio');

type Opciones = { method?: 'GET' | 'POST'; body?: unknown };

// Llama a otro microservicio reenviando el token del usuario (máximo 5 segundos)
export async function consultarServicio<T>(url: string, nombre: string, auth: string, opciones: Opciones = {}): Promise<T> {
    let respuesta: Response;
    try {
        respuesta = await fetch(url, {
            method: opciones.method ?? 'GET',
            headers: {
                Authorization: auth,
                ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
            },
            body: opciones.body ? JSON.stringify(opciones.body) : undefined,
            signal: AbortSignal.timeout(5000),
        });
    } catch (error) {
        logger.error(`No se pudo consultar ${nombre}: ${String(error)}`);
        throw new ServiceUnavailableException(`Servicio de ${nombre}s no disponible`);
    }

    if (respuesta.status === 404) {
        throw new NotFoundException(`${nombre === 'cliente' ? 'Cliente' : 'Producto'} no encontrado`);
    }
    // 409: el otro servicio explica qué pasó (por ejemplo, que no alcanza el stock)
    if (respuesta.status === 409) {
        const datos = await respuesta.json().catch(() => null);
        throw new ConflictException(typeof datos?.detail === 'string' ? datos.detail : 'No se pudo completar la operación');
    }
    if (!respuesta.ok) {
        logger.error(`El servicio de ${nombre}s respondió ${respuesta.status}`);
        throw new ServiceUnavailableException(`Servicio de ${nombre}s no disponible`);
    }
    return (await respuesta.json()) as T;
}
