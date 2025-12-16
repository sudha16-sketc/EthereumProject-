// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";//interface for interacting with ERC20 tokens

contract GameTreasury is Ownable {
    IERC20 public gameToken;

    event Deposited(address indexed from, uint256 amount);
    event Spent(address indexed player, uint256 amount);
    event Withdrawn(address indexed owner, uint256 amount);

    constructor(address _token, address _initialOwner) Ownable(_initialOwner) {
        gameToken = IERC20(_token);//stores token address in gameToken.
    }

    // Deposit tokens to treasury
    function depositTokens(address from, uint256 amount) external {
        require(amount > 0, "Amount must be > 0");
        require(gameToken.transferFrom(from, address(this), amount), "Transfer failed");
        emit Deposited(from, amount);
    }

    // Spend tokens for an in-game action
    function spendTokens(address player, uint256 amount) external onlyOwner {
        require(amount > 0, "Amount must be > 0");
        require(gameToken.transfer(player, amount), "Transfer failed");
        emit Spent(player, amount);
    }

    // Withdraw tokens (only owner)
    function withdrawTokens(uint256 amount) external onlyOwner {
        require(gameToken.transfer(owner(), amount), "Withdraw failed");
        emit Withdrawn(owner(), amount);
    }

    // View treasury balance
    function getBalance() external view returns (uint256) {
        return gameToken.balanceOf(address(this));
    }
}
