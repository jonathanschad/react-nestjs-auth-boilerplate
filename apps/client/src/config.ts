interface Config {
    BACKEND_URL: string;
    PUBLIC_URL?: string;
    PLAUSIBLE_HOST_URL: string | null;
    SENTRY_FRONTEND_DSN: string | null;
    ENVIRONMENT_NAME: string | null;
    /** In seconds */
    EMAIL_VERIFICATION_RESEND_INTERVAL: number;
    IMPRINT_CONTACT_1: string;
    IMPRINT_CONTACT_2: string;
    IMPRINT_CONTACT_3: string;
    IMPRINT_CONTACT_4: string;
    IMPRINT_COPYRIGHT: string;
}

export const config: Config = {
    BACKEND_URL: import.meta.env.VITE_BACKEND_URL ?? window.location.origin,
    PUBLIC_URL: import.meta.env.VITE_FRONTEND_URL,
    PLAUSIBLE_HOST_URL: null,
    SENTRY_FRONTEND_DSN: null,
    ENVIRONMENT_NAME: null,
    EMAIL_VERIFICATION_RESEND_INTERVAL: 20,
    IMPRINT_CONTACT_1: '',
    IMPRINT_CONTACT_2: '',
    IMPRINT_CONTACT_3: '',
    IMPRINT_CONTACT_4: '',
    IMPRINT_COPYRIGHT: '',
};
