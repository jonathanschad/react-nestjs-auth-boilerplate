import { useQuery } from '@tanstack/react-query';
import { getAuthQueryKey } from '@/api/auth/auth.queryKey';
import { client } from '@/api/client';

export const confirmEmail = async ({ token }: { token?: string | null }) => {
    if (!token) return false;
    const response = await client.signup.verifyEmailToken({ token });
    return Boolean(response.accessToken);
};

export const useConfirmEmail = (token?: string | null) => {
    return useQuery({
        queryKey: [...getAuthQueryKey(), 'confirm-email', token],
        queryFn: () => confirmEmail({ token }),
        enabled: !!token,
        retry: false,
    });
};
