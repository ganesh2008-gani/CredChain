const { expect } = require('chai');
const hre = require('hardhat');

describe('CredChain Phase 5.1 Blockchain Environment', function () {
  it('loads local Hardhat network and Sepolia configuration cleanly', async function () {
    const network = await hre.ethers.provider.getNetwork();
    expect(network.chainId).to.equal(31337n);

    expect(hre.config.networks).to.have.property('localhost');
    expect(hre.config.networks.localhost.url).to.equal('http://127.0.0.1:8545');
    expect(hre.config.networks).to.have.property('sepolia');
    expect(hre.config.networks.sepolia.chainId).to.equal(11155111);
  });

  it('compiles and executes Solidity contract on local EVM', async function () {
    const [deployer] = await hre.ethers.getSigners();
    expect(deployer.address).to.match(/^0x[0-9a-fA-F]{40}$/);

    const Factory = await hre.ethers.getContractFactory('EnvironmentCheck');
    const instance = await Factory.deploy();
    await instance.waitForDeployment();

    expect(await instance.ping()).to.equal('CredChain Phase 5.1 Environment Ready');
  });
});
