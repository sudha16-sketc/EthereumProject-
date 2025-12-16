// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract CodeCraftCertificate is ERC721URIStorage, Ownable {
    uint256 private _tokenIds;
    string public baseURI;

    constructor(string memory _baseURI) ERC721("CodeCraft Certificate", "CCNFT") Ownable(msg.sender) {
        baseURI = _baseURI;
    }

    // Only the backend (owner) can mint certificates
    function mintCertificate(address player, string memory metadataCID) external onlyOwner returns (uint256) {
        _tokenIds += 1;
        uint256 newId = _tokenIds;

        string memory fullURI = string(abi.encodePacked(baseURI, metadataCID));
        _mint(player, newId);   
        _setTokenURI(newId, fullURI);

        return newId;
    }

    function setBaseURI(string memory newBaseURI) external onlyOwner {
        baseURI = newBaseURI;
    }
}
