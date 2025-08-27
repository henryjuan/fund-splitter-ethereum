// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

contract FundSplitter is Ownable, ReentrancyGuard, Pausable {
    address public recipient1;
    address public recipient2;
    
    uint256 public constant RECIPIENT1_PERCENTAGE = 70;
    uint256 public constant RECIPIENT2_PERCENTAGE = 30;
    uint256 public constant PERCENTAGE_BASE = 100;
    
    mapping(address => uint256) public pendingWithdrawals;
    
    event FundsReceived(address indexed sender, uint256 amount);
    event FundsSplit(address indexed recipient1, uint256 amount1, address indexed recipient2, uint256 amount2);
    event EmergencyWithdrawal(address indexed owner, uint256 amount);
    event RecipientsUpdated(address indexed newRecipient1, address indexed newRecipient2);
    
    constructor(address _recipient1, address _recipient2, address _owner) Ownable(_owner) {
        require(_recipient1 != address(0), "Recipient1 cannot be zero address");
        require(_recipient2 != address(0), "Recipient2 cannot be zero address");
        require(_owner != address(0), "Owner cannot be zero address");
        require(_recipient1 != _recipient2, "Recipients must be different");
        
        recipient1 = _recipient1;
        recipient2 = _recipient2;
    }
    
    receive() external payable whenNotPaused {
        _splitAndTransfer(msg.value);
    }
    
    fallback() external payable whenNotPaused {
        _splitAndTransfer(msg.value);
    }
    
    function _splitAndTransfer(uint256 amount) internal nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        require(recipient1 != address(0) && recipient2 != address(0), "Recipients not set");
        
        emit FundsReceived(msg.sender, amount);
        
        uint256 amount1 = (amount * RECIPIENT1_PERCENTAGE) / PERCENTAGE_BASE;
        uint256 amount2 = amount - amount1;
        
        (bool success1, ) = recipient1.call{value: amount1}("");
        (bool success2, ) = recipient2.call{value: amount2}("");
        
        if (!success1) {
            pendingWithdrawals[recipient1] += amount1;
        }
        if (!success2) {
            pendingWithdrawals[recipient2] += amount2;
        }
        
        emit FundsSplit(recipient1, amount1, recipient2, amount2);
    }
    
    function withdrawPending() external nonReentrant {
        uint256 amount = pendingWithdrawals[msg.sender];
        require(amount > 0, "No pending withdrawals");
        
        pendingWithdrawals[msg.sender] = 0;
        
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Withdrawal failed");
    }
    
    function emergencyWithdraw() external onlyOwner nonReentrant {
        uint256 balance = address(this).balance;
        require(balance > 0, "No funds to withdraw");
        
        (bool success, ) = owner().call{value: balance}("");
        require(success, "Emergency withdrawal failed");
        
        emit EmergencyWithdrawal(owner(), balance);
    }
    
    function updateRecipients(address _recipient1, address _recipient2) external onlyOwner {
        require(_recipient1 != address(0), "Recipient1 cannot be zero address");
        require(_recipient2 != address(0), "Recipient2 cannot be zero address");
        require(_recipient1 != _recipient2, "Recipients must be different");
        
        recipient1 = _recipient1;
        recipient2 = _recipient2;
        
        emit RecipientsUpdated(_recipient1, _recipient2);
    }
    
    function pause() external onlyOwner {
        _pause();
    }
    
    function unpause() external onlyOwner {
        _unpause();
    }
    
    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }
    
    function getPendingWithdrawal(address account) external view returns (uint256) {
        return pendingWithdrawals[account];
    }
}