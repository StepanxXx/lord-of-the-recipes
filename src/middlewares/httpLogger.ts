import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { pinoHttp } from 'pino-http';

import logger from '../config/logger.js';

const REQUEST_ID_HEADER = 'x-request-id';
const VALID_REQUEST_ID_PATTERN = /^[\x21-\x7e]{1,128}$/;

const extractValidRequestId = (req: IncomingMessage): string | undefined => {
  const headerValue = req.headers[REQUEST_ID_HEADER];
  if (typeof headerValue !== 'string') {
    return undefined;
  }

  const trimmed = headerValue.trim();
  if (!trimmed || !VALID_REQUEST_ID_PATTERN.test(trimmed)) {
    return undefined;
  }

  return trimmed;
};

const getPathname = (url?: string): string => (url ?? '').split('?')[0];

const httpLogger = pinoHttp({
  logger,
  genReqId(req: IncomingMessage, res: ServerResponse) {
    const requestId = extractValidRequestId(req) ?? randomUUID();
    res.setHeader('X-Request-Id', requestId);
    return requestId;
  },
  autoLogging: {
    ignore: (req: IncomingMessage) => getPathname(req.url) === '/api/health',
  },
  customLogLevel(_req: IncomingMessage, res: ServerResponse, err?: Error) {
    if (res.statusCode >= 500 || err) {
      return 'error';
    }

    if (res.statusCode >= 400) {
      return 'warn';
    }

    return 'info';
  },
});

export default httpLogger;
