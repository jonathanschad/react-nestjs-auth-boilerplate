import { Logger } from '@nestjs/common';
import * as Sentry from '@sentry/nestjs';

const SENTRY_FLUSH_TIMEOUT_IN_MS = 2000;

const logger = new Logger('UncaughtException');

/** Also covers unhandled promise rejections, which Node.js turns into uncaught exceptions. */
export const exitAfterLoggingUncaughtExceptions = () => {
    process.on('uncaughtException', (error, origin) => {
        logger.fatal({ err: error, origin }, 'Process exits because of an uncaught exception');
        void Sentry.flush(SENTRY_FLUSH_TIMEOUT_IN_MS).finally(() => process.exit(1));
    });
};
