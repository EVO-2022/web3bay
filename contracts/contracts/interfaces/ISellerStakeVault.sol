// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ISellerStakeVault {
    function hasSufficientStake(address seller, uint256 orderAmount) external view returns (bool);
    function lockStake(address seller, uint256 orderId) external;
    function unlockStake(address seller, uint256 orderId) external;
}

