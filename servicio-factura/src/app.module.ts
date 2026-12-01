import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './auth/auth.guard.js';
import { FacturaModule } from './factura/factura.module.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), FacturaModule],
  // APP_GUARD protege todas las rutas del servicio
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
})
export class AppModule {}
