import { getDb } from './database.js';
import { hashPassword } from '../utils/password.js';

/**
 * Populate initial institutions, role accounts, students, certificates,
 * and activity logs if the database is empty.
 */
export function seedDatabase(targetDb) {
  const db = targetDb || getDb();
  const countRow = db.prepare('SELECT COUNT(*) AS count FROM institutions').get();
  if (!countRow || countRow.count === 0) {
    seedCoreData(db);
  }
  seedEmployerData(db);
}

function seedCoreData(db) {

  const now = new Date().toISOString();

  const insertInstitution = db.prepare(`
    INSERT INTO institutions (
      id, name, code, logo_url, address, official_email, accreditation_info, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertInstitution.run(
    'inst_pacific',
    'Pacific Institute of Technology',
    'PIT-01',
    '',
    '420 Innovation Parkway, Bengaluru 560001, India',
    'registrar@pacifictech.edu',
    'NAAC Grade A+ · Autonomous Engineering & Sciences University (ID: ACC-IN-9042)',
    now,
    now
  );

  insertInstitution.run(
    'inst_meridian',
    'Meridian Global University',
    'MGU-02',
    '',
    '88 Meridian Boulevard, Pune 411004, India',
    'records@meridianuni.edu',
    'UGC Recognized Research University (ID: ACC-IN-5518)',
    now,
    now
  );

  const insertUser = db.prepare(`
    INSERT INTO users (
      id, institution_id, full_name, email, password_hash, role, title, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Institution Admins
  insertUser.run(
    'usr_inst_pacific',
    'inst_pacific',
    'Dr. Meera Nair',
    'registrar@pacifictech.edu',
    hashPassword('Pacific123!'),
    'institution',
    'Chief University Registrar',
    now,
    now
  );
  insertUser.run(
    'usr_inst_meridian',
    'inst_meridian',
    'Prof. Vikram Kulkarni',
    'registrar@meridianuni.edu',
    hashPassword('Meridian123!'),
    'institution',
    'Controller of Examinations',
    now,
    now
  );

  // Student, Employer, Platform Admin
  insertUser.run(
    'usr_student_aarav',
    'inst_pacific',
    'Aarav Sharma',
    'aarav.sharma@pacifictech.edu',
    hashPassword('Student123!'),
    'student',
    'B.Tech Candidate',
    now,
    now
  );
  insertUser.run(
    'usr_employer_1',
    null,
    'Elena Vance',
    'hiring@northstarcloud.io',
    hashPassword('Employer123!'),
    'employer',
    'Technical Recruiting Lead',
    now,
    now
  );
  insertUser.run(
    'usr_admin_1',
    null,
    'CredChain System Admin',
    'admin@credchain.io',
    hashPassword('Admin123!'),
    'admin',
    'Platform Administrator',
    now,
    now
  );

  const insertStudent = db.prepare(`
    INSERT INTO students (
      id, institution_id, user_id, student_code, full_name, email, department, course, graduation_year, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Pacific Institute students
  insertStudent.run(
    'stu_1',
    'inst_pacific',
    'usr_student_aarav',
    'STU-2026-0419',
    'Aarav Sharma',
    'aarav.sharma@pacifictech.edu',
    'Computer Science',
    'B.Tech in Computer Science & Engineering',
    2026,
    now,
    now
  );
  insertStudent.run(
    'stu_2',
    'inst_pacific',
    null,
    'STU-2026-0420',
    'Priya Deshmukh',
    'priya.deshmukh@pacifictech.edu',
    'Computer Science',
    'M.Tech in Data Science & AI',
    2026,
    now,
    now
  );
  insertStudent.run(
    'stu_3',
    'inst_pacific',
    null,
    'STU-2025-0311',
    'Rohan Verma',
    'rohan.verma@pacifictech.edu',
    'Electronics & Communication',
    'B.Tech in Electronics & Communication',
    2025,
    now,
    now
  );
  insertStudent.run(
    'stu_4',
    'inst_pacific',
    null,
    'STU-2026-0508',
    'Ananya Iyer',
    'ananya.iyer@pacifictech.edu',
    'Management Studies',
    'MBA in Technology Management',
    2026,
    now,
    now
  );

  // Meridian University student (for tenant isolation verification)
  insertStudent.run(
    'stu_m1',
    'inst_meridian',
    null,
    'MGU-2026-9001',
    'Kabir Malhotra',
    'kabir.malhotra@meridianuni.edu',
    'Computer Science',
    'B.Sc. in Software Engineering',
    2026,
    now,
    now
  );

  const insertCert = db.prepare(`
    INSERT INTO certificates (
      id, certificate_code, institution_id, student_id, issued_by_user_id,
      certificate_type, degree_title, department, institution_name,
      graduation_date, grade, status, blockchain_status, revoked_reason, revoked_at,
      issued_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertCert.run(
    'cert_1',
    'CRED-PIT-2026-849201',
    'inst_pacific',
    'stu_1',
    'usr_inst_pacific',
    'Degree Certificate',
    'Bachelor of Technology in Computer Science & Engineering',
    'Computer Science',
    'Pacific Institute of Technology',
    '2026-05-18',
    '8.94 CGPA',
    'issued',
    'not_anchored',
    '',
    null,
    '2026-05-20T10:00:00.000Z',
    now,
    now
  );

  insertCert.run(
    'cert_2',
    'CRED-PIT-2026-410392',
    'inst_pacific',
    'stu_2',
    'usr_inst_pacific',
    'Degree Certificate',
    'Master of Technology in Data Science & AI',
    'Computer Science',
    'Pacific Institute of Technology',
    '2026-05-18',
    '9.25 CGPA',
    'issued',
    'not_anchored',
    '',
    null,
    '2026-05-22T11:30:00.000Z',
    now,
    now
  );

  insertCert.run(
    'cert_3',
    'CRED-PIT-2026-508114',
    'inst_pacific',
    'stu_4',
    'usr_inst_pacific',
    'Honours Diploma',
    'MBA in Technology Management',
    'Management Studies',
    'Pacific Institute of Technology',
    '2026-06-01',
    'First Class with Distinction',
    'pending',
    'not_anchored',
    '',
    null,
    now,
    now,
    now
  );

  insertCert.run(
    'cert_4',
    'CRED-PIT-2025-311009',
    'inst_pacific',
    'stu_3',
    'usr_inst_pacific',
    'Transcript Addendum',
    'B.Tech in Electronics & Communication (Draft Superseded)',
    'Electronics & Communication',
    'Pacific Institute of Technology',
    '2025-05-15',
    '8.10 CGPA',
    'revoked',
    'not_anchored',
    'Superseded by corrected final transcript record.',
    '2025-06-10T09:15:00.000Z',
    '2025-05-18T14:00:00.000Z',
    now,
    now
  );

  // Meridian certificate (tenant isolation)
  insertCert.run(
    'cert_m1',
    'CRED-MGU-2026-900101',
    'inst_meridian',
    'stu_m1',
    'usr_inst_meridian',
    'Degree Certificate',
    'B.Sc. in Software Engineering',
    'Computer Science',
    'Meridian Global University',
    '2026-06-12',
    '3.85 / 4.0 GPA',
    'issued',
    'not_anchored',
    '',
    null,
    '2026-06-14T09:00:00.000Z',
    now,
    now
  );

  const insertActivity = db.prepare(`
    INSERT INTO activity_logs (institution_id, actor_user_id, action, summary, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  insertActivity.run(
    'inst_pacific',
    'usr_inst_pacific',
    'CERTIFICATE_ISSUED',
    'Issued CRED-PIT-2026-849201 for Aarav Sharma (STU-2026-0419)',
    '2026-05-20T10:00:00.000Z'
  );
  insertActivity.run(
    'inst_pacific',
    'usr_inst_pacific',
    'CERTIFICATE_ISSUED',
    'Issued CRED-PIT-2026-410392 for Priya Deshmukh (STU-2026-0420)',
    '2026-05-22T11:30:00.000Z'
  );
  insertActivity.run(
    'inst_pacific',
    'usr_inst_pacific',
    'CERTIFICATE_PENDING',
    'Prepared pending credential CRED-PIT-2026-508114 for Ananya Iyer',
    now
  );
  insertActivity.run(
    'inst_pacific',
    'usr_inst_pacific',
    'CERTIFICATE_REVOKED',
    'Revoked CRED-PIT-2025-311009 (Superseded by corrected final transcript record.)',
    '2025-06-10T09:15:00.000Z'
  );
}

function seedEmployerData(db) {
  const now = new Date().toISOString();

  const empCount = db.prepare('SELECT COUNT(*) AS count FROM employers').get();
  if (!empCount || empCount.count === 0) {
    const employerUser = db
      .prepare('SELECT id FROM users WHERE id = ?')
      .get('usr_employer_1');

    if (employerUser) {
      db.prepare(
        `INSERT INTO employers (
          id, user_id, company_name, company_email, industry, company_address,
          recruiter_name, recruiter_title, recruiter_phone, notify_on_pending_update,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      ).run(
        'emp_northstar',
        'usr_employer_1',
        'Northstar Cloud Systems',
        'hiring@northstarcloud.io',
        'Cloud Infrastructure & Enterprise SaaS',
        '240 Tech Park Outer Ring Rd, Bengaluru 560103',
        'Elena Vance',
        'Technical Recruiting Lead',
        '+91 80 4120 8890',
        now,
        now
      );
    }
  }

  const consentCount = db.prepare('SELECT COUNT(*) AS count FROM student_consents').get();
  if (!consentCount || consentCount.count === 0) {
    const insertConsent = db.prepare(
      `INSERT OR IGNORE INTO student_consents (id, student_id, consent_status, requested_by_employer_id, updated_at)
       VALUES (?, ?, ?, ?, ?)`
    );
    const students = db.prepare('SELECT id FROM students').all();
    const statusById = {
      stu_1: 'granted',
      stu_2: 'granted',
      stu_3: 'granted',
      stu_4: 'pending',
      stu_m1: 'restricted',
    };
    for (const s of students) {
      insertConsent.run(
        `con_${s.id}`,
        s.id,
        statusById[s.id] || 'granted',
        statusById[s.id] === 'pending' ? 'usr_employer_1' : null,
        now
      );
    }
  }

  const logCount = db.prepare('SELECT COUNT(*) AS count FROM verification_logs').get();
  if (!logCount || logCount.count === 0) {
    const employerUser = db
      .prepare('SELECT id FROM users WHERE id = ?')
      .get('usr_employer_1');
    if (employerUser) {
      const insertLog = db.prepare(
        `INSERT INTO verification_logs (
          id, employer_user_id, certificate_id, certificate_code, candidate_name,
          institution_name, result_status, verification_method, notes, verified_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      insertLog.run(
        'ver_seed_1',
        'usr_employer_1',
        'cert_1',
        'CRED-PIT-2026-849201',
        'Aarav Sharma',
        'Pacific Institute of Technology',
        'verified',
        'certificate_id',
        'Authentic database-issued credential confirmed by issuing institution record.',
        '2026-11-25T10:15:00.000Z'
      );
      insertLog.run(
        'ver_seed_2',
        'usr_employer_1',
        'cert_3',
        'CRED-PIT-2026-508114',
        'Ananya Iyer',
        'Pacific Institute of Technology',
        'pending',
        'certificate_id',
        'Credential is queued as pending by Pacific Institute of Technology.',
        '2026-11-26T14:40:00.000Z'
      );
      insertLog.run(
        'ver_seed_3',
        'usr_employer_1',
        'cert_4',
        'CRED-PIT-2025-311009',
        'Rohan Verma',
        'Pacific Institute of Technology',
        'revoked',
        'qr_scan',
        'Revoked by issuing institution: Superseded by corrected final transcript record.',
        '2026-11-27T09:10:00.000Z'
      );
      insertLog.run(
        'ver_seed_4',
        'usr_employer_1',
        null,
        'CRED-FAKE-2026-000000',
        'Unknown Candidate',
        'Not Found',
        'not_found',
        'certificate_id',
        'No matching credential found in CredChain institution registry.',
        '2026-11-27T16:20:00.000Z'
      );
    }
  }
}
