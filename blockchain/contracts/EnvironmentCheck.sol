// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title EnvironmentCheck
 * @notice Minimal Phase 5.1 compiler & Hardhat EVM verification contract.
 *         Production credential registry contracts will be added in Phase 5.2.
 */
contract EnvironmentCheck {
    string public constant STAGE = "CredChain Phase 5.1 Environment Ready";

    function ping() external pure returns (string memory) {
        return STAGE;
    }
}
