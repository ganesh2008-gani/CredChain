import crypto from 'node:crypto';
import { getDb } from '../db/database.js';
import {
  getBlockchainStatus,
  issueCertificateOnChain,
  revokeCertificateOnChain,
} from '../services/blockchainService.js';
import {
  calculateSha256Hash,
  generateCertificatePdfBuffer,
} from '../utils/certificatePdf.js';

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

function isSafeHttpUrl(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function logActivity(db, institutionId, actorUserId, action, summary) {
  db.prepare(
    `INSERT INTO activity_logs (institution_id, actor_user_id, action, summary, created_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(institutionId, actorUserId, action, summary, new Date().toISOString());
}

function mapStudentRow(row) {
  return {
    id: row.id,
    institutionId: row.institution_id,
    studentCode: row.student_code,
    fullName: row.full_name,
    email: row.email,
    department: row.department,
    course: row.course,
    graduationYear: row.graduation_year,
    certificateCount: row.certificate_count ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCertificateRow(row) {
  return {
    id: row.id,
    certificateCode: row.certificate_code,
    institutionId: row.institution_id,
    studentId: row.student_id,
    studentCode: row.student_code ?? null,
    studentName: row.student_name ?? null,
    studentEmail: row.student_email ?? null,
    certificateType: row.certificate_type,
    degreeTitle: row.degree_title,
    department: row.department,
    institutionName: row.institution_name,
    graduationDate: row.graduation_date,
    grade: row.grade,
    status: row.status,
    blockchainStatus: row.blockchain_status,
    documentHash: row.document_hash || '',
    blockchainTxHash: row.blockchain_tx_hash || '',
    blockchainNetworkId: row.blockchain_network_id ?? null,
    blockchainBlockNumber: row.blockchain_block_number ?? null,
    contractAddress: row.contract_address || '',
    issuerWalletAddress: row.issuer_wallet_address || '',
    blockchainError: row.blockchain_error || '',
    blockchainRevocationTxHash: row.blockchain_revocation_tx_hash || '',
    revokedReason: row.revoked_reason,
    revokedAt: row.revoked_at,
    issuedAt: row.issued_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function generateCertificateCode(instCode) {
  const year = new Date().getFullYear();
  const suffix = Math.floor(100000 + Math.random() * 900000);
  const cleanCode = (instCode || 'INST').replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase();
  return `CRED-${cleanCode}-${year}-${suffix}`;
}

function fetchCertificateJoined(db, certId) {
  return db
    .prepare(
      `SELECT c.*, s.student_code, s.full_name AS student_name, s.email AS student_email
       FROM certificates c
       JOIN students s ON s.id = c.student_id
       WHERE c.id = ?`
    )
    .get(certId);
}

async function anchorCertificateRecord(db, certRow, actorUserId) {
  const mapped = mapCertificateRow(certRow);
  let docHash = mapped.documentHash;
  if (!docHash) {
    const pdfBuffer = generateCertificatePdfBuffer(mapped);
    docHash = calculateSha256Hash(pdfBuffer);
    db.prepare('UPDATE certificates SET document_hash = ? WHERE id = ?').run(
      docHash,
      certRow.id
    );
  }

  const bcResult = await issueCertificateOnChain({
    certificateCode: mapped.certificateCode,
    documentHash: docHash,
  });

  const now = new Date().toISOString();
  if (bcResult.confirmed) {
    try {
      db.prepare(
        `UPDATE certificates
         SET blockchain_status = 'anchored',
             blockchain_tx_hash = CASE WHEN ? != '' THEN ? ELSE blockchain_tx_hash END,
             blockchain_network_id = ?,
             blockchain_block_number = COALESCE(?, blockchain_block_number),
             contract_address = ?,
             issuer_wallet_address = ?,
             blockchain_error = '',
             updated_at = ?
         WHERE id = ?`
      ).run(
        bcResult.txHash || '',
        bcResult.txHash || '',
        bcResult.chainId ?? null,
        bcResult.blockNumber ?? null,
        bcResult.contractAddress || '',
        bcResult.issuerAddress || '',
        now,
        certRow.id
      );

      if (bcResult.issuerAddress) {
        db.prepare(
          `UPDATE institutions
           SET wallet_address = CASE WHEN wallet_address = '' THEN ? ELSE wallet_address END
           WHERE id = ?`
        ).run(bcResult.issuerAddress, certRow.institution_id);
      }

      logActivity(
        db,
        certRow.institution_id,
        actorUserId,
        bcResult.alreadyRegistered ? 'CERTIFICATE_RECONCILED' : 'CERTIFICATE_ANCHORED',
        `${bcResult.alreadyRegistered ? 'Reconciled' : 'Anchored'} ${mapped.certificateCode} on-chain${bcResult.txHash ? ` (${bcResult.txHash.slice(0, 12)}...)` : ''}`
      );
    } catch (dbErr) {
      console.error(
        `[CredChain Recovery] Blockchain confirmed for ${mapped.certificateCode} (tx=${bcResult.txHash || 'existing'}), but SQLite update failed: ${dbErr.message}`
      );
      return {
        ...certRow,
        blockchain_status: 'pending_blockchain',
        blockchain_tx_hash: bcResult.txHash || certRow.blockchain_tx_hash || '',
        blockchain_network_id: bcResult.chainId ?? certRow.blockchain_network_id ?? null,
        blockchain_block_number: bcResult.blockNumber ?? certRow.blockchain_block_number ?? null,
        contract_address: bcResult.contractAddress || certRow.contract_address || '',
        issuer_wallet_address: bcResult.issuerAddress || certRow.issuer_wallet_address || '',
        blockchain_error:
          'Blockchain transaction confirmed, but local database persistence failed. Retry anchor to reconcile.',
      };
    }
  } else {
    const nextBcStatus = bcResult.pending ? 'pending_blockchain' : 'failed';
    try {
      db.prepare(
        `UPDATE certificates
         SET blockchain_status = ?,
             blockchain_tx_hash = CASE WHEN ? != '' THEN ? ELSE blockchain_tx_hash END,
             blockchain_error = ?,
             updated_at = ?
         WHERE id = ?`
      ).run(
        nextBcStatus,
        bcResult.txHash || '',
        bcResult.txHash || '',
        bcResult.error || 'Blockchain transaction failed.',
        now,
        certRow.id
      );

      logActivity(
        db,
        certRow.institution_id,
        actorUserId,
        bcResult.pending ? 'CERTIFICATE_BLOCKCHAIN_PENDING' : 'CERTIFICATE_BLOCKCHAIN_FAILED',
        `Blockchain anchoring ${bcResult.pending ? 'pending confirmation' : 'failed'} for ${mapped.certificateCode}: ${bcResult.error || 'Unknown error'}`
      );
    } catch (dbErr) {
      console.error(
        `[CredChain Recovery] Failed persisting blockchain failure state for ${mapped.certificateCode}: ${dbErr.message}`
      );
    }
  }

  return fetchCertificateJoined(db, certRow.id);
}

/**
 * GET /api/institution/blockchain-status
 */
export async function getInstitutionBlockchainStatus(req, res) {
  const status = await getBlockchainStatus();
  return res.status(200).json({
    status: 'ok',
    blockchain: status,
  });
}

/**
 * GET /api/institution/overview
 */
export function getInstitutionOverview(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;

  const studentCounts = db
    .prepare('SELECT COUNT(*) AS total FROM students WHERE institution_id = ?')
    .get(institutionId);

  const certStats = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'issued' THEN 1 ELSE 0 END) AS issued,
         SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
         SUM(CASE WHEN status = 'revoked' THEN 1 ELSE 0 END) AS revoked,
         SUM(CASE WHEN blockchain_status = 'anchored' THEN 1 ELSE 0 END) AS anchored
       FROM certificates
       WHERE institution_id = ?`
    )
    .get(institutionId);

  const byDepartment = db
    .prepare(
      `SELECT
         department,
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'issued' THEN 1 ELSE 0 END) AS issued,
         SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
         SUM(CASE WHEN status = 'revoked' THEN 1 ELSE 0 END) AS revoked
       FROM certificates
       WHERE institution_id = ?
       GROUP BY department
       ORDER BY total DESC`
    )
    .all(institutionId);

  const recentActivities = db
    .prepare(
      `SELECT id, action, summary, created_at
       FROM activity_logs
       WHERE institution_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 8`
    )
    .all(institutionId);

  const institution = db
    .prepare(
      `SELECT id, name, code, logo_url, address, official_email, accreditation_info, wallet_address
       FROM institutions WHERE id = ?`
    )
    .get(institutionId);

  return res.status(200).json({
    status: 'ok',
    overview: {
      institution: institution
        ? {
            id: institution.id,
            name: institution.name,
            code: institution.code,
            officialEmail: institution.official_email,
            walletAddress: institution.wallet_address || '',
          }
        : null,
      metrics: {
        totalStudents: studentCounts?.total || 0,
        totalCertificates: certStats?.total || 0,
        issuedCertificates: certStats?.issued || 0,
        pendingCertificates: certStats?.pending || 0,
        revokedCertificates: certStats?.revoked || 0,
        anchoredCertificates: certStats?.anchored || 0,
      },
      analyticsByDepartment: byDepartment,
      recentActivities: recentActivities.map((item) => ({
        id: item.id,
        action: item.action,
        summary: item.summary,
        createdAt: item.created_at,
      })),
    },
  });
}

/**
 * GET /api/institution/students
 */
export function listStudents(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;
  const { search = '', department = '', course = '' } = req.query;

  const conditions = ['s.institution_id = ?'];
  const params = [institutionId];

  if (search && String(search).trim()) {
    const pattern = `%${String(search).trim().toLowerCase()}%`;
    conditions.push(
      '(LOWER(s.full_name) LIKE ? OR LOWER(s.student_code) LIKE ? OR LOWER(s.email) LIKE ?)'
    );
    params.push(pattern, pattern, pattern);
  }

  if (department && department !== 'all') {
    conditions.push('s.department = ?');
    params.push(department);
  }

  if (course && course !== 'all') {
    conditions.push('s.course = ?');
    params.push(course);
  }

  const rows = db
    .prepare(
      `SELECT s.*, COUNT(c.id) AS certificate_count
       FROM students s
       LEFT JOIN certificates c ON c.student_id = s.id
       WHERE ${conditions.join(' AND ')}
       GROUP BY s.id
       ORDER BY s.created_at DESC, s.full_name ASC`
    )
    .all(...params);

  const filters = db
    .prepare(`SELECT DISTINCT department, course FROM students WHERE institution_id = ?`)
    .all(institutionId);

  const departments = [...new Set(filters.map((f) => f.department))].sort();
  const courses = [...new Set(filters.map((f) => f.course))].sort();

  return res.status(200).json({
    status: 'ok',
    students: rows.map(mapStudentRow),
    filters: { departments, courses },
  });
}

/**
 * GET /api/institution/students/:id
 */
export function getStudentDetails(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;
  const { id } = req.params;

  const student = db
    .prepare(
      `SELECT s.*, COUNT(c.id) AS certificate_count
       FROM students s
       LEFT JOIN certificates c ON c.student_id = s.id
       WHERE s.id = ? AND s.institution_id = ?
       GROUP BY s.id`
    )
    .get(id, institutionId);

  if (!student) {
    return res.status(404).json({
      status: 'error',
      message: 'Student not found in your institution.',
    });
  }

  const certificates = db
    .prepare(
      `SELECT c.*, s.student_code, s.full_name AS student_name, s.email AS student_email
       FROM certificates c
       JOIN students s ON s.id = c.student_id
       WHERE c.student_id = ? AND c.institution_id = ?
       ORDER BY c.issued_at DESC`
    )
    .all(id, institutionId);

  return res.status(200).json({
    status: 'ok',
    student: mapStudentRow(student),
    certificates: certificates.map(mapCertificateRow),
  });
}

/**
 * POST /api/institution/students
 */
export function createStudent(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;
  const { fullName, studentCode, email, department, course, graduationYear } =
    req.body || {};

  if (!fullName || !studentCode || !email || !department || !course || !graduationYear) {
    return res.status(400).json({
      status: 'error',
      message:
        'All student fields (fullName, studentCode, email, department, course, graduationYear) are required.',
    });
  }

  const yearNum = Number(graduationYear);
  if (!Number.isInteger(yearNum) || yearNum < 1950 || yearNum > 2100) {
    return res.status(400).json({
      status: 'error',
      message: 'Graduation year must be a valid four-digit year.',
    });
  }

  const cleanCode = String(studentCode).trim().toUpperCase();
  const duplicate = db
    .prepare('SELECT id FROM students WHERE institution_id = ? AND UPPER(student_code) = ?')
    .get(institutionId, cleanCode);

  if (duplicate) {
    return res.status(409).json({
      status: 'error',
      message: `Student ID "${cleanCode}" already exists in your institution.`,
    });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({
      status: 'error',
      message: 'Please provide a valid student email address.',
    });
  }

  const linkedUser = db
    .prepare('SELECT id FROM users WHERE LOWER(email) = ? AND role = ?')
    .get(cleanEmail, 'student');

  const now = new Date().toISOString();
  const studentId = `stu_${crypto.randomUUID().slice(0, 8)}`;

  db.prepare(
    `INSERT INTO students (
      id, institution_id, user_id, student_code, full_name, email, department, course, graduation_year, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    studentId,
    institutionId,
    linkedUser ? linkedUser.id : null,
    cleanCode,
    String(fullName).trim(),
    cleanEmail,
    String(department).trim(),
    String(course).trim(),
    yearNum,
    now,
    now
  );

  logActivity(
    db,
    institutionId,
    req.user.id,
    'STUDENT_CREATED',
    `Registered student ${String(fullName).trim()} (${cleanCode})`
  );

  const created = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  return res.status(201).json({
    status: 'ok',
    student: mapStudentRow({ ...created, certificate_count: 0 }),
  });
}

/**
 * PUT /api/institution/students/:id
 */
export function updateStudent(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;
  const { id } = req.params;

  const existing = db
    .prepare('SELECT * FROM students WHERE id = ? AND institution_id = ?')
    .get(id, institutionId);

  if (!existing) {
    return res.status(404).json({
      status: 'error',
      message: 'Student not found in your institution.',
    });
  }

  const {
    fullName = existing.full_name,
    studentCode = existing.student_code,
    email = existing.email,
    department = existing.department,
    course = existing.course,
    graduationYear = existing.graduation_year,
  } = req.body || {};

  if (
    !String(fullName).trim() ||
    !String(studentCode).trim() ||
    !String(email).trim() ||
    !String(department).trim() ||
    !String(course).trim()
  ) {
    return res.status(400).json({
      status: 'error',
      message: 'Student fields cannot be empty.',
    });
  }

  const yearNum = Number(graduationYear);
  if (!Number.isInteger(yearNum) || yearNum < 1950 || yearNum > 2100) {
    return res.status(400).json({
      status: 'error',
      message: 'Graduation year must be a valid four-digit year.',
    });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({
      status: 'error',
      message: 'Please provide a valid student email address.',
    });
  }

  const cleanCode = String(studentCode).trim().toUpperCase();
  const conflict = db
    .prepare(
      'SELECT id FROM students WHERE institution_id = ? AND UPPER(student_code) = ? AND id != ?'
    )
    .get(institutionId, cleanCode, id);

  if (conflict) {
    return res.status(409).json({
      status: 'error',
      message: `Student ID "${cleanCode}" is already assigned to another student.`,
    });
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE students
     SET student_code = ?, full_name = ?, email = ?, department = ?, course = ?, graduation_year = ?, updated_at = ?
     WHERE id = ? AND institution_id = ?`
  ).run(
    cleanCode,
    String(fullName).trim(),
    cleanEmail,
    String(department).trim(),
    String(course).trim(),
    yearNum,
    now,
    id,
    institutionId
  );

  logActivity(
    db,
    institutionId,
    req.user.id,
    'STUDENT_UPDATED',
    `Updated student profile for ${String(fullName).trim()} (${cleanCode})`
  );

  const updated = db
    .prepare(
      `SELECT s.*, COUNT(c.id) AS certificate_count
       FROM students s
       LEFT JOIN certificates c ON c.student_id = s.id
       WHERE s.id = ?
       GROUP BY s.id`
    )
    .get(id);

  return res.status(200).json({
    status: 'ok',
    student: mapStudentRow(updated),
  });
}

/**
 * GET /api/institution/certificates
 */
export function listCertificates(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;
  const { status = 'all', search = '' } = req.query;

  const conditions = ['c.institution_id = ?'];
  const params = [institutionId];

  if (status && status !== 'all') {
    conditions.push('c.status = ?');
    params.push(status);
  }

  if (search && String(search).trim()) {
    const pattern = `%${String(search).trim().toLowerCase()}%`;
    conditions.push(
      '(LOWER(c.certificate_code) LIKE ? OR LOWER(c.degree_title) LIKE ? OR LOWER(s.full_name) LIKE ? OR LOWER(s.student_code) LIKE ?)'
    );
    params.push(pattern, pattern, pattern, pattern);
  }

  const rows = db
    .prepare(
      `SELECT c.*, s.student_code, s.full_name AS student_name, s.email AS student_email
       FROM certificates c
       JOIN students s ON s.id = c.student_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY c.created_at DESC`
    )
    .all(...params);

  return res.status(200).json({
    status: 'ok',
    certificates: rows.map(mapCertificateRow),
  });
}

/**
 * GET /api/institution/certificates/:id
 */
export function getCertificateDetails(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;
  const { id } = req.params;

  const row = db
    .prepare(
      `SELECT c.*, s.student_code, s.full_name AS student_name, s.email AS student_email
       FROM certificates c
       JOIN students s ON s.id = c.student_id
       WHERE c.id = ? AND c.institution_id = ?`
    )
    .get(id, institutionId);

  if (!row) {
    return res.status(404).json({
      status: 'error',
      message: 'Certificate not found in your institution.',
    });
  }

  return res.status(200).json({
    status: 'ok',
    certificate: mapCertificateRow(row),
  });
}

/**
 * GET /api/institution/certificates/:id/pdf
 * Download the deterministic original PDF whose SHA-256 is registered on-chain.
 */
export function downloadCertificatePdf(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;
  const { id } = req.params;

  const row = db
    .prepare(
      `SELECT c.*, s.student_code, s.full_name AS student_name, s.email AS student_email
       FROM certificates c
       JOIN students s ON s.id = c.student_id
       WHERE c.id = ? AND c.institution_id = ?`
    )
    .get(id, institutionId);

  if (!row) {
    return res.status(404).json({
      status: 'error',
      message: 'Certificate not found in your institution.',
    });
  }

  const pdfBuffer = generateCertificatePdfBuffer(mapCertificateRow(row));
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${row.certificate_code}.pdf"`
  );
  return res.status(200).send(pdfBuffer);
}

