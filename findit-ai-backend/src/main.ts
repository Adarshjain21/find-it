import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger as PinoLogger } from 'nestjs-pino';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AppConfigService } from './config/app-config.service';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformResponseInterceptor } from './common/interceptors/transform-response.interceptor';
import { RequestIdInterceptor } from './common/interceptors/request-id.interceptor';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  app.useLogger(app.get(PinoLogger));

  const cfg = app.get(AppConfigService);

  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: cfg.isProd ? undefined : false,
  }));
  // Explicit JSON body limit – Nest defaults to 100kb via express.json but we set it explicitly.
  // (multer handles multipart which uses its own limit configured per-route.)
  app.use(require('express').json({ limit: '1mb' }));
  app.enableCors({
    origin: cfg.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    maxAge: 600,
  });

  app.setGlobalPrefix(cfg.apiPrefix);
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: cfg.apiVersion.replace(/^v/, ''),
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new RequestIdInterceptor(), new TransformResponseInterceptor());

  if (cfg.isDev || cfg.isTest) {
    const swaggerCfg = new DocumentBuilder()
      .setTitle('FindIt AI API')
      .setDescription('REST API for the FindIt AI lost-and-found platform.')
      .setVersion(cfg.apiVersion)
      .addBearerAuth()
      .build();
    const doc = SwaggerModule.createDocument(app, swaggerCfg);
    SwaggerModule.setup(`${cfg.apiPrefix}/${cfg.apiVersion}/docs`, app, doc, {
      swaggerOptions: { persistAuthorization: true },
    });
  }

  app.enableShutdownHooks();

  await app.listen(cfg.port, cfg.host);
  const url = await app.getUrl();
  new Logger('Bootstrap').log(`FindIt AI API listening at ${url}/${cfg.apiPrefix}/${cfg.apiVersion}`);
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Fatal bootstrap error:', err);
  process.exit(1);
});
