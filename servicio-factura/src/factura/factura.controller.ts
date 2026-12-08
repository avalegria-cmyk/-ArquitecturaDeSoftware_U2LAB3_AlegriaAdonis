import { Body, Controller, Delete, Get, Headers, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import {
    ApiBadRequestResponse,
    ApiBearerAuth,
    ApiConflictResponse,
    ApiCreatedResponse,
    ApiForbiddenResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiOperation,
    ApiParam,
    ApiServiceUnavailableResponse,
    ApiTags,
    ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { type Cuenta, CuentaActual, Roles } from '../auth/roles.decorator.js';
import { DetalleRespuesta, ErrorRespuesta, FacturaRespuesta, MensajeRespuesta } from './dto/factura-respuesta.dto.js';
import { ActualizarDetalleDto, ActualizarFacturaDto, CompraDto, CrearDetalleDto, CrearFacturaDto } from './dto/factura.dto.js';
import { FacturaService } from './factura.service.js';

// Parámetros y respuestas que se repiten en varias rutas
const CodigoFactura = () => ApiParam({ name: 'codigo', description: 'Código de la factura', example: 'F001' });
const NoExiste = (detalle = 'La factura no existe') =>
    ApiNotFoundResponse({ description: detalle, type: ErrorRespuesta });
const ServicioCaido = () =>
    ApiServiceUnavailableResponse({ description: 'El servicio Cliente o Producto no responde', type: ErrorRespuesta });

// Las respuestas 401 y 403 puestas en la clase se aplican a todas las rutas
@ApiTags('Facturas')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Falta el token o no es válido', type: ErrorRespuesta })
@ApiForbiddenResponse({ description: 'El rol de la cuenta no permite esta operación', type: ErrorRespuesta })
@Controller('facturas')
@Roles('ADMINISTRADOR', 'USUARIO')
export class FacturaController {
    constructor(private readonly facturaService: FacturaService) {}

    // El CLIENTE también consulta, pero el servicio solo le devuelve sus facturas
    @Get()
    @Roles('ADMINISTRADOR', 'USUARIO', 'CLIENTE')
    @ApiOperation({
        summary: 'Listar facturas',
        description: 'ADMINISTRADOR y USUARIO reciben todas las facturas; un CLIENTE recibe solo las suyas.',
    })
    @ApiOkResponse({ description: 'Lista de facturas', type: [FacturaRespuesta] })
    listar(@CuentaActual() cuenta: Cuenta) {
        return this.facturaService.listar(cuenta);
    }

    @Get(':codigo')
    @Roles('ADMINISTRADOR', 'USUARIO', 'CLIENTE')
    @ApiOperation({
        summary: 'Consultar una factura',
        description: 'Devuelve la factura con sus detalles. Si un CLIENTE pide una factura ajena recibe 404, igual que si no existiera.',
    })
    @CodigoFactura()
    @ApiOkResponse({ description: 'Factura encontrada', type: FacturaRespuesta })
    @NoExiste('La factura no existe o pertenece a otro cliente')
    consultar(@Param('codigo') codigo: string, @CuentaActual() cuenta: Cuenta) {
        return this.facturaService.consultar(codigo, cuenta);
    }

    @Post()
    @ApiOperation({
        summary: 'Registrar una factura',
        description:
            'Registra una factura con sus detalles. El cliente se comprueba en el servicio Cliente y los precios ' +
            'se leen del servicio Producto; los totales y el IVA del 15 % los calcula el servidor. Roles: ADMINISTRADOR y USUARIO.',
    })
    @ApiCreatedResponse({ description: 'Factura registrada correctamente', type: FacturaRespuesta })
    @ApiBadRequestResponse({ description: 'Datos con formato incorrecto o descuento mayor al total', type: ErrorRespuesta })
    @NoExiste('El cliente o un producto no existe')
    @ApiConflictResponse({ description: 'Ya existe una factura con ese código', type: ErrorRespuesta })
    @ServicioCaido()
    crear(@Body() data: CrearFacturaDto, @Headers('authorization') auth: string) {
        return this.facturaService.crear(data, auth);
    }

    // Compra desde el carrito de la tienda: solo una cuenta CLIENTE y siempre a su propio nombre
    @Post('compras')
    @Roles('CLIENTE')
    @ApiOperation({
        summary: 'Comprar desde el carrito',
        description:
            'Descuenta el stock en el servicio Producto y luego guarda la factura a nombre del cliente del token. ' +
            'Si la factura no se puede guardar, el stock se devuelve. Rol: CLIENTE.',
    })
    @ApiCreatedResponse({ description: 'Compra registrada; la factura tiene un código WEB-AAAAMMDD-XXXXXX', type: FacturaRespuesta })
    @ApiBadRequestResponse({ description: 'Carrito vacío, con datos inválidos o con un producto repetido', type: ErrorRespuesta })
    @NoExiste('Un producto del carrito no existe')
    @ApiConflictResponse({ description: 'No hay stock suficiente; no se descuenta nada', type: ErrorRespuesta })
    @ServicioCaido()
    comprar(@Body() data: CompraDto, @CuentaActual() cuenta: Cuenta, @Headers('authorization') auth: string) {
        return this.facturaService.comprar(data, cuenta, auth);
    }

    @Patch(':codigo')
    @Roles('ADMINISTRADOR')
    @ApiOperation({
        summary: 'Actualizar una factura',
        description: 'Cambia la fecha, el cliente o el descuento y vuelve a calcular los totales. Rol: ADMINISTRADOR.',
    })
    @CodigoFactura()
    @ApiOkResponse({ description: 'Factura actualizada', type: FacturaRespuesta })
    @ApiBadRequestResponse({ description: 'Cuerpo vacío, datos inválidos o descuento mayor al total', type: ErrorRespuesta })
    @NoExiste('La factura o el cliente no existe')
    @ServicioCaido()
    actualizar(@Param('codigo') codigo: string, @Body() data: ActualizarFacturaDto, @Headers('authorization') auth: string) {
        return this.facturaService.actualizar(codigo, data, auth);
    }

    @Delete(':codigo')
    @Roles('ADMINISTRADOR')
    @ApiOperation({ summary: 'Eliminar una factura', description: 'Borra la factura con todos sus detalles. Rol: ADMINISTRADOR.' })
    @CodigoFactura()
    @ApiOkResponse({ description: 'Factura eliminada', type: MensajeRespuesta })
    @NoExiste()
    eliminar(@Param('codigo') codigo: string) {
        return this.facturaService.eliminar(codigo);
    }

    // Detalles de la factura
    @Get(':codigo/detalle')
    @Roles('ADMINISTRADOR', 'USUARIO', 'CLIENTE')
    @ApiOperation({ summary: 'Listar los detalles de una factura', description: 'Un CLIENTE solo puede ver los detalles de sus facturas.' })
    @CodigoFactura()
    @ApiOkResponse({ description: 'Líneas de la factura', type: [DetalleRespuesta] })
    @NoExiste('La factura no existe o pertenece a otro cliente')
    listarDetalles(@Param('codigo') codigo: string, @CuentaActual() cuenta: Cuenta) {
        return this.facturaService.listarDetalles(codigo, cuenta);
    }

    @Post(':codigo/detalle')
    @ApiOperation({
        summary: 'Agregar un detalle',
        description: 'Agrega un producto a la factura con el precio actual de Producto y recalcula los totales. Roles: ADMINISTRADOR y USUARIO.',
    })
    @CodigoFactura()
    @ApiCreatedResponse({ description: 'Factura con el detalle nuevo', type: FacturaRespuesta })
    @ApiBadRequestResponse({ description: 'Datos inválidos', type: ErrorRespuesta })
    @NoExiste('La factura o el producto no existe')
    @ServicioCaido()
    agregarDetalle(@Param('codigo') codigo: string, @Body() data: CrearDetalleDto, @Headers('authorization') auth: string) {
        return this.facturaService.agregarDetalle(codigo, data, auth);
    }

    @Patch(':codigo/detalle/:detalleId')
    @ApiOperation({
        summary: 'Actualizar un detalle',
        description: 'Cambia el producto o la cantidad de una línea y recalcula los totales. Roles: ADMINISTRADOR y USUARIO.',
    })
    @CodigoFactura()
    @ApiParam({ name: 'detalleId', description: 'Número de la línea dentro de la factura', example: 1 })
    @ApiOkResponse({ description: 'Factura con el detalle actualizado', type: FacturaRespuesta })
    @ApiBadRequestResponse({ description: 'Cuerpo vacío o datos inválidos', type: ErrorRespuesta })
    @NoExiste('La factura, el detalle o el producto no existe')
    @ServicioCaido()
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
    @ApiOperation({ summary: 'Eliminar un detalle', description: 'Quita una línea y recalcula los totales. Rol: ADMINISTRADOR.' })
    @CodigoFactura()
    @ApiParam({ name: 'detalleId', description: 'Número de la línea dentro de la factura', example: 1 })
    @ApiOkResponse({ description: 'Factura sin el detalle', type: FacturaRespuesta })
    @NoExiste('La factura o el detalle no existe')
    eliminarDetalle(@Param('codigo') codigo: string, @Param('detalleId', ParseIntPipe) detalleId: number) {
        return this.facturaService.eliminarDetalle(codigo, detalleId);
    }
}
