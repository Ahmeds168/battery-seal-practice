// SPDX-License-Identifier: MIT
pragma solidity 0.8.19;

contract BatterySeal {
    struct Version {
        bytes32 hash;
        bool isCurrent;
    }

    mapping(bytes32 => mapping(uint256 => Version)) private versions;
    mapping(bytes32 => uint256) private latestVersionNumber;

    function publish(bytes32 batteryId, bytes32 submittedHash) external {
        uint256 nextVersion = latestVersionNumber[batteryId] + 1;
        if (nextVersion > 1) {
            versions[batteryId][nextVersion - 1].isCurrent = false;
        }
        versions[batteryId][nextVersion].hash = submittedHash;
        latestVersionNumber[batteryId] = nextVersion;
        versions[batteryId][nextVersion].isCurrent = true;
    }

    function getVersion(bytes32 batteryId, uint256 versionNumber) external view returns (Version memory) {
        return versions[batteryId][versionNumber];
    }
}
