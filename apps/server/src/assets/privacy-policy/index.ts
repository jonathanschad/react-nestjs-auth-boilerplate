import fs from 'node:fs';
import path from 'node:path';
import { Language } from '@boilerplate/prisma';
import { Logger } from '@nestjs/common';

const logger = new Logger('PrivacyPolicy');

const privacyPolicyFilesPath = path.join(__dirname, 'files');

export const loadPrivacyPolicies = () => {
    const privacyPolicies = new Map<Language, string>();

    Object.values(Language).forEach((language) => {
        const filePath = path.join(privacyPolicyFilesPath, `${language.toLowerCase()}.md`);

        if (fs.existsSync(filePath)) {
            privacyPolicies.set(language, fs.readFileSync(filePath, 'utf8'));
        } else {
            logger.error(
                `Privacy policy file for language ${language} does not exist. Please ensure that the file ${filePath} exists. Also check the case of the language in the file name.`,
            );
        }
    });

    return privacyPolicies;
};
