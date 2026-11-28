import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import env from '../config/env.js';

let dbInstance = null;

const SCHEMA_SQL = `
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS institutions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    logo_url TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    official_email TEXT NOT NULL,
    accreditation_info TEXT NOT NULL DEFAULT '',
    wallet_address TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    institution_id TEXT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('student', 'institution', 'employer', 'admin')),
    title TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY,
    institution_id TEXT NOT NULL,
    user_id TEXT,
    student_code TEXT NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    department TEXT NOT NULL,
    course TEXT NOT NULL,
    graduation_year INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (institution_id, student_code),
    FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS certificates (
    id TEXT PRIMARY KEY,
    certificate_code TEXT NOT NULL UNIQUE,
    institution_id TEXT NOT NULL,
    student_id TEXT NOT NULL,
    issued_by_user_id TEXT NOT NULL,
    certificate_type TEXT NOT NULL,
    degree_title TEXT NOT NULL,
    department TEXT NOT NULL,
    institution_name TEXT NOT NULL,
    graduation_date TEXT NOT NULL,
    grade TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('issued', 'pending', 'revoked')),
    blockchain_status TEXT NOT NULL DEFAULT 'not_anchored',
    document_hash TEXT NOT NULL DEFAULT '',
    blockchain_tx_hash TEXT NOT NULL DEFAULT '',
    blockchain_network_id INTEGER,
    contract_address TEXT NOT NULL DEFAULT '',
    issuer_wallet_address TEXT NOT NULL DEFAULT '',
    blockchain_error TEXT NOT NULL DEFAULT '',
    blockchain_revocation_tx_hash TEXT NOT NULL DEFAULT '',
    idempotency_key TEXT NOT NULL DEFAULT '',
    revoked_reason TEXT NOT NULL DEFAULT '',
    revoked_at TEXT,
    issued_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (issued_by_user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    institution_id TEXT NOT NULL,
    actor_user_id TEXT,
    action TEXT NOT NULL,
    summary TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE CASCADE,
    FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS employers (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE,
    company_name TEXT NOT NULL,
    company_email TEXT NOT NULL,
    industry TEXT NOT NULL DEFAULT '',
    company_address TEXT NOT NULL DEFAULT '',
    recruiter_name TEXT NOT NULL,
    recruiter_title TEXT NOT NULL DEFAULT '',
    recruiter_phone TEXT NOT NULL DEFAULT '',
    notify_on_pending_update INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS student_consents (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL UNIQUE,
    consent_status TEXT NOT NULL CHECK (consent_status IN ('granted', 'pending', 'restricted')),
    requested_by_employer_id TEXT,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS verification_logs (
    id TEXT PRIMARY KEY,
    employer_user_id TEXT NOT NULL,
    certificate_id TEXT,
    certificate_code TEXT NOT NULL,
    candidate_name TEXT NOT NULL DEFAULT '',
    institution_name TEXT NOT NULL DEFAULT '',
    result_status TEXT NOT NULL CHECK (result_status IN (
      'verified', 'invalid', 'revoked', 'not_found', 'pending',
      'VERIFIED', 'INVALID_HASH', 'NOT_FOUND', 'REVOKED', 'PENDING_BLOCKCHAIN', 'BLOCKCHAIN_ERROR'
    )),
    verification_method TEXT NOT NULL DEFAULT 'certificate_id',
    notes TEXT NOT NULL DEFAULT '',
    verified_at TEXT NOT NULL,
    FOREIGN KEY (employer_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (certificate_id) REFERENCES certificates(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS admin_actions (
    id TEXT PRIMARY KEY,
    actor_user_id TEXT NOT NULL,
    action TEXT NOT NULL,
    target_identifier TEXT NOT NULL,
    tx_hash TEXT NOT NULL DEFAULT '',
    block_number INTEGER,
    status TEXT NOT NULL,
    summary TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`;

function ensureColumn(db, tableName, columnName, columnDef) {
  const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
  if (!columns.some((col) => col.name === columnName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDef}`);
  }
}

function runMigrations(db) {
  ensureColumn(db, 'institutions', 'wallet_address', "TEXT NOT NULL DEFAULT ''");

  ensureColumn(db, 'certificates', 'document_hash', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'certificates', 'blockchain_tx_hash', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'certificates', 'blockchain_network_id', 'INTEGER');
  ensureColumn(db, 'certificates', 'blockchain_block_number', 'INTEGER');
  ensureColumn(db, 'certificates', 'contract_address', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'certificates', 'issuer_wallet_address', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'certificates', 'blockchain_error', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(
    db,
    'certificates',
    'blockchain_revocation_tx_hash',
    "TEXT NOT NULL DEFAULT ''"
  );
  ensureColumn(db, 'certificates', 'idempotency_key', "TEXT NOT NULL DEFAULT ''");

  // Upgrade verification_logs CHECK constraint for Phase 5.3 statuses if needed
  const tableRow = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'verification_logs'")
    .get();
  if (tableRow?.sql && !tableRow.sql.includes('BLOCKCHAIN_ERROR')) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      ALTER TABLE verification_logs RENAME TO verification_logs_old;
      CREATE TABLE verification_logs (
        id TEXT PRIMARY KEY,
        employer_user_id TEXT NOT NULL,
        certificate_id TEXT,
        certificate_code TEXT NOT NULL,
        candidate_name TEXT NOT NULL DEFAULT '',
        institution_name TEXT NOT NULL DEFAULT '',
        result_status TEXT NOT NULL CHECK (result_status IN (
          'verified', 'invalid', 'revoked', 'not_found', 'pending',
          'VERIFIED', 'INVALID_HASH', 'NOT_FOUND', 'REVOKED', 'PENDING_BLOCKCHAIN', 'BLOCKCHAIN_ERROR'
        )),
        verification_method TEXT NOT NULL DEFAULT 'certificate_id',
        notes TEXT NOT NULL DEFAULT '',
        verified_at TEXT NOT NULL,
        FOREIGN KEY (employer_user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (certificate_id) REFERENCES certificates(id) ON DELETE SET NULL
      );
      INSERT INTO verification_logs
      SELECT id, employer_user_id, certificate_id, certificate_code, candidate_name,
             institution_name, result_status, verification_method, notes, verified_at
      FROM verification_logs_old;
      DROP TABLE verification_logs_old;
      PRAGMA foreign_keys = ON;
    `);
  }
}

/**
 * Initialize or return the singleton SQLite database connection.
 * Supports ':memory:' for isolated automated tests.
 */
export function initDatabase(customPath) {
  const targetPath = customPath || env.databasePath;

  if (dbInstance && !customPath) {
    return dbInstance;
  }

  if (targetPath !== ':memory:') {
    const resolved = path.resolve(process.cwd(), targetPath);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    dbInstance = new DatabaseSync(resolved);
  } else {
    dbInstance = new DatabaseSync(':memory:');
  }

  dbInstance.exec(SCHEMA_SQL);
  runMigrations(dbInstance);
  return dbInstance;
}

export function getDb() {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

export function setDbForTesting(testDb) {
  dbInstance = testDb;
}
