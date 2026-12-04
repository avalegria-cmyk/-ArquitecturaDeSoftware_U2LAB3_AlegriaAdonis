import { Body, Controller, Delete, Get, Headers, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { type Cuenta, CuentaActual, Roles } from '../auth/roles.decorator.js';
import { ActualizarDetalleDto, ActualizarFacturaDto, CompraDto, CrearDetalleDto, CrearFacturaDto } from './dto/factura.dto.js';
import { FacturaService } from './factura.service.js';

@ApiBearerAuth()
@Controller('facturas')
@Roles('ADMINISTRADOR', 'USUARIO')
export class FacturaController {
    constructor(private readonly facturaService: FacturaService) {}

    // El CLIENTE también consulta, pero el servicio solo le devuelve sus facturas
    @Get()
    @Roles('ADMINISTRADOR', 'USUARIO', 'CLIENTE')
    listar(@CuentaActual() cuenta: Cuenta) {
        return this.facturaService.listar(cuenta);
    }

    @Get(':codigo')
    @Roles('ADMINISTRADOR', 'USUARIO', 'CLIENTE')
    consultar(@Param('codigo') codigo: string, @CuentaActual() cuenta: Cuenta) {
        return this.facturaService.consultar(codigo, cuenta);
    }

    @Post()
    crear(@Body() data: CrearFacturaDto, @Headers('authorization') auth: string) {
        return this.facturaService.crear(data, auth);
    }

    // Compra desde el carrito de la tienda: solo una cuenta CLIENTE y siempre a su propio nombre
    @Post('compras')
    @Roles('CLIENTE')
    comprar(@Body() data: CompraDto, @CuentaActual() cuenta: Cuenta, @Headers('authorization') auth: string) {
        return this.facturaService.comprar(data, cuenta, auth);
    }

    @Patch(':codigo')
    @Roles('ADMINISTRADOR')
    actualizar(@Param('codigo') codigo: string, @Body() data: ActualizarFacturaDto, @Headers('authorization') auth: string) {
        return this.facturaService.actualizar(codigo, data, auth);
    }

    @Delete(':codigo')
    @Roles('ADMINISTRADOR')
    eliminar(@Param('codigo') codigo: string) {
        return this.facturaService.eliminar(codigo);
    }

    // Detalles de la factura
    @Get(':codigo/detalle')
    @Roles('ADMINISTRADOR', 'USUARIO', 'CLIENTE')
    listarDetalles(@Param('codigo') codigo: string, @CuentaActual() cuenta: Cuenta) {
        return this.facturaService.listarDetalles(codigo, cuenta);
    }

    @Post(':codigo/detalle')
    agregarDetalle(@Param('codigo') codigo: string, @Body() data: CrearDetalleDto, @Headers('authorization') auth: string) {
        return this.facturaService.agregarDetalle(codigo, data, auth);
    }

    @Patch(':codigo/detalle/:detalleId')
    actualizarDetalle(
        @Param('codigo') codigo: string,
        @Param('detalleId', ParseIntPipe) detalleId: number,
        @Body() data: ActualizarDetalleDto,
        @Headers('authorization') auth: string,
    ) {
        return this.facturaService.actualizarDetalle(codigo, detalleId, data, auth);
    }

    @Delete(':codigo/detalle/:detalleId')
    @Roles('ADMINISTRADOR')
    eliminarDetalle(@Param('codigo') codigo: string, @Param('detalleId', ParseIntPipe) detalleId: number) {
        return this.facturaService.eliminarDetalle(codigo, detalleId);
    }
}
