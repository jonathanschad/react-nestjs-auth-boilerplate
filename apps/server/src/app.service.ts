import { Language } from '@boilerplate/prisma';
import { Injectable } from '@nestjs/common';

import { loadPrivacyPolicies } from '@/assets/privacy-policy';

@Injectable()
export class AppService {
    private readonly privacyPolicies = loadPrivacyPolicies();

    getPrivacyPolicy(language: Language): string {
        return this.privacyPolicies.get(language) ?? this.privacyPolicies.get(Language.EN) ?? '';
    }
}
