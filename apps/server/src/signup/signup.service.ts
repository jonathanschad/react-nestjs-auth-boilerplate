import { Language, TokenType, type User, UserState } from '@boilerplate/prisma';
import { Injectable } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import * as uuid from 'uuid';

import { AuthService } from '@/auth/auth.service';
import { JWTService } from '@/auth/jwt.service';
import { AppConfigService } from '@/config/app-config.service';
import { EmailVerificationTokenService } from '@/database/email-verification-token/email-verification-token.service';
import { PrismaService } from '@/database/prisma.service';
import { DatabaseUserService } from '@/database/user/user.service';
import { MailService } from '@/mail/mail.service';
import type { UserWithSettings } from '@/types/prisma';
import HttpStatusCode, { HTTPError } from '@/util/httpHandlers';

@Injectable()
export class SignupService {
    constructor(
        private readonly databaseUserService: DatabaseUserService,
        private readonly emailVerificationTokenService: EmailVerificationTokenService,
        private readonly appConfigService: AppConfigService,
        private readonly jwtService: JWTService,
        private readonly authService: AuthService,
        private readonly mailService: MailService,
        readonly prisma: PrismaService,
    ) {}

    public async signupUser({
        email,
        acceptPrivacyPolicy,
        language,
    }: {
        language: Language;
        acceptPrivacyPolicy: boolean;
        email: string;
    }) {
        if (!acceptPrivacyPolicy) {
            throw new HTTPError({ statusCode: HttpStatusCode.BAD_REQUEST, message: 'Incomplete Request' });
        }

        const user = await this.databaseUserService.findByEmailOrCreate({
            email,
            settings: {
                create: {
                    notificationsEnabled: true,
                    language,
                },
            },
        });

        if (user.state === UserState.UNVERIFIED || user.state === UserState.VERIFIED) {
            await this.initiateEmailVerification(user);
        } else {
            this.mailService.sendEmailAlreadyExistsEmail(user);
        }

        return true;
    }

    public async completeVerifiedUser({ name, password, id }: { name: string; password: string; id: string }) {
        const salt = uuid.v4();
        const hashedPassword = await this.authService.hashPassword(password, salt);

        await this.databaseUserService.completeVerifiedUser({
            hashedPassword,
            salt,
            id,
            name,
        });
    }

    public getSupportedLanguageFromRequest = (req: FastifyRequest): Language => {
        const languages = req.languages();

        for (const lang of languages) {
            const supportedLang = Object.values(Language).find((supportedLang) =>
                supportedLang.toLocaleLowerCase().startsWith(lang.toLocaleLowerCase()),
            );
            if (supportedLang) {
                return supportedLang;
            }
        }

        return Language.EN;
    };

    public async verifyEmailToken(token: string): Promise<User> {
        const decoded = await this.jwtService.verifyToken<{ secret: string }>(token);
        const secret = decoded.secret;
        if (!secret) {
            throw new HTTPError({ statusCode: HttpStatusCode.BAD_REQUEST, message: 'Invalid token' });
        }
        const hashedSecret = this.jwtService.getSha256Hash(secret);
        const emailVerificationToken =
            await this.emailVerificationTokenService.findEmailVerificationToken(hashedSecret);
        if (!emailVerificationToken) {
            throw new HTTPError({ statusCode: HttpStatusCode.BAD_REQUEST, message: 'Invalid token' });
        }

        await this.emailVerificationTokenService.invalidateEmailVerificationToken(hashedSecret);
        const user = this.databaseUserService.verifyUser(emailVerificationToken);

        return user;
    }

    public async resendVerification({ email, language }: { email: string; language: Language }): Promise<true> {
        const user = await this.databaseUserService.findByEmail(email);
        if (!user) {
            this.mailService.sendEmailDoesNotExistConformationMailEmail(email, language);
            return true;
        }

        // If the email is verified, but the user has not yet entered a password, we need to send the email again
        // We act as if the email has not yet been verified
        if (user.state === UserState.UNVERIFIED || user.state === UserState.VERIFIED) {
            await this.initiateEmailVerification(user);
        } else {
            this.mailService.sendEmailAlreadyVerifiedEmail(user);
        }
        // TODO add an email for inactive users

        return true;
    }

    private async initiateEmailVerification(user: UserWithSettings): Promise<void> {
        const { token, secret, expiresAt } = this.jwtService.generateRandomToken(
            this.appConfigService.emailVerificationTokenExpiry,
            { email: user.email },
        );

        await this.prisma.$transaction(async (transaction) => {
            // Parallel requests wait here for each other, otherwise all of them would pass the interval check
            await transaction.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${user.id} FOR UPDATE`;

            const latestToken = await transaction.token.findFirst({
                where: {
                    type: TokenType.EMAIL_VERIFICATION,
                    userId: user.id,
                },
                orderBy: {
                    createdAt: 'desc',
                },
            });
            if (
                latestToken &&
                (Date.now() - latestToken.createdAt.getTime()) / 1000 <
                    this.appConfigService.emailVerificationResendInterval
            ) {
                throw new HTTPError({
                    statusCode: HttpStatusCode.TOO_MANY_REQUESTS,
                    message: 'Email verification resend interval not reached',
                });
            }

            await transaction.token.updateMany({
                where: {
                    userId: user.id,
                    type: TokenType.EMAIL_VERIFICATION,
                },
                data: {
                    valid: false,
                },
            });
            await transaction.token.create({
                data: {
                    userId: user.id,
                    hashedSecret: this.jwtService.getSha256Hash(secret),
                    type: TokenType.EMAIL_VERIFICATION,
                    expiresAt,
                },
            });
        });

        this.mailService.sendEmailConfirmationEmail(user, token);
    }
}