/**
 * POST /api/institution/certificates
 * Generates deterministic PDF + SHA-256 on backend, saves DB record, and registers on-chain.
 */
export async function issueCertificate(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;
  const {
    studentId,
    certificateType,
    degreeTitle,
    department,
    institutionName,
    graduationDate,
    certificateCode,
    grade,
    status = 'issued',
    idempotencyKey: bodyIdempotencyKey = '',
  } = req.body || {};

  const idempotencyKey = String(
    req.headers['idempotency-key'] || bodyIdempotencyKey || ''
  ).trim();

  // Prevent duplicate records or duplicate blockchain transactions on API retry
  if (idempotencyKey) {
    const existingByKey = db
      .prepare(
        `SELECT c.*, s.student_code, s.full_name AS student_name, s.email AS student_email
         FROM certificates c
         JOIN students s ON s.id = c.student_id
         WHERE c.institution_id = ? AND c.idempotency_key = ?`
      )
      .get(institutionId, idempotencyKey);

    if (existingByKey) {
      if (existingByKey.blockchain_status === 'anchored' || existingByKey.status === 'pending') {
        return res.status(200).json({
          status: 'ok',
          deduplicated: true,
          certificate: mapCertificateRow(existingByKey),
        });
      }
      const retried = await anchorCertificateRecord(db, existingByKey, req.user.id);
      return res.status(200).json({
        status: 'ok',
        deduplicated: true,
        certificate: mapCertificateRow(retried),
      });
    }
  }

  if (
    !studentId ||
    !certificateType ||
    !degreeTitle ||
    !department ||
    !graduationDate ||
    !grade
  ) {
    return res.status(400).json({
      status: 'error',
      message:
        'studentId, certificateType, degreeTitle, department, graduationDate, and grade are required.',
    });
  }

  if (!['issued', 'pending'].includes(status)) {
    return res.status(400).json({
      status: 'error',
      message: 'Initial certificate status must be "issued" or "pending".',
    });
  }

  const student = db
    .prepare('SELECT * FROM students WHERE id = ? AND institution_id = ?')
    .get(studentId, institutionId);

  if (!student) {
    return res.status(404).json({
      status: 'error',
      message: 'Selected student does not belong to your institution.',
    });
  }

  const institution = db
    .prepare('SELECT id, name, code FROM institutions WHERE id = ?')
    .get(institutionId);

  let finalCode = certificateCode
    ? String(certificateCode).trim().toUpperCase()
    : generateCertificateCode(institution?.code);

  const codeConflict = db
    .prepare('SELECT id FROM certificates WHERE UPPER(certificate_code) = ?')
    .get(finalCode);

  if (codeConflict) {
    if (certificateCode) {
      return res.status(409).json({
        status: 'error',
        message: `Certificate ID "${finalCode}" already exists.`,
      });
    }
    finalCode = generateCertificateCode(institution?.code);
  }

  const now = new Date().toISOString();
  const certId = `cert_${crypto.randomUUID().slice(0, 8)}`;
  const resolvedInstitutionName =
    String(institutionName || '').trim() || institution?.name || 'CredChain Institution';

  // Generate PDF & calculate SHA-256 exclusively on the backend
  const pdfBuffer = generateCertificatePdfBuffer({
    certificateCode: finalCode,
    certificateType: String(certificateType).trim(),
    degreeTitle: String(degreeTitle).trim(),
    department: String(department).trim(),
    institutionName: resolvedInstitutionName,
    graduationDate: String(graduationDate).trim(),
    grade: String(grade).trim(),
    studentCode: student.student_code,
    studentName: student.full_name,
    issuedAt: now,
  });
  const documentHash = calculateSha256Hash(pdfBuffer);

  const initialBcStatus = status === 'issued' ? 'pending_blockchain' : 'not_anchored';

  db.prepare(
    `INSERT INTO certificates (
      id, certificate_code, institution_id, student_id, issued_by_user_id,
      certificate_type, degree_title, department, institution_name,
      graduation_date, grade, status, blockchain_status, document_hash,
      idempotency_key, revoked_reason, revoked_at, issued_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', NULL, ?, ?, ?)`
  ).run(
    certId,
    finalCode,
    institutionId,
    student.id,
    req.user.id,
    String(certificateType).trim(),
    String(degreeTitle).trim(),
    String(department).trim(),
    resolvedInstitutionName,
    String(graduationDate).trim(),
    String(grade).trim(),
    status,
    initialBcStatus,
    documentHash,
    idempotencyKey,
    now,
    now,
    now
  );

  logActivity(
    db,
    institutionId,
    req.user.id,
    status === 'issued' ? 'CERTIFICATE_ISSUED' : 'CERTIFICATE_PENDING',
    `${status === 'issued' ? 'Issued' : 'Created pending'} ${finalCode} for ${student.full_name} (${student.student_code})`
  );

  let savedRow = fetchCertificateJoined(db, certId);
  if (status === 'issued') {
    savedRow = await anchorCertificateRecord(db, savedRow, req.user.id);
  }

  return res.status(201).json({
    status: 'ok',
    certificate: mapCertificateRow(savedRow),
  });
}

