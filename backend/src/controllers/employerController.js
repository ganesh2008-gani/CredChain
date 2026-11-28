import crypto from 'node:crypto';
import { getDb } from '../db/database.js';
import { verifyCertificateOnChain } from '../services/blockchainService.js';
import { calculateSha256Hash } from '../utils/certificatePdf.js';

function sanitizeCodeInput(raw) {
  return String(raw || '').trim().toUpperCase();
}

function extractCertificateCode(certificateCode, qrPayload) {
  if (certificateCode && String(certificateCode).trim()) {
    return sanitizeCodeInput(certificateCode);
  }
  const rawQr = String(qrPayload || '').trim();
  if (!rawQr) return '';

  try {
    const parsed = JSON.parse(rawQr);
    if (parsed?.certificateCode || parsed?.certificateId) {
      return sanitizeCodeInput(parsed.certificateCode || parsed.certificateId);
    }
  } catch {
    // Not JSON; check URL or raw token
  }

  const match = rawQr.match(/(?:cert|certificate|id)=([A-Za-z0-9_-]+)/i);
  if (match?.[1]) {
    return sanitizeCodeInput(match[1]);
  }

  return sanitizeCodeInput(rawQr);
}

function ensureEmployerProfile(db, user) {
  let employer = db
    .prepare('SELECT * FROM employers WHERE user_id = ?')
    .get(user.id);

  if (!employer) {
    const now = new Date().toISOString();
    const id = `emp_${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(
      `INSERT INTO employers (
        id, user_id, company_name, company_email, industry, company_address,
        recruiter_name, recruiter_title, recruiter_phone, notify_on_pending_update,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
    ).run(
      id,
      user.id,
      'Employer Organization',
      user.email,
      'Technology & Hiring',
      '',
      user.fullName,
      user.title || 'Recruiter',
      '',
      now,
      now
    );
    employer = db.prepare('SELECT * FROM employers WHERE id = ?').get(id);
  }

  return employer;
}

/**
 * GET /api/employer/overview
 */
