import { useMutation } from '@tanstack/react-query';
import { client } from '@/api/client';

export const resendVerificationEmail = async ({ email }: { email: string }) => {
    const response = await client.signup.resendVerification({ email });
    return response;
};

export const useResendVerificationEmail = () => {
    return useMutation({ mutationFn: resendVerificationEmail });
};
