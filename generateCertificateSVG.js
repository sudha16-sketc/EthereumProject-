// utils/generateCertificateSVG.js
export function generateCertificateSVG(username, walletAddress, course, date) {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
    <rect width="100%" height="100%" fill="#fefefe" stroke="#000" stroke-width="3"/>

    <text x="600" y="150" font-size="42" text-anchor="middle" font-family="serif">
      Certificate of Completion
    </text>

    <text x="600" y="270" font-size="26" text-anchor="middle" font-family="sans-serif">
      This certifies that
    </text>

    <text x="600" y="350" font-size="48" text-anchor="middle" font-family="Georgia" font-weight="700">
      ${username}
    </text>

    <text x="600" y="400" font-size="20" text-anchor="middle" font-family="monospace" fill="#555">
      Wallet: ${walletAddress}
    </text>

    <text x="600" y="480" font-size="24" text-anchor="middle" font-family="sans-serif">
      has successfully completed
    </text>

    <text x="600" y="540" font-size="28" text-anchor="middle" font-family="Georgia" font-weight="600">
      ${course}
    </text>

    <text x="1000" y="720" font-size="20" text-anchor="end" font-family="monospace">
      ${date}
    </text>

    <text x="100" y="720" font-size="16" fill="#444" font-family="monospace">
      Powered by CodeCraft DApp
    </text>
  </svg>`;
}