/**
 * POST /api/institution/certificates/:id/anchor
 * Retry or trigger on-chain registration for an issued certificate.
 */
export async function anchorCertificate(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;
  const { id } = req.params;

  const existing = db
    .prepare(
      `SELECT c.*, s.student_code, s.full_name AS student_name, s.email AS student_email
       FROM certificates c
       JOIN students s ON s.id = c.student_id
       WHERE c.id = ? AND c.institution_id = ?`
    )
    .get(id, institutionId);

  if (!existing) {
    return res.status(404).json({
      status: 'error',
      message: 'Certificate not found in your institution.',
    });
  }

  if (existing.status !== 'issued') {
    return res.status(400).json({
      status: 'error',
      message: 'Only issued certificates can be anchored on-chain.',
    });
  }

  if (existing.blockchain_status === 'anchored') {
    return res.status(200).json({
      status: 'ok',
      alreadyAnchored: true,
      certificate: mapCertificateRow(existing),
    });
  }

  const updated = await anchorCertificateRecord(db, existing, req.user.id);
  return res.status(200).json({
    status: 'ok',
    certificate: mapCertificateRow(updated),
  });
}

/**
 * PATCH /api/institution/certificates/:id/issue
 */
export async function approvePendingCertificate(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;
  const { id } = req.params;

  const existing = db
    .prepare(
      `SELECT c.*, s.student_code, s.full_name AS student_name, s.email AS student_email
       FROM certificates c
       JOIN students s ON s.id = c.student_id
       WHERE c.id = ? AND c.institution_id = ?`
    )
    .get(id, institutionId);

  if (!existing) {
    return res.status(404).json({
      status: 'error',
      message: 'Certificate not found in your institution.',
    });
  }

  if (existing.status === 'revoked') {
    return res.status(400).json({
      status: 'error',
      message: 'Revoked certificates cannot be re-issued.',
    });
  }

  const now = new Date().toISOString();
  const pdfBuffer = generateCertificatePdfBuffer({
    ...mapCertificateRow(existing),
    issuedAt: now,
  });
  const documentHash = calculateSha256Hash(pdfBuffer);

  db.prepare(
    `UPDATE certificates
     SET status = 'issued', blockchain_status = 'pending_blockchain', document_hash = ?, issued_at = ?, updated_at = ?
     WHERE id = ? AND institution_id = ?`
  ).run(documentHash, now, now, id, institutionId);

  logActivity(
    db,
    institutionId,
    req.user.id,
    'CERTIFICATE_ISSUED',
    `Finalized issuance of ${existing.certificate_code}`
  );

  const refreshed = fetchCertificateJoined(db, id);
  const anchored = await anchorCertificateRecord(db, refreshed, req.user.id);

  return res.status(200).json({
    status: 'ok',
    certificate: mapCertificateRow(anchored),
  });
}

