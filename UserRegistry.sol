// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract UserRegistry {
    struct User {
        string username;
        string emailHash; // email hashed off-chain for privacy
        bool exists;
    }

    mapping(address => User) public users;
    address[] public allUsers;

    event UserRegistered(address indexed user, string username);
    event WalletUpdated(address indexed user, address newWallet);

    function registerUser(string memory username, string memory emailHash) external {
        require(!users[msg.sender].exists, "User already registered");
        users[msg.sender] = User(username, emailHash, true);
        allUsers.push(msg.sender);
        emit UserRegistered(msg.sender, username);
    }

    function updateUsername(string memory newUsername) external {
        require(users[msg.sender].exists, "User not registered");
        users[msg.sender].username = newUsername;
    }

    function getUser(address userAddr)
        external
        view
        returns (string memory, string memory, bool)
    {
        User memory u = users[userAddr];
        return (u.username, u.emailHash, u.exists);
    }

    function getAllUsers() external view returns (address[] memory) {
        return allUsers;
    }
}
