// @ts-check

import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import { reactRefresh } from 'eslint-plugin-react-refresh';
import baseConfig from './base.config.mjs';

export default defineConfig(...baseConfig, reactHooks.configs.flat['recommended-latest'], {
    plugins: { 'react-refresh': reactRefresh.plugin },
    settings: {
        react: {
            version: 'detect',
        },
    },
    rules: {
        'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
        'no-restricted-imports': [
            'error',
            {
                patterns: ['.*'],
            },
        ],
    },
});