/**
 * PATCH /api/institution/certificates/:id/revoke
 * When anchored on-chain, waits for blockchain confirmation before updating the DB.
 */
export async function revokeCertificate(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;
  const { id } = req.params;
  const { reason = 'Revoked by institution administrator.' } = req.body || {};

  const existing = db
    .prepare('SELECT * FROM certificates WHERE id = ? AND institution_id = ?')
    .get(id, institutionId);

  if (!existing) {
    return res.status(404).json({
      status: 'error',
      message: 'Certificate not found in your institution.',
    });
  }

  if (existing.status === 'revoked') {
    return res.status(400).json({
      status: 'error',
      message: 'Certificate is already revoked.',
    });
  }

  const cleanReason = String(reason).trim() || 'Revoked by institution administrator.';
  let revocationTxHash = '';
  let nextBlockchainStatus = existing.blockchain_status;

  if (existing.blockchain_status === 'anchored') {
    const bcRevoke = await revokeCertificateOnChain({
      certificateCode: existing.certificate_code,
      reason: cleanReason,
    });

    if (!bcRevoke.confirmed) {
      return res.status(502).json({
        status: 'error',
        message:
          bcRevoke.error ||
          'Blockchain revocation failed; database record was not revoked.',
      });
    }

    revocationTxHash = bcRevoke.txHash || '';
    nextBlockchainStatus = 'revoked_onchain';
  }

  const now = new Date().toISOString();
  try {
    db.prepare(
      `UPDATE certificates
       SET status = 'revoked',
           blockchain_status = ?,
           blockchain_revocation_tx_hash = ?,
           revoked_reason = ?,
           revoked_at = ?,
           updated_at = ?
       WHERE id = ? AND institution_id = ?`
    ).run(
      nextBlockchainStatus,
      revocationTxHash,
      cleanReason,
      now,
      now,
      id,
      institutionId
    );
  } catch (dbErr) {
    console.error(
      `[CredChain Recovery] Revocation confirmed on-chain for ${existing.certificate_code} (tx=${revocationTxHash}), but SQLite write failed: ${dbErr.message}`
    );
    return res.status(500).json({
      status: 'error',
      onChainRevoked: Boolean(revocationTxHash),
      revocationTxHash,
      message:
        'Blockchain revocation succeeded, but local database persistence failed. Retry revocation to reconcile local state.',
    });
  }

  logActivity(
    db,
    institutionId,
    req.user.id,
    'CERTIFICATE_REVOKED',
    `Revoked ${existing.certificate_code} (${cleanReason})`
  );

  const updated = fetchCertificateJoined(db, id);
  return res.status(200).json({
    status: 'ok',
    certificate: mapCertificateRow(updated),
  });
}

