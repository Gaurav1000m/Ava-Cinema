/**
 * Utility functions for application security and data sanitization.
 */

/**
 * Sanitizes a string input to prevent basic injection or malicious patterns.
 * While React Native is generally immune to XSS, sanitization is good practice
 * for data being sent to backends or stored locally.
 */
export const sanitizeInput = (input: string): string => {
  if (!input) return '';
  // Remove script tags and potentially dangerous HTML characters
  return input
    .replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gim, '')
    .replace(/[<>]/g, '')
    .trim();
};

/**
 * Validates if a string is a potentially malicious pattern.
 */
export const isSafeInput = (input: string): boolean => {
  const dangerousPatterns = [
    /javascript:/i,
    /data:/i,
    /vbscript:/i,
    /onload=/i,
    /onerror=/i
  ];
  return !dangerousPatterns.some(pattern => pattern.test(input));
};

/**
 * Basic rate limiting helper (client-side)
 */
const requestLog = new Map<string, number[]>();

export const checkRateLimit = (key: string, limit = 10, window = 60000): boolean => {
  const now = Date.now();
  const timestamps = requestLog.get(key) || [];
  
  // Filter timestamps within the window
  const validTimestamps = timestamps.filter(ts => now - ts < window);
  
  if (validTimestamps.length >= limit) {
    return false;
  }
  
  validTimestamps.push(now);
  requestLog.set(key, validTimestamps);
  return true;
};
