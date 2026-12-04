import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsISO8601, IsNumber, IsOptional, IsString, Matches, Max, Min, ValidateIf, ValidateNested } from 'class-validator';

const ENTERO_MAXIMO = 2147483647;

export class CrearDetalleDto {
    @ApiProperty({ example: 1 })
    @IsInt() @Min(1) @Max(ENTERO_MAXIMO)
    cod_producto: number;

    @ApiProperty({ example: 2 })
    @IsInt() @Min(1) @Max(10000)
    cantidad: number;
}

export class ActualizarDetalleDto {
    @ApiPropertyOptional({ example: 1 })
    @ValidateIf((_, valor) => valor !== undefined)
    @IsInt() @Min(1) @Max(ENTERO_MAXIMO)
    cod_producto?: number;

    @ApiPropertyOptional({ example: 3 })
    @ValidateIf((_, valor) => valor !== undefined)
    @IsInt() @Min(1) @Max(10000)
    cantidad?: number;
}

// El cliente no envía precios ni totales: los calcula el servidor
export class CrearFacturaDto {
    @ApiProperty({ example: 'F001' })
    @IsString() @Matches(/^[A-Za-z0-9-]{1,20}$/, { message: 'codigo solo admite letras, números y guiones (máximo 20)' })
    codigo: string;

    @ApiProperty({ example: '2026-12-01' })
    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'fecha debe tener el formato AAAA-MM-DD' })
    @IsISO8601({ strict: true })
    fecha: string;

    @ApiProperty({ example: 1 })
    @IsInt() @Min(1) @Max(ENTERO_MAXIMO)
    cod_cliente: number;

    @ApiPropertyOptional({ example: 0 })
    @IsOptional()
    @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(1000000)
    descuento?: number;

    @ApiProperty({ type: [CrearDetalleDto] })
    @IsArray() @ArrayMaxSize(100)
    @ValidateNested({ each: true })
    @Type(() => CrearDetalleDto)
    detalles_facturas: CrearDetalleDto[];
}

export class ActualizarFacturaDto {
    @ApiPropertyOptional({ example: '2026-12-01' })
    @ValidateIf((_, valor) => valor !== undefined)
    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'fecha debe tener el formato AAAA-MM-DD' })
    @IsISO8601({ strict: true })
    fecha?: string;

    @ApiPropertyOptional({ example: 1 })
    @ValidateIf((_, valor) => valor !== undefined)
    @IsInt() @Min(1) @Max(ENTERO_MAXIMO)
    cod_cliente?: number;

    @ApiPropertyOptional({ example: 5 })
    @ValidateIf((_, valor) => valor !== undefined)
    @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(1000000)
    descuento?: number;
}

// Compra desde el carrito de la tienda: solo productos y cantidades.
// El cliente, la fecha, el código y los precios los pone el servidor
export class CompraDto {
    @ApiProperty({ type: [CrearDetalleDto], example: [{ cod_producto: 1, cantidad: 2 }] })
    @IsArray() @ArrayMinSize(1, { message: 'El carrito está vacío' }) @ArrayMaxSize(50)
    @ValidateNested({ each: true })
    @Type(() => CrearDetalleDto)
    productos: CrearDetalleDto[];
}
