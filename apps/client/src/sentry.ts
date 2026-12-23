import * as Sentry from '@sentry/react';
import { reactRouterBrowserTracingIntegration } from '@sentry/react/react-router';
import { config } from '@/config';
// eslint-disable-next-line no-restricted-imports
import packageJson from '../package.json';

/** Has to run before the routes are rendered, otherwise Sentry cannot tell which route a page load belongs to. */
export const initSentry = () => {
    if (!config.SENTRY_FRONTEND_DSN || !config.ENVIRONMENT_NAME) return;

    console.log('Initializing Sentry');
    Sentry.init({
        dsn: config.SENTRY_FRONTEND_DSN,
        environment: config.ENVIRONMENT_NAME,
        release: `react-nestjs-boilerplate@${packageJson.version}`,
        integrations: [reactRouterBrowserTracingIntegration(), Sentry.replayIntegration()],

        // By default, Sentry collects user data, cookies and the bodies of requests as well
        dataCollection: {
            userInfo: false,
            cookies: false,
            httpBodies: [],
        },

        // Set tracesSampleRate to 1.0 to capture 100%
        // of transactions for tracing.
        // Learn more at
        // https://docs.sentry.io/platforms/javascript/configuration/options/#traces-sample-rate
        tracesSampleRate: 1.0,

        // Set `tracePropagationTargets` to control for which URLs trace propagation should be enabled
        tracePropagationTargets: [/^\//, /^https:\/\/yourserver\.io\/api/],

        // Capture Replay for 10% of all sessions,
        // plus for 100% of sessions with an error
        // Learn more at
        // https://docs.sentry.io/platforms/javascript/session-replay/configuration/#general-integration-configuration
        replaysSessionSampleRate: 0.1,
        replaysOnErrorSampleRate: 1.0,
    });
};
