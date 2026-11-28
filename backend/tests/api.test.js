import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import env from '../src/config/env.js';
import { initDatabase } from '../src/db/database.js';
import { seedDatabase } from '../src/db/seed.js';

let server;
let baseUrl;

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json();
  return { status: response.status, data };
}

before(async () => {
  // Isolate DB/RBAC unit tests from live developer .env blockchain settings
  env.contractAddress = '';
  env.institutionPrivateKey = '';
  env.adminPrivateKey = '';

  const db = initDatabase(':memory:');
  seedDatabase(db);

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}/api`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe('CredChain Backend Auth, RBAC & Institution APIs', () => {
  let pacificToken;
  let meridianToken;
  let studentToken;
  let employerToken;
  let adminToken;
  let createdStudentId;
  let createdCertId;

  it('health endpoint remains operational', async () => {
    const res = await api('/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
  });

  it('authenticates all 4 roles and rejects invalid credentials', async () => {
    const bad = await api('/auth/login', {
      method: 'POST',
      body: { email: 'registrar@pacifictech.edu', password: 'wrong' },
    });
    assert.equal(bad.status, 401);

    const p = await api('/auth/login', {
      method: 'POST',
      body: { email: 'registrar@pacifictech.edu', password: 'Pacific123!' },
    });
    assert.equal(p.status, 200);
    assert.equal(p.data.user.role, 'institution');
    pacificToken = p.data.token;

    const m = await api('/auth/login', {
      method: 'POST',
      body: { email: 'registrar@meridianuni.edu', password: 'Meridian123!' },
    });
    assert.equal(m.status, 200);
    meridianToken = m.data.token;

    const s = await api('/auth/login', {
      method: 'POST',
      body: { email: 'aarav.sharma@pacifictech.edu', password: 'Student123!' },
    });
    assert.equal(s.status, 200);
    assert.equal(s.data.user.role, 'student');
    studentToken = s.data.token;

    const e = await api('/auth/login', {
      method: 'POST',
      body: { email: 'hiring@northstarcloud.io', password: 'Employer123!' },
    });
    assert.equal(e.status, 200);
    assert.equal(e.data.user.role, 'employer');
    employerToken = e.data.token;

    const a = await api('/auth/login', {
      method: 'POST',
      body: { email: 'admin@credchain.io', password: 'Admin123!' },
    });
    assert.equal(a.status, 200);
    assert.equal(a.data.user.role, 'admin');
    adminToken = a.data.token;
  });

  it('enforces backend RBAC: blocks unauthenticated, student, employer, and admin from institution routes', async () => {
    const unauth = await api('/institution/overview');
    assert.equal(unauth.status, 401);

    const stuTry = await api('/institution/students', { token: studentToken });
    assert.equal(stuTry.status, 403);

    const empTry = await api('/institution/certificates', {
      method: 'POST',
      token: employerToken,
      body: { studentId: 'stu_1' },
    });
    assert.equal(empTry.status, 403);

    const admTry = await api('/institution/profile', { token: adminToken });
    assert.equal(admTry.status, 403);
  });

  it('enforces strict tenant isolation between institutions', async () => {
    // Pacific institution cannot access Meridian student stu_m1
    const crossStudent = await api('/institution/students/stu_m1', {
      token: pacificToken,
    });
    assert.equal(crossStudent.status, 404);

    // Pacific institution cannot revoke Meridian certificate cert_m1
    const crossCert = await api('/institution/certificates/cert_m1/revoke', {
      method: 'PATCH',
      token: pacificToken,
      body: { reason: 'Unauthorized attempt' },
    });
    assert.equal(crossCert.status, 404);

    // Meridian sees only its own 1 seeded student
    const meridianList = await api('/institution/students', {
      token: meridianToken,
    });
    assert.equal(meridianList.status, 200);
    assert.equal(meridianList.data.students.length, 1);
    assert.equal(meridianList.data.students[0].studentCode, 'MGU-2026-9001');
  });

  it('supports institution overview, student CRUD, search, and filtering', async () => {
    const overview = await api('/institution/overview', { token: pacificToken });
    assert.equal(overview.status, 200);
    assert.equal(overview.data.overview.metrics.totalStudents, 4);

    const created = await api('/institution/students', {
      method: 'POST',
      token: pacificToken,
      body: {
        fullName: 'Neha Kulkarni',
        studentCode: 'STU-2026-0999',
        email: 'neha.kulkarni@pacifictech.edu',
        department: 'Computer Science',
        course: 'B.Tech in Computer Science & Engineering',
        graduationYear: 2026,
      },
    });
    assert.equal(created.status, 201);
    createdStudentId = created.data.student.id;

    const updated = await api(`/institution/students/${createdStudentId}`, {
      method: 'PUT',
      token: pacificToken,
      body: {
        fullName: 'Neha R. Kulkarni',
        graduationYear: 2027,
      },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.student.fullName, 'Neha R. Kulkarni');
    assert.equal(updated.data.student.graduationYear, 2027);

    const searchRes = await api('/institution/students?search=0999&department=Computer%20Science', {
      token: pacificToken,
    });
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.students.length, 1);
  });

  it('issues, inspects, and revokes certificates while preserving blockchain_status = not_anchored', async () => {
    const issued = await api('/institution/certificates', {
      method: 'POST',
      token: pacificToken,
      body: {
        studentId: createdStudentId,
        certificateType: 'Degree Certificate',
        degreeTitle: 'B.Tech in Computer Science & Engineering',
        department: 'Computer Science',
        institutionName: 'Pacific Institute of Technology',
        graduationDate: '2027-05-20',
        grade: '9.40 CGPA',
        status: 'issued',
      },
    });
    assert.equal(issued.status, 201);
    assert.equal(issued.data.certificate.status, 'issued');
    assert.equal(issued.data.certificate.blockchainStatus, 'failed');
    assert.ok(issued.data.certificate.blockchainError.length > 0);
    assert.match(issued.data.certificate.certificateCode, /^CRED-PIT/);
    createdCertId = issued.data.certificate.id;

    const details = await api(`/institution/certificates/${createdCertId}`, {
      token: pacificToken,
    });
    assert.equal(details.status, 200);
    assert.equal(details.data.certificate.studentName, 'Neha R. Kulkarni');

    const revoked = await api(`/institution/certificates/${createdCertId}/revoke`, {
      method: 'PATCH',
      token: pacificToken,
      body: { reason: 'Test revocation check' },
    });
    assert.equal(revoked.status, 200);
    assert.equal(revoked.data.certificate.status, 'revoked');
    assert.equal(revoked.data.certificate.revokedReason, 'Test revocation check');
  });

  it('updates institution profile and allows authenticated students to fetch their DB certificates', async () => {
    const profRes = await api('/institution/profile', {
      method: 'PUT',
      token: pacificToken,
      body: {
        address: '425 Innovation Parkway, Bengaluru',
        adminTitle: 'Dean & Chief Registrar',
      },
    });
    assert.equal(profRes.status, 200);
    assert.equal(profRes.data.profile.address, '425 Innovation Parkway, Bengaluru');
    assert.equal(profRes.data.profile.administrator.title, 'Dean & Chief Registrar');

    const stuCerts = await api('/student/certificates', { token: studentToken });
    assert.equal(stuCerts.status, 200);
    assert.ok(stuCerts.data.certificates.length >= 1);
    assert.equal(stuCerts.data.certificates[0].blockchainStatus, 'not_anchored');
  });

  it('enforces employer RBAC: blocks student, institution, and admin from employer routes', async () => {
    const unauth = await api('/employer/overview');
    assert.equal(unauth.status, 401);

    const stuTry = await api('/employer/overview', { token: studentToken });
    assert.equal(stuTry.status, 403);

    const instTry = await api('/employer/candidates', { token: pacificToken });
    assert.equal(instTry.status, 403);

    const admTry = await api('/employer/verify', {
      method: 'POST',
      token: adminToken,
      body: { certificateCode: 'CRED-PIT-2026-849201' },
    });
    assert.equal(admTry.status, 403);
  });

  it('enforces candidate consent protection and supports employer candidate search', async () => {
    const overview = await api('/employer/overview', { token: employerToken });
    assert.equal(overview.status, 200);
    assert.ok(overview.data.overview.metrics.totalRequests >= 4);

    // Search consented candidate Aarav Sharma
    const searchConsented = await api('/employer/candidates?search=Aarav', {
      token: employerToken,
    });
    assert.equal(searchConsented.status, 200);
    assert.equal(searchConsented.data.candidates[0].consentGranted, true);
    assert.ok(searchConsented.data.candidates[0].certificates.length >= 1);

    // Full profile for consented candidate stu_1 succeeds
    const profileOk = await api('/employer/candidates/stu_1', {
      token: employerToken,
    });
    assert.equal(profileOk.status, 200);
    assert.equal(profileOk.data.candidate.studentCode, 'STU-2026-0419');

    // Restricted candidate stu_m1 hides private academic data & blocks full profile with 403
    const searchRestricted = await api('/employer/candidates?search=Kabir', {
      token: employerToken,
    });
    assert.equal(searchRestricted.status, 200);
    assert.equal(searchRestricted.data.candidates[0].consentGranted, false);
    assert.equal(searchRestricted.data.candidates[0].certificates.length, 0);

    const profileBlocked = await api('/employer/candidates/stu_m1', {
      token: employerToken,
    });
    assert.equal(profileBlocked.status, 403);
    assert.equal(profileBlocked.data.consentRequired, true);

    // Consent request transitions restricted -> pending
    const reqConsent = await api('/employer/candidates/stu_m1/consent-request', {
      method: 'POST',
      token: employerToken,
    });
    assert.equal(reqConsent.status, 200);
    assert.equal(reqConsent.data.consentStatus, 'pending');
  });

  it('verifies seeded unanchored/revoked/missing scenarios accurately without fake blockchain claims', async () => {
    // 1. Seeded issued DB record without blockchain registration -> PENDING_BLOCKCHAIN (never VERIFIED)
    const unanchored = await api('/employer/verify', {
      method: 'POST',
      token: employerToken,
      body: { certificateCode: 'CRED-PIT-2026-849201' },
    });
    assert.equal(unanchored.status, 200);
    assert.equal(unanchored.data.verification.resultStatus, 'PENDING_BLOCKCHAIN');
    assert.equal(unanchored.data.verification.blockchainVerified, false);

    // 2. QR scan payload on unanchored record -> PENDING_BLOCKCHAIN
    const qrUnanchored = await api('/employer/verify', {
      method: 'POST',
      token: employerToken,
      body: {
        method: 'qr_scan',
        qrPayload: JSON.stringify({ certificateCode: 'CRED-PIT-2026-410392' }),
      },
    });
    assert.equal(qrUnanchored.status, 200);
    assert.equal(qrUnanchored.data.verification.resultStatus, 'PENDING_BLOCKCHAIN');
    assert.equal(qrUnanchored.data.verification.blockchainVerified, false);

    // 3. Invalid (candidate name mismatch) -> INVALID_HASH
    const invalidMismatch = await api('/employer/verify', {
      method: 'POST',
      token: employerToken,
      body: {
        certificateCode: 'CRED-PIT-2026-849201',
        expectedCandidateName: 'Wrong Person Name',
      },
    });
    assert.equal(invalidMismatch.status, 200);
    assert.equal(invalidMismatch.data.verification.resultStatus, 'INVALID_HASH');

    // 4. Revoked -> REVOKED
    const revoked = await api('/employer/verify', {
      method: 'POST',
      token: employerToken,
      body: { certificateCode: 'CRED-PIT-2025-311009' },
    });
    assert.equal(revoked.status, 200);
    assert.equal(revoked.data.verification.resultStatus, 'REVOKED');

    // 5. Pending -> PENDING_BLOCKCHAIN
    const pending = await api('/employer/verify', {
      method: 'POST',
      token: employerToken,
      body: { certificateCode: 'CRED-PIT-2026-508114' },
    });
    assert.equal(pending.status, 200);
    assert.equal(pending.data.verification.resultStatus, 'PENDING_BLOCKCHAIN');

    // 6. Not Found -> NOT_FOUND
    const notFound = await api('/employer/verify', {
      method: 'POST',
      token: employerToken,
      body: { certificateCode: 'CRED-DOES-NOT-EXIST' },
    });
    assert.equal(notFound.status, 200);
    assert.equal(notFound.data.verification.resultStatus, 'NOT_FOUND');
  });

  it('returns employer verification history and updates employer profile', async () => {
    const hist = await api('/employer/history?status=PENDING_BLOCKCHAIN', {
      token: employerToken,
    });
    assert.equal(hist.status, 200);
    assert.ok(hist.data.history.length >= 2);

    const profUpdate = await api('/employer/profile', {
      method: 'PUT',
      token: employerToken,
      body: {
        industry: 'Cloud & AI Infrastructure',
        recruiterPhone: '+91 80 5555 1234',
      },
    });
    assert.equal(profUpdate.status, 200);
    assert.equal(profUpdate.data.profile.industry, 'Cloud & AI Infrastructure');
    assert.equal(profUpdate.data.profile.recruiterPhone, '+91 80 5555 1234');
  });
});
