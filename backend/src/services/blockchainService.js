import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ethers } from 'ethers';
import env from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ABI_PATH = path.resolve(
  __dirname,
  '../../../blockchain/artifacts/contracts/CredChainRegistry.sol/CredChainRegistry.json'
);

let cachedAbi = null;
let serviceOverride = null;

function loadRegistryAbi() {
  if (cachedAbi) return cachedAbi;
  if (!fs.existsSync(DEFAULT_ABI_PATH)) {
    throw new Error(
      'CredChainRegistry contract artifact not found. Run "npx hardhat compile" in blockchain/.'
    );
  }
  const artifact = JSON.parse(fs.readFileSync(DEFAULT_ABI_PATH, 'utf8'));
  cachedAbi = artifact.abi;
  return cachedAbi;
}

function getActiveConfig() {
  return {
    rpcUrl: env.blockchainRpcUrl,
    chainId: Number(env.blockchainChainId),
    contractAddress: env.contractAddress,
    privateKey: env.institutionPrivateKey,
    adminPrivateKey: env.adminPrivateKey,
    txConfirmTimeoutMs: Number(env.txConfirmTimeoutMs) || 25000,
  };
}

function sanitizeBlockchainError(err) {
  const raw = String(err?.shortMessage || err?.reason || err?.message || 'Blockchain error');
  return raw.replace(/(?:0x)?[0-9a-fA-F]{64}/g, '[REDACTED_HEX]');
}

function parseContractError(contract, err) {
  try {
    const data = err?.data || err?.info?.error?.data;
    if (data && contract?.interface) {
      const parsed = contract.interface.parseError(data);
      if (parsed?.name) {
        return `Smart contract reverted: ${parsed.name}`;
      }
    }
  } catch {
    // Ignore parse failure and fall back to sanitized message
  }
  return sanitizeBlockchainError(err);
}

/**
 * Explicitly verify the connected RPC node's eth_chainId against expected BLOCKCHAIN_CHAIN_ID.
 */
async function verifyConnectedChainId(provider, expectedChainId) {
  const hexChainId = await provider.send('eth_chainId', []);
  const actualChainId = Number.parseInt(String(hexChainId), 16);
  if (!Number.isFinite(actualChainId) || actualChainId !== Number(expectedChainId)) {
    throw new Error(
      `Chain ID mismatch: configured BLOCKCHAIN_CHAIN_ID=${expectedChainId}, but RPC node reported ${actualChainId}.`
    );
  }
  return actualChainId;
}

async function waitForConfirmedReceipt(tx, timeoutMs) {
  try {
    const receipt = await tx.wait(1, timeoutMs);
    if (!receipt || receipt.status !== 1) {
      return {
        confirmed: false,
        pending: false,
        error: 'Blockchain transaction reverted during confirmation.',
      };
    }
    return { confirmed: true, receipt };
  } catch (err) {
    if (err?.code === 'TIMEOUT') {
      return {
        confirmed: false,
        pending: true,
        txHash: tx.hash,
        error: 'Blockchain transaction timed out while awaiting confirmation.',
      };
    }
    throw err;
  }
}

async function findCertificateEventMeta(contract, certificateCode, eventName) {
  try {
    const certKey = ethers.keccak256(ethers.toUtf8Bytes(certificateCode));
    const filterFn = contract.filters?.[eventName];
    if (!filterFn) return { txHash: '', blockNumber: null };
    const logs = await contract.queryFilter(filterFn(certKey), 0, 'latest');
    const last = logs[logs.length - 1];
    if (last) {
      return {
        txHash: last.transactionHash || '',
        blockNumber: last.blockNumber ?? null,
      };
    }
  } catch {
    // Ignore log query failures and return empty recovery metadata
  }
  return { txHash: '', blockNumber: null };
}

/**
 * Allow isolated tests to inject a custom blockchain service handler or test config.
 */
export function setBlockchainServiceForTesting(override) {
  serviceOverride = override;
}

export function clearBlockchainServiceOverride() {
  serviceOverride = null;
}

