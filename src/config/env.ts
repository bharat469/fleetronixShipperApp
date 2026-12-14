declare const process: { env: Record<string, string | undefined> };

/**
 * Environment Configuration
 * Centralized API endpoints and environment settings.
 */
export const ENV = {
  API_HOST: (typeof process !== 'undefined' && process.env?.API_HOST) || 'http://163.128.208.107:8009',
  BASE_URL: (typeof process !== 'undefined' && process.env?.API_BASE_URL) || 'http://163.128.208.107:8009/api',
  GOOGLE_MAPS_API_KEY:
    (typeof process !== 'undefined' && process.env?.GOOGLE_MAPS_API_KEY) ||
    'AIzaSyBcL8DaOZAjjld12wQXthBOKqs-tQV8XiU',
};

export default ENV;


