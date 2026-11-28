import { getDb } from '../db/database.js';
import { generateCertificatePdfBuffer } from '../utils/certificatePdf.js';

/**
 * GET /api/student/certificates
 * Returns certificates strictly linked to the authenticated student's verified user_id.
 */
export function getStudentCertificates(req, res) {
  const db = getDb();

  const student = db
    .prepare(
      `SELECT s.*, i.name AS institution_name
       FROM students s
       JOIN institutions i ON i.id = s.institution_id
       WHERE s.user_id = ?
       LIMIT 1`
    )
    .get(req.user.id);

  if (!student) {
    return res.status(200).json({
      status: 'ok',
      student: null,
      certificates: [],
    });
  }

  const certificates = db
    .prepare(
      `SELECT * FROM certificates
       WHERE student_id = ?
       ORDER BY issued_at DESC`
    )
    .all(student.id);

  return res.status(200).json({
    status: 'ok',
    student: {
      id: student.id,
      studentCode: student.student_code,
      fullName: student.full_name,
      email: student.email,
      department: student.department,
      course: student.course,
      graduationYear: student.graduation_year,
      institutionName: student.institution_name,
    },
    certificates: certificates.map((row) => ({
      id: row.id,
      certificateCode: row.certificate_code,
      certificateType: row.certificate_type,
      degreeTitle: row.degree_title,
      department: row.department,
      institutionName: row.institution_name,
      graduationDate: row.graduation_date,
      grade: row.grade,
      status: row.status,
      blockchainStatus: row.blockchain_status,
      blockchainVerified:
        row.status === 'issued' && row.blockchain_status === 'anchored',
      revokedReason: row.revoked_reason,
      issuedAt: row.issued_at,
    })),
  });
}

/**
 * GET /api/student/certificates/:id/pdf
 * Allows the authenticated student owner to download the deterministic PDF certificate.
 */
export function downloadStudentCertificatePdf(req, res) {
  const db = getDb();
  const { id } = req.params;

  const student = db
    .prepare('SELECT * FROM students WHERE user_id = ? LIMIT 1')
    .get(req.user.id);

  if (!student) {
    return res.status(404).json({
      status: 'error',
      message: 'Student record not found.',
    });
  }

  const row = db
    .prepare(
      `SELECT * FROM certificates
       WHERE (id = ? OR UPPER(certificate_code) = UPPER(?)) AND student_id = ?`
    )
    .get(id, id, student.id);

  if (!row) {
    return res.status(404).json({
      status: 'error',
      message: 'Certificate not found for this student.',
    });
  }

  const pdfBuffer = generateCertificatePdfBuffer({
    certificateCode: row.certificate_code,
    certificateType: row.certificate_type,
    degreeTitle: row.degree_title,
    department: row.department,
    institutionName: row.institution_name,
    graduationDate: row.graduation_date,
    grade: row.grade,
    studentCode: student.student_code,
    studentName: student.full_name,
    issuedAt: row.issued_at,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${row.certificate_code}.pdf"`
  );
  return res.status(200).send(pdfBuffer);
}
