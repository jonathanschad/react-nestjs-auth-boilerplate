import { Logger } from '@nestjs/common';
import { type ZodError } from 'zod';

const logger = new Logger('ErrorLogger');

function isZodError(value: unknown): value is ZodError {
    return (
        typeof value === 'object' &&
        value !== null &&
        'issues' in value &&
        Array.isArray((value as { issues: unknown }).issues)
    );
}

function formatZodIssue(issue: ZodError['issues'][number]): string {
    return `Path: ${issue.path.join('.')}, Message: ${issue.message}`;
}

/** The logger adds the id, method and path of the current request on its own. */
export function logDetailedError({ error, statusCode }: { error: unknown; statusCode: number }) {
    const level = statusCode >= 500 ? 'error' : 'warn';

    if (error instanceof Error && isZodError(error.cause)) {
        logger[level]({ validationIssues: error.cause.issues.map(formatZodIssue) }, 'Zod validation failed');
        return;
    }

    logger[level]({ err: error }, 'Request failed');
}
