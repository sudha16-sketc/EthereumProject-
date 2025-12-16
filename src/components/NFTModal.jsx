// components/NFTModal.jsx
import React from "react";
import Modal from "react-modal";

Modal.setAppElement("#root"); // Make sure your root id matches

export default function NFTModal({ isOpen, onClose, nftData }) {
  if (!nftData) return null;

  const { contractAddress, tokenId, txHash, image } = nftData;

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      contentLabel="NFT Minted"
      className="max-w-lg mx-auto mt-20 bg-white p-6 rounded-xl shadow-lg"
      overlayClassName="fixed inset-0 bg-black/50 flex items-start justify-center"
    >
      <h2 className="text-2xl font-bold mb-4">🎉 NFT Minted!</h2>
      <img src={image} alt="NFT" className="w-full rounded-md mb-4" />

      <p>
        <strong>Contract Address:</strong>{" "}
        <code className="break-all">{contractAddress}</code>
      </p>
      <p>
        <strong>Token ID:</strong> {tokenId}
      </p>
      <p>
        <strong>Transaction:</strong>{" "}
        <a
          href={`https://sepolia.etherscan.io/tx/${txHash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 underline"
        >
          View on Etherscan
        </a>
      </p>

      <button
        onClick={onClose}
        className="mt-6 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Close
      </button>
    </Modal>
  );
}
