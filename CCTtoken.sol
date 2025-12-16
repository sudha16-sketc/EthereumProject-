// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

// a library of secure and well-tested smart contract code.
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title CodeCraftToken (CCT) - mintable utility token for CodeCraft
//transfer(), balanceOf(), approve() (from ERC20)
//owner(), onlyOwner modifier (from Ownable)
contract CodeCraftToken is ERC20, Ownable {
    constructor(uint256 initialSupply) ERC20("CodeCraft Token", "CCT") Ownable(msg.sender) {
        // initialSupply is expected in whole tokens (not wei). convert when deploying.
        _mint(msg.sender, initialSupply * (10 ** decimals()));
    }

    /// @notice Mint new tokens (only owner)
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    /// @notice Burn caller's tokens (amount in smallest unit)
    function burn(uint256 amount) external {
        _burn(msg.sender, amount);
    }
}