export function getEmployerOverview(req, res) {
  const db = getDb();
  const employer = ensureEmployerProfile(db, req.user);

  const statsRow = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN result_status IN ('verified', 'VERIFIED') THEN 1 ELSE 0 END) AS verified,
         SUM(CASE WHEN result_status IN ('invalid', 'revoked', 'not_found', 'INVALID_HASH', 'REVOKED', 'NOT_FOUND', 'BLOCKCHAIN_ERROR') THEN 1 ELSE 0 END) AS failed,
         SUM(CASE WHEN result_status IN ('pending', 'PENDING_BLOCKCHAIN') THEN 1 ELSE 0 END) AS pending,
         SUM(CASE WHEN result_status IN ('revoked', 'REVOKED') THEN 1 ELSE 0 END) AS revoked,
         SUM(CASE WHEN result_status IN ('invalid', 'INVALID_HASH') THEN 1 ELSE 0 END) AS invalid,
         SUM(CASE WHEN result_status IN ('not_found', 'NOT_FOUND') THEN 1 ELSE 0 END) AS notFound,
         SUM(CASE WHEN result_status = 'BLOCKCHAIN_ERROR' THEN 1 ELSE 0 END) AS blockchainError
       FROM verification_logs
       WHERE employer_user_id = ?`
    )
    .get(req.user.id);

  const recentLogs = db
    .prepare(
      `SELECT id, certificate_code, candidate_name, institution_name, result_status, verification_method, notes, verified_at
       FROM verification_logs
       WHERE employer_user_id = ?
       ORDER BY verified_at DESC
       LIMIT 6`
    )
    .all(req.user.id);

  return res.status(200).json({
    status: 'ok',
    overview: {
      employer: {
        id: employer.id,
        companyName: employer.company_name,
        recruiterName: employer.recruiter_name,
      },
      metrics: {
        totalRequests: statsRow?.total || 0,
        successfulVerifications: statsRow?.verified || 0,
        failedVerifications: statsRow?.failed || 0,
        pendingRequests: statsRow?.pending || 0,
      },
      breakdown: {
        verified: statsRow?.verified || 0,
        pending: statsRow?.pending || 0,
        revoked: statsRow?.revoked || 0,
        invalid: statsRow?.invalid || 0,
        notFound: statsRow?.notFound || 0,
        blockchainError: statsRow?.blockchainError || 0,
      },
      recentActivity: recentLogs.map((row) => ({
        id: row.id,
        certificateCode: row.certificate_code,
        candidateName: row.candidate_name,
        institutionName: row.institution_name,
        resultStatus: row.result_status,
        verificationMethod: row.verification_method,
        notes: row.notes,
        verifiedAt: row.verified_at,
      })),
    },
  });
}

/**
 * GET /api/employer/candidates
 */
export function searchCandidates(req, res) {
  const db = getDb();
  const { search = '' } = req.query;
  const q = String(search).trim().toLowerCase();

  const params = [];
  let whereClause = '';
  if (q) {
    const pattern = `%${q}%`;
    whereClause = `
      WHERE LOWER(s.full_name) LIKE ?
         OR LOWER(s.student_code) LIKE ?
         OR LOWER(COALESCE(c.certificate_code, '')) LIKE ?
    `;
    params.push(pattern, pattern, pattern);
  }

  const rows = db
    .prepare(
      `SELECT DISTINCT
         s.id,
         s.student_code,
         s.full_name,
         s.email,
         s.department,
         s.course,
         s.graduation_year,
         i.name AS institution_name,
         i.code AS institution_code,
         COALESCE(sc.consent_status, 'restricted') AS consent_status
       FROM students s
       JOIN institutions i ON i.id = s.institution_id
       LEFT JOIN certificates c ON c.student_id = s.id
       LEFT JOIN student_consents sc ON sc.student_id = s.id
       ${whereClause}
       ORDER BY s.full_name ASC`
    )
    .all(...params);

  const candidates = rows.map((row) => {
    const consentGranted = row.consent_status === 'granted';
    const certs = consentGranted
      ? db
          .prepare(
            `SELECT id, certificate_code, certificate_type, degree_title, graduation_date, grade, status, blockchain_status
             FROM certificates
             WHERE student_id = ?
             ORDER BY issued_at DESC`
          )
          .all(row.id)
      : [];

    return {
      id: row.id,
      studentCode: row.student_code,
      fullName: row.full_name,
      institutionName: row.institution_name,
      institutionCode: row.institution_code,
      consentStatus: row.consent_status,
      consentGranted,
      email: consentGranted ? row.email : 'Protected (Consent Required)',
      department: consentGranted ? row.department : 'Protected',
      course: consentGranted ? row.course : 'Protected until candidate grants consent',
      graduationYear: consentGranted ? row.graduation_year : null,
      certificates: certs.map((c) => ({
        id: c.id,
        certificateCode: c.certificate_code,
        certificateType: c.certificate_type,
        degreeTitle: c.degree_title,
        graduationDate: c.graduation_date,
        grade: c.grade,
        status: c.status,
        blockchainStatus: c.blockchain_status,
      })),
    };
  });

  return res.status(200).json({
    status: 'ok',
    candidates,
  });
}

/**
 * GET /api/employer/candidates/:id
 */
export function getCandidateProfile(req, res) {
  const db = getDb();
  const { id } = req.params;

  const row = db
    .prepare(
      `SELECT
         s.*,
         i.name AS institution_name,
         i.code AS institution_code,
         i.accreditation_info,
         COALESCE(sc.consent_status, 'restricted') AS consent_status
       FROM students s
       JOIN institutions i ON i.id = s.institution_id
       LEFT JOIN student_consents sc ON sc.student_id = s.id
       WHERE s.id = ?`
    )
    .get(id);

  if (!row) {
    return res.status(404).json({
      status: 'error',
      message: 'Candidate not found.',
    });
  }

  if (row.consent_status !== 'granted') {
    return res.status(403).json({
      status: 'error',
      consentRequired: true,
      consentStatus: row.consent_status,
      message:
        'Candidate has not granted consent to share full academic records.',
      candidateSummary: {
        id: row.id,
        studentCode: row.student_code,
        fullName: row.full_name,
        institutionName: row.institution_name,
        consentStatus: row.consent_status,
      },
    });
  }

  const certificates = db
    .prepare(
      `SELECT id, certificate_code, certificate_type, degree_title, department,
              graduation_date, grade, status, blockchain_status, issued_at
       FROM certificates
       WHERE student_id = ?
       ORDER BY issued_at DESC`
    )
    .all(row.id);

  return res.status(200).json({
    status: 'ok',
    candidate: {
      id: row.id,
      studentCode: row.student_code,
      fullName: row.full_name,
      email: row.email,
      department: row.department,
      course: row.course,
      graduationYear: row.graduation_year,
      institutionName: row.institution_name,
      institutionCode: row.institution_code,
      accreditationInfo: row.accreditation_info,
      consentStatus: row.consent_status,
      certificates: certificates.map((c) => ({
        id: c.id,
        certificateCode: c.certificate_code,
        certificateType: c.certificate_type,
        degreeTitle: c.degree_title,
        department: c.department,
        graduationDate: c.graduation_date,
        grade: c.grade,
        status: c.status,
        blockchainStatus: c.blockchain_status,
        issuedAt: c.issued_at,
      })),
    },
  });
}

/**
 * POST /api/employer/candidates/:id/consent-request
 */
export function requestCandidateConsent(req, res) {
  const db = getDb();
  const { id } = req.params;

  const student = db.prepare('SELECT id, full_name FROM students WHERE id = ?').get(id);
  if (!student) {
    return res.status(404).json({
      status: 'error',
      message: 'Candidate not found.',
    });
  }

  const existing = db
    .prepare('SELECT * FROM student_consents WHERE student_id = ?')
    .get(id);

  if (existing?.consent_status === 'granted') {
    return res.status(200).json({
      status: 'ok',
      consentStatus: 'granted',
      message: `${student.full_name} has already granted academic record consent.`,
    });
  }

  const now = new Date().toISOString();
  if (existing) {
    db.prepare(
      `UPDATE student_consents
       SET consent_status = 'pending', requested_by_employer_id = ?, updated_at = ?
       WHERE student_id = ?`
    ).run(req.user.id, now, id);
  } else {
    db.prepare(
      `INSERT INTO student_consents (id, student_id, consent_status, requested_by_employer_id, updated_at)
       VALUES (?, ?, 'pending', ?, ?)`
    ).run(`con_${crypto.randomUUID().slice(0, 8)}`, id, req.user.id, now);
  }

  return res.status(200).json({
    status: 'ok',
    consentStatus: 'pending',
    message: `Consent request recorded for ${student.full_name}. Academic records remain protected until approved.`,
  });
}

/**
 * POST /api/employer/verify
 * Supports Certificate ID / QR verification AND optional uploaded certificate file SHA-256 verification.
 * Always validates against CredChainRegistry before returning VERIFIED.
 */
export async function verifyCertificate(req, res) {
  const db = getDb();
  const {
    certificateCode,
    qrPayload,
    expectedCandidateName = '',
    method = 'certificate_id',
    fileBase64 = '',
    fileName = '',
  } = req.body || {};

  const code = extractCertificateCode(certificateCode, qrPayload);
  const now = new Date().toISOString();
  const verificationMethod = method === 'qr_scan' ? 'qr_scan' : 'certificate_id';
  const logId = `ver_${crypto.randomUUID().slice(0, 8)}`;

  if (!code || !/^[A-Z0-9-]{6,64}$/.test(code)) {
    const notes =
      'Invalid certificate identifier format. Provide a valid CredChain Certificate ID or QR payload.';
    db.prepare(
      `INSERT INTO verification_logs (
        id, employer_user_id, certificate_id, certificate_code, candidate_name,
        institution_name, result_status, verification_method, notes, verified_at
      ) VALUES (?, ?, NULL, ?, ?, 'Unknown', 'NOT_FOUND', ?, ?, ?)`
    ).run(
      logId,
      req.user.id,
      code || 'INVALID_INPUT',
      String(expectedCandidateName || '').trim() || 'Unspecified',
      verificationMethod,
      notes,
      now
    );

    return res.status(200).json({
      status: 'ok',
      verification: {
        logId,
        resultStatus: 'NOT_FOUND',
        certificateCode: code || '',
        blockchainVerified: false,
        fileIntegrityChecked: false,
        verificationMode: 'record_or_qr',
        verificationBasis: 'Format validation failed',
        message: notes,
        verifiedAt: now,
      },
    });
  }

  const record = db
    .prepare(
      `SELECT
         c.*,
         s.student_code,
         s.full_name AS student_name,
         s.email AS student_email,
         i.official_email AS institution_email,
         i.accreditation_info,
         i.wallet_address AS institution_wallet_address,
         COALESCE(sc.consent_status, 'restricted') AS consent_status
       FROM certificates c
       JOIN students s ON s.id = c.student_id
       JOIN institutions i ON i.id = c.institution_id
       LEFT JOIN student_consents sc ON sc.student_id = s.id
       WHERE UPPER(c.certificate_code) = ?`
    )
    .get(code);

  if (!record) {
    const notFoundNotes = `No credential matching "${code}" exists in the CredChain institution registry.`;
    db.prepare(
      `INSERT INTO verification_logs (
        id, employer_user_id, certificate_id, certificate_code, candidate_name,
        institution_name, result_status, verification_method, notes, verified_at
      ) VALUES (?, ?, NULL, ?, ?, 'Not Found', 'NOT_FOUND', ?, ?, ?)`
    ).run(
      logId,
      req.user.id,
      code,
      String(expectedCandidateName || '').trim() || 'Unknown Candidate',
      verificationMethod,
      notFoundNotes,
      now
    );

    return res.status(200).json({
      status: 'ok',
      verification: {
        logId,
        resultStatus: 'NOT_FOUND',
        certificateCode: code,
        blockchainVerified: false,
        fileIntegrityChecked: false,
        verificationMode: 'record_or_qr',
        verificationBasis: 'Database registry lookup',
        message: notFoundNotes,
        verifiedAt: now,
      },
    });
  }

  // Calculate uploaded file SHA-256 strictly on the backend (never trust frontend hashes)
  const hasUploadedFile = Boolean(fileBase64 && String(fileBase64).trim());
  let uploadedFileHash = '';
  if (hasUploadedFile) {
    try {
      const base64Clean = String(fileBase64).includes(',')
        ? String(fileBase64).split(',')[1]
        : String(fileBase64);
      const normalizedBase64 = base64Clean.replace(/\s+/g, '');
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalizedBase64)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid base64 encoding for uploaded certificate file.',
        });
      }
      const fileBuffer = Buffer.from(normalizedBase64, 'base64');
      if (fileBuffer.length === 0) {
        return res.status(400).json({
          status: 'error',
          message: 'Uploaded certificate file is empty.',
        });
      }
      if (fileBuffer.length > 5 * 1024 * 1024) {
        return res.status(400).json({
          status: 'error',
          message: 'Uploaded certificate file must not exceed 5 MB.',
        });
      }
      uploadedFileHash = calculateSha256Hash(fileBuffer);
    } catch {
      return res.status(400).json({
        status: 'error',
        message: 'Unable to decode uploaded certificate file.',
      });
    }
  }

  const consentGranted = record.consent_status === 'granted';
  const expectedNameClean = String(expectedCandidateName || '').trim().toLowerCase();
  const verificationMode = hasUploadedFile ? 'file_and_record' : 'record_or_qr';

  let resultStatus = 'PENDING_BLOCKCHAIN';
  let blockchainVerified = false;
  let verificationBasis = 'Database & Blockchain Registry Verification';
  let message = '';

  const buildCertificatePayload = () => ({
    candidateName: record.student_name,
    studentCode: record.student_code,
    candidateEmail: consentGranted
      ? record.student_email
      : 'Protected (Consent Required)',
    consentGranted,
    certificateType: record.certificate_type,
    degreeTitle: record.degree_title,
    department: record.department,
    institutionName: record.institution_name,
    institutionEmail: record.institution_email,
    accreditationInfo: record.accreditation_info,
    graduationDate: record.graduation_date,
    issuedAt: record.issued_at,
    grade: consentGranted ? record.grade : 'Protected (Consent Required)',
    databaseStatus: record.status,
    blockchainStatus: record.blockchain_status,
    txHash: record.blockchain_tx_hash || '',
    networkId: record.blockchain_network_id ?? null,
    contractAddress: record.contract_address || '',
    issuerWalletAddress: record.issuer_wallet_address || '',
    revokedReason: record.revoked_reason,
    revokedAt: record.revoked_at,
  });

  // 1. Candidate identity cross-check
  if (
    expectedNameClean &&
    record.student_name.trim().toLowerCase() !== expectedNameClean
  ) {
    resultStatus = 'INVALID_HASH';
    verificationBasis = 'Candidate identity cross-check failed';
    message = `Identity mismatch: Certificate "${code}" does not belong to candidate "${expectedCandidateName.trim()}".`;
  } else if (record.status === 'revoked') {
    // 2. If anchored on-chain, also check contract state, otherwise revoked in DB
    if (record.blockchain_status === 'revoked_onchain' || record.blockchain_status === 'anchored') {
      const onChain = await verifyCertificateOnChain({
        certificateCode: record.certificate_code,
        documentHash: hasUploadedFile ? uploadedFileHash : record.document_hash,
      });
      if (!onChain.ok) {
        resultStatus = 'BLOCKCHAIN_ERROR';
        verificationBasis = 'Blockchain verification unavailable';
        message = `Certificate is marked revoked in the registry, and blockchain confirmation failed: ${onChain.error}`;
      } else {
        resultStatus = 'REVOKED';
        verificationBasis = onChain.isRevoked
          ? 'Confirmed Revoked On-Chain & in Database'
          : 'Revoked in Institution Database';
        message = `This credential was revoked by ${record.institution_name}. Reason: ${record.revoked_reason || 'Revoked by administrator.'}`;
      }
    } else {
      resultStatus = 'REVOKED';
      verificationBasis = 'Revoked in Institution Database';
      message = `This credential was revoked by ${record.institution_name}. Reason: ${record.revoked_reason || 'Revoked by administrator.'}`;
    }
  } else if (
    hasUploadedFile &&
    (!record.document_hash ||
      uploadedFileHash.toLowerCase() !== record.document_hash.toLowerCase())
  ) {
    // 3. File integrity mismatch against trusted stored hash
    resultStatus = 'INVALID_HASH';
    verificationBasis = 'Uploaded PDF SHA-256 mismatch';
    message = `File integrity mismatch for "${fileName || 'uploaded file'}": its SHA-256 hash does not match the trusted original certificate record. Note: scanned or re-exported PDFs have different file hashes even when visible content looks identical—verify by Certificate ID or QR code for record identity checks.`;
  } else if (record.status === 'pending' || record.blockchain_status !== 'anchored' || !record.document_hash) {
    // 4. Not yet confirmed on blockchain
    resultStatus = 'PENDING_BLOCKCHAIN';
    verificationBasis = 'Pending blockchain registration';
    message = `Credential "${code}" exists in the institution database (${record.status}) but has not yet been confirmed on the blockchain.`;
  } else {
    // 5. Call CredChainRegistry.verifyCertificate() on-chain
    const hashToCheck = hasUploadedFile ? uploadedFileHash : record.document_hash;
    const onChain = await verifyCertificateOnChain({
      certificateCode: record.certificate_code,
      documentHash: hashToCheck,
    });

    if (!onChain.ok) {
      resultStatus = 'BLOCKCHAIN_ERROR';
      verificationBasis = 'Blockchain RPC / contract verification failed';
      message = `Could not complete blockchain verification: ${onChain.error}`;
    } else if (!onChain.exists) {
      resultStatus = 'PENDING_BLOCKCHAIN';
      verificationBasis = 'Not yet registered on smart contract';
      message = `Credential "${code}" is marked issued in the database, but no matching record was found on-chain.`;
    } else if (onChain.isRevoked) {
      resultStatus = 'REVOKED';
      verificationBasis = 'Revoked on CredChainRegistry smart contract';
      message = `This credential is revoked on-chain by ${record.institution_name}.`;
    } else if (!onChain.hashMatches || !onChain.isValid) {
      resultStatus = 'INVALID_HASH';
      verificationBasis = 'On-chain SHA-256 hash mismatch';
      message =
        'Cryptographic hash mismatch on the smart contract. The provided certificate does not match the on-chain proof.';
    } else {
      // 6. Verify issuer matches expected authorized institution address
      const expectedIssuer =
        record.issuer_wallet_address || record.institution_wallet_address || '';
      if (
        expectedIssuer &&
        onChain.issuer.toLowerCase() !== expectedIssuer.toLowerCase()
      ) {
        resultStatus = 'INVALID_HASH';
        verificationBasis = 'Issuer wallet mismatch';
        message = `Issuer mismatch: on-chain issuer ${onChain.issuer} does not match expected institution wallet ${expectedIssuer}.`;
      } else {
        resultStatus = 'VERIFIED';
        blockchainVerified = true;
        verificationBasis = hasUploadedFile
          ? 'Blockchain + Uploaded PDF SHA-256 Verified'
          : 'Blockchain + Trusted Registry Record Verified';
        message = hasUploadedFile
          ? `Verified authentic certificate "${code}" and confirmed uploaded PDF SHA-256 matches on-chain proof.`
          : `Verified authentic certificate "${code}" on CredChainRegistry (record/QR check; upload the original issued PDF to also verify raw file bytes).`;
      }
    }
  }

  db.prepare(
    `INSERT INTO verification_logs (
      id, employer_user_id, certificate_id, certificate_code, candidate_name,
      institution_name, result_status, verification_method, notes, verified_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    logId,
    req.user.id,
    record.id,
    record.certificate_code,
    expectedNameClean && resultStatus === 'INVALID_HASH'
      ? String(expectedCandidateName || '').trim()
      : record.student_name,
    record.institution_name,
    resultStatus,
    verificationMethod,
    message,
    now
  );

  return res.status(200).json({
    status: 'ok',
    verification: {
      logId,
      resultStatus,
      certificateCode: record.certificate_code,
      blockchainVerified,
      fileIntegrityChecked: hasUploadedFile,
      verificationMode,
      verificationBasis,
      message,
      verifiedAt: now,
      certificate:
        resultStatus === 'INVALID_HASH' && expectedNameClean
          ? null
          : buildCertificatePayload(),
    },
  });
}

