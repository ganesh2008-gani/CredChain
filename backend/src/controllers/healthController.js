import env from '../config/env.js';

/**
 * Return API service health and environment status.
 */
export function getHealthStatus(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'CredChain Backend API',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
}
