// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title CredChainRegistry
 * @notice On-chain registry for issuing, verifying, and revoking SHA-256
 *         academic certificate proofs by authorized educational institutions.
 */
contract CredChainRegistry {
    struct Certificate {
        string certificateId;
        bytes32 documentHash;
        address issuer;
        uint256 issuedAt;
        bool revoked;
        uint256 revokedAt;
        string revocationReason;
        bool exists;
    }

    address public admin;
    uint256 public totalCertificates;

    mapping(address => bool) public authorizedInstitutions;
    mapping(bytes32 => Certificate) private certificates;

    error UnauthorizedAdmin();
    error UnauthorizedInstitution();
    error NotCertificateIssuer();
    error InvalidAddress();
    error InvalidCertificateId();
    error InvalidDocumentHash();
    error DuplicateCertificateId(string certificateId);
    error CertificateNotFound(string certificateId);
    error CertificateAlreadyRevoked(string certificateId);

    event AdminTransferred(address indexed previousAdmin, address indexed newAdmin);
    event InstitutionAuthorized(address indexed institution);
    event InstitutionRevoked(address indexed institution);
    event CertificateIssued(
        bytes32 indexed certificateKey,
        string certificateId,
        bytes32 indexed documentHash,
        address indexed issuer,
        uint256 issuedAt
    );
    event CertificateRevoked(
        bytes32 indexed certificateKey,
        string certificateId,
        address indexed issuer,
        uint256 revokedAt,
        string reason
    );

    modifier onlyAdmin() {
        if (msg.sender != admin) revert UnauthorizedAdmin();
        _;
    }

    modifier onlyAuthorizedInstitution() {
        if (!authorizedInstitutions[msg.sender]) revert UnauthorizedInstitution();
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    /**
     * @notice Transfer contract administration to a new address.
     */
    function transferAdmin(address newAdmin) external onlyAdmin {
        if (newAdmin == address(0)) revert InvalidAddress();
        address previousAdmin = admin;
        admin = newAdmin;
        emit AdminTransferred(previousAdmin, newAdmin);
    }

    /**
     * @notice Authorize an educational institution wallet to issue certificates.
     */
    function authorizeInstitution(address institution) external onlyAdmin {
        if (institution == address(0)) revert InvalidAddress();
        authorizedInstitutions[institution] = true;
        emit InstitutionAuthorized(institution);
    }

    /**
     * @notice Revoke issuing privileges from an institution wallet.
     */
    function revokeInstitution(address institution) external onlyAdmin {
        if (institution == address(0)) revert InvalidAddress();
        authorizedInstitutions[institution] = false;
        emit InstitutionRevoked(institution);
    }

    /**
     * @notice Register a new certificate ID and its SHA-256 document hash on-chain.
     */
    function issueCertificate(
        string calldata certificateId,
        bytes32 documentHash
    ) external onlyAuthorizedInstitution {
        uint256 idLength = bytes(certificateId).length;
        if (idLength == 0 || idLength > 64) revert InvalidCertificateId();
        if (documentHash == bytes32(0)) revert InvalidDocumentHash();

        bytes32 key = keccak256(bytes(certificateId));
        if (certificates[key].exists) {
            revert DuplicateCertificateId(certificateId);
        }

        uint256 timestamp = block.timestamp;
        certificates[key] = Certificate({
            certificateId: certificateId,
            documentHash: documentHash,
            issuer: msg.sender,
            issuedAt: timestamp,
            revoked: false,
            revokedAt: 0,
            revocationReason: "",
            exists: true
        });

        unchecked {
            totalCertificates += 1;
        }

        emit CertificateIssued(key, certificateId, documentHash, msg.sender, timestamp);
    }

    /**
     * @notice Revoke an existing certificate issued by the calling authorized institution.
     */
    function revokeCertificate(
        string calldata certificateId,
        string calldata reason
    ) external onlyAuthorizedInstitution {
        if (bytes(certificateId).length == 0) revert InvalidCertificateId();

        bytes32 key = keccak256(bytes(certificateId));
        Certificate storage cert = certificates[key];
        if (!cert.exists) revert CertificateNotFound(certificateId);
        if (cert.issuer != msg.sender) revert NotCertificateIssuer();
        if (cert.revoked) revert CertificateAlreadyRevoked(certificateId);

        uint256 timestamp = block.timestamp;
        cert.revoked = true;
        cert.revokedAt = timestamp;
        cert.revocationReason = reason;

        emit CertificateRevoked(key, certificateId, msg.sender, timestamp, reason);
    }

    /**
     * @notice Emergency revocation by contract admin (e.g., if an issuer was deauthorized or compromised).
     */
    function adminRevokeCertificate(
        string calldata certificateId,
        string calldata reason
    ) external onlyAdmin {
        if (bytes(certificateId).length == 0) revert InvalidCertificateId();

        bytes32 key = keccak256(bytes(certificateId));
        Certificate storage cert = certificates[key];
        if (!cert.exists) revert CertificateNotFound(certificateId);
        if (cert.revoked) revert CertificateAlreadyRevoked(certificateId);

        uint256 timestamp = block.timestamp;
        cert.revoked = true;
        cert.revokedAt = timestamp;
        cert.revocationReason = reason;

        emit CertificateRevoked(key, certificateId, msg.sender, timestamp, reason);
    }

    /**
     * @notice Verify a certificate ID against an expected SHA-256 document hash.
     */
    function verifyCertificate(
        string calldata certificateId,
        bytes32 documentHash
    )
        external
        view
        returns (
            bool exists,
            bool isValid,
            bool hashMatches,
            bool isRevoked,
            address issuer,
            uint256 issuedAt,
            uint256 revokedAt
        )
    {
        bytes32 key = keccak256(bytes(certificateId));
        Certificate storage cert = certificates[key];

        if (!cert.exists) {
            return (false, false, false, false, address(0), 0, 0);
        }

        bool matches = documentHash != bytes32(0) && cert.documentHash == documentHash;
        bool valid = !cert.revoked && matches;

        return (
            true,
            valid,
            matches,
            cert.revoked,
            cert.issuer,
            cert.issuedAt,
            cert.revokedAt
        );
    }

    /**
     * @notice Fetch full stored metadata for a registered certificate ID.
     */
    function getCertificate(
        string calldata certificateId
    ) external view returns (Certificate memory) {
        bytes32 key = keccak256(bytes(certificateId));
        Certificate memory cert = certificates[key];
        if (!cert.exists) revert CertificateNotFound(certificateId);
        return cert;
    }
}
