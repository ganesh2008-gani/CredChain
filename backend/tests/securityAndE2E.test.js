import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { ethers } from 'ethers';
import app from '../src/app.js';
import env from '../src/config/env.js';
import { initDatabase } from '../src/db/database.js';
import { seedDatabase } from '../src/db/seed.js';
import { createRateLimiter } from '../src/middleware/rateLimit.js';
import {
  clearBlockchainServiceOverride,
  getBlockchainStatus,
  issueCertificateOnChain,
  setBlockchainServiceForTesting,
  verifyCertificateOnChain,
} from '../src/services/blockchainService.js';
import {
  buildCertificateQrPayload,
  calculateSha256Hash,
} from '../src/utils/certificatePdf.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BLOCKCHAIN_DIR = path.resolve(__dirname, '../../blockchain');
const ARTIFACT_PATH = path.resolve(
  BLOCKCHAIN_DIR,
  'artifacts/contracts/CredChainRegistry.sol/CredChainRegistry.json'
);

// Standard deterministic Hardhat test keys (local ephemeral EVM only)
const HARDHAT_ADMIN_KEY =
  '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
const HARDHAT_INST_KEY =
  '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d';

const TEST_RPC_PORT = 18546;
const TEST_RPC_URL = `http://127.0.0.1:${TEST_RPC_PORT}`;

let hardhatProc;
let httpServer;
let apiBase;
let contractAddress;

async function waitForRpc(url, timeoutMs = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'eth_chainId',
          params: [],
          id: 1,
        }),
      });
      if (res.ok) return;
    } catch {
      // Wait for Hardhat JSON-RPC startup
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Timed out waiting for ephemeral Hardhat node in Phase 5.4 tests');
}

