import { api } from '@boilerplate/types';
import { createORPCClient, onSuccess } from '@orpc/client';
import type { ContractRouterClient } from '@orpc/contract';
import type { JsonifiedClient } from '@orpc/openapi-client';
import { OpenAPILink } from '@orpc/openapi-client/fetch';
import { z } from 'zod';
import { config } from '@/config';
import i18n from '@/i18n/i18n';
import { useStore } from '@/store/store';

export const BASE_URL = new URL('/api', config.BACKEND_URL).href;

export const SERVER_UNREACHABLE_TIMEOUT_MS = 10_000;

/** The server rejected the session. An unreachable server says nothing about the session and causes other errors. */
export class SessionRejectedError extends Error {}

const requestNewAccessTokenAndUpdateStore = async (): Promise<{ accessToken: string }> => {
    const { accessToken, setAccessToken } = useStore.getState();

    const response = await fetch(`${BASE_URL}/auth/refresh-token`, {
        method: 'GET',
        credentials: 'include',
        headers: {
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        signal: AbortSignal.timeout(SERVER_UNREACHABLE_TIMEOUT_MS),
    });

    if (response.status === 401) {
        setAccessToken(null);
        throw new SessionRejectedError('The refresh token is missing or invalid');
    }
    if (!response.ok) {
        throw new Error(`Refresh token request failed with status ${response.status}`);
    }

    const data = z.object({ accessToken: z.string() }).parse(await response.json());

    setAccessToken(data.accessToken);
    return data;
};

let ongoingAccessTokenRenewal: Promise<{ accessToken: string }> | null = null;

/** Parallel callers share one request, because every refresh token can only be used once. */
export const renewAccessToken = (): Promise<{ accessToken: string }> => {
    ongoingAccessTokenRenewal ??= requestNewAccessTokenAndUpdateStore().finally(() => {
        ongoingAccessTokenRenewal = null;
    });

    return ongoingAccessTokenRenewal;
};

const link = new OpenAPILink(api, {
    url: BASE_URL,
    headers: () => {
        const accessToken = useStore.getState().accessToken;
        const headers: Record<string, string> = {};

        if (accessToken) {
            headers.Authorization = `Bearer ${accessToken}`;
        }

        if (i18n.language) {
            headers['Accept-Language'] = i18n.language;
        }

        return headers;
    },
    fetch: async (request, init) => {
        // The body of a request can only be sent once
        const retryRequest = request.clone();
        const response = await globalThis.fetch(request, {
            ...init,
            credentials: 'include',
        });
        if (response.status === 401 && useStore.getState().isLoggedIn) {
            // Check if this is not a refresh token request
            if (!request.url.includes('refresh-token')) {
                try {
                    const { accessToken } = await renewAccessToken();
                    retryRequest.headers.set('Authorization', `Bearer ${accessToken}`);
                } catch (refreshError) {
                    console.error('Failed to refresh token:', refreshError);
                    return response;
                }

                return globalThis.fetch(retryRequest, {
                    ...init,
                    credentials: 'include',
                });
            }
        }

        return response;
    },

    interceptors: [
        onSuccess(async (responseData: unknown) => {
            if (typeof responseData === 'object' && responseData && 'accessToken' in responseData) {
                const accessToken = z.object({ accessToken: z.string().nullable() }).parse(responseData).accessToken;
                useStore.getState().setAccessToken(accessToken);

                if (!accessToken) {
                    window.location.href = '/login';
                }
            }
        }),
    ],
});

export const client: JsonifiedClient<ContractRouterClient<typeof api>> = createORPCClient(link);
