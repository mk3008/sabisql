/**
 * Security middleware for Express server
 * Implements additional security measures beyond helmet
 */

import { Request, Response, NextFunction } from 'express';

// Custom security middleware
export const securityMiddleware = (
  req: Request, 
  res: Response, 
  next: NextFunction
): void => {
  // Remove server identification
  res.removeHeader('X-Powered-By');
  
  // Add security headers
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Prevent caching of sensitive API responses
  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
  
  next();
};

// Request validation middleware
export const validateRequest = (
  req: Request, 
  res: Response, 
  next: NextFunction
): void => {
  // Basic request size validation
  if (req.headers['content-length']) {
    const contentLength = parseInt(req.headers['content-length']);
    if (contentLength > 10 * 1024 * 1024) { // 10MB limit
      res.status(413).json({ error: 'Request too large' });
      return;
    }
  }
  
  // Validate content type for POST/PUT requests
  if (['POST', 'PUT'].includes(req.method)) {
    const contentType = req.headers['content-type'];
    if (!contentType || !contentType.includes('application/json')) {
      res.status(400).json({ 
        error: 'Content-Type must be application/json' 
      });
      return;
    }
  }
  
  next();
};