async function buildClients(signerRole = null) {
  const cfg = getActiveConfig();

  if (!cfg.rpcUrl || !cfg.contractAddress) {
    throw new Error(
      'Blockchain environment not configured (BLOCKCHAIN_RPC_URL and CREDCHAIN_CONTRACT_ADDRESS required).'
    );
  }

  if (!Number.isInteger(cfg.chainId) || cfg.chainId <= 0) {
    throw new Error('Invalid BLOCKCHAIN_CHAIN_ID configuration.');
  }

  if (!ethers.isAddress(cfg.contractAddress)) {
    throw new Error('Invalid CREDCHAIN_CONTRACT_ADDRESS format.');
  }

  const abi = loadRegistryAbi();
  const provider = new ethers.JsonRpcProvider(cfg.rpcUrl, cfg.chainId, {
    staticNetwork: true,
    cacheTimeout: -1,
  });

  await verifyConnectedChainId(provider, cfg.chainId);

  if (!signerRole) {
    const contract = new ethers.Contract(cfg.contractAddress, abi, provider);
    return { cfg, provider, contract, signer: null };
  }

  const keyToUse = signerRole === 'admin' ? cfg.adminPrivateKey : cfg.privateKey;
  if (!keyToUse) {
    throw new Error(
      signerRole === 'admin'
        ? 'Admin signing key (ADMIN_PRIVATE_KEY) is not configured on the backend.'
        : 'Institution signing key (INSTITUTION_PRIVATE_KEY) is not configured on the backend.'
    );
  }

  const signer = new ethers.Wallet(keyToUse, provider);
  const contract = new ethers.Contract(cfg.contractAddress, abi, signer);
  return { cfg, provider, contract, signer };
}

async function ensurePositiveGasBalance(provider, address) {
  const balance = await provider.getBalance(address);
  if (balance === 0n) {
    throw new Error(`Signer wallet ${address} has 0 ETH (insufficient gas balance).`);
  }
}

/**
 * Check backend blockchain connection status without exposing private keys.
 */
export async function getBlockchainStatus({ includeAdmin = false } = {}) {
  if (serviceOverride?.getBlockchainStatus) {
    return serviceOverride.getBlockchainStatus({ includeAdmin });
  }

  const cfg = getActiveConfig();
  if (!cfg.rpcUrl || !cfg.contractAddress) {
    return {
      configured: false,
      connected: false,
      chainId: cfg.chainId,
      contractAddress: cfg.contractAddress || '',
      signerAddress: '',
      signerAuthorized: false,
      ...(includeAdmin
        ? { contractAdmin: '', adminSignerAddress: '', adminSignerMatchesContract: false }
        : {}),
      error: 'Blockchain RPC URL or contract address is not configured.',
    };
  }

  try {
    const roleNeeded = includeAdmin
      ? cfg.adminPrivateKey
        ? 'admin'
        : null
      : cfg.privateKey
        ? 'institution'
        : null;

    const { provider, contract, signer } = await buildClients(roleNeeded);
    const code = await provider.getCode(cfg.contractAddress);
    if (!code || code === '0x') {
      return {
        configured: true,
        connected: false,
        chainId: cfg.chainId,
        contractAddress: cfg.contractAddress,
        signerAddress: '',
        signerAuthorized: false,
        error: 'No deployed contract bytecode found at CREDCHAIN_CONTRACT_ADDRESS.',
      };
    }

    const instAddress = cfg.privateKey ? new ethers.Wallet(cfg.privateKey).address : '';
    const signerAuthorized = instAddress
      ? await contract.authorizedInstitutions(instAddress)
      : false;

    const baseStatus = {
      configured: true,
      connected: true,
      chainId: cfg.chainId,
      contractAddress: cfg.contractAddress,
      signerAddress: instAddress,
      signerAuthorized,
      error: '',
    };

    if (includeAdmin) {
      const contractAdmin = await contract.admin();
      const adminAddress = signer ? signer.address : '';
      return {
        ...baseStatus,
        contractAdmin,
        adminSignerAddress: adminAddress,
        adminSignerMatchesContract: Boolean(
          adminAddress && contractAdmin.toLowerCase() === adminAddress.toLowerCase()
        ),
        totalCertificates: Number(await contract.totalCertificates()),
      };
    }

    return baseStatus;
  } catch (err) {
    return {
      configured: true,
      connected: false,
      chainId: cfg.chainId,
      contractAddress: cfg.contractAddress,
      signerAddress: '',
      signerAuthorized: false,
      error: sanitizeBlockchainError(err),
    };
  }
}

/**
 * Register a certificate ID and SHA-256 document hash on CredChainRegistry.
 * Prevents duplicate transactions and reconciles prior unpersisted confirmations.
 */
