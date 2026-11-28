export const INITIAL_STUDENT_PROFILE = {
  id: 'STU-2026-0419',
  fullName: 'Aarav Sharma',
  email: 'aarav.sharma@pacifictech.edu',
  phone: '+91 98204 51209',
  institution: 'Pacific Institute of Technology',
  department: 'Computer Science & Engineering',
  degreeProgram: 'B.Tech in Computer Science & Engineering',
  graduationYear: '2026',
  gpa: '8.94 / 10.0',
  headline: 'Final-year CS undergraduate exploring distributed systems & applied cryptography.',
  walletAddress: 'Not linked yet',
  accountStatus: 'Demo Student Session',
  preferences: {
    verificationAlerts: true,
    certificateIssuedAlerts: true,
    publicPortfolioPreview: false,
  },
};

export const INITIAL_CERTIFICATES = [
  {
    id: 'CRED-DEMO-2026-8492',
    title: 'Bachelor of Technology in Computer Science & Engineering',
    category: 'Degree Certificate',
    institution: 'Pacific Institute of Technology',
    issuerCode: 'PIT-REG-01',
    issuedDate: '2026-05-18',
    grade: 'First Class with Distinction',
    statusKey: 'issued',
    verificationLabel: 'Issued Record (Demo)',
    verificationNote:
      'Sample academic credential displayed in your student wallet preview.',
  },
  {
    id: 'CRED-DEMO-2025-4103',
    title: 'Applied Cryptography & Blockchain Fundamentals',
    category: 'Specialization Certificate',
    institution: 'Pacific Institute of Technology',
    issuerCode: 'PIT-CS-04',
    issuedDate: '2025-11-12',
    grade: 'Grade A+',
    statusKey: 'issued',
    verificationLabel: 'Issued Record (Demo)',
    verificationNote:
      'Sample specialization credential available for viewing and download.',
  },
  {
    id: 'CRED-DEMO-2025-1984',
    title: 'Full-Stack Distributed Systems Honours Track',
    category: 'Academic Transcript Addendum',
    institution: 'Pacific Institute of Technology',
    issuerCode: 'PIT-ENG-02',
    issuedDate: '2025-06-04',
    grade: '9.1 / 10.0',
    statusKey: 'pending',
    verificationLabel: 'Pending Review (Demo)',
    verificationNote:
      'Sample academic addendum pending final registrar confirmation.',
  },
];

export const DEMO_VERIFICATION_HISTORY = [
  {
    id: 'VER-LOG-104',
    verifier: 'Northstar Cloud Systems (Demo Employer)',
    certificateId: 'CRED-DEMO-2026-8492',
    certificateTitle: 'Bachelor of Technology in Computer Science & Engineering',
    checkedAt: '2026-11-26 14:22 IST',
    channel: 'QR Code Scan',
    outcome: 'Preview Record Checked',
  },
  {
    id: 'VER-LOG-103',
    verifier: 'Apex FinTech Talent Team (Demo Employer)',
    certificateId: 'CRED-DEMO-2025-4103',
    certificateTitle: 'Applied Cryptography & Blockchain Fundamentals',
    checkedAt: '2026-11-21 10:05 IST',
    channel: 'Certificate ID Lookup',
    outcome: 'Preview Record Checked',
  },
  {
    id: 'VER-LOG-102',
    verifier: 'Pacific Graduate Admissions (Demo Reviewer)',
    certificateId: 'CRED-DEMO-2025-1984',
    certificateTitle: 'Full-Stack Distributed Systems Honours Track',
    checkedAt: '2026-11-14 17:48 IST',
    channel: 'Direct Portal Lookup',
    outcome: 'Pending Registry Sync',
  },
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'NOTIF-01',
    title: 'Demo Credential Added to Wallet Preview',
    message:
      'CRED-DEMO-2026-8492 is displayed in your student wallet preview. On-chain anchoring will be available after smart contract deployment.',
    timestamp: '2 hours ago',
    type: 'credential',
    read: false,
  },
  {
    id: 'NOTIF-02',
    title: 'Employer Lookup Preview Logged',
    message:
      'Northstar Cloud Systems (Demo Employer) inspected certificate preview CRED-DEMO-2026-8492.',
    timestamp: '2 days ago',
    type: 'verification',
    read: false,
  },
  {
    id: 'NOTIF-03',
    title: 'Wallet & Smart Contract Setup Upcoming',
    message:
      'MetaMask wallet linking and Pinata IPFS pinning are scheduled for upcoming CredChain phases.',
    timestamp: '5 days ago',
    type: 'system',
    read: true,
  },
];
