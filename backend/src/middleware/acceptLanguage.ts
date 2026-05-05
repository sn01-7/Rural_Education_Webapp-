import { Request, Response, NextFunction } from 'express';

// Extend Express Request to carry detected language
declare global {
  namespace Express {
    interface Request {
      lang?: string;
    }
  }
}

/**
 * Reads Accept-Language header and sets req.lang.
 * Defaults to 'en'.
 */
export const acceptLanguage = (req: Request, _res: Response, next: NextFunction): void => {
  const header = req.headers['accept-language'] || '';
  // Pick the first language tag, strip quality values
  const first = header.split(',')[0]?.split(';')[0]?.trim() || 'en';
  req.lang = first || 'en';
  next();
};
