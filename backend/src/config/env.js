import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const rawJwtSecret = (process.env.JWT_SECRET || '').trim();
const DEFAULT_DEV_SECRET = 'credchain_dev_secret_change_in_production';

if (nodeEnv === 'production' && (!rawJwtSecret || rawJwtSecret === DEFAULT_DEV_SECRET)) {
  throw new Error('A strong JWT_SECRET must be set when NODE_ENV=production.');
}

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  jwtSecret: rawJwtSecret || DEFAULT_DEV_SECRET,
  databasePath: process.env.DATABASE_PATH || './data/credchain.db',
  blockchainRpcUrl: (process.env.BLOCKCHAIN_RPC_URL || '').trim(),
  blockchainChainId: Number(process.env.BLOCKCHAIN_CHAIN_ID) || 31337,
  contractAddress: (process.env.CREDCHAIN_CONTRACT_ADDRESS || '').trim(),
  institutionPrivateKey: (process.env.INSTITUTION_PRIVATE_KEY || '').trim(),
  adminPrivateKey: (process.env.ADMIN_PRIVATE_KEY || '').trim(),
  txConfirmTimeoutMs: Number(process.env.TX_CONFIRM_TIMEOUT_MS) || 25000,
};

export default env;
