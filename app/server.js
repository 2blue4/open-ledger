const express = require("express");
const path = require("path");
const { execFile } = require("child_process");
const solanaWeb3 = require("@solana/web3.js");

const app = express();
const PORT = 7777;

app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

// local validator
const connection = new solanaWeb3.Connection("http://127.0.0.1:8899", "confirmed");

// devnet
//const connection = new solanaWeb3.Connection("https://api.devnet.solana.com", "confirmed");

// mainnet
//const connection = new solanaWeb3.Connection("https://api.mainnet.solana.com", "confirmed");

// Put your real public keys here
const wallets = {
  A: "4wEV6xsb4tcQBs1bnmV5hEHtZeP4UkEh5JDBdChD5o2E",
  B: "98WVyaLGMXr5QomSboAe2XT3GNQMZUogUfuXZiiugbGd",
  C: "3wnv8jdfQEa5aKNqVWib3x8WJbvrF2d9TRiFWRnZc847",
};

function isValidWalletName(name) {
  return ["A", "B", "C"].includes(name);
}

function isValidAmount(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n <= 1000;
}

app.get("/api/wallets", async (req, res) => {
  try {
    const result = {};

    for (const [name, address] of Object.entries(wallets)) {
      const pubkey = new solanaWeb3.PublicKey(address);
      const lamports = await connection.getBalance(pubkey);

      result[name] = {
        address,
        balance: lamports / solanaWeb3.LAMPORTS_PER_SOL,
      };
    }

    res.json(result);
  } catch (err) {
    console.error("wallet load error:", err);
    res.status(500).json({ error: "Failed to load wallet balances" });
  }
});

app.post("/api/airdrop", (req, res) => {
  const { walletName, amount } = req.body;

  if (!isValidWalletName(walletName)) {
    return res.status(400).json({ error: "Invalid wallet selection" });
  }

  if (!isValidAmount(amount)) {
    return res.status(400).json({ error: "Invalid amount" });
  }

  const address = wallets[walletName];

  try {
    new solanaWeb3.PublicKey(address);
  } catch {
    return res.status(400).json({ error: "Configured wallet address is invalid" });
  }

  const amountStr = String(Number(amount));

  execFile(
    "solana",
    ["airdrop", amountStr, address, "--url", "http://127.0.0.1:8899"],
    (error, stdout, stderr) => {
      if (error) {
        console.error("airdrop error:", error);
        return res.status(500).json({
          error: stderr?.trim() || error.message || "Airdrop failed",
        });
      }

      res.json({
        ok: true,
        walletName,
        address,
        amount: amountStr,
        output: stdout.trim(),
      });
    }
  );
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});