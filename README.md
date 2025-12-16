# 🎮 CodeCraft – Gamified Learning DApp on Ethereum

CodeCraft is a **gamified blockchain-based learning platform** that combines interactive gameplay with Web3 concepts. Users learn coding concepts by playing a game, answering questions, earning rewards, and upgrading characters using blockchain tokens and NFTs.

This project was built as an academic + practical demonstration of **React, Solidity, Ethereum, and Web3 integration**, with a strong focus on user experience and gamification.

---

## 🚀 Features

* 🎭 **Character Selection System** (unique character IDs)
* 🕹️ **Game-based Learning Modules** (quiz + platformer-style gameplay)
* 🪙 **ERC-20 Utility Token (CCT)** for rewards
* 🖼️ **NFT Minting** for achievements and milestones
* 🔐 **MetaMask Wallet Integration**
* 📊 **Score & Progress Tracking**
* ✨ **Modern Gaming UI with Animations**

---

## 🏗️ System Architecture

* **Frontend:** React + Vite + Three.js
* **Blockchain:** Ethereum (Ganache / Testnet)
* **Smart Contracts:** Solidity (ERC20, NFT)
* **Wallet:** MetaMask
* **Tools & Libraries:**

  * OpenZeppelin
  * Ethers.js
  * Three.js
  * EmailJS (for contact/forms)

---

## 🧩 Tech Stack

### Frontend

* React
* Vite
* JavaScript
* Three.js
* CSS / Tailwind (if used)

### Backend (Blockchain)

* Solidity
* Ethereum
* Ganache
* Hardhat / Truffle
* OpenZeppelin Contracts

---

## 📂 Project Structure

```
CodeCraft/
│── client/              # React frontend
│   ├── components/
│   ├── pages/
│   ├── assets/
│   └── utils/
│
│── contracts/           # Solidity smart contracts
│   ├── CodeCraftToken.sol
│   ├── NFTContract.sol
│
│── scripts/             # Deployment scripts
│── public/
│── README.md
```

---

## ⚙️ Installation & Setup

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/your-username/codecraft.git
cd codecraft
```

### 2️⃣ Install Dependencies

```bash
npm install
```

### 3️⃣ Start Local Blockchain

```bash
ganache
```

### 4️⃣ Deploy Smart Contracts

```bash
npx hardhat run scripts/deploy.js --network localhost
```

### 5️⃣ Run Frontend

```bash
npm run dev
```

---

## 🔑 Environment Variables

Create a `.env` file in the root directory:

```
VITE_APP_EMAILJS_SERVICE_ID=your_service_id
VITE_APP_EMAILJS_TEMPLATE_ID=your_template_id
VITE_APP_EMAILJS_PUBLIC_KEY=your_public_key
```

---

## 🧪 Testing

* Smart contract testing using Hardhat
* Manual UI testing with MetaMask
* Edge-case handling for failed transactions

---

## 📸 Screenshots (Suggested)

* MetaMask Wallet Connection
* Character Selection Screen
* Gameplay & Quiz
* Token Reward Transaction
* NFT Minting Confirmation

---

## ⚠️ Challenges Faced

* Smart contract deployment & gas optimization
* Wallet connection & transaction handling
* Integrating Three.js with React
* Managing blockchain state with UI state

---

## 🔮 Future Enhancements

* Layer 2 (Polygon / Arbitrum) integration
* Multiplayer learning modes
* DAO-based governance
* Mobile application version
* More learning modules & characters

---

## 📚 References

* Ethereum Documentation
* OpenZeppelin Docs
* React Documentation
* Solidity Docs

---

## 👨‍💻 Author

**Sudhakar Sutar**
Final Year Project – CodeCraft

---

## 📜 License

This project is licensed under the MIT License.

---

✨ *CodeCraft turns learning into an adventure powered by blockchain.*
