import { Module } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ORPCModule, onError } from '@orpc/nest';
import { SentryModule } from '@sentry/nestjs/setup';
import type { FastifyRequest } from 'fastify';
import { LoggerModule } from 'nestjs-pino';

import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { AuthModule } from '@/auth/auth.module';
import { AppConfigModule } from '@/config/app-config.module';
import { DatabaseModule } from '@/database/database.module';
import { FileModule } from '@/files/file.module';
import { MailModule } from '@/mail/mail.module';
import { PasswordModule } from '@/password/password.module';
import { SignupModule } from '@/signup/signup.module';
import { UserModule } from '@/user/user.module';
import { logDetailedError } from '@/util/error-logger';
import { createLoggerParams } from '@/util/logging/application-logger';
import { convertToFrontendError } from '@/util/orpc-error';

declare module '@orpc/nest' {
    /**
     * Extend oRPC global context to make it type-safe inside your handlers/middlewares
     */
    interface ORPCGlobalContext {
        request: FastifyRequest;
    }
}

@Module({
    imports: [
        LoggerModule.forRoot(createLoggerParams()),
        DatabaseModule,
        AppConfigModule,
        AuthModule,
        SignupModule,
        MailModule,
        JwtModule,
        PasswordModule,
        FileModule,
        UserModule,
        SentryModule.forRoot(),
        ORPCModule.forRootAsync({
            useFactory: (request: FastifyRequest) => ({
                interceptors: [
                    onError((error) => {
                        const frontendError = convertToFrontendError(error);

                        logDetailedError({ error, statusCode: frontendError.status });
                        throw frontendError;
                    }),
                ],
                context: { request },
                eventIteratorKeepAliveInterval: 5000,
            }),
            inject: [REQUEST],
        }),
    ],
    controllers: [AppController],
    providers: [AppService],
})
export class AppModule {}
