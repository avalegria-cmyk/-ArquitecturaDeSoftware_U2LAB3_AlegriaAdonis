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

  //documentacion con OpenAPI y Swagger UI (debe ir antes de app.listen)
  const config = new DocumentBuilder()
    .setTitle('API Servicio Factura')
    .setDescription(
      'Gestiona las facturas y sus detalles guardados en MongoDB. Consulta al servicio Cliente ' +
      'y al servicio Producto antes de guardar, y calcula los totales en el servidor.',
    )
    .setVersion('2.0.0')
    .addTag('Facturas', 'Registro, consulta, actualización y eliminación de facturas y detalles')
    //el primer servidor es el gateway: desde ahí se prueban las rutas con HTTPS
    .addServer('https://localhost:3000', 'API Gateway (HTTPS)')
    .addServer('http://localhost:3003', 'Servicio directo (solo ejecución local)')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  //interfaz en /docs y especificación en /docs-json (el gateway la publica en /docs/factura/openapi.json)
  SwaggerModule.setup('docs', app, document);

  await app.listen(process.env.PORT ?? 3003, '0.0.0.0');
}
await bootstrap();
