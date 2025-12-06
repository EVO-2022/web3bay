// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title SellerStakeVault
 * @notice Manages seller stakes for anti-scam protection
 */
contract SellerStakeVault {
    using SafeERC20 for IERC20;
    
    IERC20 public immutable usdcToken;
    
    struct Stake {
        uint256 amount;
        uint256 lockedAt;
        bool isLocked;
    }
    
    mapping(address => Stake) public stakes;
    mapping(address => uint256) public slashedAmounts;
    
    address public escrowFactory;
    address[] public adminMultisig;
    mapping(address => bool) public isAdmin;
    
    // Stake tiers
    uint256 public constant TIER_1_MAX = 100 * 1e6; // $100 in USDC (6 decimals)
    uint256 public constant TIER_1_STAKE = 25 * 1e6; // $25
    uint256 public constant TIER_2_MAX = 1000 * 1e6; // $1,000
    uint256 public constant TIER_2_STAKE = 50 * 1e6; // $50
    uint256 public constant TIER_3_STAKE = 100 * 1e6; // $100
    
    event StakeDeposited(address indexed seller, uint256 amount);
    event StakeLocked(address indexed seller, uint256 orderId);
    event StakeUnlocked(address indexed seller, uint256 amount);
    event StakeSlashed(address indexed seller, uint256 amount, uint256 orderId);
    event FactoryUpdated(address indexed newFactory);
    
    modifier onlyEscrowFactory() {
        require(msg.sender == escrowFactory, "Not factory");
        _;
    }
    
    modifier onlyAdmin() {
        require(isAdmin[msg.sender], "Not admin");
        _;
    }
    
    constructor(address _usdcToken, address _escrowFactory, address[3] memory _admins) {
        require(_usdcToken != address(0), "Invalid USDC");
        
        usdcToken = IERC20(_usdcToken);
        escrowFactory = _escrowFactory; // Can be zero address initially
        
        for (uint256 i = 0; i < 3; i++) {
            require(_admins[i] != address(0), "Invalid admin");
            adminMultisig.push(_admins[i]);
            isAdmin[_admins[i]] = true;
        }
    }
    
    /**
     * @notice Calculate required stake for an order amount
     */
    function calculateRequiredStake(uint256 orderAmount) public pure returns (uint256) {
        if (orderAmount < TIER_1_MAX) {
            return TIER_1_STAKE;
        } else if (orderAmount < TIER_2_MAX) {
            return TIER_2_STAKE;
        } else {
            return TIER_3_STAKE;
        }
    }
    
    /**
     * @notice Seller deposits stake
     */
    function depositStake() external {
        uint256 amount = calculateRequiredStake(0); // Default to tier 1
        require(amount > 0, "Invalid stake amount");
        
        Stake storage stake = stakes[msg.sender];
        require(!stake.isLocked, "Stake is locked");
        
        if (stake.amount == 0) {
            stake.amount = amount;
            usdcToken.safeTransferFrom(msg.sender, address(this), amount);
            emit StakeDeposited(msg.sender, amount);
        } else {
            // Top up if needed
            uint256 currentStake = stake.amount;
            if (currentStake < amount) {
                uint256 topUp = amount - currentStake;
                stake.amount = amount;
                usdcToken.safeTransferFrom(msg.sender, address(this), topUp);
                emit StakeDeposited(msg.sender, topUp);
            }
        }
    }
    
    /**
     * @notice Deposit specific amount (for higher tiers)
     */
    function depositStakeAmount(uint256 amount) external {
        require(amount > 0, "Invalid amount");
        
        Stake storage stake = stakes[msg.sender];
        require(!stake.isLocked, "Stake is locked");
        
        stake.amount += amount;
        usdcToken.safeTransferFrom(msg.sender, address(this), amount);
        
        emit StakeDeposited(msg.sender, amount);
    }
    
    /**
     * @notice Lock stake for an order (called by factory)
     */
    function lockStake(address seller, uint256 orderId) external onlyEscrowFactory {
        Stake storage stake = stakes[seller];
        require(stake.amount > 0, "No stake");
        require(!stake.isLocked, "Already locked");
        
        stake.isLocked = true;
        stake.lockedAt = block.timestamp;
        
        emit StakeLocked(seller, orderId);
    }
    
    /**
     * @notice Unlock and refund stake after successful trade
     */
    function unlockStake(address seller, uint256 orderId) external onlyEscrowFactory {
        Stake storage stake = stakes[seller];
        require(stake.isLocked, "Not locked");
        
        uint256 amount = stake.amount;
        stake.isLocked = false;
        stake.amount = 0;
        stake.lockedAt = 0;
        
        usdcToken.safeTransfer(seller, amount);
        
        emit StakeUnlocked(seller, amount);
    }
    
    /**
     * @notice Slash stake on dispute loss (called by factory or admin)
     */
    function slashStake(address seller, uint256 orderId) external {
        require(msg.sender == escrowFactory || isAdmin[msg.sender], "Not authorized");
        Stake storage stake = stakes[seller];
        require(stake.isLocked, "Not locked");
        
        uint256 amount = stake.amount;
        stake.isLocked = false;
        stake.amount = 0;
        stake.lockedAt = 0;
        
        slashedAmounts[seller] += amount;
        
        // Slashed funds stay in contract (can be used for platform operations)
        
        emit StakeSlashed(seller, amount, orderId);
    }
    
    /**
     * @notice Check if seller has sufficient stake
     */
    function hasSufficientStake(address seller, uint256 orderAmount) external view returns (bool) {
        Stake memory stake = stakes[seller];
        if (stake.isLocked) {
            return false;
        }
        
        uint256 required = calculateRequiredStake(orderAmount);
        return stake.amount >= required;
    }
    
    /**
     * @notice Get seller's stake info
     */
    function getStake(address seller) external view returns (uint256 amount, bool isLocked, uint256 lockedAt) {
        Stake memory stake = stakes[seller];
        return (stake.amount, stake.isLocked, stake.lockedAt);
    }
    
    /**
     * @notice Set escrow factory address (admin only, can only be set once)
     */
    function setEscrowFactory(address _escrowFactory) external onlyAdmin {
        require(_escrowFactory != address(0), "Invalid factory");
        require(escrowFactory == address(0), "Factory already set");
        
        escrowFactory = _escrowFactory;
        emit FactoryUpdated(_escrowFactory);
    }
    
    /**
     * @notice Withdraw slashed funds (admin only, for platform operations)
     */
    function withdrawSlashedFunds(address to, uint256 amount) external onlyAdmin {
        require(to != address(0), "Invalid address");
        require(amount > 0, "Invalid amount");
        require(usdcToken.balanceOf(address(this)) >= amount, "Insufficient balance");
        
        usdcToken.safeTransfer(to, amount);
    }
}