/**
 * GET /api/institution/profile
 */
export function getInstitutionProfile(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;

  const institution = db
    .prepare('SELECT * FROM institutions WHERE id = ?')
    .get(institutionId);

  if (!institution) {
    return res.status(404).json({
      status: 'error',
      message: 'Institution profile not found.',
    });
  }

  return res.status(200).json({
    status: 'ok',
    profile: {
      id: institution.id,
      name: institution.name,
      code: institution.code,
      logoUrl: institution.logo_url,
      address: institution.address,
      officialEmail: institution.official_email,
      accreditationInfo: institution.accreditation_info,
      walletAddress: institution.wallet_address || '',
      administrator: {
        id: req.user.id,
        fullName: req.user.fullName,
        email: req.user.email,
        title: req.user.title,
        role: req.user.role,
      },
    },
  });
}

/**
 * PUT /api/institution/profile
 */
export function updateInstitutionProfile(req, res) {
  const db = getDb();
  const institutionId = req.user.institutionId;

  const existing = db
    .prepare('SELECT * FROM institutions WHERE id = ?')
    .get(institutionId);

  if (!existing) {
    return res.status(404).json({
      status: 'error',
      message: 'Institution profile not found.',
    });
  }

  const {
    name = existing.name,
    logoUrl = existing.logo_url,
    address = existing.address,
    officialEmail = existing.official_email,
    accreditationInfo = existing.accreditation_info,
    adminName = req.user.fullName,
    adminTitle = req.user.title,
  } = req.body || {};

  if (!String(name).trim() || !String(officialEmail).trim() || !String(adminName).trim()) {
    return res.status(400).json({
      status: 'error',
      message: 'Institution name, official email, and administrator name are required.',
    });
  }

  if (!isValidEmail(officialEmail)) {
    return res.status(400).json({
      status: 'error',
      message: 'Please provide a valid official email address.',
    });
  }

  if (!isSafeHttpUrl(logoUrl)) {
    return res.status(400).json({
      status: 'error',
      message: 'Logo URL must be a valid http:// or https:// URL.',
    });
  }

  const now = new Date().toISOString();

  db.prepare(
    `UPDATE institutions
     SET name = ?, logo_url = ?, address = ?, official_email = ?, accreditation_info = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    String(name).trim(),
    String(logoUrl || '').trim(),
    String(address || '').trim(),
    String(officialEmail).trim().toLowerCase(),
    String(accreditationInfo || '').trim(),
    now,
    institutionId
  );

  db.prepare(
    `UPDATE users SET full_name = ?, title = ?, updated_at = ? WHERE id = ?`
  ).run(String(adminName).trim(), String(adminTitle || '').trim(), now, req.user.id);

  logActivity(
    db,
    institutionId,
    req.user.id,
    'PROFILE_UPDATED',
    `Updated institution profile settings for ${String(name).trim()}`
  );

  const updatedInst = db
    .prepare('SELECT * FROM institutions WHERE id = ?')
    .get(institutionId);
  const updatedUser = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(req.user.id);

  return res.status(200).json({
    status: 'ok',
    profile: {
      id: updatedInst.id,
      name: updatedInst.name,
      code: updatedInst.code,
      logoUrl: updatedInst.logo_url,
      address: updatedInst.address,
      officialEmail: updatedInst.official_email,
      accreditationInfo: updatedInst.accreditation_info,
      walletAddress: updatedInst.wallet_address || '',
      administrator: {
        id: updatedUser.id,
        fullName: updatedUser.full_name,
        email: updatedUser.email,
        title: updatedUser.title,
        role: updatedUser.role,
      },
    },
  });
}
