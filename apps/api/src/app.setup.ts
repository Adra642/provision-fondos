import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

/** Configuration shared by the real server and the integration tests. */
export function configureApp(app: INestApplication): void {
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableCors({ origin: (process.env.WEB_ORIGIN ?? 'http://localhost:5173').split(',') });
}

/** Mounts the Swagger UI at /docs. */
export function mountSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Provisión de fondos API')
    .setDescription('Solicitudes de anticipo y liquidaciones de gastos')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
}