/**
 * GET /api/employer/history
 */
export function getVerificationHistory(req, res) {
  const db = getDb();
  const { status = 'all', search = '' } = req.query;

  const conditions = ['vl.employer_user_id = ?'];
  const params = [req.user.id];

  if (status && status !== 'all') {
    conditions.push('UPPER(vl.result_status) = UPPER(?)');
    params.push(status);
  }

  if (search && String(search).trim()) {
    const pattern = `%${String(search).trim().toLowerCase()}%`;
    conditions.push(
      '(LOWER(vl.candidate_name) LIKE ? OR LOWER(vl.certificate_code) LIKE ? OR LOWER(vl.institution_name) LIKE ?)'
    );
    params.push(pattern, pattern, pattern);
  }

  const rows = db
    .prepare(
      `SELECT
         vl.*,
         c.degree_title,
         c.certificate_type,
         c.graduation_date,
         c.issued_at,
         c.grade,
         c.status AS certificate_db_status,
         c.blockchain_status,
         c.blockchain_tx_hash,
         COALESCE(sc.consent_status, 'restricted') AS consent_status
       FROM verification_logs vl
       LEFT JOIN certificates c ON c.id = vl.certificate_id
       LEFT JOIN student_consents sc ON sc.student_id = c.student_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY vl.verified_at DESC`
    )
    .all(...params);

  return res.status(200).json({
    status: 'ok',
    history: rows.map((row) => {
      const consentGranted = row.consent_status === 'granted';
      return {
        id: row.id,
        certificateCode: row.certificate_code,
        candidateName: row.candidate_name,
        institutionName: row.institution_name,
        resultStatus: row.result_status,
        verificationMethod: row.verification_method,
        notes: row.notes,
        verifiedAt: row.verified_at,
        details: row.certificate_id
          ? {
              degreeTitle: row.degree_title,
              certificateType: row.certificate_type,
              graduationDate: row.graduation_date,
              issuedAt: row.issued_at,
              grade: consentGranted ? row.grade : 'Protected (Consent Required)',
              certificateDbStatus: row.certificate_db_status,
              blockchainVerified: row.result_status === 'VERIFIED',
              blockchainStatus: row.blockchain_status,
              txHash: row.blockchain_tx_hash || '',
            }
          : null,
      };
    }),
  });
}

