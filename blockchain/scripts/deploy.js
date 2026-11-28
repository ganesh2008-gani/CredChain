const fs = require('fs');
const path = require('path');
const hre = require('hardhat');

function isValidPrivateKey(rawKey) {
  if (!rawKey) return false;
  const trimmed = rawKey.trim();
  return /^(0x)?[0-9a-fA-F]{64}$/.test(trimmed);
}

/**
 * Deploy CredChainRegistry to the selected Hardhat network.
 * Validates environment settings safely without logging secrets.
 */
async function main() {
  const networkName = hre.network.name;

  if (networkName === 'mainnet') {
    throw new Error('Refusing to deploy to Ethereum Mainnet during testnet deployment.');
  }

  if (networkName === 'sepolia') {
    const rpcUrl = (process.env.SEPOLIA_RPC_URL || '').trim();
    if (!rpcUrl || !/^https?:\/\//i.test(rpcUrl)) {
      throw new Error(
        'Missing or invalid SEPOLIA_RPC_URL in blockchain/.env (must start with http:// or https://).'
      );
    }
    if (!isValidPrivateKey(process.env.PRIVATE_KEY)) {
      throw new Error(
        'Missing or invalid PRIVATE_KEY in blockchain/.env (expected 64-char hex string).'
      );
    }
  }

  const { chainId } = await hre.ethers.provider.getNetwork();
  if (networkName === 'sepolia' && Number(chainId) !== 11155111) {
    throw new Error(
      `Expected Sepolia chainId 11155111, got ${chainId.toString()}. Check SEPOLIA_RPC_URL.`
    );
  }

  const signers = await hre.ethers.getSigners();
  if (signers.length === 0) {
    throw new Error(
      `No deployer account configured for network "${networkName}". Set PRIVATE_KEY in blockchain/.env.`
    );
  }

  const deployer = signers[0];
  const balanceWei = await hre.ethers.provider.getBalance(deployer.address);
  if (balanceWei === 0n) {
    throw new Error(
      `Deployer wallet ${deployer.address} has 0 ETH on ${networkName}. Fund it with test ETH before deploying.`
    );
  }

  console.log(`Deploying CredChainRegistry to ${networkName} (chainId: ${chainId.toString()})`);
  console.log(`Deployer: ${deployer.address} (${hre.ethers.formatEther(balanceWei)} ETH)`);

  const Registry = await hre.ethers.getContractFactory('CredChainRegistry');
  const registry = await Registry.deploy();
  await registry.waitForDeployment();

  const deployTx = registry.deploymentTransaction();
  const confirmations = networkName === 'sepolia' ? 2 : 1;
  const receipt = deployTx ? await deployTx.wait(confirmations) : null;

  const contractAddress = await registry.getAddress();
  const adminAddress = await registry.admin();
  const txHash = deployTx ? deployTx.hash : '';

  console.log(`CredChainRegistry deployed at: ${contractAddress}`);
  console.log(`Deployment Tx Hash: ${txHash}`);
  console.log(`Contract Admin: ${adminAddress}`);

  const initialInst = (process.env.INITIAL_INSTITUTION_ADDRESS || '').trim();
  if (initialInst && hre.ethers.isAddress(initialInst)) {
    const authTx = await registry.authorizeInstitution(initialInst);
    await authTx.wait(1);
    console.log(`Authorized initial institution: ${initialInst} (tx: ${authTx.hash})`);
  }

  const deploymentsDir = path.resolve(__dirname, '../deployments');
  fs.mkdirSync(deploymentsDir, { recursive: true });
  const recordPath = path.join(deploymentsDir, `${networkName}.json`);
  const record = {
    contractName: 'CredChainRegistry',
    network: networkName,
    chainId: Number(chainId),
    contractAddress,
    deployerAddress: deployer.address,
    adminAddress,
    deploymentTxHash: txHash,
    blockNumber: receipt ? receipt.blockNumber : null,
    deployedAt: new Date().toISOString(),
  };
  fs.writeFileSync(recordPath, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  console.log(`Saved safe deployment metadata to: ${recordPath}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
