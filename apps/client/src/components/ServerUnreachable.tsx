import { Button } from '@boilerplate/ui/components/button';
import { Translation } from '@boilerplate/ui/i18n/Translation';

export const ServerUnreachable = ({ onRetry }: { onRetry: () => void }) => {
    return (
        <div role="alert" className="flex h-full w-full flex-col items-center justify-center gap-4 p-4 text-center">
            <Translation element="h1" as="h2">
                serverUnreachable.headline
            </Translation>
            <Translation element="p" as="mutedText">
                serverUnreachable.description
            </Translation>
            <Button onClick={onRetry}>
                <Translation>serverUnreachable.retryButton</Translation>
            </Button>
        </div>
    );
};
