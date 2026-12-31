import { Translation } from '@boilerplate/ui/i18n/Translation';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { loadApplication } from '@/api/misc/load-application';
import { Loading } from '@/components/Loading';
import { ServerUnreachable } from '@/components/ServerUnreachable';

const AUTOMATIC_RETRIES = 10;
const MILLISECONDS_BETWEEN_RETRIES = 2000;

const LoadingApplication = ({ children }: { children: React.ReactNode }) => {
    const hasMutated = useRef(false);
    const { mutate, isSuccess, isError, failureCount } = useMutation({
        mutationFn: loadApplication,
        retry: AUTOMATIC_RETRIES,
        retryDelay: MILLISECONDS_BETWEEN_RETRIES,
        networkMode: 'always', // By default, loading would pause without any message while the browser is offline
    });
    useEffect(() => {
        if (hasMutated.current) return;

        hasMutated.current = true;
        mutate();
    }, [hasMutated, mutate]);

    if (isSuccess) return children;
    if (isError) return <ServerUnreachable onRetry={() => mutate()} />;

    return (
        <Loading
            isLoading={true}
            loadingMessage={
                <Translation as={'h2'}>
                    {failureCount > 0 ? 'serverUnreachable.retrying' : 'loadingApplication'}
                </Translation>
            }
        >
            {children}
        </Loading>
    );
};

export default LoadingApplication;
