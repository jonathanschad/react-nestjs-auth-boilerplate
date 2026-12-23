import { useQuery } from '@tanstack/react-query';
import { getAuthQueryKey } from '@/api/auth/auth.queryKey';
import { client } from '@/api/client';

export const passwordForgotTokenValidation = async ({ token }: { token: string }) => {
    const response = await client.password.passwordForgotValidate({ token });
    return response.success;
};

export const usePasswordForgotTokenValidation = (token?: string) => {
    return useQuery({
        queryKey: [...getAuthQueryKey(), 'password-forgot-token-validation', token],
        queryFn: () => passwordForgotTokenValidation({ token: token! }),
        enabled: !!token,
    });
};
