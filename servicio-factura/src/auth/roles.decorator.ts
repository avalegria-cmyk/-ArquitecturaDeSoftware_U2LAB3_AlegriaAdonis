import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';

export type Rol = 'ADMINISTRADOR' | 'CLIENTE' | 'USUARIO';

export const ROLES_KEY = 'roles';
// Indica qué roles pueden usar una ruta
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_KEY, roles);

// Datos de quien hizo la solicitud, tomados del token
export type Cuenta = { rol: Rol; codigo?: number };

// Entrega la cuenta guardada por AuthGuard: @CuentaActual() cuenta: Cuenta
export const CuentaActual = createParamDecorator(
    (_dato: unknown, context: ExecutionContext): Cuenta => context.switchToHttp().getRequest().cuenta,
);

// Entrega el encabezado Authorization para reenviarlo a Cliente y Producto. Se usa en lugar de
// @Headers('authorization') para que Swagger no lo muestre como un campo más: el token se pone en Authorize
export const TokenActual = createParamDecorator(
    (_dato: unknown, context: ExecutionContext): string | undefined => context.switchToHttp().getRequest().headers.authorization,
);
