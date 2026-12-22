import * as Sentry from '@sentry/nestjs';
import { nodeProfilingIntegration } from '@sentry/profiling-node';
import { AppConfigService } from '@/config/app-config.service';
// eslint-disable-next-line no-restricted-imports
import packageJson from '../package.json';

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
    });
};
