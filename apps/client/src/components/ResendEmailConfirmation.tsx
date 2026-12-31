import { Alert, AlertDescription } from '@boilerplate/ui/components/alert';
import { Button } from '@boilerplate/ui/components/button';
import { useAppForm } from '@boilerplate/ui/form/useAppForm';
import { Translation } from '@boilerplate/ui/i18n/Translation';
import { useMutation } from '@tanstack/react-query';
import { AlertCircle, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { resendVerificationEmail } from '@/api/auth/useResendVerificationEmail';
import { config } from '@/config';
import {
    type ResendEmailConfirmationFormValues,
    resendEmailConfirmationFormOptions,
} from '@/forms/resend-email-confirmation';

export const ResendEmailConfirmation = ({ email }: { email?: string | null }) => {
    const registeredEmail = email ?? sessionStorage.getItem('registerEmail');
    const [registerEmailSentAt, setRegisterEmailSentAt] = useState(
        new Date(parseInt(sessionStorage.getItem('registerEmailSentAt') ?? '0', 10)),
    );
    const [secondsUntilEmailCanBeResent, setSecondsUntilEmailCanBeResent] = useState(0);

    const { t } = useTranslation('common');
    const resendEmailVerification = useMutation({
        mutationFn: resendVerificationEmail,
        onSuccess: () => {
            sessionStorage.setItem('registerEmailSentAt', String(Date.now()));
            setRegisterEmailSentAt(new Date());
        },
    });

    const handleResendEmail = (values: ResendEmailConfirmationFormValues) => {
        resendEmailVerification.mutate({ email: values.email });
    };

    useEffect(() => {
        const calculateTimeUntilEmailCanBeResent = () => {
            const secondsSinceEmailWasSent = Math.floor((Date.now() - registerEmailSentAt.getTime()) / 1000);
            const secondsUntil = Math.max(config.EMAIL_VERIFICATION_RESEND_INTERVAL - secondsSinceEmailWasSent, 0);
            setSecondsUntilEmailCanBeResent(secondsUntil);
        };
        calculateTimeUntilEmailCanBeResent();
        const intervalId = window.setInterval(calculateTimeUntilEmailCanBeResent, 1000);

        return () => {
            window.clearInterval(intervalId);
        };
    }, [registerEmailSentAt]);

    const form = useAppForm({
        ...resendEmailConfirmationFormOptions(t),
        defaultValues: { email: registeredEmail ?? '' },
        onSubmit: ({ value }) => {
            handleResendEmail(value);
        },
    });

    return (
        <div className="w-full">
            {resendEmailVerification.isSuccess && (
                <Alert variant="success">
                    <Send className="h-4 w-4" />
                    <AlertDescription>
                        <Translation translationParams={{ lastSendEmail: resendEmailVerification.variables.email }}>
                            resendEmailConfirmation.emailResend
                        </Translation>
                    </AlertDescription>
                </Alert>
            )}
            {resendEmailVerification.isError && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                        <Translation>resendEmailConfirmation.resendError</Translation>
                    </AlertDescription>
                </Alert>
            )}
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    void form.handleSubmit();
                }}
            >
                {!registeredEmail && (
                    <div className="mt-4">
                        <form.AppField
                            name="email"
                            children={(field) => (
                                <field.TextField
                                    type="email"
                                    autoComplete="email"
                                    label={t('email')}
                                    placeholder={t('emailPlaceholder')}
                                />
                            )}
                        />
                    </div>
                )}
                <Button
                    className="mt-4 w-full"
                    type="submit"
                    loading={resendEmailVerification.isPending}
                    disabled={
                        !form.state.isValid || resendEmailVerification.isPending || secondsUntilEmailCanBeResent > 0
                    }
                >
                    <Translation translationParams={{ secondsUntilEmailCanBeResent }}>
                        {secondsUntilEmailCanBeResent > 0
                            ? 'resendEmailConfirmation.resendButtonDisabled'
                            : 'resendEmailConfirmation.resendButton'}
                    </Translation>
                </Button>
            </form>
        </div>
    );
};
