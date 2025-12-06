// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IMarketplaceEscrowFactory {
    function unlockSellerStake(address seller, uint256 orderId) external;
    function slashSellerStake(address seller, uint256 orderId) external;
}

