import * as Sentry from '@sentry/nestjs';
import { nodeProfilingIntegration } from '@sentry/profiling-node';
import { AppConfigService } from '@/config/app-config.service';
// eslint-disable-next-line no-restricted-imports
import packageJson from '../package.json';

const USER_IDENTIFYING_HEADER_NAME_PARTS = ['forwarded', '-ip', 'remote-', 'via', '-user'];

export const initSentry = (appConfigService: AppConfigService) => {
    if (!appConfigService.sentryBackendDsn) {
        return;
    }

    Sentry.init({
        environment: appConfigService.nodeEnv,
        release: `react-nestjs-boilerplate@${packageJson.version}`,
        dsn: appConfigService.sentryBackendDsn,
        integrations: (defaultIntegrations) => [
            // It would print plain text and keep the process running. Without it, unhandled rejections become
            // uncaught exceptions, which Sentry reports as well.
            ...defaultIntegrations.filter(({ name }) => name !== 'OnUnhandledRejection'),
            nodeProfilingIntegration(),
        ],
        tracesSampleRate: 1.0,
        // By default, Sentry collects request bodies, user data and query parameters of the database as well
        dataCollection: {
            userInfo: false,
            cookies: false,
            httpHeaders: { deny: USER_IDENTIFYING_HEADER_NAME_PARTS },
            httpBodies: [],
            databaseQueryData: false,
        },
    });
};
