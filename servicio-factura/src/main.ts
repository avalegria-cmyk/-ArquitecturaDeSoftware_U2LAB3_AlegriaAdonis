import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  //prefijo que permite identificar que se trata de una api/servicio
  app.setGlobalPrefix('api');

  //rechaza tipos incorrectos y campos que no están en el DTO
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  //documentacion con OpenAPI y Swagger UI
  const config = new DocumentBuilder()
    .setTitle('Servicio Factura')
    .setDescription('API para gestionar facturas y sus detalles')
    .setVersion('2.0.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  await app.listen(process.env.PORT ?? 3003, '0.0.0.0');
}
await bootstrap();
