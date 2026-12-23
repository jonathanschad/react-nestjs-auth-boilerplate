import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Area } from 'react-easy-crop';
import { getUserQueryKey } from '@/api/auth/auth.queryKey';
import { client } from '@/api/client';
import { invalidateQueriesMatchingAny } from '@/api/invalidate-queries';
import { getLoggedInUserQueryKey } from '@/api/user/user.queryKey';
import getCroppedImg from '@/util/crop-image';

export const uploadProfilePicture = async ({
    imageSrc,
    area,
    idempotencyKey,
}: {
    imageSrc: string;
    area: Area;
    idempotencyKey: string;
}) => {
    const imageBlob = await getCroppedImg(imageSrc, area);

    if (imageBlob === null) {
        throw new Error('Failed to crop image');
    }
    const formData = new FormData();
    formData.append('file', imageBlob);

    await client.user.uploadProfilePicture({
        params: { idempotencyKey },
        body: formData,
    });
};

export const useUploadProfilePicture = ({ userUuid, onSuccess }: { userUuid: string; onSuccess: () => void }) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: uploadProfilePicture,
        onSuccess: async () => {
            onSuccess();
            await queryClient.invalidateQueries({ queryKey: getUserQueryKey() });
            await invalidateQueriesMatchingAny(queryClient, userUuid, ...getLoggedInUserQueryKey());
        },
    });
};
