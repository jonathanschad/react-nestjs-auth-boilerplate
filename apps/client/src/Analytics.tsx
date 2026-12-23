import { init as initPlausible } from '@plausible-analytics/tracker';
import { useEffect, useRef } from 'react';
import { config } from '@/config';

export const Analytics = () => {
    const isPlausibleInitialized = useRef(false);

    useEffect(() => {
        if (!config.PUBLIC_URL || !config.PLAUSIBLE_HOST_URL || isPlausibleInitialized.current) return;

        isPlausibleInitialized.current = true;
        initPlausible({
            domain: new URL(config.PUBLIC_URL).hostname,
            endpoint: `${config.PLAUSIBLE_HOST_URL}/api/event`,
            captureOnLocalhost: true,
        });
    }, []);

    return null;
};