async function api(route, { method = 'GET', token, body, rawBody, headers = {} } = {}) {
  const finalHeaders = { 'Content-Type': 'application/json', ...headers };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;

  const response = await fetch(`${apiBase}${route}`, {
    method,
    headers: finalHeaders,
    body: rawBody !== undefined ? rawBody : body ? JSON.stringify(body) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/pdf')) {
    const arrayBuffer = await response.arrayBuffer();
    return {
      status: response.status,
      headers: response.headers,
      buffer: Buffer.from(arrayBuffer),
    };
  }

  const data = await response.json();
  return { status: response.status, headers: response.headers, data };
}

before(async () => {
  const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  hardhatProc = spawn(npxBin, ['hardhat', 'node', '--port', String(TEST_RPC_PORT)], {
    cwd: BLOCKCHAIN_DIR,
    shell: process.platform === 'win32',
    stdio: 'ignore',
  });

  await waitForRpc(TEST_RPC_URL);

  const artifact = JSON.parse(fs.readFileSync(ARTIFACT_PATH, 'utf8'));
  const provider = new ethers.JsonRpcProvider(TEST_RPC_URL, 31337, {
    staticNetwork: true,
    cacheTimeout: -1,
  });
  const adminWallet = new ethers.Wallet(HARDHAT_ADMIN_KEY, provider);
  const instWallet = new ethers.Wallet(HARDHAT_INST_KEY, provider);

  const Factory = new ethers.ContractFactory(
    artifact.abi,
    artifact.bytecode,
    adminWallet
  );
  const contract = await Factory.deploy();
  await contract.waitForDeployment();
  contractAddress = await contract.getAddress();

  const authTx = await contract.authorizeInstitution(instWallet.address);
  await authTx.wait();

  env.blockchainRpcUrl = TEST_RPC_URL;
  env.blockchainChainId = 31337;
  env.contractAddress = contractAddress;
  env.institutionPrivateKey = HARDHAT_INST_KEY;
  env.adminPrivateKey = HARDHAT_ADMIN_KEY;
  clearBlockchainServiceOverride();

  const db = initDatabase(':memory:');
  seedDatabase(db);

  httpServer = http.createServer(app);
  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  apiBase = `http://127.0.0.1:${httpServer.address().port}/api`;
});

after(async () => {
  clearBlockchainServiceOverride();
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  if (hardhatProc && !hardhatProc.killed) {
    if (process.platform === 'win32') {
      spawn('taskkill', ['/PID', String(hardhatProc.pid), '/T', '/F'], {
        stdio: 'ignore',
      });
    } else {
      hardhatProc.kill('SIGTERM');
    }
  }
});

describe('Phase 5.4 Security Hardening & Complete E2E Verification', () => {
  let instToken;
  let empToken;

  it('sets HTTP security headers and handles malformed JSON safely', async () => {
    const res = await api('/health');
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('referrer-policy'), 'no-referrer');

    const badJson = await api('/auth/login', {
      method: 'POST',
      rawBody: '{"email": "broken',
    });
    assert.equal(badJson.status, 400);
    assert.equal(badJson.data.status, 'error');
    assert.equal(badJson.data.stack, undefined);
  });

  it('enforces rate limiting via createRateLimiter middleware', async () => {
    const miniApp = express();
    miniApp.get('/limited', createRateLimiter({ windowMs: 10_000, max: 3 }), (_req, res) => {
      res.status(200).json({ ok: true });
    });

    const miniServer = http.createServer(miniApp);
    await new Promise((resolve) => miniServer.listen(0, '127.0.0.1', resolve));
    const url = `http://127.0.0.1:${miniServer.address().port}/limited`;

    try {
      for (let i = 0; i < 3; i += 1) {
        const okRes = await fetch(url);
        assert.equal(okRes.status, 200);
      }
      const blockedRes = await fetch(url);
      assert.equal(blockedRes.status, 429);
      const body = await blockedRes.json();
      assert.equal(body.status, 'error');
    } finally {
      await new Promise((resolve) => miniServer.close(resolve));
    }
  });

  it('validates institution profile URLs, student emails, and employer upload constraints', async () => {
    const inst = await api('/auth/login', {
      method: 'POST',
      body: { email: 'registrar@pacifictech.edu', password: 'Pacific123!' },
    });
    assert.equal(inst.status, 200);
    instToken = inst.data.token;

    const emp = await api('/auth/login', {
      method: 'POST',
      body: { email: 'hiring@northstarcloud.io', password: 'Employer123!' },
    });
    assert.equal(emp.status, 200);
    empToken = emp.data.token;

    const badEmailStudent = await api('/institution/students', {
      method: 'POST',
      token: instToken,
      body: {
        fullName: 'Invalid Email Student',
        studentCode: 'STU-BAD-01',
        email: 'not-an-email',
        department: 'CS',
        course: 'B.Tech',
        graduationYear: 2026,
      },
    });
    assert.equal(badEmailStudent.status, 400);

    const badLogo = await api('/institution/profile', {
      method: 'PUT',
      token: instToken,
      body: {
        logoUrl: 'javascript:alert(1)',
      },
    });
    assert.equal(badLogo.status, 400);

    const badInstEmail = await api('/institution/profile', {
      method: 'PUT',
      token: instToken,
      body: {
        officialEmail: 'invalid-email',
      },
    });
    assert.equal(badInstEmail.status, 400);

    const badBase64Verify = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: {
        certificateCode: 'CRED-PIT-2026-849201',
        fileBase64: 'not!valid!base64$$$',
      },
    });
    assert.equal(badBase64Verify.status, 400);

    // >5 MB payload decoded triggers 400 size limit on employer verify
    const oversizedBuf = Buffer.alloc(5 * 1024 * 1024 + 64, 0x41);
    const oversizedVerify = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: {
        certificateCode: 'CRED-PIT-2026-849201',
        fileBase64: oversizedBuf.toString('base64'),
      },
    });
    assert.equal(oversizedVerify.status, 400);
  });

  it('prevents unverified email hijack on student signup and allows verified studentCode claim', async () => {
    // 1. Institution registers Alice and issues her certificate
    const aliceRes = await api('/institution/students', {
      method: 'POST',
      token: instToken,
      body: {
        fullName: 'Alice Unclaimed',
        studentCode: 'STU-SEC-01',
        email: 'alice.unclaimed@pacifictech.edu',
        department: 'Computer Science',
        course: 'B.Tech CS',
        graduationYear: 2026,
      },
    });
    assert.equal(aliceRes.status, 201);

    const aliceCert = await api('/institution/certificates', {
      method: 'POST',
      token: instToken,
      body: {
        studentId: aliceRes.data.student.id,
        certificateType: 'Degree Certificate',
        degreeTitle: 'B.Tech CS',
        department: 'Computer Science',
        graduationDate: '2026-06-20',
        grade: '9.0 CGPA',
        status: 'issued',
      },
    });
    assert.equal(aliceCert.status, 201);

    // Attacker registers as student with Alice's email WITHOUT studentCode
    const attackerSignup = await api('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Attacker User',
        email: 'alice.unclaimed@pacifictech.edu',
        password: 'Password123!',
        role: 'student',
      },
    });
    assert.equal(attackerSignup.status, 201);
    const attackerToken = attackerSignup.data.token;

    const attackerWallet = await api('/student/certificates', { token: attackerToken });
    assert.equal(attackerWallet.status, 200);
    assert.equal(attackerWallet.data.certificates.length, 0);

    const attackerPdf = await api(
      `/student/certificates/${aliceCert.data.certificate.id}/pdf`,
      { token: attackerToken }
    );
    assert.equal(attackerPdf.status, 404);

    // 2. Institution registers Bob and issues his certificate
    const bobRes = await api('/institution/students', {
      method: 'POST',
      token: instToken,
      body: {
        fullName: 'Bob Legit',
        studentCode: 'STU-SEC-02',
        email: 'bob.legit@pacifictech.edu',
        department: 'Cybersecurity',
        course: 'M.Tech Security',
        graduationYear: 2026,
      },
    });
    assert.equal(bobRes.status, 201);

    const bobCert = await api('/institution/certificates', {
      method: 'POST',
      token: instToken,
      body: {
        studentId: bobRes.data.student.id,
        certificateType: 'Degree Certificate',
        degreeTitle: 'M.Tech Cybersecurity',
        department: 'Cybersecurity',
        graduationDate: '2026-06-20',
        grade: '9.4 CGPA',
        status: 'issued',
      },
    });
    assert.equal(bobCert.status, 201);

    // Legitimate Bob registers WITH matching studentCode -> gets linked & owns his cert
    const bobSignup = await api('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Bob Legit',
        email: 'bob.legit@pacifictech.edu',
        password: 'Password123!',
        role: 'student',
        studentCode: 'stu-sec-02',
      },
    });
    assert.equal(bobSignup.status, 201);
    const bobToken = bobSignup.data.token;

    const bobWallet = await api('/student/certificates', { token: bobToken });
    assert.equal(bobWallet.status, 200);
    assert.equal(bobWallet.data.certificates.length, 1);
    assert.equal(
      bobWallet.data.certificates[0].certificateCode,
      bobCert.data.certificate.certificateCode
    );
    assert.equal(bobWallet.data.certificates[0].blockchainVerified, true);

    const bobPdf = await api(
      `/student/certificates/${bobCert.data.certificate.id}/pdf`,
      { token: bobToken }
    );
    assert.equal(bobPdf.status, 200);
    assert.equal(bobPdf.buffer.subarray(0, 4).toString(), '%PDF');
    assert.equal(
      calculateSha256Hash(bobPdf.buffer),
      bobCert.data.certificate.documentHash
    );
  });

  it('executes full E2E issuance, genuine/tampered/unknown/pending/error verification, and revocation', async () => {
    // 1. Institution creates student and updates email validation check
    const stuRes = await api('/institution/students', {
      method: 'POST',
      token: instToken,
      body: {
        fullName: 'Clara E2E Candidate',
        studentCode: 'STU-E2E-99',
        email: 'clara.e2e@pacifictech.edu',
        department: 'Computer Science',
        course: 'B.Tech AI',
        graduationYear: 2026,
      },
    });
    assert.equal(stuRes.status, 201);

    const badUpdateEmail = await api(`/institution/students/${stuRes.data.student.id}`, {
      method: 'PUT',
      token: instToken,
      body: { email: 'not-valid-email' },
    });
    assert.equal(badUpdateEmail.status, 400);

    // 2. Issue pending cert first (NOT anchored on-chain)
    const pendingRes = await api('/institution/certificates', {
      method: 'POST',
      token: instToken,
      body: {
        studentId: stuRes.data.student.id,
        certificateType: 'Transcript',
        degreeTitle: 'Pending Transcript',
        department: 'Computer Science',
        graduationDate: '2026-06-25',
        grade: '8.9 CGPA',
        status: 'pending',
      },
    });
    assert.equal(pendingRes.status, 201);
    assert.equal(pendingRes.data.certificate.status, 'pending');

    // Verify pending cert -> PENDING_BLOCKCHAIN
    const pendingVerify = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: { certificateCode: pendingRes.data.certificate.certificateCode },
    });
    assert.equal(pendingVerify.status, 200);
    assert.equal(pendingVerify.data.verification.resultStatus, 'PENDING_BLOCKCHAIN');
    assert.equal(pendingVerify.data.verification.blockchainVerified, false);

    // 3. Issue live on-chain confirmed cert
    const issuedRes = await api('/institution/certificates', {
      method: 'POST',
      token: instToken,
      body: {
        studentId: stuRes.data.student.id,
        certificateType: 'Degree Certificate',
        degreeTitle: 'B.Tech Artificial Intelligence',
        department: 'Computer Science',
        graduationDate: '2026-06-25',
        grade: '9.6 CGPA',
        status: 'issued',
      },
    });
    assert.equal(issuedRes.status, 201);
    const cert = issuedRes.data.certificate;
    assert.equal(cert.blockchainStatus, 'anchored');
    assert.match(cert.blockchainTxHash, /^0x[0-9a-fA-F]{64}$/);
    assert.equal(cert.contractAddress, contractAddress);

    const pdfRes = await api(`/institution/certificates/${cert.id}/pdf`, {
      token: instToken,
    });
    assert.equal(pdfRes.status, 200);
    assert.equal(calculateSha256Hash(pdfRes.buffer), cert.documentHash);

    // 4. Genuine PDF verification -> VERIFIED
    const genuineVerify = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: {
        certificateCode: cert.certificateCode,
        fileBase64: pdfRes.buffer.toString('base64'),
        fileName: 'clara-degree.pdf',
      },
    });
    assert.equal(genuineVerify.status, 200);
    assert.equal(genuineVerify.data.verification.resultStatus, 'VERIFIED');
    assert.equal(genuineVerify.data.verification.blockchainVerified, true);
    assert.equal(genuineVerify.data.verification.fileIntegrityChecked, true);

    // 5. Altered PDF verification -> INVALID_HASH
    const tamperedBuf = Buffer.concat([pdfRes.buffer, Buffer.from('\n%tampered')]);
    const tamperedVerify = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: {
        certificateCode: cert.certificateCode,
        fileBase64: tamperedBuf.toString('base64'),
        fileName: 'clara-tampered.pdf',
      },
    });
    assert.equal(tamperedVerify.status, 200);
    assert.equal(tamperedVerify.data.verification.resultStatus, 'INVALID_HASH');
    assert.equal(tamperedVerify.data.verification.blockchainVerified, false);

    // 6. Unknown certificate ID -> NOT_FOUND
    const unknownVerify = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: { certificateCode: 'CERT-DOES-NOT-EXIST-999' },
    });
    assert.equal(unknownVerify.status, 200);
    assert.equal(unknownVerify.data.verification.resultStatus, 'NOT_FOUND');
    assert.equal(unknownVerify.data.verification.blockchainVerified, false);

    // 7. Blockchain RPC error never claims verification -> BLOCKCHAIN_ERROR
    setBlockchainServiceForTesting({
      verifyCertificateOnChain: async () => ({
        ok: false,
        error: 'Simulated RPC outage',
      }),
    });
    try {
      const rpcFailVerify = await api('/employer/verify', {
        method: 'POST',
        token: empToken,
        body: { certificateCode: cert.certificateCode },
      });
      assert.equal(rpcFailVerify.status, 200);
      assert.equal(rpcFailVerify.data.verification.resultStatus, 'BLOCKCHAIN_ERROR');
      assert.equal(rpcFailVerify.data.verification.blockchainVerified, false);
    } finally {
      clearBlockchainServiceOverride();
    }

    // 8. Revoke certificate on-chain and verify rejection -> REVOKED
    const revokeRes = await api(`/institution/certificates/${cert.id}/revoke`, {
      method: 'PATCH',
      token: instToken,
      body: { reason: 'Phase 5.4 E2E revocation verification' },
    });
    assert.equal(revokeRes.status, 200);
    assert.equal(revokeRes.data.certificate.status, 'revoked');
    assert.equal(revokeRes.data.certificate.blockchainStatus, 'revoked_onchain');

    const revokedVerify = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: {
        certificateCode: cert.certificateCode,
        fileBase64: pdfRes.buffer.toString('base64'),
      },
    });
    assert.equal(revokedVerify.status, 200);
    assert.equal(revokedVerify.data.verification.resultStatus, 'REVOKED');
    assert.equal(revokedVerify.data.verification.blockchainVerified, false);
  });

  it('enforces explicit chain ID verification and rejects mismatched RPC networks', async () => {
    const matched = await getBlockchainStatus();
    assert.equal(matched.connected, true);
    assert.equal(matched.chainId, 31337);

    const savedChainId = env.blockchainChainId;
    env.blockchainChainId = 11155111;
    try {
      const mismatchStatus = await getBlockchainStatus();
      assert.equal(mismatchStatus.connected, false);
      assert.match(mismatchStatus.error, /Chain ID mismatch/i);

      const mismatchVerify = await verifyCertificateOnChain({
        certificateCode: 'CRED-PIT-2026-849201',
        documentHash: '0x' + '2'.repeat(64),
      });
      assert.equal(mismatchVerify.ok, false);
      assert.match(mismatchVerify.error, /Chain ID mismatch/i);

      const mismatchIssue = await issueCertificateOnChain({
        certificateCode: 'CRED-MISMATCH-TEST',
        documentHash: '0x' + '2'.repeat(64),
      });
      assert.equal(mismatchIssue.confirmed, false);
      assert.match(mismatchIssue.error, /Chain ID mismatch/i);
    } finally {
      env.blockchainChainId = savedChainId;
    }
  });

  it('embeds non-PII QR payload in deterministic PDF, verifies via QR scan, and reconciles DB recovery & failures', async () => {
    // 1. Issue certificate and verify persisted block number + embedded QR URI in PDF
    const issued = await api('/institution/certificates', {
      method: 'POST',
      token: instToken,
      body: {
        studentId: 'stu_1',
        certificateType: 'Degree Certificate',
        degreeTitle: 'QR & Recovery Verification Track',
        department: 'Computer Science',
        graduationDate: '2026-06-30',
        grade: '9.5 CGPA',
        status: 'issued',
      },
    });
    assert.equal(issued.status, 201);
    const cert = issued.data.certificate;
    assert.equal(Number.isInteger(cert.blockchainBlockNumber), true);

    const pdfRes = await api(`/institution/certificates/${cert.id}/pdf`, {
      token: instToken,
    });
    assert.equal(pdfRes.status, 200);
    const expectedQr = buildCertificateQrPayload(cert.certificateCode);
    assert.equal(expectedQr, `credchain://verify?cert=${cert.certificateCode}`);
    assert.equal(pdfRes.buffer.toString('utf8').includes(expectedQr), true);
    assert.equal(pdfRes.buffer.toString('utf8').includes('aarav.sharma@pacifictech.edu'), false);
    assert.equal(calculateSha256Hash(pdfRes.buffer), cert.documentHash);

    // 2. Employer verifies using QR payload (genuine & tampered & unknown)
    const qrGenuine = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: {
        qrPayload: expectedQr,
        method: 'qr_scan',
        fileBase64: pdfRes.buffer.toString('base64'),
      },
    });
    assert.equal(qrGenuine.status, 200);
    assert.equal(qrGenuine.data.verification.resultStatus, 'VERIFIED');
    assert.equal(qrGenuine.data.verification.blockchainVerified, true);

    const qrTampered = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: {
        qrPayload: expectedQr,
        method: 'qr_scan',
        fileBase64: Buffer.concat([pdfRes.buffer, Buffer.from('\ntamper')]).toString('base64'),
      },
    });
    assert.equal(qrTampered.status, 200);
    assert.equal(qrTampered.data.verification.resultStatus, 'INVALID_HASH');

    const qrUnknown = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: {
        qrPayload: 'credchain://verify?cert=CERT-NOPE-000',
        method: 'qr_scan',
      },
    });
    assert.equal(qrUnknown.status, 200);
    assert.equal(qrUnknown.data.verification.resultStatus, 'NOT_FOUND');

    // 3. Zero-ETH balance wallet fails safely on issuance
    const emptyWallet = ethers.Wallet.createRandom();
    const savedInstKey = env.institutionPrivateKey;
    env.institutionPrivateKey = emptyWallet.privateKey;
    let zeroEthCert;
    try {
      const zeroEthIssue = await api('/institution/certificates', {
        method: 'POST',
        token: instToken,
        body: {
          studentId: 'stu_1',
          certificateType: 'Transcript',
          degreeTitle: 'Zero ETH Test',
          department: 'Computer Science',
          graduationDate: '2026-06-30',
          grade: '9.0 CGPA',
          status: 'issued',
        },
      });
      assert.equal(zeroEthIssue.status, 201);
      zeroEthCert = zeroEthIssue.data.certificate;
      assert.equal(zeroEthCert.blockchainStatus, 'failed');
      assert.match(zeroEthCert.blockchainError, /0 ETH|insufficient gas/i);
    } finally {
      env.institutionPrivateKey = savedInstKey;
    }

    // 4. Stalled mempool timeout leaves status pending_blockchain cleanly
    setBlockchainServiceForTesting({
      issueCertificateOnChain: async () => ({
        confirmed: false,
        pending: true,
        txHash: '0x' + 'a'.repeat(64),
        error: 'Blockchain transaction timed out while awaiting confirmation.',
      }),
    });
    try {
      const retryPending = await api(`/institution/certificates/${zeroEthCert.id}/anchor`, {
        method: 'POST',
        token: instToken,
      });
      assert.equal(retryPending.status, 200);
      assert.equal(retryPending.data.certificate.blockchainStatus, 'pending_blockchain');
      assert.match(retryPending.data.certificate.blockchainError, /timed out/i);
    } finally {
      clearBlockchainServiceOverride();
    }

    // 5. Simulate on-chain already anchored before DB synced, then reconcile via /anchor
    const directChain = await issueCertificateOnChain({
      certificateCode: zeroEthCert.certificateCode,
      documentHash: zeroEthCert.documentHash,
    });
    assert.equal(directChain.confirmed, true);
    assert.equal(directChain.alreadyRegistered, false);

    const reconcileRes = await api(`/institution/certificates/${zeroEthCert.id}/anchor`, {
      method: 'POST',
      token: instToken,
    });
    assert.equal(reconcileRes.status, 200);
    assert.equal(reconcileRes.data.certificate.blockchainStatus, 'anchored');
    assert.equal(reconcileRes.data.certificate.blockchainTxHash, directChain.txHash);
    assert.equal(reconcileRes.data.certificate.blockchainBlockNumber, directChain.blockNumber);
  });

  it('enforces admin RBAC and supports on-chain institution authorization & emergency revocation', async () => {
    // Non-admin blocked cleanly
    const nonAdminTry = await api('/admin/overview', { token: instToken });
    assert.equal(nonAdminTry.status, 403);

    const adminLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'admin@credchain.io', password: 'Admin123!' },
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.data.token;

    const overview = await api('/admin/overview', { token: adminToken });
    assert.equal(overview.status, 200);
    assert.equal(overview.data.overview.blockchain.connected, true);
    assert.equal(overview.data.overview.blockchain.adminSignerMatchesContract, true);
    assert.equal(overview.data.overview.blockchain.privateKey, undefined);

    // Authorize & revoke Account #2 wallet
    const candidateWallet = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC';
    const authRes = await api('/admin/institutions/authorize', {
      method: 'POST',
      token: adminToken,
      body: { walletAddress: candidateWallet },
    });
    assert.equal(authRes.status, 200);
    assert.match(authRes.data.authorization.txHash, /^0x[0-9a-fA-F]{64}$/);

    const revWalletRes = await api('/admin/institutions/revoke', {
      method: 'POST',
      token: adminToken,
      body: { walletAddress: candidateWallet },
    });
    assert.equal(revWalletRes.status, 200);
    assert.match(revWalletRes.data.revocation.txHash, /^0x[0-9a-fA-F]{64}$/);

    // Issue a cert and emergency-revoke via Admin console API
    const certRes = await api('/institution/certificates', {
      method: 'POST',
      token: instToken,
      body: {
        studentId: 'stu_1',
        certificateType: 'Certificate',
        degreeTitle: 'Emergency Admin Revoke Subject',
        department: 'Computer Science',
        graduationDate: '2026-07-01',
        grade: '9.1 CGPA',
        status: 'issued',
      },
    });
    assert.equal(certRes.status, 201);
    const certCode = certRes.data.certificate.certificateCode;

    const emergencyRes = await api('/admin/certificates/emergency-revoke', {
      method: 'POST',
      token: adminToken,
      body: {
        certificateCode: certCode,
        reason: 'Audit compliance emergency revocation',
      },
    });
    assert.equal(emergencyRes.status, 200);
    assert.equal(emergencyRes.data.revocation.blockchainStatus, 'revoked_onchain');
    assert.match(emergencyRes.data.revocation.txHash, /^0x[0-9a-fA-F]{64}$/);

    // Employer verification reflects REVOKED immediately
    const verifyAfter = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: { certificateCode: certCode },
    });
    assert.equal(verifyAfter.status, 200);
    assert.equal(verifyAfter.data.verification.resultStatus, 'REVOKED');
    assert.equal(verifyAfter.data.verification.blockchainVerified, false);

    // Overview audit log records admin actions
    const overviewAfter = await api('/admin/overview', { token: adminToken });
    assert.equal(overviewAfter.status, 200);
    assert.equal(overviewAfter.data.overview.auditLogs.length >= 3, true);
  });
});
