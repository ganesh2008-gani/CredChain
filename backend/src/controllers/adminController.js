import crypto from 'node:crypto';
import { ethers } from 'ethers';
import { getDb } from '../db/database.js';
import {
  adminRevokeCertificateOnChain,
  authorizeInstitutionOnChain,
  getBlockchainStatus,
  revokeInstitutionOnChain,
} from '../services/blockchainService.js';

function recordAdminAction(
  db,
  { actorUserId, action, targetIdentifier, txHash = '', blockNumber = null, status, summary }
) {
  db.prepare(
    `INSERT INTO admin_actions (
      id, actor_user_id, action, target_identifier, tx_hash, block_number, status, summary, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    `adm_${crypto.randomUUID().slice(0, 8)}`,
    actorUserId,
    action,
    targetIdentifier,
    txHash,
    blockNumber,
    status,
    summary,
    new Date().toISOString()
  );
}

/**
 * GET /api/admin/overview
 * Returns live blockchain diagnostics, institution wallets, recent certificates, and admin audit history.
 */
export async function getAdminOverview(req, res) {
  const db = getDb();
  const blockchain = await getBlockchainStatus({ includeAdmin: true });

  const institutions = db
    .prepare(
      `SELECT id, name, code, official_email, wallet_address, created_at
       FROM institutions
       ORDER BY name ASC`
    )
    .all()
    .map((row) => ({
      id: row.id,
      name: row.name,
      code: row.code,
      officialEmail: row.official_email,
      walletAddress: row.wallet_address || '',
    }));

  const certificates = db
    .prepare(
      `SELECT c.id, c.certificate_code, c.degree_title, c.institution_name, c.status,
              c.blockchain_status, c.blockchain_tx_hash, c.blockchain_network_id
       FROM certificates c
       ORDER BY c.created_at DESC
       LIMIT 25`
    )
    .all()
    .map((row) => ({
      id: row.id,
      certificateCode: row.certificate_code,
      degreeTitle: row.degree_title,
      institutionName: row.institution_name,
      status: row.status,
      blockchainStatus: row.blockchain_status,
      blockchainTxHash: row.blockchain_tx_hash || '',
      blockchainNetworkId: row.blockchain_network_id ?? null,
    }));

  const auditLogs = db
    .prepare(
      `SELECT id, action, target_identifier, tx_hash, block_number, status, summary, created_at
       FROM admin_actions
       ORDER BY created_at DESC
       LIMIT 20`
    )
    .all()
    .map((row) => ({
      id: row.id,
      action: row.action,
      targetIdentifier: row.target_identifier,
      txHash: row.tx_hash || '',
      blockNumber: row.block_number ?? null,
      status: row.status,
      summary: row.summary,
      createdAt: row.created_at,
    }));

  return res.status(200).json({
    status: 'ok',
    overview: {
      blockchain,
      institutions,
      certificates,
      auditLogs,
    },
  });
}

/**
 * POST /api/admin/institutions/authorize
 */
export async function authorizeInstitution(req, res) {
  const db = getDb();
  const { walletAddress = '', institutionId = '' } = req.body || {};
  const cleanWallet = String(walletAddress).trim();

  if (!ethers.isAddress(cleanWallet)) {
    return res.status(400).json({
      status: 'error',
      message: 'Please provide a valid 0x Ethereum wallet address.',
    });
  }

  let linkedInst = null;
  if (institutionId && String(institutionId).trim()) {
    linkedInst = db
      .prepare('SELECT id, name FROM institutions WHERE id = ?')
      .get(String(institutionId).trim());
    if (!linkedInst) {
      return res.status(404).json({
        status: 'error',
        message: 'Selected institution was not found.',
      });
    }
  }

  const bcResult = await authorizeInstitutionOnChain(cleanWallet);
  if (!bcResult.confirmed) {
    recordAdminAction(db, {
      actorUserId: req.user.id,
      action: 'AUTHORIZE_INSTITUTION_FAILED',
      targetIdentifier: cleanWallet,
      status: 'failed',
      summary: bcResult.error || 'Failed to authorize institution on-chain.',
    });

    return res.status(502).json({
      status: 'error',
      message: bcResult.error || 'Blockchain authorization transaction failed.',
    });
  }

  const normalized = bcResult.walletAddress || ethers.getAddress(cleanWallet);
  if (linkedInst) {
    db.prepare(
      'UPDATE institutions SET wallet_address = ?, updated_at = ? WHERE id = ?'
    ).run(normalized, new Date().toISOString(), linkedInst.id);
  }

  recordAdminAction(db, {
    actorUserId: req.user.id,
    action: 'AUTHORIZE_INSTITUTION',
    targetIdentifier: normalized,
    txHash: bcResult.txHash || '',
    blockNumber: bcResult.blockNumber ?? null,
    status: 'confirmed',
    summary: linkedInst
      ? `Authorized ${linkedInst.name} wallet ${normalized}`
      : `Authorized institution wallet ${normalized}`,
  });

  return res.status(200).json({
    status: 'ok',
    authorization: {
      walletAddress: normalized,
      institutionId: linkedInst ? linkedInst.id : null,
      txHash: bcResult.txHash || '',
      blockNumber: bcResult.blockNumber ?? null,
      chainId: bcResult.chainId,
      contractAddress: bcResult.contractAddress,
    },
  });
}

/**
 * POST /api/admin/institutions/revoke
 */
export async function revokeInstitutionAuthorization(req, res) {
  const db = getDb();
  const { walletAddress = '' } = req.body || {};
  const cleanWallet = String(walletAddress).trim();

  if (!ethers.isAddress(cleanWallet)) {
    return res.status(400).json({
      status: 'error',
      message: 'Please provide a valid 0x Ethereum wallet address.',
    });
  }

  const bcResult = await revokeInstitutionOnChain(cleanWallet);
  if (!bcResult.confirmed) {
    recordAdminAction(db, {
      actorUserId: req.user.id,
      action: 'REVOKE_INSTITUTION_FAILED',
      targetIdentifier: cleanWallet,
      status: 'failed',
      summary: bcResult.error || 'Failed to revoke institution on-chain.',
    });

    return res.status(502).json({
      status: 'error',
      message: bcResult.error || 'Blockchain institution revocation failed.',
    });
  }

  const normalized = bcResult.walletAddress || ethers.getAddress(cleanWallet);
  recordAdminAction(db, {
    actorUserId: req.user.id,
    action: 'REVOKE_INSTITUTION',
    targetIdentifier: normalized,
    txHash: bcResult.txHash || '',
    blockNumber: bcResult.blockNumber ?? null,
    status: 'confirmed',
    summary: `Revoked issuing privileges for wallet ${normalized}`,
  });

  return res.status(200).json({
    status: 'ok',
    revocation: {
      walletAddress: normalized,
      txHash: bcResult.txHash || '',
      blockNumber: bcResult.blockNumber ?? null,
      chainId: bcResult.chainId,
      contractAddress: bcResult.contractAddress,
    },
  });
}

/**
 * POST /api/admin/certificates/emergency-revoke
 * Executes CredChainRegistry.adminRevokeCertificate() on-chain before updating SQLite.
 */
export async function emergencyRevokeCertificate(req, res) {
  const db = getDb();
  const { certificateCode = '', reason = '' } = req.body || {};
  const cleanCode = String(certificateCode).trim().toUpperCase();
  const cleanReason =
    String(reason).trim() || 'Emergency revocation by CredChain system administrator.';

  if (!cleanCode || !/^[A-Z0-9-]{6,64}$/.test(cleanCode)) {
    return res.status(400).json({
      status: 'error',
      message: 'Please provide a valid Certificate ID (e.g., CRED-PIT01-2026-123456).',
    });
  }

  const existing = db
    .prepare('SELECT * FROM certificates WHERE UPPER(certificate_code) = ?')
    .get(cleanCode);

  if (!existing) {
    return res.status(404).json({
      status: 'error',
      message: `Certificate "${cleanCode}" was not found in the registry.`,
    });
  }

  if (existing.status === 'revoked' && existing.blockchain_status === 'revoked_onchain') {
    return res.status(400).json({
      status: 'error',
      message: `Certificate "${cleanCode}" is already revoked on-chain and in the database.`,
    });
  }

  let revocationTxHash = '';
  let blockNumber = null;
  let nextBlockchainStatus = existing.blockchain_status;

  if (existing.blockchain_status === 'anchored') {
    const bcResult = await adminRevokeCertificateOnChain({
      certificateCode: existing.certificate_code,
      reason: cleanReason,
    });

    if (!bcResult.confirmed) {
      recordAdminAction(db, {
        actorUserId: req.user.id,
        action: 'EMERGENCY_REVOKE_FAILED',
        targetIdentifier: existing.certificate_code,
        status: 'failed',
        summary: bcResult.error || 'Admin on-chain revocation failed.',
      });

      return res.status(502).json({
        status: 'error',
        message:
          bcResult.error ||
          'Emergency blockchain revocation failed; database record was not modified.',
      });
    }

    revocationTxHash = bcResult.txHash || '';
    blockNumber = bcResult.blockNumber ?? null;
    nextBlockchainStatus = 'revoked_onchain';
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE certificates
     SET status = 'revoked',
         blockchain_status = ?,
         blockchain_revocation_tx_hash = CASE WHEN ? != '' THEN ? ELSE blockchain_revocation_tx_hash END,
         revoked_reason = ?,
         revoked_at = ?,
         updated_at = ?
     WHERE id = ?`
  ).run(
    nextBlockchainStatus,
    revocationTxHash,
    revocationTxHash,
    cleanReason,
    now,
    now,
    existing.id
  );

  db.prepare(
    `INSERT INTO activity_logs (institution_id, actor_user_id, action, summary, created_at)
     VALUES (?, ?, 'ADMIN_EMERGENCY_REVOKED', ?, ?)`
  ).run(
    existing.institution_id,
    req.user.id,
    `Admin emergency-revoked ${existing.certificate_code}: ${cleanReason}`,
    now
  );

  recordAdminAction(db, {
    actorUserId: req.user.id,
    action: 'EMERGENCY_REVOKE',
    targetIdentifier: existing.certificate_code,
    txHash: revocationTxHash,
    blockNumber,
    status: 'confirmed',
    summary: `Emergency revoked ${existing.certificate_code} (${cleanReason})`,
  });

  return res.status(200).json({
    status: 'ok',
    revocation: {
      certificateCode: existing.certificate_code,
      blockchainStatus: nextBlockchainStatus,
      txHash: revocationTxHash,
      blockNumber,
      reason: cleanReason,
      revokedAt: now,
    },
  });
}
