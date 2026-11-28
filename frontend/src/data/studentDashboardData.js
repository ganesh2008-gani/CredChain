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
  walletAddress: '0x71C9...4F2A (Demo Placeholder)',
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
    verificationStatus: 'pending_onchain',
    verificationLabel: 'Pending On-Chain Verification (Demo)',
    verificationNote:
      'Demo certificate record. Live cryptographic proof validation will activate once Solidity smart contracts are integrated.',
    blockchainDemo: {
      isDemo: true,
      network: 'Sepolia / Hardhat (Planned — Demo)',
      txHash: '0x9b4e71a04d8c31b2e6f9814c72a90188e3d1c72a',
      blockNumber: '#0 (Demo Placeholder)',
      contractAddress: '0x0000...DEMO (Not Deployed)',
      ipfsCid: 'bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi',
      timestamp: 'Demo Record · Not Anchored On-Chain',
    },
  },
  {
    id: 'CRED-DEMO-2025-4103',
    title: 'Applied Cryptography & Blockchain Fundamentals',
    category: 'Specialization Certificate',
    institution: 'Pacific Institute of Technology',
    issuerCode: 'PIT-CS-04',
    issuedDate: '2025-11-12',
    grade: 'Grade A+',
    verificationStatus: 'awaiting_ipfs',
    verificationLabel: 'Awaiting IPFS Pinning (Demo)',
    verificationNote:
      'Demo record awaiting Pinata IPFS document upload and smart contract hash registration.',
    blockchainDemo: {
      isDemo: true,
      network: 'Sepolia / Hardhat (Planned — Demo)',
      txHash: '0x4a19c8e22f0b81d3a992341b0057c3d192fa881e',
      blockNumber: '#0 (Demo Placeholder)',
      contractAddress: '0x0000...DEMO (Not Deployed)',
      ipfsCid: 'bafybeihkoviema7g3gxyt6la7vd5ho32ictqbilu3wnlo3rs7ewhnp7lly',
      timestamp: 'Demo Record · Not Anchored On-Chain',
    },
  },
  {
    id: 'CRED-DEMO-2025-1984',
    title: 'Full-Stack Distributed Systems Honours Track',
    category: 'Academic Transcript Addendum',
    institution: 'Pacific Institute of Technology',
    issuerCode: 'PIT-ENG-02',
    issuedDate: '2025-06-04',
    grade: '9.1 / 10.0',
    verificationStatus: 'unverified_preview',
    verificationLabel: 'Unverified Preview (Demo)',
    verificationNote:
      'Preview entry only. Authentic verification requires an active blockchain RPC and deployed CredChain contract.',
    blockchainDemo: {
      isDemo: true,
      network: 'Sepolia / Hardhat (Planned — Demo)',
      txHash: '0x62f0d91a31e44b9028c19e3f55b7021d8c4a3019',
      blockNumber: '#0 (Demo Placeholder)',
      contractAddress: '0x0000...DEMO (Not Deployed)',
      ipfsCid: 'bafybeibml5uieyxa5tufngvg7fgwbvevifubmi5c6m7e4f2z3q4k5r6s7t',
      timestamp: 'Demo Record · Not Anchored On-Chain',
    },
  },
];

export const DEMO_VERIFICATION_HISTORY = [
  {
    id: 'VER-LOG-104',
    verifier: 'Northstar Cloud Systems (Demo Employer)',
    certificateId: 'CRED-DEMO-2026-8492',
    certificateTitle: 'Bachelor of Technology in Computer Science & Engineering',
    checkedAt: '2026-11-26 14:22 IST',
    channel: 'QR Preview Link',
    outcome: 'Preview Checked (Not Verified On-Chain)',
  },
  {
    id: 'VER-LOG-103',
    verifier: 'Apex FinTech Talent Team (Demo Employer)',
    certificateId: 'CRED-DEMO-2025-4103',
    certificateTitle: 'Applied Cryptography & Blockchain Fundamentals',
    checkedAt: '2026-11-21 10:05 IST',
    channel: 'Certificate ID Lookup',
    outcome: 'Preview Checked (Not Verified On-Chain)',
  },
  {
    id: 'VER-LOG-102',
    verifier: 'Pacific Graduate Admissions (Demo Reviewer)',
    certificateId: 'CRED-DEMO-2025-1984',
    certificateTitle: 'Full-Stack Distributed Systems Honours Track',
    checkedAt: '2026-11-14 17:48 IST',
    channel: 'Direct Portal Preview',
    outcome: 'Pending Contract Deployment',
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
