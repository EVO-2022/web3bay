// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./MarketplaceEscrow.sol";
import "./SellerStakeVault.sol";

/**
 * @title MarketplaceEscrowFactory
 * @notice Factory contract for creating escrow instances
 */
contract MarketplaceEscrowFactory {
    address public immutable usdcToken;
    address public immutable sellerStakeVault;
    address public immutable platformFeeRecipient;
    uint256 public immutable platformFeeBps; // Basis points (e.g., 250 = 2.5%)
    
    address[] public adminMultisig; // 2-of-3 multisig addresses
    mapping(address => bool) public isAdmin;
    
    mapping(uint256 => address) public escrows; // orderId => escrow address
    uint256 public orderCounter;
    
    event EscrowCreated(uint256 indexed orderId, address indexed escrow, address indexed seller, address buyer);
    event AdminUpdated(address indexed admin, bool isAdmin);
    
    modifier onlyAdmin() {
        require(isAdmin[msg.sender], "Not admin");
        _;
    }
    
    constructor(
        address _usdcToken,
        address _sellerStakeVault,
        address _platformFeeRecipient,
        uint256 _platformFeeBps,
        address[3] memory _admins
    ) {
        require(_usdcToken != address(0), "Invalid USDC");
        require(_sellerStakeVault != address(0), "Invalid stake vault");
        require(_platformFeeRecipient != address(0), "Invalid fee recipient");
        require(_platformFeeBps <= 1000, "Fee too high"); // Max 10%
        
        usdcToken = _usdcToken;
        sellerStakeVault = _sellerStakeVault;
        platformFeeRecipient = _platformFeeRecipient;
        platformFeeBps = _platformFeeBps;
        
        for (uint256 i = 0; i < 3; i++) {
            require(_admins[i] != address(0), "Invalid admin");
            adminMultisig.push(_admins[i]);
            isAdmin[_admins[i]] = true;
            emit AdminUpdated(_admins[i], true);
        }
    }
    
    /**
     * @notice Create a new escrow for an order
     * @param seller Address of the seller
     * @param buyer Address of the buyer
     * @param amount Total order amount in USDC
     * @param itemType Type of item (0=Physical, 1=Digital, 2=NFT)
     * @param releaseWindow Release window in seconds
     * @return orderId The order ID
     * @return escrowAddress The escrow contract address
     */
    function createEscrow(
        address seller,
        address buyer,
        uint256 amount,
        uint8 itemType,
        uint256 releaseWindow
    ) external returns (uint256 orderId, address escrowAddress) {
        require(seller != address(0) && buyer != address(0), "Invalid addresses");
        require(amount > 0, "Invalid amount");
        require(itemType <= 2, "Invalid item type");
        require(releaseWindow > 0, "Invalid release window");
        
        // Check and lock seller stake
        SellerStakeVault vault = SellerStakeVault(sellerStakeVault);
        require(vault.hasSufficientStake(seller, amount), "Insufficient seller stake");
        
        orderId = orderCounter++;
        
        MarketplaceEscrow escrow = new MarketplaceEscrow(
            usdcToken,
            seller,
            buyer,
            amount,
            itemType,
            releaseWindow,
            platformFeeRecipient,
            platformFeeBps,
            address(this),
            orderId,
            adminMultisig
        );
        
        escrowAddress = address(escrow);
        escrows[orderId] = escrowAddress;
        
        // Lock seller stake
        vault.lockStake(seller, orderId);
        
        emit EscrowCreated(orderId, escrowAddress, seller, buyer);
        
        return (orderId, escrowAddress);
    }
    
    /**
     * @notice Get escrow address for an order
     */
    function getEscrow(uint256 orderId) external view returns (address) {
        return escrows[orderId];
    }
    
    /**
     * @notice Unlock seller stake (called by escrow)
     */
    function unlockSellerStake(address seller, uint256 orderId) external {
        require(escrows[orderId] == msg.sender, "Not escrow");
        SellerStakeVault vault = SellerStakeVault(sellerStakeVault);
        vault.unlockStake(seller, orderId);
    }
    
    /**
     * @notice Slash seller stake (called by escrow on dispute loss)
     */
    function slashSellerStake(address seller, uint256 orderId) external {
        require(escrows[orderId] == msg.sender, "Not escrow");
        SellerStakeVault vault = SellerStakeVault(sellerStakeVault);
        vault.slashStake(seller, orderId);
    }
}

