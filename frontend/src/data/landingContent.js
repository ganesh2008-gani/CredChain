export const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Verify Certificate', href: '#verify' },
];

export const DEMO_STATS = [
  {
    id: 'credentials',
    label: 'Verified Credentials',
    value: '125,000+',
    detail: 'Tamper-evident academic records modeled for platform scale',
    badge: 'Demo Metric',
  },
  {
    id: 'institutions',
    label: 'Partner Institutions',
    value: '180+',
    detail: 'Accredited universities & colleges capacity benchmark',
    badge: 'Demo Metric',
  },
  {
    id: 'verifications',
    label: 'Successful Verifications',
    value: '410,000+',
    detail: 'Instant employer & recruiter checks target throughput',
    badge: 'Demo Metric',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Institution issues credential',
    description:
      'Authorized educational institutions generate standardized digital certificates, attach verified student metadata, and prepare cryptographic proofs.',
    tag: 'Issuer Portal',
  },
  {
    step: '02',
    title: 'Blockchain records credential proof',
    description:
      'A cryptographic fingerprint and issuer signature are anchored as an immutable proof record while certificate files stay encrypted off-chain.',
    tag: 'Immutable Proof',
  },
  {
    step: '03',
    title: 'Employer verifies authenticity',
    description:
      'Hiring teams scan a QR code or submit a certificate ID to validate authenticity, issuer identity, and integrity in seconds.',
    tag: 'Instant Check',
  },
];

export const FEATURES = [
  {
    id: 'tamper-evident',
    title: 'Tamper-evident credentials',
    description:
      'Any modification to grades, graduation dates, or student details invalidates the cryptographic fingerprint immediately.',
    accent: 'blue',
  },
  {
    id: 'instant-verification',
    title: 'Instant verification',
    description:
      'Replace multi-week registrar phone calls and manual transcript emails with real-time digital verification.',
    accent: 'violet',
  },
  {
    id: 'secure-certificates',
    title: 'Secure digital certificates',
    description:
      'Structured academic diplomas paired with decentralized document storage and QR-ready verification links.',
    accent: 'blue',
  },
  {
    id: 'institution-auth',
    title: 'Institution authorization',
    description:
      'Only vetted and authorized educational institutions can sign and anchor official credentials under their verified identity.',
    accent: 'violet',
  },
  {
    id: 'student-wallet',
    title: 'Student credential wallet',
    description:
      'Graduates hold lifelong ownership of their academic portfolio and control exactly when and with whom to share proofs.',
    accent: 'blue',
  },
];

export const BENEFIT_GROUPS = [
  {
    id: 'students',
    role: 'Students',
    headline: 'Own your achievements for life',
    summary:
      'Carry every degree, transcript, and micro-credential in one portable digital wallet.',
    points: [
      'Share verified certificate links or QR codes with one click',
      'Never lose access if an institution portal changes or archives',
      'Eliminate repeat transcript fees and mailing delays',
    ],
  },
  {
    id: 'institutions',
    role: 'Institutions',
    headline: 'Protect academic integrity at scale',
    summary:
      'Modernize diploma issuance while reducing administrative verification overhead.',
    points: [
      'Prevent counterfeit degrees from damaging university reputation',
      'Automate registrar verification requests with self-serve proof links',
      'Maintain strict role-based issuer authorization controls',
    ],
  },
  {
    id: 'employers',
    role: 'Employers',
    headline: 'Hire with complete confidence',
    summary:
      'Verify candidate qualifications accurately before extending offers.',
    points: [
      'Confirm degree authenticity and issuing university in seconds',
      'Eliminate third-party background check bottlenecks',
      'Detect altered or fabricated academic documents immediately',
    ],
  },
];

export const SAMPLE_CERTIFICATE = {
  id: 'CRED-DEMO-2026-8492',
  studentName: 'Aarav Sharma',
  program: 'B.Tech in Computer Science & Engineering',
  institution: 'Pacific Institute of Technology',
  issuedDate: 'May 2026',
  proofPreview: '0x7f9c...41e8 (Visual Preview)',
};