/**
 * GET /api/employer/profile
 */
export function getEmployerProfile(req, res) {
  const db = getDb();
  const employer = ensureEmployerProfile(db, req.user);

  return res.status(200).json({
    status: 'ok',
    profile: {
      id: employer.id,
      companyName: employer.company_name,
      companyEmail: employer.company_email,
      industry: employer.industry,
      companyAddress: employer.company_address,
      recruiterName: employer.recruiter_name,
      recruiterTitle: employer.recruiter_title,
      recruiterPhone: employer.recruiter_phone,
      notifyOnPendingUpdate: Boolean(employer.notify_on_pending_update),
      accountEmail: req.user.email,
      role: req.user.role,
    },
  });
}

/**
 * PUT /api/employer/profile
 */
export function updateEmployerProfile(req, res) {
  const db = getDb();
  const existing = ensureEmployerProfile(db, req.user);

  const {
    companyName = existing.company_name,
    companyEmail = existing.company_email,
    industry = existing.industry,
    companyAddress = existing.company_address,
    recruiterName = existing.recruiter_name,
    recruiterTitle = existing.recruiter_title,
    recruiterPhone = existing.recruiter_phone,
    notifyOnPendingUpdate = Boolean(existing.notify_on_pending_update),
  } = req.body || {};

  if (
    !String(companyName).trim() ||
    !String(companyEmail).trim() ||
    !String(recruiterName).trim()
  ) {
    return res.status(400).json({
      status: 'error',
      message: 'Company name, company email, and recruiter name are required.',
    });
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE employers
     SET company_name = ?, company_email = ?, industry = ?, company_address = ?,
         recruiter_name = ?, recruiter_title = ?, recruiter_phone = ?,
         notify_on_pending_update = ?, updated_at = ?
     WHERE user_id = ?`
  ).run(
    String(companyName).trim(),
    String(companyEmail).trim().toLowerCase(),
    String(industry || '').trim(),
    String(companyAddress || '').trim(),
    String(recruiterName).trim(),
    String(recruiterTitle || '').trim(),
    String(recruiterPhone || '').trim(),
    notifyOnPendingUpdate ? 1 : 0,
    now,
    req.user.id
  );

  db.prepare(
    `UPDATE users SET full_name = ?, title = ?, updated_at = ? WHERE id = ?`
  ).run(
    String(recruiterName).trim(),
    String(recruiterTitle || '').trim(),
    now,
    req.user.id
  );

  const updated = db
    .prepare('SELECT * FROM employers WHERE user_id = ?')
    .get(req.user.id);

  return res.status(200).json({
    status: 'ok',
    profile: {
      id: updated.id,
      companyName: updated.company_name,
      companyEmail: updated.company_email,
      industry: updated.industry,
      companyAddress: updated.company_address,
      recruiterName: updated.recruiter_name,
      recruiterTitle: updated.recruiter_title,
      recruiterPhone: updated.recruiter_phone,
      notifyOnPendingUpdate: Boolean(updated.notify_on_pending_update),
      accountEmail: req.user.email,
      role: req.user.role,
    },
  });
}