export async function issueCertificateOnChain({ certificateCode, documentHash }) {
  if (serviceOverride?.issueCertificateOnChain) {
    return serviceOverride.issueCertificateOnChain({ certificateCode, documentHash });
  }

  let contract;
  let cfg;
  let signer;
  let provider;
  try {
    ({ cfg, provider, contract, signer } = await buildClients('institution'));

    const existing = await contract.verifyCertificate(certificateCode, documentHash);
    if (existing.exists) {
      if (
        existing.hashMatches &&
        !existing.isRevoked &&
        existing.issuer.toLowerCase() === signer.address.toLowerCase()
      ) {
        const meta = await findCertificateEventMeta(contract, certificateCode, 'CertificateIssued');
        return {
          confirmed: true,
          alreadyRegistered: true,
          txHash: meta.txHash,
          blockNumber: meta.blockNumber,
          chainId: cfg.chainId,
          contractAddress: cfg.contractAddress,
          issuerAddress: signer.address,
        };
      }
      return {
        confirmed: false,
        error: `Certificate "${certificateCode}" is already registered on-chain.`,
      };
    }

    await ensurePositiveGasBalance(provider, signer.address);

    const tx = await contract.issueCertificate(certificateCode, documentHash);
    const waitResult = await waitForConfirmedReceipt(tx, cfg.txConfirmTimeoutMs);
    if (!waitResult.confirmed) {
      return waitResult;
    }

    console.info(
      `[CredChain Blockchain] Issued ${certificateCode} tx=${waitResult.receipt.hash} block=${waitResult.receipt.blockNumber}`
    );

    return {
      confirmed: true,
      alreadyRegistered: false,
      txHash: waitResult.receipt.hash,
      blockNumber: waitResult.receipt.blockNumber,
      chainId: cfg.chainId,
      contractAddress: cfg.contractAddress,
      issuerAddress: signer.address,
    };
  } catch (err) {
    const safeMsg = parseContractError(contract, err);
    console.error(`[CredChain Blockchain] Issue error for ${certificateCode}: ${safeMsg}`);
    return {
      confirmed: false,
      error: safeMsg,
    };
  }
}

/**
 * Verify a certificate ID and SHA-256 document hash against CredChainRegistry.
 */
export async function verifyCertificateOnChain({ certificateCode, documentHash }) {
  if (serviceOverride?.verifyCertificateOnChain) {
    return serviceOverride.verifyCertificateOnChain({ certificateCode, documentHash });
  }

  let contract;
  let cfg;
  try {
    ({ cfg, contract } = await buildClients(null));
    const hashArg = documentHash || ethers.ZeroHash;
    const res = await contract.verifyCertificate(certificateCode, hashArg);

    return {
      ok: true,
      exists: Boolean(res.exists),
      isValid: Boolean(res.isValid),
      hashMatches: Boolean(res.hashMatches),
      isRevoked: Boolean(res.isRevoked),
      issuer: res.issuer,
      issuedAt: Number(res.issuedAt),
      revokedAt: Number(res.revokedAt),
      chainId: cfg.chainId,
      contractAddress: cfg.contractAddress,
    };
  } catch (err) {
    const safeMsg = parseContractError(contract, err);
    console.error(`[CredChain Blockchain] Verify error for ${certificateCode}: ${safeMsg}`);
    return {
      ok: false,
      error: safeMsg,
    };
  }
}

/**
 * Revoke an anchored certificate on CredChainRegistry and wait for confirmation.
 * Reconciles if already revoked on-chain by the issuer (e.g., DB persistence recovery).
 */
export async function revokeCertificateOnChain({ certificateCode, reason }) {
  if (serviceOverride?.revokeCertificateOnChain) {
    return serviceOverride.revokeCertificateOnChain({ certificateCode, reason });
  }

  let contract;
  let cfg;
  let signer;
  let provider;
  try {
    ({ cfg, provider, contract, signer } = await buildClients('institution'));

    const existing = await contract.verifyCertificate(certificateCode, ethers.ZeroHash);
    if (existing.exists && existing.isRevoked) {
      if (existing.issuer.toLowerCase() === signer.address.toLowerCase()) {
        const meta = await findCertificateEventMeta(contract, certificateCode, 'CertificateRevoked');
        return {
          confirmed: true,
          alreadyRevoked: true,
          txHash: meta.txHash,
          blockNumber: meta.blockNumber,
          chainId: cfg.chainId,
          contractAddress: cfg.contractAddress,
          issuerAddress: signer.address,
        };
      }
      return {
        confirmed: false,
        error: `Certificate "${certificateCode}" was revoked by another address (${existing.issuer}).`,
      };
    }

    await ensurePositiveGasBalance(provider, signer.address);

    const tx = await contract.revokeCertificate(certificateCode, reason || 'Revoked');
    const waitResult = await waitForConfirmedReceipt(tx, cfg.txConfirmTimeoutMs);
    if (!waitResult.confirmed) {
      return waitResult;
    }

    console.info(
      `[CredChain Blockchain] Revoked ${certificateCode} tx=${waitResult.receipt.hash} block=${waitResult.receipt.blockNumber}`
    );

    return {
      confirmed: true,
      txHash: waitResult.receipt.hash,
      blockNumber: waitResult.receipt.blockNumber,
      chainId: cfg.chainId,
      contractAddress: cfg.contractAddress,
      issuerAddress: signer.address,
    };
  } catch (err) {
    const safeMsg = parseContractError(contract, err);
    console.error(`[CredChain Blockchain] Revoke error for ${certificateCode}: ${safeMsg}`);
    return {
      confirmed: false,
      error: safeMsg,
    };
  }
}

