import { createReadStream, readdirSync } from 'node:fs';
import path, { dirname } from 'node:path';
import { Logger } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import mime from 'mime-types';

const logger = new Logger('FrontendMiddleware');

const rootDir = path.resolve(dirname(process.argv[1]), 'public');
const resolvePath = (file: string) => path.resolve(rootDir, file);

const readStaticFiles = () => {
    try {
        return readdirSync(rootDir).map((file) => `/${file}`);
    } catch (error) {
        if (process.env.NODE_ENV === 'production') {
            logger.error({ err: error }, `Error reading static files from ${rootDir}`);
        }
        return [];
    }
};

export const createServeFrontendMiddleware = () => {
    const staticFiles = readStaticFiles();

    return (req: FastifyRequest['raw'], res: FastifyReply['raw'], next: () => void) => {
        const { url } = req;

        if (url?.startsWith('/api')) {
            return next();
        } else {
            let filename = 'index.html';
            if (url && staticFiles.some((file) => url.startsWith(file))) {
                filename = url.replace('/', '');
            }
            const filePath = resolvePath(filename);

            const contentType = mime.lookup(filePath) || 'text/html';
            res.setHeader('Content-Type', contentType);

            const fileStream = createReadStream(filePath);
            fileStream.pipe(res);

            // Handle errors in reading the file
            fileStream.on('error', (err) => {
                logger.error({ err }, 'Error loading frontend');
                res.statusCode = 500;
                res.end('Error loading frontend');
            });
            return;
        }
    };
};
