import { readFileSync } from 'node:fs';
import { CanActivate, ExecutionContext, ForbiddenException, Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { importSPKI, jwtVerify } from 'jose';
import { ROLES_KEY, type Rol } from './roles.decorator.js';

// Autenticación y RBAC: este servicio no confía en que el gateway ya validó
@Injectable()
export class AuthGuard implements CanActivate, OnModuleInit {
    private clavePublica!: Awaited<ReturnType<typeof importSPKI>>;

    constructor(
        private readonly reflector: Reflector,
        private readonly config: ConfigService,
    ) {}

    // Solo se carga la clave pública: permite verificar tokens, pero no crearlos
    async onModuleInit() {
        const archivo = this.config.getOrThrow<string>('JWT_PUBLIC_KEY_FILE');
        this.clavePublica = await importSPKI(readFileSync(archivo, 'utf8'), 'RS256');
    }

    async canActivate(context: ExecutionContext) {
        const request = context.switchToHttp().getRequest();
        const [tipo, token] = (request.headers.authorization ?? '').split(' ');
        if (tipo !== 'Bearer' || !token) {
            throw new UnauthorizedException('Debes iniciar sesión');
        }

        let rol: unknown;
        try {
            const { payload } = await jwtVerify(token, this.clavePublica, {
                algorithms: ['RS256'],
                issuer: 'api-gateway',
                audience: 'microservicios',
                requiredClaims: ['exp', 'sub'],
            });
            rol = payload.rol;
        } catch {
            throw new UnauthorizedException('El token no es válido o ya expiró');
        }

        // Si una ruta no tiene @Roles, solo entra el administrador
        const roles = this.reflector.getAllAndOverride<Rol[]>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]) ?? ['ADMINISTRADOR'];
        if (!roles.includes(rol as Rol)) {
            throw new ForbiddenException('No tienes permiso para realizar esta operación');
        }
        return true;
    }
}
