// @ts-check
import { defineConfig } from 'eslint/config';
import baseConfig from './base.config.mjs';

export default defineConfig(...baseConfig, {
    rules: {
        'no-restricted-imports': [
            'error',
            {
                patterns: ['.*'],
            },
        ],
    },
});
