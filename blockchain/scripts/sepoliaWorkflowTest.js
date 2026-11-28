const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');
const hre = require('hardhat');

/**
 * Post-deployment Sepolia end-to-end smart contract verification test.
 * Uses synthetic test certificate IDs and SHA-256 hashes (no personal PII).
 */
async function main() {
  const networkName = hre.network.name;
  const deploymentsFile = path.resolve(__dirname, `../deployments/${networkName}.json`);

  let contractAddress = (process.env.CREDCHAIN_CONTRACT_ADDRESS || '').trim();
  if (!contractAddress && fs.existsSync(deploymentsFile)) {
    const meta = JSON.parse(fs.readFileSync(deploymentsFile, 'utf8'));
    contractAddress = meta.contractAddress || '';
  }

  if (!contractAddress || !hre.ethers.isAddress(contractAddress)) {
    throw new Error(
      `Missing valid contract address. Deploy first or set CREDCHAIN_CONTRACT_ADDRESS.`
    );
  }

  const [signer] = await hre.ethers.getSigners();
  const registry = await hre.ethers.getContractAt('CredChainRegistry', contractAddress, signer);

  const testCertId = `SEPOLIA-TEST-${Date.now()}`;
  const validHashHex = '0x' + crypto.createHash('sha256').update(`CredChain:${testCertId}`).digest('hex');
  const wrongHashHex = '0x' + crypto.createHash('sha256').update(`Tampered:${testCertId}`).digest('hex');

  console.log(`Running ${networkName} workflow check on ${contractAddress} with ${signer.address}`);

  // 1. Authorize signer as test institution if not already authorized
  const alreadyAuth = await registry.authorizedInstitutions(signer.address);
  if (!alreadyAuth) {
    const authTx = await registry.authorizeInstitution(signer.address);
    await authTx.wait(1);
    console.log(`1. Authorized institution tx: ${authTx.hash}`);
  } else {
    console.log('1. Institution signer already authorized.');
  }

  // 2. Issue synthetic test certificate
  const issueTx = await registry.issueCertificate(testCertId, validHashHex);
  const issueReceipt = await issueTx.wait(1);
  console.log(`2. Issued ${testCertId} tx: ${issueTx.hash} (block ${issueReceipt.blockNumber})`);

  // 3. Verify valid hash
  const validCheck = await registry.verifyCertificate(testCertId, validHashHex);
  assert.strictEqual(validCheck.exists, true);
  assert.strictEqual(validCheck.isValid, true);
  assert.strictEqual(validCheck.hashMatches, true);
  assert.strictEqual(validCheck.isRevoked, false);
  console.log('3. Valid SHA-256 verification passed (isValid=true).');

  // 4. Verify mismatched hash
  const mismatchCheck = await registry.verifyCertificate(testCertId, wrongHashHex);
  assert.strictEqual(mismatchCheck.exists, true);
  assert.strictEqual(mismatchCheck.isValid, false);
  assert.strictEqual(mismatchCheck.hashMatches, false);
  console.log('4. Tampered SHA-256 verification rejected as expected (isValid=false).');

  // 5. Revoke certificate
  const revokeTx = await registry.revokeCertificate(testCertId, 'Sepolia Phase 5.5 verification test');
  await revokeTx.wait(1);
  console.log(`5. Revoked ${testCertId} tx: ${revokeTx.hash}`);

  // 6. Confirm revoked certificate is rejected
  const revokedCheck = await registry.verifyCertificate(testCertId, validHashHex);
  assert.strictEqual(revokedCheck.exists, true);
  assert.strictEqual(revokedCheck.isValid, false);
  assert.strictEqual(revokedCheck.isRevoked, true);
  console.log('6. Revoked certificate verification rejected as expected (isRevoked=true).');
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
