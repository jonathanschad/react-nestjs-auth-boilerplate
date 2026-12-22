import { type File, FileAccess, type User } from '@boilerplate/prisma';
import { UserUpdateablePropertiesDTO } from '@boilerplate/types';
import { Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';
import { AppConfigService } from '@/config/app-config.service';
import { DatabaseFileService } from '@/database/database-file/database-file.service';
import { DatabaseUserService } from '@/database/user/user.service';
import { FileService } from '@/files/file.service';
import type { UserWithSettings } from '@/types/prisma';
import HttpStatusCode, { HTTPError } from '@/util/httpHandlers';

@Injectable()
export class UserService {
    private readonly logger = new Logger(UserService.name);

    constructor(
        readonly _appConfigService: AppConfigService,
        readonly _databaseFileService: DatabaseFileService,
        private readonly fileService: FileService,
        private readonly databaseUserService: DatabaseUserService,
    ) {}

    public async updateUserProfilePicture({
        fileBuffer,
        user,
        fileUuid,
    }: {
        fileBuffer: Buffer;
        fileUuid: string;
        user: User;
    }): Promise<UserWithSettings> {
        // Before the old picture is deleted, so that it survives an invalid upload
        const profilePicture = await this.convertToProfilePicture(fileBuffer);

        let oldPicture: File | undefined;
        if (user.profilePictureId) {
            oldPicture = await this.fileService.deleteFile({ file: { id: user.profilePictureId }, user });
        }

        const savedFile = await this.fileService.saveFile({
            file: { file: profilePicture, filename: 'profile-picture.webp', mimetype: 'image/webp' },
            fileUuid: fileUuid,
            user,
            fileAccess: oldPicture?.access ?? FileAccess.PUBLIC,
        });

        return await this.databaseUserService.updateProfilePicture({ userId: user.id, profilePictureId: savedFile.id });
    }

    private async convertToProfilePicture(fileBuffer: Buffer): Promise<Buffer> {
        const DIMENSIONS = { width: 128, height: 128 } as const;

        try {
            return await sharp(fileBuffer)
                .resize({
                    width: DIMENSIONS.width,
                    height: DIMENSIONS.height,
                    fit: sharp.fit.contain, // Ensure the image fits within the dimensions while maintaining aspect ratio
                    background: { r: 0, g: 0, b: 0, alpha: 0 }, // Transparent background
                })
                .toFormat('webp', { quality: 80 })
                .toBuffer();
        } catch (error) {
            this.logger.warn(`Converting the profile picture failed: ${String(error)}`);
            throw new HTTPError({ statusCode: HttpStatusCode.BAD_REQUEST, message: 'Invalid image' });
        }
    }

    public async updateUser({ user, updates }: { user: UserWithSettings; updates: UserUpdateablePropertiesDTO }) {
        return await this.databaseUserService.update({ userId: user.id, updates });
    }
}
