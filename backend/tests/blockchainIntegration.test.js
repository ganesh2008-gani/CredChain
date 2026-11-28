import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ethers } from 'ethers';
import app from '../src/app.js';
import env from '../src/config/env.js';
import { initDatabase } from '../src/db/database.js';
import { seedDatabase } from '../src/db/seed.js';
import {
  clearBlockchainServiceOverride,
  setBlockchainServiceForTesting,
} from '../src/services/blockchainService.js';
import {
  calculateSha256Hash,
  generateCertificatePdfBuffer,
} from '../src/utils/certificatePdf.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BLOCKCHAIN_DIR = path.resolve(__dirname, '../../blockchain');
const ARTIFACT_PATH = path.resolve(
  BLOCKCHAIN_DIR,
  'artifacts/contracts/CredChainRegistry.sol/CredChainRegistry.json'
);

// Standard deterministic Hardhat test node keys (local ephemeral EVM only)
const HARDHAT_ADMIN_KEY =
  '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
const HARDHAT_INST_KEY =
  '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d';
const HARDHAT_UNAUTH_KEY =
  '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a';

const TEST_RPC_PORT = 18545;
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
      // Node still starting
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Timed out waiting for local Hardhat test node');
}

async function api(route, { method = 'GET', token, body, headers = {} } = {}) {
  const finalHeaders = { 'Content-Type': 'application/json', ...headers };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;

  const response = await fetch(`${apiBase}${route}`, {
    method,
    headers: finalHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/pdf')) {
    const arrayBuffer = await response.arrayBuffer();
    return { status: response.status, buffer: Buffer.from(arrayBuffer) };
  }

  const data = await response.json();
  return { status: response.status, data };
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

describe('Phase 5.3 Backend + CredChainRegistry Integration', () => {
  let instToken;
  let stuToken;
  let empToken;
  let issuedCert;
  let originalPdfBuffer;

  it('logs in Institution, Student, and Employer and checks live Hardhat status', async () => {
    const inst = await api('/auth/login', {
      method: 'POST',
      body: { email: 'registrar@pacifictech.edu', password: 'Pacific123!' },
    });
    assert.equal(inst.status, 200);
    instToken = inst.data.token;

    const stu = await api('/auth/login', {
      method: 'POST',
      body: { email: 'aarav.sharma@pacifictech.edu', password: 'Student123!' },
    });
    assert.equal(stu.status, 200);
    stuToken = stu.data.token;

    const emp = await api('/auth/login', {
      method: 'POST',
      body: { email: 'hiring@northstarcloud.io', password: 'Employer123!' },
    });
    assert.equal(emp.status, 200);
    empToken = emp.data.token;

    const bcStatus = await api('/institution/blockchain-status', { token: instToken });
    assert.equal(bcStatus.status, 200);
    assert.equal(bcStatus.data.blockchain.connected, true);
    assert.equal(bcStatus.data.blockchain.signerAuthorized, true);
    assert.equal(bcStatus.data.blockchain.privateKey, undefined);
  });

  it('calculates deterministic SHA-256 on backend, anchors certificate on-chain, and handles retries cleanly', async () => {
    const idempotencyKey = 'retry-key-phase53-001';
    const res = await api('/institution/certificates', {
      method: 'POST',
      token: instToken,
      headers: { 'Idempotency-Key': idempotencyKey },
      body: {
        studentId: 'stu_1',
        certificateType: 'Degree Certificate',
        degreeTitle: 'B.Tech in Computer Science & Engineering',
        department: 'Computer Science',
        institutionName: 'Pacific Institute of Technology',
        graduationDate: '2026-06-15',
        grade: '9.10 CGPA',
        status: 'issued',
        // Attempted client-supplied hash must be ignored by backend
        documentHash: '0x' + '1'.repeat(64),
      },
    });

    assert.equal(res.status, 201);
    issuedCert = res.data.certificate;
    assert.equal(issuedCert.status, 'issued');
    assert.equal(issuedCert.blockchainStatus, 'anchored');
    assert.match(issuedCert.blockchainTxHash, /^0x[0-9a-fA-F]{64}$/);
    assert.equal(issuedCert.blockchainNetworkId, 31337);
    assert.equal(issuedCert.contractAddress, contractAddress);
    assert.notEqual(issuedCert.documentHash, '0x' + '1'.repeat(64));

    // Download generated PDF and confirm SHA-256 matches stored backend/on-chain hash
    const pdfRes = await api(`/institution/certificates/${issuedCert.id}/pdf`, {
      token: instToken,
    });
    assert.equal(pdfRes.status, 200);
    originalPdfBuffer = pdfRes.buffer;
    assert.equal(calculateSha256Hash(originalPdfBuffer), issuedCert.documentHash);

    // Retry with same Idempotency-Key must NOT duplicate DB row or blockchain transaction
    const retryRes = await api('/institution/certificates', {
      method: 'POST',
      token: instToken,
      headers: { 'Idempotency-Key': idempotencyKey },
      body: {
        studentId: 'stu_1',
        certificateType: 'Degree Certificate',
        degreeTitle: 'B.Tech in Computer Science & Engineering',
        department: 'Computer Science',
        institutionName: 'Pacific Institute of Technology',
        graduationDate: '2026-06-15',
        grade: '9.10 CGPA',
        status: 'issued',
      },
    });
    assert.equal(retryRes.status, 200);
    assert.equal(retryRes.data.deduplicated, true);
    assert.equal(retryRes.data.certificate.id, issuedCert.id);
    assert.equal(
      retryRes.data.certificate.blockchainTxHash,
      issuedCert.blockchainTxHash
    );

    // Duplicate certificateCode check
    const dupRes = await api('/institution/certificates', {
      method: 'POST',
      token: instToken,
      body: {
        studentId: 'stu_1',
        certificateType: 'Degree Certificate',
        degreeTitle: 'Duplicate Test',
        department: 'Computer Science',
        graduationDate: '2026-06-15',
        grade: '9.0 CGPA',
        certificateCode: issuedCert.certificateCode,
      },
    });
    assert.equal(dupRes.status, 409);
  });

  it('enforces authorization on issuance and preserves DB record when blockchain tx fails', async () => {
    const stuTry = await api('/institution/certificates', {
      method: 'POST',
      token: stuToken,
      body: { studentId: 'stu_1' },
    });
    assert.equal(stuTry.status, 403);

    const empTry = await api('/institution/certificates', {
      method: 'POST',
      token: empToken,
      body: { studentId: 'stu_1' },
    });
    assert.equal(empTry.status, 403);

    // Simulate unauthorized signer / transaction failure on-chain
    const savedKey = env.institutionPrivateKey;
    env.institutionPrivateKey = HARDHAT_UNAUTH_KEY;

    const failRes = await api('/institution/certificates', {
      method: 'POST',
      token: instToken,
      body: {
        studentId: 'stu_2',
        certificateType: 'Specialization Certificate',
        degreeTitle: 'Cloud Security Track',
        department: 'Computer Science',
        graduationDate: '2026-06-15',
        grade: 'A+',
        status: 'issued',
      },
    });

    env.institutionPrivateKey = savedKey;

    assert.equal(failRes.status, 201);
    const failedCert = failRes.data.certificate;
    assert.equal(failedCert.status, 'issued');
    assert.equal(failedCert.blockchainStatus, 'failed');
    assert.equal(failedCert.blockchainTxHash, '');
    assert.match(failedCert.blockchainError, /UnauthorizedInstitution|reverted/i);

    // Retry anchoring with authorized key succeeds without creating duplicate record
    const anchorRetry = await api(`/institution/certificates/${failedCert.id}/anchor`, {
      method: 'POST',
      token: instToken,
    });
    assert.equal(anchorRetry.status, 200);
    assert.equal(anchorRetry.data.certificate.blockchainStatus, 'anchored');
    assert.match(anchorRetry.data.certificate.blockchainTxHash, /^0x[0-9a-fA-F]{64}$/);
  });

  it('verifies matching PDF, detects mismatched PDF, supports QR/ID verification, and handles blockchain errors safely', async () => {
    // 1. Matching original PDF upload -> VERIFIED
    const fileMatch = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: {
        certificateCode: issuedCert.certificateCode,
        fileBase64: originalPdfBuffer.toString('base64'),
        fileName: `${issuedCert.certificateCode}.pdf`,
      },
    });
    assert.equal(fileMatch.status, 200);
    assert.equal(fileMatch.data.verification.resultStatus, 'VERIFIED');
    assert.equal(fileMatch.data.verification.blockchainVerified, true);
    assert.equal(fileMatch.data.verification.fileIntegrityChecked, true);

    // 2. Tampered / re-exported PDF -> INVALID_HASH
    const tamperedPdf = Buffer.from(
      originalPdfBuffer.toString('utf8').replace('9.10 CGPA', '9.99 CGPA'),
      'utf8'
    );
    const fileMismatch = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: {
        certificateCode: issuedCert.certificateCode,
        fileBase64: tamperedPdf.toString('base64'),
        fileName: 'tampered.pdf',
      },
    });
    assert.equal(fileMismatch.status, 200);
    assert.equal(fileMismatch.data.verification.resultStatus, 'INVALID_HASH');
    assert.equal(fileMismatch.data.verification.blockchainVerified, false);

    // 3. QR code / Certificate ID verification -> VERIFIED
    const qrVerify = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: {
        method: 'qr_scan',
        qrPayload: JSON.stringify({ certificateCode: issuedCert.certificateCode }),
      },
    });
    assert.equal(qrVerify.status, 200);
    assert.equal(qrVerify.data.verification.resultStatus, 'VERIFIED');
    assert.equal(qrVerify.data.verification.blockchainVerified, true);
    assert.equal(qrVerify.data.verification.fileIntegrityChecked, false);

    // 4. Non-existent certificate -> NOT_FOUND
    const missing = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: { certificateCode: 'CRED-MISSING-999999' },
    });
    assert.equal(missing.status, 200);
    assert.equal(missing.data.verification.resultStatus, 'NOT_FOUND');

    // 5. Blockchain check failure -> BLOCKCHAIN_ERROR (never VERIFIED)
    setBlockchainServiceForTesting({
      verifyCertificateOnChain: async () => ({
        ok: false,
        error: 'Simulated RPC connection timeout',
      }),
    });
    const bcErr = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: { certificateCode: issuedCert.certificateCode },
    });
    clearBlockchainServiceOverride();
    assert.equal(bcErr.status, 200);
    assert.equal(bcErr.data.verification.resultStatus, 'BLOCKCHAIN_ERROR');
    assert.equal(bcErr.data.verification.blockchainVerified, false);
  });

  it('allows authorized student to view verified status and download PDF without exposing secrets', async () => {
    const stuCerts = await api('/student/certificates', { token: stuToken });
    assert.equal(stuCerts.status, 200);
    const found = stuCerts.data.certificates.find(
      (c) => c.certificateCode === issuedCert.certificateCode
    );
    assert.ok(found);
    assert.equal(found.blockchainVerified, true);
    assert.equal(found.blockchainTxHash, undefined);

    const stuPdf = await api(`/student/certificates/${found.id}/pdf`, {
      token: stuToken,
    });
    assert.equal(stuPdf.status, 200);
    assert.ok(stuPdf.buffer.toString('utf8').startsWith('%PDF-1.4'));
  });

  it('enforces authorization on revocation, confirms on-chain before DB update, and verification returns REVOKED', async () => {
    const empRevoke = await api(`/institution/certificates/${issuedCert.id}/revoke`, {
      method: 'PATCH',
      token: empToken,
      body: { reason: 'Unauthorized' },
    });
    assert.equal(empRevoke.status, 403);

    // Unauthorized on-chain signer must NOT revoke DB record
    const savedKey = env.institutionPrivateKey;
    env.institutionPrivateKey = HARDHAT_UNAUTH_KEY;
    const failedRevoke = await api(`/institution/certificates/${issuedCert.id}/revoke`, {
      method: 'PATCH',
      token: instToken,
      body: { reason: 'Wrong key attempt' },
    });
    env.institutionPrivateKey = savedKey;
    assert.equal(failedRevoke.status, 502);

    // Confirm certificate is still issued in DB
    const stillValid = await api(`/institution/certificates/${issuedCert.id}`, {
      token: instToken,
    });
    assert.equal(stillValid.data.certificate.status, 'issued');

    // Authorized revocation succeeds on-chain and updates DB
    const okRevoke = await api(`/institution/certificates/${issuedCert.id}/revoke`, {
      method: 'PATCH',
      token: instToken,
      body: { reason: 'Graduated record superseded' },
    });
    assert.equal(okRevoke.status, 200);
    assert.equal(okRevoke.data.certificate.status, 'revoked');
    assert.equal(okRevoke.data.certificate.blockchainStatus, 'revoked_onchain');
    assert.match(
      okRevoke.data.certificate.blockchainRevocationTxHash,
      /^0x[0-9a-fA-F]{64}$/
    );

    // Employer verification now returns REVOKED
    const verifyRevoked = await api('/employer/verify', {
      method: 'POST',
      token: empToken,
      body: { certificateCode: issuedCert.certificateCode },
    });
    assert.equal(verifyRevoked.status, 200);
    assert.equal(verifyRevoked.data.verification.resultStatus, 'REVOKED');
    assert.equal(verifyRevoked.data.verification.blockchainVerified, false);
  });
});
