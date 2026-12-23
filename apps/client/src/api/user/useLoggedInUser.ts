import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/api/auth/useGetUser';
import { getLoggedInUserQueryKey } from '@/api/user/user.queryKey';

export const useLoggedInUser = () => useQuery({ queryKey: getLoggedInUserQueryKey(), queryFn: getUser });
