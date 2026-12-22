import { type ArgumentsHost, Catch, type ExceptionFilter as NestExceptionFilter } from '@nestjs/common';
import { SentryExceptionCaptured } from '@sentry/nestjs';
import type { FastifyReply } from 'fastify';

import { logDetailedError } from '@/util/error-logger';
import { convertToFrontendError } from '@/util/orpc-error';

/** Handles errors outside of oRPC handlers, e.g. in guards, and answers in the same format as oRPC. */
@Catch()
export class ExceptionFilter implements NestExceptionFilter {
    @SentryExceptionCaptured()
    catch(exception: unknown, host: ArgumentsHost) {
        const response = host.switchToHttp().getResponse<FastifyReply>();
        const frontendError = convertToFrontendError(exception);

        // Expected errors are already visible in the log line of the request
        if (frontendError.status >= 500) {
            logDetailedError({ error: exception, statusCode: frontendError.status });
        }

        void response.status(frontendError.status).send(frontendError.toJSON());
    }
}
