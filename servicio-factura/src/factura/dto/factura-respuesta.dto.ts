import { ApiProperty } from '@nestjs/swagger';

// Estas clases solo describen las respuestas en Swagger: el servicio devuelve
// directamente lo que guarda MongoDB, con esta misma forma

export class DetalleRespuesta {
    @ApiProperty({ example: 1, description: 'Número de la línea dentro de la factura' })
    codigo: number;

    @ApiProperty({ example: 1 })
    cod_producto: number;

    @ApiProperty({ example: 2 })
    cantidad: number;

    @ApiProperty({ example: 12.5, description: 'Precio que tenía el producto en el servicio Producto' })
    precio: number;

    @ApiProperty({ example: 25 })
    subtotal: number;
}

export class FacturaRespuesta {
    @ApiProperty({ example: '6750f3c1e4b0a1b2c3d4e5f6', description: 'Identificador de MongoDB' })
    id: string;

    @ApiProperty({ example: 'F001' })
    codigo: string;

    @ApiProperty({ example: '2026-12-01T00:00:00.000Z' })
    fecha: string;

    @ApiProperty({ example: 1 })
    cod_cliente: number;

    @ApiProperty({ example: 25, description: 'Suma de los subtotales' })
    total: number;

    @ApiProperty({ example: 0 })
    descuento: number;

    @ApiProperty({ example: 3.75, description: 'IVA del 15 % sobre el total menos el descuento' })
    iva: number;

    @ApiProperty({ example: 28.75 })
    total_a_pagar: number;

    @ApiProperty({ type: [DetalleRespuesta] })
    detalles_facturas: DetalleRespuesta[];
}

export class MensajeRespuesta {
    @ApiProperty({ example: 'Factura eliminada correctamente' })
    mensaje: string;
}

// Forma de los errores de NestJS
export class ErrorRespuesta {
    @ApiProperty({ example: 404 })
    statusCode: number;

    @ApiProperty({
        oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
        example: 'Factura no encontrada',
        description: 'Mensaje del error; en los errores de validación llega una lista',
    })
    message: string | string[];

    @ApiProperty({ example: 'Not Found' })
    error: string;
}
