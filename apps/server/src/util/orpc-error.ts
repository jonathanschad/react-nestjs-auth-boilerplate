import { HttpException } from '@nestjs/common';
import { ORPCError } from '@orpc/nest';

import { HttpStatusCode } from '@/util/httpHandlers';

const getErrorStatus = (error: Error): number => {
    if (error instanceof ORPCError) return error.status;
    if (error instanceof HttpException) return error.getStatus();
    // Used by HTTPError as well as by Fastify and its plugins, e.g. for an expired token or a file that is too large
    if ('statusCode' in error && typeof error.statusCode === 'number') return error.statusCode;
    return HttpStatusCode.INTERNAL_SERVER_ERROR;
};

/**
 * Decides what the frontend gets to know about an error: expected errors (4xx) keep their status and message,
 * everything else becomes a generic 500, because its message can contain internals.
 */
export const convertToFrontendError = (error: unknown) => {
    const status = error instanceof Error ? getErrorStatus(error) : HttpStatusCode.INTERNAL_SERVER_ERROR;

    if (!(error instanceof Error) || status < 400 || status >= 500) {
        return new ORPCError('INTERNAL_SERVER_ERROR', { cause: error });
    }
    if (error instanceof ORPCError) return error;

    return new ORPCError(HttpStatusCode[status], { status, message: error.message, cause: error });
};
