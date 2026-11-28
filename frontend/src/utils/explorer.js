/**
 * Chain-aware blockchain explorer URL and label helpers.
 */

const EXPLORER_BASE_BY_CHAIN = {
  11155111: 'https://sepolia.etherscan.io',
};

const NETWORK_NAME_BY_CHAIN = {
  11155111: 'Sepolia Testnet (11155111)',
  31337: 'Local Hardhat (31337)',
};

export function getNetworkLabel(chainId) {
  if (!chainId) return 'Network N/A';
  const numeric = Number(chainId);
  return NETWORK_NAME_BY_CHAIN[numeric] || `Chain ${numeric}`;
}

export function getTxExplorerUrl(chainId, txHash) {
  if (!txHash || !/^0x[0-9a-fA-F]{64}$/.test(String(txHash).trim())) {
    return null;
  }
  const base = EXPLORER_BASE_BY_CHAIN[Number(chainId)];
  return base ? `${base}/tx/${String(txHash).trim()}` : null;
}

export function getAddressExplorerUrl(chainId, address) {
  if (!address || !/^0x[0-9a-fA-F]{40}$/.test(String(address).trim())) {
    return null;
  }
  const base = EXPLORER_BASE_BY_CHAIN[Number(chainId)];
  return base ? `${base}/address/${String(address).trim()}` : null;
}
