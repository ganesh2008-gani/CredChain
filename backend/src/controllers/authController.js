import crypto from 'node:crypto';
import { getDb } from '../db/database.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signToken } from '../utils/token.js';

const ALLOWED_REGISTER_ROLES = ['student', 'institution', 'employer'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatUserPayload(db, userRow) {
  let institution = null;
  if (userRow.institution_id) {
    institution = db
      .prepare(
        `SELECT id, name, code, logo_url, address, official_email, accreditation_info
         FROM institutions WHERE id = ?`
      )
      .get(userRow.institution_id);
  }

  return {
    id: userRow.id,
    institutionId: userRow.institution_id,
    fullName: userRow.full_name,
    email: userRow.email,
    role: userRow.role,
    title: userRow.title,
    institution: institution
      ? {
          id: institution.id,
          name: institution.name,
          code: institution.code,
          logoUrl: institution.logo_url,
          address: institution.address,
          officialEmail: institution.official_email,
          accreditationInfo: institution.accreditation_info,
        }
      : null,
  };
}

/**
 * Authenticate a user across Student, Institution, Employer, or Admin roles.
 */
export function login(req, res) {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      status: 'error',
      message: 'Email and password are required.',
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const db = getDb();
  const user = db
    .prepare('SELECT * FROM users WHERE LOWER(email) = ?')
    .get(normalizedEmail);

  if (!user || !verifyPassword(String(password), user.password_hash)) {
    return res.status(401).json({
      status: 'error',
      message: 'Invalid email or password.',
    });
  }

  const token = signToken({
    sub: user.id,
    role: user.role,
    institutionId: user.institution_id,
  });

  return res.status(200).json({
    status: 'ok',
    token,
    user: formatUserPayload(db, user),
  });
}

/**
 * Register a new Student, Employer, or Institution account.
 */
export function register(req, res) {
  const {
    fullName,
    email,
    password,
    role = 'student',
    institutionName,
    institutionCode,
    studentCode = '',
    title = '',
  } = req.body || {};

  if (!fullName || !email || !password) {
    return res.status(400).json({
      status: 'error',
      message: 'Full name, email, and password are required.',
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return res.status(400).json({
      status: 'error',
      message: 'Please provide a valid email address.',
    });
  }

  if (String(password).length < 6) {
    return res.status(400).json({
      status: 'error',
      message: 'Password must be at least 6 characters.',
    });
  }

  if (!ALLOWED_REGISTER_ROLES.includes(role)) {
    return res.status(400).json({
      status: 'error',
      message: `Role must be one of: ${ALLOWED_REGISTER_ROLES.join(', ')}.`,
    });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT id FROM users WHERE LOWER(email) = ?')
    .get(normalizedEmail);

  if (existing) {
    return res.status(409).json({
      status: 'error',
      message: 'An account with this email already exists.',
    });
  }

  const now = new Date().toISOString();
  let institutionId = null;

  if (role === 'institution') {
    if (!institutionName || !String(institutionName).trim()) {
      return res.status(400).json({
        status: 'error',
        message: 'Institution name is required for institution registration.',
      });
    }

    institutionId = `inst_${crypto.randomUUID().slice(0, 8)}`;
    const code = (
      institutionCode ||
      String(institutionName)
        .replace(/[^a-zA-Z]/g, '')
        .slice(0, 4)
        .toUpperCase() ||
      'INST'
    ) + `-${Math.floor(10 + Math.random() * 89)}`;

    db.prepare(
      `INSERT INTO institutions (
        id, name, code, logo_url, address, official_email, accreditation_info, created_at, updated_at
      ) VALUES (?, ?, ?, '', '', ?, '', ?, ?)`
    ).run(
      institutionId,
      String(institutionName).trim(),
      code,
      normalizedEmail,
      now,
      now
    );
  }

  const userId = `usr_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(
    `INSERT INTO users (
      id, institution_id, full_name, email, password_hash, role, title, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    userId,
    institutionId,
    String(fullName).trim(),
    normalizedEmail,
    hashPassword(String(password)),
    role,
    String(title || '').trim(),
    now,
    now
  );

  const createdUser = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);

  // Only link an existing unclaimed student record if the registering student proves both email + studentCode
  if (role === 'student' && studentCode && String(studentCode).trim()) {
    const cleanStudentCode = String(studentCode).trim().toUpperCase();
    db.prepare(
      `UPDATE students
       SET user_id = ?, updated_at = ?
       WHERE user_id IS NULL AND LOWER(email) = ? AND UPPER(student_code) = ?`
    ).run(userId, now, normalizedEmail, cleanStudentCode);
  }

  const token = signToken({
    sub: createdUser.id,
    role: createdUser.role,
    institutionId: createdUser.institution_id,
  });

  return res.status(201).json({
    status: 'ok',
    token,
    user: formatUserPayload(db, createdUser),
  });
}

/**
 * Return the authenticated user's profile and institution info.
 */
export function getCurrentUser(req, res) {
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user) {
    return res.status(404).json({
      status: 'error',
      message: 'User not found.',
    });
  }

  return res.status(200).json({
    status: 'ok',
    user: formatUserPayload(db, user),
  });
}
