import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getUserQueryKey } from '@/api/auth/auth.queryKey';
import { client } from '@/api/client';

export const getUser = async () => {
    try {
        const response = await client.user.getUser({});
        return response;
    } catch (error) {
        console.error('Failed to get user:', error);
        return null;
    }
};

export const useGetUser = () => {
    const { i18n } = useTranslation();
    const userQuery = useQuery({ queryKey: getUserQueryKey(), queryFn: getUser });
    const userLanguage = userQuery.data?.settings.language;

    useEffect(() => {
        if (userLanguage) {
            void i18n.changeLanguage(userLanguage);
        }
    }, [i18n, userLanguage]);

    return userQuery;
};
