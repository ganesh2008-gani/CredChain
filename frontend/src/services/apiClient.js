const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

/**
 * Perform a JSON request against the CredChain backend API.
 * @param {string} path - API path relative to VITE_API_BASE_URL.
 * @param {RequestInit} [options] - Optional fetch configuration.
 * @returns {Promise<any>} Parsed JSON payload.
 */
async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`Request failed (${response.status} ${response.statusText})`);
  }

  return response.json();
}

export function fetchHealthStatus() {
  return request('/health');
}
