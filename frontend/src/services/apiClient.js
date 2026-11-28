const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

/**
 * Perform a JSON request against the CredChain backend API.
 * @param {string} path - API path relative to VITE_API_BASE_URL.
 * @param {RequestInit & { token?: string }} [options] - Fetch options + optional Bearer token.
 * @returns {Promise<any>} Parsed JSON payload.
 */
async function request(path, options = {}) {
  const { token, headers: customHeaders, ...restOptions } = options;

  const headers = {
    'Content-Type': 'application/json',
    ...customHeaders,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers,
    ...restOptions,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload?.message ||
      `Request failed (${response.status} ${response.statusText})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return payload;
}

export function fetchHealthStatus() {
  return request('/health');
}

// Auth APIs
export function loginUser(credentials) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export function registerUser(payload) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentUser(token) {
  return request('/auth/me', { token });
}

// Institution APIs
export function fetchInstitutionOverview(token) {
  return request('/institution/overview', { token });
}

export function fetchInstitutionStudents(token, filters = {}) {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.department && filters.department !== 'all') {
    params.set('department', filters.department);
  }
  if (filters.course && filters.course !== 'all') {
    params.set('course', filters.course);
  }
  const qs = params.toString();
  return request(`/institution/students${qs ? `?${qs}` : ''}`, { token });
}

export function fetchInstitutionStudentDetails(token, studentId) {
  return request(`/institution/students/${studentId}`, { token });
}

export function createInstitutionStudent(token, payload) {
  return request('/institution/students', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function updateInstitutionStudent(token, studentId, payload) {
  return request(`/institution/students/${studentId}`, {
    method: 'PUT',
    token,
    body: JSON.stringify(payload),
  });
}

export function fetchInstitutionCertificates(token, filters = {}) {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== 'all') {
    params.set('status', filters.status);
  }
  if (filters.search) params.set('search', filters.search);
  const qs = params.toString();
  return request(`/institution/certificates${qs ? `?${qs}` : ''}`, { token });
}

export function fetchInstitutionCertificateDetails(token, certificateId) {
  return request(`/institution/certificates/${certificateId}`, { token });
}

export function issueInstitutionCertificate(token, payload) {
  return request('/institution/certificates', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function approvePendingCertificate(token, certificateId) {
  return request(`/institution/certificates/${certificateId}/issue`, {
    method: 'PATCH',
    token,
  });
}

export function revokeInstitutionCertificate(token, certificateId, reason) {
  return request(`/institution/certificates/${certificateId}/revoke`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ reason }),
  });
}

export function fetchInstitutionProfile(token) {
  return request('/institution/profile', { token });
}

export function updateInstitutionProfile(token, payload) {
  return request('/institution/profile', {
    method: 'PUT',
    token,
    body: JSON.stringify(payload),
  });
}

// Student APIs
export function fetchStudentCertificates(token) {
  return request('/student/certificates', { token });
}

export async function downloadStudentCertificatePdf(token, certificateId) {
  const response = await fetch(
    `${API_BASE_URL}/student/certificates/${encodeURIComponent(certificateId)}/pdf`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!response.ok) {
    throw new Error(`PDF download failed (${response.status})`);
  }
  return response.blob();
}

export function fetchInstitutionBlockchainStatus(token) {
  return request('/institution/blockchain-status', { token });
}

export function anchorInstitutionCertificate(token, certificateId) {
  return request(`/institution/certificates/${certificateId}/anchor`, {
    method: 'POST',
    token,
  });
}

export async function downloadInstitutionCertificatePdf(token, certificateId) {
  const response = await fetch(
    `${API_BASE_URL}/institution/certificates/${encodeURIComponent(certificateId)}/pdf`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!response.ok) {
    throw new Error(`PDF download failed (${response.status})`);
  }
  return response.blob();
}

// Employer APIs
export function fetchEmployerOverview(token) {
  return request('/employer/overview', { token });
}

export function searchEmployerCandidates(token, search = '') {
  const qs = search ? `?search=${encodeURIComponent(search)}` : '';
  return request(`/employer/candidates${qs}`, { token });
}

export function fetchEmployerCandidateProfile(token, candidateId) {
  return request(`/employer/candidates/${candidateId}`, { token });
}

export function requestEmployerCandidateConsent(token, candidateId) {
  return request(`/employer/candidates/${candidateId}/consent-request`, {
    method: 'POST',
    token,
  });
}

export function verifyEmployerCertificate(token, payload) {
  return request('/employer/verify', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function fetchEmployerHistory(token, filters = {}) {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== 'all') {
    params.set('status', filters.status);
  }
  if (filters.search) params.set('search', filters.search);
  const qs = params.toString();
  return request(`/employer/history${qs ? `?${qs}` : ''}`, { token });
}

export function fetchEmployerProfile(token) {
  return request('/employer/profile', { token });
}

export function updateEmployerProfile(token, payload) {
  return request('/employer/profile', {
    method: 'PUT',
    token,
    body: JSON.stringify(payload),
  });
}

// Admin APIs
export function fetchAdminOverview(token) {
  return request('/admin/overview', { token });
}

export function authorizeInstitutionWallet(token, payload) {
  return request('/admin/institutions/authorize', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function revokeInstitutionWallet(token, payload) {
  return request('/admin/institutions/revoke', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function emergencyRevokeCertificate(token, payload) {
  return request('/admin/certificates/emergency-revoke', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}
