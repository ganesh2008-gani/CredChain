const { expect } = require('chai');
const hre = require('hardhat');

describe('CredChainRegistry', function () {
  async function deployRegistryFixture() {
    const [admin, institutionA, institutionB, unauthorizedUser, employer] =
      await hre.ethers.getSigners();

    const Registry = await hre.ethers.getContractFactory('CredChainRegistry');
    const registry = await Registry.deploy();
    await registry.waitForDeployment();

    // Authorize institutionA by default for issuance tests
    await registry.connect(admin).authorizeInstitution(institutionA.address);

    const sampleId = 'CRED-PIT-2026-849201';
    const sampleHash = hre.ethers.sha256(
      hre.ethers.toUtf8Bytes(`${sampleId}|Aarav Sharma|B.Tech CS|8.94 CGPA`)
    );
    const tamperedHash = hre.ethers.sha256(
      hre.ethers.toUtf8Bytes(`${sampleId}|Aarav Sharma|B.Tech CS|9.99 CGPA`)
    );

    return {
      registry,
      admin,
      institutionA,
      institutionB,
      unauthorizedUser,
      employer,
      sampleId,
      sampleHash,
      tamperedHash,
    };
  }

  describe('Access Control & Institution Authorization', function () {
    it('sets deployer as admin and authorizes/revokes institutions properly', async function () {
      const { registry, admin, institutionA, institutionB } =
        await deployRegistryFixture();

      expect(await registry.admin()).to.equal(admin.address);
      expect(await registry.authorizedInstitutions(institutionA.address)).to.equal(true);
      expect(await registry.authorizedInstitutions(institutionB.address)).to.equal(false);

      await expect(registry.connect(admin).authorizeInstitution(institutionB.address))
        .to.emit(registry, 'InstitutionAuthorized')
        .withArgs(institutionB.address);
      expect(await registry.authorizedInstitutions(institutionB.address)).to.equal(true);

      await expect(registry.connect(admin).revokeInstitution(institutionB.address))
        .to.emit(registry, 'InstitutionRevoked')
        .withArgs(institutionB.address);
      expect(await registry.authorizedInstitutions(institutionB.address)).to.equal(false);
    });

    it('rejects non-admin authorization attempts and zero addresses', async function () {
      const { registry, admin, institutionA, unauthorizedUser } =
        await deployRegistryFixture();

      await expect(
        registry.connect(unauthorizedUser).authorizeInstitution(unauthorizedUser.address)
      ).to.be.revertedWithCustomError(registry, 'UnauthorizedAdmin');

      await expect(
        registry.connect(institutionA).revokeInstitution(institutionA.address)
      ).to.be.revertedWithCustomError(registry, 'UnauthorizedAdmin');

      await expect(
        registry.connect(admin).authorizeInstitution(hre.ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(registry, 'InvalidAddress');

      await expect(
        registry.connect(admin).transferAdmin(hre.ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(registry, 'InvalidAddress');
    });

    it('supports admin transfer and blocks previous admin afterward', async function () {
      const { registry, admin, institutionB } = await deployRegistryFixture();

      await expect(registry.connect(admin).transferAdmin(institutionB.address))
        .to.emit(registry, 'AdminTransferred')
        .withArgs(admin.address, institutionB.address);

      await expect(
        registry.connect(admin).authorizeInstitution(admin.address)
      ).to.be.revertedWithCustomError(registry, 'UnauthorizedAdmin');
    });
  });

  describe('Certificate Issuance & Validation', function () {
    it('allows an authorized institution to issue a certificate and records metadata', async function () {
      const { registry, institutionA, sampleId, sampleHash } =
        await deployRegistryFixture();

      const tx = await registry
        .connect(institutionA)
        .issueCertificate(sampleId, sampleHash);
      const receipt = await tx.wait();
      const block = await hre.ethers.provider.getBlock(receipt.blockNumber);

      await expect(tx)
        .to.emit(registry, 'CertificateIssued')
        .withArgs(
          hre.ethers.keccak256(hre.ethers.toUtf8Bytes(sampleId)),
          sampleId,
          sampleHash,
          institutionA.address,
          block.timestamp
        );

      expect(await registry.totalCertificates()).to.equal(1n);

      const stored = await registry.getCertificate(sampleId);
      expect(stored.certificateId).to.equal(sampleId);
      expect(stored.documentHash).to.equal(sampleHash);
      expect(stored.issuer).to.equal(institutionA.address);
      expect(stored.issuedAt).to.equal(BigInt(block.timestamp));
      expect(stored.revoked).to.equal(false);
    });

    it('blocks unauthorized addresses and revoked institutions from issuing', async function () {
      const { registry, admin, institutionA, unauthorizedUser, sampleId, sampleHash } =
        await deployRegistryFixture();

      await expect(
        registry.connect(unauthorizedUser).issueCertificate(sampleId, sampleHash)
      ).to.be.revertedWithCustomError(registry, 'UnauthorizedInstitution');

      await registry.connect(admin).revokeInstitution(institutionA.address);

      await expect(
        registry.connect(institutionA).issueCertificate(sampleId, sampleHash)
      ).to.be.revertedWithCustomError(registry, 'UnauthorizedInstitution');
    });

    it('validates certificate ID length and non-zero SHA-256 hash', async function () {
      const { registry, institutionA, sampleId, sampleHash } =
        await deployRegistryFixture();

      await expect(
        registry.connect(institutionA).issueCertificate('', sampleHash)
      ).to.be.revertedWithCustomError(registry, 'InvalidCertificateId');

      const oversizedId = 'A'.repeat(65);
      await expect(
        registry.connect(institutionA).issueCertificate(oversizedId, sampleHash)
      ).to.be.revertedWithCustomError(registry, 'InvalidCertificateId');

      await expect(
        registry.connect(institutionA).issueCertificate(sampleId, hre.ethers.ZeroHash)
      ).to.be.revertedWithCustomError(registry, 'InvalidDocumentHash');
    });

    it('prevents duplicate certificate IDs across same or different institutions', async function () {
      const { registry, admin, institutionA, institutionB, sampleId, sampleHash } =
        await deployRegistryFixture();

      await registry.connect(admin).authorizeInstitution(institutionB.address);
      await registry.connect(institutionA).issueCertificate(sampleId, sampleHash);

      await expect(
        registry.connect(institutionA).issueCertificate(sampleId, sampleHash)
      )
        .to.be.revertedWithCustomError(registry, 'DuplicateCertificateId')
        .withArgs(sampleId);

      await expect(
        registry.connect(institutionB).issueCertificate(sampleId, sampleHash)
      )
        .to.be.revertedWithCustomError(registry, 'DuplicateCertificateId')
        .withArgs(sampleId);
    });
  });

  describe('Certificate Verification & Hash Mismatch', function () {
    it('verifies valid certificate ID and matching SHA-256 hash', async function () {
      const { registry, institutionA, employer, sampleId, sampleHash } =
        await deployRegistryFixture();

      await registry.connect(institutionA).issueCertificate(sampleId, sampleHash);

      const res = await registry
        .connect(employer)
        .verifyCertificate(sampleId, sampleHash);

      expect(res.exists).to.equal(true);
      expect(res.isValid).to.equal(true);
      expect(res.hashMatches).to.equal(true);
      expect(res.isRevoked).to.equal(false);
      expect(res.issuer).to.equal(institutionA.address);
      expect(res.issuedAt).to.be.greaterThan(0n);
      expect(res.revokedAt).to.equal(0n);
    });

    it('detects document hash mismatch when certificate data is altered', async function () {
      const { registry, institutionA, employer, sampleId, sampleHash, tamperedHash } =
        await deployRegistryFixture();

      await registry.connect(institutionA).issueCertificate(sampleId, sampleHash);

      const res = await registry
        .connect(employer)
        .verifyCertificate(sampleId, tamperedHash);

      expect(res.exists).to.equal(true);
      expect(res.isValid).to.equal(false);
      expect(res.hashMatches).to.equal(false);
      expect(res.isRevoked).to.equal(false);
      expect(res.issuer).to.equal(institutionA.address);
    });

    it('returns exists=false for non-existent certificate IDs', async function () {
      const { registry, employer, sampleHash } = await deployRegistryFixture();

      const res = await registry
        .connect(employer)
        .verifyCertificate('CRED-NON-EXISTENT', sampleHash);

      expect(res.exists).to.equal(false);
      expect(res.isValid).to.equal(false);
      expect(res.hashMatches).to.equal(false);
      expect(res.isRevoked).to.equal(false);
      expect(res.issuer).to.equal(hre.ethers.ZeroAddress);

      await expect(registry.getCertificate('CRED-NON-EXISTENT'))
        .to.be.revertedWithCustomError(registry, 'CertificateNotFound')
        .withArgs('CRED-NON-EXISTENT');
    });
  });

  describe('Certificate Revocation', function () {
    it('allows original authorized issuer to revoke a certificate and invalidates verification', async function () {
      const { registry, institutionA, employer, sampleId, sampleHash } =
        await deployRegistryFixture();

      await registry.connect(institutionA).issueCertificate(sampleId, sampleHash);

      const revokeTx = await registry
        .connect(institutionA)
        .revokeCertificate(sampleId, 'Superseded by updated transcript');
      const receipt = await revokeTx.wait();
      const block = await hre.ethers.provider.getBlock(receipt.blockNumber);

      await expect(revokeTx)
        .to.emit(registry, 'CertificateRevoked')
        .withArgs(
          hre.ethers.keccak256(hre.ethers.toUtf8Bytes(sampleId)),
          sampleId,
          institutionA.address,
          block.timestamp,
          'Superseded by updated transcript'
        );

      const res = await registry
        .connect(employer)
        .verifyCertificate(sampleId, sampleHash);

      expect(res.exists).to.equal(true);
      expect(res.isValid).to.equal(false);
      expect(res.hashMatches).to.equal(true);
      expect(res.isRevoked).to.equal(true);
      expect(res.revokedAt).to.equal(BigInt(block.timestamp));

      const stored = await registry.getCertificate(sampleId);
      expect(stored.revocationReason).to.equal('Superseded by updated transcript');
    });

    it('prevents other institutions, unauthorized users, missing IDs, and double revocation', async function () {
      const {
        registry,
        admin,
        institutionA,
        institutionB,
        unauthorizedUser,
        sampleId,
        sampleHash,
      } = await deployRegistryFixture();

      await registry.connect(admin).authorizeInstitution(institutionB.address);
      await registry.connect(institutionA).issueCertificate(sampleId, sampleHash);

      await expect(
        registry.connect(unauthorizedUser).revokeCertificate(sampleId, 'Hack')
      ).to.be.revertedWithCustomError(registry, 'UnauthorizedInstitution');

      await expect(
        registry.connect(institutionB).revokeCertificate(sampleId, 'Cross-tenant attempt')
      ).to.be.revertedWithCustomError(registry, 'NotCertificateIssuer');

      await expect(
        registry.connect(institutionA).revokeCertificate('CRED-UNKNOWN', 'Missing')
      )
        .to.be.revertedWithCustomError(registry, 'CertificateNotFound')
        .withArgs('CRED-UNKNOWN');

      await registry.connect(institutionA).revokeCertificate(sampleId, 'Valid revocation');

      await expect(
        registry.connect(institutionA).revokeCertificate(sampleId, 'Second attempt')
      )
        .to.be.revertedWithCustomError(registry, 'CertificateAlreadyRevoked')
        .withArgs(sampleId);
    });

    it('blocks a deauthorized institution from revoking its previously issued certificate', async function () {
      const { registry, admin, institutionA, employer, sampleId, sampleHash } =
        await deployRegistryFixture();

      await registry.connect(institutionA).issueCertificate(sampleId, sampleHash);
      await registry.connect(admin).revokeInstitution(institutionA.address);

      await expect(
        registry
          .connect(institutionA)
          .revokeCertificate(sampleId, 'Attempt after deauthorization')
      ).to.be.revertedWithCustomError(registry, 'UnauthorizedInstitution');

      // Certificate remains valid until revoked by admin emergency revocation
      const verifyRes = await registry
        .connect(employer)
        .verifyCertificate(sampleId, sampleHash);
      expect(verifyRes.isValid).to.equal(true);
      expect(verifyRes.isRevoked).to.equal(false);
    });

    it('allows admin emergency revocation and blocks unauthorized callers', async function () {
      const {
        registry,
        admin,
        institutionA,
        institutionB,
        unauthorizedUser,
        employer,
        sampleId,
        sampleHash,
      } = await deployRegistryFixture();

      await registry.connect(admin).authorizeInstitution(institutionB.address);
      await registry.connect(institutionA).issueCertificate(sampleId, sampleHash);

      await expect(
        registry
          .connect(unauthorizedUser)
          .adminRevokeCertificate(sampleId, 'Unauthorized emergency revoke')
      ).to.be.revertedWithCustomError(registry, 'UnauthorizedAdmin');

      await expect(
        registry
          .connect(institutionB)
          .adminRevokeCertificate(sampleId, 'Non-admin institution attempt')
      ).to.be.revertedWithCustomError(registry, 'UnauthorizedAdmin');

      const adminTx = await registry
        .connect(admin)
        .adminRevokeCertificate(sampleId, 'Emergency administrative revocation');
      const receipt = await adminTx.wait();
      const block = await hre.ethers.provider.getBlock(receipt.blockNumber);

      await expect(adminTx)
        .to.emit(registry, 'CertificateRevoked')
        .withArgs(
          hre.ethers.keccak256(hre.ethers.toUtf8Bytes(sampleId)),
          sampleId,
          admin.address,
          block.timestamp,
          'Emergency administrative revocation'
        );

      const verifyRes = await registry
        .connect(employer)
        .verifyCertificate(sampleId, sampleHash);
      expect(verifyRes.exists).to.equal(true);
      expect(verifyRes.isValid).to.equal(false);
      expect(verifyRes.hashMatches).to.equal(true);
      expect(verifyRes.isRevoked).to.equal(true);
      expect(verifyRes.revokedAt).to.equal(BigInt(block.timestamp));
    });
  });
});