/**
 * Admin: authorize an institution wallet address on CredChainRegistry.
 */
export async function authorizeInstitutionOnChain(walletAddress) {
  if (serviceOverride?.authorizeInstitutionOnChain) {
    return serviceOverride.authorizeInstitutionOnChain(walletAddress);
  }

  let contract;
  let cfg;
  let signer;
  let provider;
  try {
    if (!ethers.isAddress(walletAddress)) {
      return { confirmed: false, error: 'Invalid institution Ethereum wallet address.' };
    }

    ({ cfg, provider, contract, signer } = await buildClients('admin'));
    await ensurePositiveGasBalance(provider, signer.address);

    const tx = await contract.authorizeInstitution(walletAddress);
    const waitResult = await waitForConfirmedReceipt(tx, cfg.txConfirmTimeoutMs);
    if (!waitResult.confirmed) return waitResult;

    return {
      confirmed: true,
      txHash: waitResult.receipt.hash,
      blockNumber: waitResult.receipt.blockNumber,
      chainId: cfg.chainId,
      contractAddress: cfg.contractAddress,
      walletAddress: ethers.getAddress(walletAddress),
    };
  } catch (err) {
    return {
      confirmed: false,
      error: parseContractError(contract, err),
    };
  }
}

/**
 * Admin: revoke an institution wallet's issuing authorization on CredChainRegistry.
 */
export async function revokeInstitutionOnChain(walletAddress) {
  if (serviceOverride?.revokeInstitutionOnChain) {
    return serviceOverride.revokeInstitutionOnChain(walletAddress);
  }

  let contract;
  let cfg;
  let signer;
  let provider;
  try {
    if (!ethers.isAddress(walletAddress)) {
      return { confirmed: false, error: 'Invalid institution Ethereum wallet address.' };
    }

    ({ cfg, provider, contract, signer } = await buildClients('admin'));
    await ensurePositiveGasBalance(provider, signer.address);

    const tx = await contract.revokeInstitution(walletAddress);
    const waitResult = await waitForConfirmedReceipt(tx, cfg.txConfirmTimeoutMs);
    if (!waitResult.confirmed) return waitResult;

    return {
      confirmed: true,
      txHash: waitResult.receipt.hash,
      blockNumber: waitResult.receipt.blockNumber,
      chainId: cfg.chainId,
      contractAddress: cfg.contractAddress,
      walletAddress: ethers.getAddress(walletAddress),
    };
  } catch (err) {
    return {
      confirmed: false,
      error: parseContractError(contract, err),
    };
  }
}

/**
 * Admin: emergency revocation via CredChainRegistry.adminRevokeCertificate().
 */
export async function adminRevokeCertificateOnChain({ certificateCode, reason }) {
  if (serviceOverride?.adminRevokeCertificateOnChain) {
    return serviceOverride.adminRevokeCertificateOnChain({ certificateCode, reason });
  }

  let contract;
  let cfg;
  let signer;
  let provider;
  try {
    ({ cfg, provider, contract, signer } = await buildClients('admin'));

    const existing = await contract.verifyCertificate(certificateCode, ethers.ZeroHash);
    if (existing.exists && existing.isRevoked) {
      const meta = await findCertificateEventMeta(contract, certificateCode, 'CertificateRevoked');
      return {
        confirmed: true,
        alreadyRevoked: true,
        txHash: meta.txHash,
        blockNumber: meta.blockNumber,
        chainId: cfg.chainId,
        contractAddress: cfg.contractAddress,
      };
    }

    await ensurePositiveGasBalance(provider, signer.address);

    const tx = await contract.adminRevokeCertificate(
      certificateCode,
      reason || 'Emergency admin revocation'
    );
    const waitResult = await waitForConfirmedReceipt(tx, cfg.txConfirmTimeoutMs);
    if (!waitResult.confirmed) return waitResult;

    return {
      confirmed: true,
      txHash: waitResult.receipt.hash,
      blockNumber: waitResult.receipt.blockNumber,
      chainId: cfg.chainId,
      contractAddress: cfg.contractAddress,
    };
  } catch (err) {
    return {
      confirmed: false,
      error: parseContractError(contract, err),
    };
  }
}
