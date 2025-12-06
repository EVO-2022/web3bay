// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./interfaces/ISellerStakeVault.sol";
import "./interfaces/IMarketplaceEscrowFactory.sol";

/**
 * @title MarketplaceEscrow
 * @notice Non-custodial escrow contract for individual orders
 */
contract MarketplaceEscrow {
    using SafeERC20 for IERC20;
    
    enum OrderStatus { Created, Funded, Delivered, Released, Disputed, Resolved }
    enum ItemType { Physical, Digital, NFT }
    
    IERC20 public immutable usdcToken;
    address public immutable seller;
    address public immutable buyer;
    uint256 public immutable orderAmount;
    ItemType public immutable itemType;
    uint256 public immutable releaseWindow; // Seconds after delivery/transfer
    address public immutable platformFeeRecipient;
    uint256 public immutable platformFeeBps;
    address public immutable escrowFactory;
    uint256 public immutable orderId;
    
    address[] public adminMultisig;
    mapping(address => bool) public isAdmin;
    
    OrderStatus public status;
    uint256 public fundedAt;
    uint256 public deliveredAt;
    uint256 public disputeOpenedAt;
    
    // Dispute resolution tracking
    mapping(address => bool) public adminVote; // admin => vote (true = buyer wins, false = seller wins)
    uint256 public buyerVotes;
    uint256 public sellerVotes;
    bool public disputeResolved;
    
    event OrderFunded(address indexed buyer, uint256 amount);
    event OrderDelivered(uint256 indexed timestamp);
    event OrderReleased(address indexed seller, uint256 sellerAmount, address indexed platform, uint256 platformFee);
    event OrderRefunded(address indexed buyer, uint256 amount);
    event DisputeOpened(address indexed openedBy);
    event DisputeResolved(address indexed winner, bool buyerWins);
    event AdminVoted(address indexed admin, bool buyerWins);
    
    modifier onlyBuyer() {
        require(msg.sender == buyer, "Not buyer");
        _;
    }
    
    modifier onlySeller() {
        require(msg.sender == seller, "Not seller");
        _;
    }
    
    modifier onlyAdmin() {
        require(isAdmin[msg.sender], "Not admin");
        _;
    }
    
    modifier validStatus(OrderStatus _status) {
        require(status == _status, "Invalid status");
        _;
    }
    
    constructor(
        address _usdcToken,
        address _seller,
        address _buyer,
        uint256 _orderAmount,
        uint8 _itemType,
        uint256 _releaseWindow,
        address _platformFeeRecipient,
        uint256 _platformFeeBps,
        address _escrowFactory,
        uint256 _orderId,
        address[3] memory _admins
    ) {
        require(_usdcToken != address(0), "Invalid USDC");
        require(_seller != address(0) && _buyer != address(0), "Invalid addresses");
        require(_orderAmount > 0, "Invalid amount");
        require(_releaseWindow > 0, "Invalid release window");
        
        usdcToken = IERC20(_usdcToken);
        seller = _seller;
        buyer = _buyer;
        orderAmount = _orderAmount;
        itemType = ItemType(_itemType);
        releaseWindow = _releaseWindow;
        platformFeeRecipient = _platformFeeRecipient;
        platformFeeBps = _platformFeeBps;
        escrowFactory = _escrowFactory;
        orderId = _orderId;
        
        for (uint256 i = 0; i < 3; i++) {
            require(_admins[i] != address(0), "Invalid admin");
            adminMultisig.push(_admins[i]);
            isAdmin[_admins[i]] = true;
        }
        
        status = OrderStatus.Created;
    }
    
    /**
     * @notice Buyer funds the escrow
     */
    function fund() external onlyBuyer validStatus(OrderStatus.Created) {
        status = OrderStatus.Funded;
        fundedAt = block.timestamp;
        
        usdcToken.safeTransferFrom(buyer, address(this), orderAmount);
        
        emit OrderFunded(buyer, orderAmount);
    }
    
    /**
     * @notice Seller marks order as delivered
     */
    function markDelivered() external onlySeller validStatus(OrderStatus.Funded) {
        status = OrderStatus.Delivered;
        deliveredAt = block.timestamp;
        
        emit OrderDelivered(block.timestamp);
    }
    
    /**
     * @notice Automatic release after release window expires
     * Can be called by anyone once window expires
     */
    function autoRelease() external validStatus(OrderStatus.Delivered) {
        require(block.timestamp >= deliveredAt + releaseWindow, "Release window not expired");
        _release();
    }
    
    /**
     * @notice Manual release by buyer (before auto-release)
     */
    function release() external onlyBuyer validStatus(OrderStatus.Delivered) {
        _release();
    }
    
    /**
     * @notice Internal release function
     */
    function _release() internal {
        status = OrderStatus.Released;
        
        uint256 platformFee = (orderAmount * platformFeeBps) / 10000;
        uint256 sellerAmount = orderAmount - platformFee;
        
        usdcToken.safeTransfer(seller, sellerAmount);
        usdcToken.safeTransfer(platformFeeRecipient, platformFee);
        
        // Unlock seller stake via factory
        if (escrowFactory != address(0)) {
            try IMarketplaceEscrowFactory(escrowFactory).unlockSellerStake(seller, orderId) {} catch {}
        }
        
        emit OrderReleased(seller, sellerAmount, platformFeeRecipient, platformFee);
    }
    
    /**
     * @notice Buyer opens a dispute
     */
    function openDispute() external onlyBuyer validStatus(OrderStatus.Delivered) {
        require(block.timestamp < deliveredAt + releaseWindow, "Release window expired");
        
        status = OrderStatus.Disputed;
        disputeOpenedAt = block.timestamp;
        
        emit DisputeOpened(buyer);
    }
    
    /**
     * @notice Admin votes on dispute resolution
     * @param buyerWins true if buyer should win, false if seller should win
     */
    function voteOnDispute(bool buyerWins) external onlyAdmin validStatus(OrderStatus.Disputed) {
        require(!adminVote[msg.sender], "Already voted");
        
        adminVote[msg.sender] = true;
        
        if (buyerWins) {
            buyerVotes++;
        } else {
            sellerVotes++;
        }
        
        emit AdminVoted(msg.sender, buyerWins);
        
        // Resolve if 2 votes reached
        if (buyerVotes >= 2 || sellerVotes >= 2) {
            _resolveDispute(buyerVotes >= 2);
        }
    }
    
    /**
     * @notice Auto-resolve dispute after 7 days if no resolution
     */
    function autoResolveDispute() external validStatus(OrderStatus.Disputed) {
        require(block.timestamp >= disputeOpenedAt + 7 days, "Dispute window not expired");
        require(!disputeResolved, "Already resolved");
        
        // Default to buyer wins if no resolution
        _resolveDispute(true);
    }
    
    /**
     * @notice Internal dispute resolution
     */
    function _resolveDispute(bool buyerWins) internal {
        require(!disputeResolved, "Already resolved");
        
        disputeResolved = true;
        status = OrderStatus.Resolved;
        
        if (buyerWins) {
            // Refund buyer
            usdcToken.safeTransfer(buyer, orderAmount);
            // Slash seller stake via factory
            if (escrowFactory != address(0)) {
                try IMarketplaceEscrowFactory(escrowFactory).slashSellerStake(seller, orderId) {} catch {}
            }
            emit OrderRefunded(buyer, orderAmount);
        } else {
            // Release to seller
            uint256 platformFee = (orderAmount * platformFeeBps) / 10000;
            uint256 sellerAmount = orderAmount - platformFee;
            
            usdcToken.safeTransfer(seller, sellerAmount);
            usdcToken.safeTransfer(platformFeeRecipient, platformFee);
            
            // Unlock seller stake via factory
            if (escrowFactory != address(0)) {
                try IMarketplaceEscrowFactory(escrowFactory).unlockSellerStake(seller, orderId) {} catch {}
            }
            
            emit OrderReleased(seller, sellerAmount, platformFeeRecipient, platformFee);
        }
        
        emit DisputeResolved(buyerWins ? buyer : seller, buyerWins);
    }
    
    /**
     * @notice Buyer can cancel before delivery
     */
    function cancel() external onlyBuyer validStatus(OrderStatus.Funded) {
        status = OrderStatus.Resolved;
        
        usdcToken.safeTransfer(buyer, orderAmount);
        
        // Unlock seller stake on cancellation
        if (escrowFactory != address(0)) {
            try IMarketplaceEscrowFactory(escrowFactory).unlockSellerStake(seller, orderId) {} catch {}
        }
        
        emit OrderRefunded(buyer, orderAmount);
    }
    
    /**
     * @notice Get contract balance
     */
    function getBalance() external view returns (uint256) {
        return usdcToken.balanceOf(address(this));
    }
    
    /**
     * @notice Check if release window has expired
     */
    function canAutoRelease() external view returns (bool) {
        return status == OrderStatus.Delivered && 
               deliveredAt > 0 && 
               block.timestamp >= deliveredAt + releaseWindow;
    }
}

