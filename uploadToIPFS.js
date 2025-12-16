import axios from "axios";
import fs from "fs";
import FormData from "form-data";
import path from "path";

// Upload SVG file to Pinata
export async function uploadSVGToIPFS(svgContent, username) {
  const tmpDir = path.join(process.cwd(), "temp");
  if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

  const safeName = username ? username.replace(/\s+/g, "_") : "certificate";
  const svgPath = path.join(tmpDir, `${safeName}-certificate.svg`);
  fs.writeFileSync(svgPath, svgContent);

  const formData = new FormData();
  formData.append("file", fs.createReadStream(svgPath));
  formData.append("pinataMetadata", JSON.stringify({ name: `${safeName}-svg` }));

  const res = await axios.post("https://api.pinata.cloud/pinning/pinFileToIPFS", formData, {
    maxBodyLength: Infinity,
    headers: { Authorization: `Bearer ${process.env.PINATA_JWT}`, ...formData.getHeaders() },
    timeout: 120000
  });

  fs.unlinkSync(svgPath);
  if (!res?.data?.IpfsHash) throw new Error("Failed to upload SVG to Pinata");
  return res.data.IpfsHash;
}

// Upload JSON metadata to Pinata
export async function uploadMetadataToIPFS({ username, wallet, course, date, svgCID }) {
  const tmpDir = path.join(process.cwd(), "temp");
  if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

  const metadata = {
    name: `${username} Certificate`,
    description: `Certificate for completing ${course}`,
    image: `ipfs://${svgCID}`,
    attributes: [
      { trait_type: "Course", value: course },
      { trait_type: "Wallet", value: wallet },
      { trait_type: "Date", value: date }
    ]
  };

  const safeName = username ? username.replace(/\s+/g, "_") : "certificate";
  const jsonPath = path.join(tmpDir, `${safeName}-metadata.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(metadata));

  const formData = new FormData();
  formData.append("file", fs.createReadStream(jsonPath));
  formData.append("pinataMetadata", JSON.stringify({ name: `${safeName}-metadata` }));

  const res = await axios.post("https://api.pinata.cloud/pinning/pinFileToIPFS", formData, {
    maxBodyLength: Infinity,
    headers: { Authorization: `Bearer ${process.env.PINATA_JWT}`, ...formData.getHeaders() },
    timeout: 120000
  });

  fs.unlinkSync(jsonPath);
  if (!res?.data?.IpfsHash) throw new Error("Failed to upload metadata JSON to Pinata");
  return res.data.IpfsHash;
}
