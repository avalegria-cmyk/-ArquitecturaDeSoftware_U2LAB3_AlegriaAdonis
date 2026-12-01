import { SetMetadata } from '@nestjs/common';

export type Rol = 'ADMINISTRADOR' | 'USUARIO';

export const ROLES_KEY = 'roles';
// Indica qué roles pueden usar una ruta
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_KEY, roles);
