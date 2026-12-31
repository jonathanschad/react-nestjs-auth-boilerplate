import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import de from '@/i18n/de';
import en from '@/i18n/en';

const AVAILABLE_LANGUAGES = ['en', 'de'];
const LANGUAGE_STORAGE_KEY = 'user-language';

const getUserLanguage = () => {
    // First, check if we have a stored language preference
    // i18next before v27 stored it in upper case
    const storedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY)?.toLowerCase();
    if (storedLanguage && AVAILABLE_LANGUAGES.includes(storedLanguage)) {
        return storedLanguage;
    }

    // Otherwise, try to detect from browser
    const userLang = navigator.language.toLowerCase();

    for (const lang of AVAILABLE_LANGUAGES) {
        if (userLang.startsWith(lang)) {
            return lang;
        }
    }
    return 'en';
};

await i18n
    .use(initReactI18next) // passes i18n down to react-i18next
    .init({
        resources: {
            en,
            de,
        },
        lng: getUserLanguage(), // if you're using a language detector, do not define the lng option
        fallbackLng: 'en',

        interpolation: {
            escapeValue: false, // react already safes from xss => https://www.i18next.com/translation-function/interpolation#unescape
        },
    });

// Listen for language changes and store them in localStorage
i18n.on('languageChanged', (lng: string) => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
});

export default i18n;
