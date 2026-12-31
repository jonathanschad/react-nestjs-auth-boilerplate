import { client, renewAccessToken, SERVER_UNREACHABLE_TIMEOUT_MS, SessionRejectedError } from '@/api/client';
import { config } from '@/config';
import { initSentry } from '@/sentry';

/** Fails if the server cannot be reached. Being logged out is not a failure. */
export const loadApplication = async () => {
    await Promise.all([restoreSession(), loadEnv()]);
    initSentry();
};

const restoreSession = async () => {
    try {
        await renewAccessToken();
    } catch (error) {
        if (!(error instanceof SessionRejectedError)) throw error;
    }
};

const loadEnv = async () => {
    const response = await client.misc.getFrontendEnvs(
        {},
        { signal: AbortSignal.timeout(SERVER_UNREACHABLE_TIMEOUT_MS) },
    );

    Object.assign(config, response);

    console.log('Loaded environment variables', config);

    if (Object.values(config).some((value) => value === undefined)) {
        throw new Error('Failed to load environment variables');
    }
};
