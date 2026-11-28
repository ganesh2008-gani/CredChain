import { getDb } from '../db/database.js';
import { verifyToken } from '../utils/token.js';

/**
 * Verify Bearer JWT-style token and attach fresh user record from the database.
 */
export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      status: 'error',
      message: 'Authentication required. Missing Bearer token.',
    });
  }

  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload || !payload.sub) {
    return res.status(401).json({
      status: 'error',
      message: 'Invalid or expired authentication token.',
    });
  }

  const db = getDb();
  const user = db
    .prepare(
      `SELECT id, institution_id, full_name, email, role, title, created_at
       FROM users WHERE id = ?`
    )
    .get(payload.sub);

  if (!user) {
    return res.status(401).json({
      status: 'error',
      message: 'Authenticated account no longer exists.',
    });
  }

  req.user = {
    id: user.id,
    institutionId: user.institution_id,
    fullName: user.full_name,
    email: user.email,
    role: user.role,
    title: user.title,
  };

  return next();
}

/**
 * Enforce backend role-based access control.
 */
export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        status: 'error',
        message: 'Authentication required.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: `Access denied. Role "${req.user.role}" is not authorized for this resource.`,
      });
    }

    return next();
  };
}

/**
 * Ensure an institution-role user has an assigned institution scope.
 */
export function requireInstitutionScope(req, res, next) {
  if (!req.user || req.user.role !== 'institution' || !req.user.institutionId) {
    return res.status(403).json({
      status: 'error',
      message: 'Institution scope required for this operation.',
    });
  }
  return next();
}
