import { type ArgumentsHost, Catch, type ExceptionFilter as NestExceptionFilter } from '@nestjs/common';
import { SentryExceptionCaptured } from '@sentry/nestjs';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { logDetailedError } from '@/util/error-logger';
import { convertToFrontendError } from '@/util/orpc-error';

/** Handles errors outside of oRPC handlers, e.g. in guards, and answers in the same format as oRPC. */
@Catch()
export class ExceptionFilter implements NestExceptionFilter {
    @SentryExceptionCaptured()
    catch(exception: unknown, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<FastifyReply>();
        const request = ctx.getRequest<FastifyRequest>();
        const frontendError = convertToFrontendError(exception);

        if (frontendError.status >= 500) {
            logDetailedError({ error: exception, request, statusCode: frontendError.status });
        }

        void response.status(frontendError.status).send(frontendError.toJSON());
    }
}
