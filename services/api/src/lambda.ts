import { streamHandle } from '@hono/aws-lambda';
import { apiApp } from './app';

export const handler = streamHandle(apiApp);
