import { Logger, type Params, PinoLogger } from 'nestjs-pino';
import { type SerializedError, type SerializedRequest, type SerializedResponse, stdTimeFunctions } from 'pino';

const SENSITIVE_FIELD_NAMES = [
    'authorization',
    'cookie',
    'password',
    'secret',
    'token',
    'accessToken',
    'refreshToken',
    'access_token',
    'id_token',
];

type LoggableError = Pick<SerializedError, 'type' | 'message' | 'stack'> & { code?: unknown };

const getPathWithoutQuery = (url: string) => url.split('?', 1)[0];

/** Pino passes anything thrown that is not an error (e.g. `null`) on unchanged. */
const isSerializedError = (error: unknown): error is LoggableError =>
    typeof error === 'object' && error !== null && 'type' in error && 'stack' in error;

// The serializers list the allowed fields: headers and query strings carry tokens, and library errors
// (e.g. Axios) carry the whole request including its credentials.
const serializeRequest = ({ id, method, url }: SerializedRequest) => ({ id, method, path: getPathWithoutQuery(url) });
const serializeResponse = ({ statusCode }: SerializedResponse) => ({ statusCode });
const serializeError = (error: unknown) =>
    isSerializedError(error)
        ? { type: error.type, message: error.message, stack: error.stack, code: error.code }
        : { message: String(error) };

/** Reads the environment when called, because `.env` is only loaded once the AppConfigModule is imported. */
export const createLoggerParams = (): Params => ({
    exclude: ['health'],
    pinoHttp: {
        level: process.env.LOG_LEVEL || 'info',
        base: undefined,
        timestamp: stdTimeFunctions.isoTime,
        formatters: { level: (label) => ({ level: label }) },
        transport: process.env.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
        redact: SENSITIVE_FIELD_NAMES.flatMap((fieldName) => [fieldName, `*.${fieldName}`]),
        serializers: { req: serializeRequest, res: serializeResponse, err: serializeError },
        customLogLevel: (_request, { statusCode }, error) => {
            if (error || statusCode >= 500) return 'error';
            return statusCode >= 400 ? 'warn' : 'info';
        },
        // The error itself is logged where it is handled. Here pino-http would add a made-up one with a useless stack.
        customErrorObject: (_request, _response, _error, { res, responseTime }: Record<string, unknown>) => ({
            res,
            responseTime,
        }),
        customErrorMessage: (_request, _response, { message }) => `request errored: ${message}`,
    },
});

/** Created outside of the Nest container so that errors while the container starts are logged as JSON, too. */
export const createApplicationLogger = () => {
    const loggerParams = createLoggerParams();
    return new Logger(new PinoLogger(loggerParams), loggerParams);
};
