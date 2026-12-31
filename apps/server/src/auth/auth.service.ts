import * as crypto from 'node:crypto';
import type { User } from '@boilerplate/prisma';
import { Injectable } from '@nestjs/common';
import type { FastifyReply } from 'fastify';

import type { SingInDTO } from '@/auth/auth.dto';
import { AccessTokenService } from '@/database/access-token/access-token.service';
import { PasswordResetTokenService } from '@/database/password-reset-token/password-reset-token.service';
import { PrismaService } from '@/database/prisma.service';
import { RefreshTokenService } from '@/database/refresh-token/refresh-token.service';
import { DatabaseUserService } from '@/database/user/user.service';
import HttpStatusCode, { HTTPError } from '@/util/httpHandlers';

/** Covers the refresh and the logout route, because the logout has to invalidate the refresh token as well. */
const REFRESH_TOKEN_COOKIE_PATH = '/api/auth';
/** Browsers of users who logged in before the path was changed still have a cookie here, which would take precedence. */
const LEGACY_REFRESH_TOKEN_COOKIE_PATH = '/api/auth/refresh-token';

@Injectable()
export class AuthService {
    constructor(
        private databaseUserService: DatabaseUserService,
        private accessTokenService: AccessTokenService,
        private refreshTokenService: RefreshTokenService,
        private readonly passwordResetTokenService: PasswordResetTokenService,
        readonly prisma: PrismaService,
    ) {}

    public async signIn(res: FastifyReply, { email, password, remember }: SingInDTO) {
        const user = await this.databaseUserService.findByEmail(email);

        if (!user || !(await this.verifyPassword(user, password))) {
            throw new HTTPError({
                statusCode: HttpStatusCode.UNAUTHORIZED,
                message: 'Incorrect username or password.',
            });
        }

        return await this.signInUser({ res, user, remember });
    }

    public async logout({
        accessToken,
        refreshToken,
        response: res,
    }: {
        accessToken?: string;
        refreshToken?: string;
        response: FastifyReply;
    }) {
        if (accessToken) {
            await this.accessTokenService.invalidateAccessToken(accessToken);
        }

        if (refreshToken) {
            await this.refreshTokenService.invalidateRefreshToken(refreshToken);
        }

        void res.clearCookie('refreshToken', { path: LEGACY_REFRESH_TOKEN_COOKIE_PATH });
        void res.clearCookie('refreshToken', { path: REFRESH_TOKEN_COOKIE_PATH });
        return { success: true, accessToken: null };
    }

    public async invalidateAllSessions(userId: string): Promise<void> {
        await this.accessTokenService.invalidateAccessTokensFromUser(userId);
        await this.refreshTokenService.invalidateRefreshTokensFromUser(userId);
        await this.passwordResetTokenService.invalidatePasswordResetTokensFromUser(userId);
    }

    public async signInUser({
        res,
        user,
        refreshToken: oldRefreshToken,
        remember,
    }: {
        res: FastifyReply;
        user: User;
        refreshToken?: string;
        remember?: boolean;
    }): Promise<{ success: true; accessToken: string }> {
        const reloadedUser = await this.databaseUserService.findByUuid(user.id);

        const refreshToken = await this.refreshTokenService.createRefreshToken(
            reloadedUser.id,
            oldRefreshToken,
            remember,
        );
        const accessToken = await this.accessTokenService.generateAccessToken(
            { userId: reloadedUser.id, email: reloadedUser.email, state: reloadedUser.state },
            refreshToken,
        );

        this.setRefreshTokenCookie(res, refreshToken, remember);
        return { success: true, accessToken };
    }

    public async hashPassword(password: string, salt: string): Promise<Buffer<ArrayBuffer>> {
        return new Promise<Buffer<ArrayBuffer>>((res, rej) =>
            crypto.pbkdf2(password, salt, 310000, 32, 'sha256', (err, hashedPassword) => {
                if (err) {
                    rej(err);
                }
                res(hashedPassword);
            }),
        );
    }

    public async verifyPassword(user: User, password: string): Promise<boolean> {
        // Users who have not completed their registration have no password yet
        if (!user.salt || !user.password) {
            return false;
        }

        const hashedPassword = await this.hashPassword(password, user.salt);

        // Google sign-ups store a random placeholder of another length, for which timingSafeEqual would throw
        return user.password.length === hashedPassword.length && crypto.timingSafeEqual(user.password, hashedPassword);
    }

    private setRefreshTokenCookie(res: FastifyReply, refreshToken: string, remember?: boolean) {
        void res.clearCookie('refreshToken', { path: LEGACY_REFRESH_TOKEN_COOKIE_PATH });
        void res.cookie('refreshToken', refreshToken, {
            httpOnly: true, // Important: makes the cookie inaccessible to client-side JavaScript
            secure: process.env.NODE_ENV === 'production', // Cookies sent over HTTPS only in production
            sameSite: 'strict', // Strictly same site
            path: REFRESH_TOKEN_COOKIE_PATH,
            maxAge: remember ? 30 * 24 * 60 * 60 * 1000 : undefined, // Cookie expiration in milliseconds (matches token expiration)
        });
    }
}
