import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { client } from '@/api/client';
import type { LoginFormValues } from '@/forms/login-form';

export const login = async ({ email, password, remember }: LoginFormValues) => {
    const response = await client.auth.login({ email, password, remember });
    return response;
};

export const useLogin = () => {
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    return useMutation({
        mutationFn: login,
        onSuccess: async () => {
            await queryClient.invalidateQueries();
            await navigate('/');
        },
    });
};
