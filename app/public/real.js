const connection = new solanaWeb3.Connection("http://127.0.0.1:8899", "confirmed");

let connectedWallet = null;
let watchedWallets = null;

async function loadWallets() {
  const res = await fetch("/api/wallets");
  if (!res.ok) throw new Error("Failed to load wallets");
  return res.json();
}

function setStatus(name, message, type = "") {
  const el = document.getElementById(`status${name}`);
  el.innerText = message;
  el.className = `status ${type}`.trim();
}

function setConnectedStatus(message, type = "") {
  const el = document.getElementById("connectedStatus");
  el.innerText = message;
  el.className = `status ${type}`.trim();
}

function setSendStatus(message, type = "") {
  const el = document.getElementById("sendStatus");
  el.innerText = message;
  el.className = `status ${type}`.trim();
}

async function refreshConnectedWallet() {
  if (!connectedWallet) {
    document.getElementById("connectedWallet").innerText = "Not connected";
    document.getElementById("connectedBalance").innerText = "-- SOL";
    return;
  }

  const lamports = await connection.getBalance(connectedWallet);
  document.getElementById("connectedWallet").innerText = connectedWallet.toBase58();
  document.getElementById("connectedBalance").innerText =
    `${(lamports / solanaWeb3.LAMPORTS_PER_SOL).toFixed(4)} SOL`;
}

async function refreshWallet(name) {
  try {
    if (!watchedWallets) watchedWallets = await loadWallets();
    const wallet = watchedWallets[name];

    document.getElementById(`address${name}`).innerText = wallet.address;
    document.getElementById(`balance${name}`).innerText = `${wallet.balance.toFixed(4)} SOL`;
    setStatus(name, "Updated", "success");
  } catch (err) {
    console.error(err);
    setStatus(name, "Refresh failed", "error");
  }
}

async function refreshAllWallets() {
  try {
    watchedWallets = await loadWallets();

    ["A", "B", "C"].forEach((name) => {
      document.getElementById(`address${name}`).innerText = watchedWallets[name].address;
      document.getElementById(`balance${name}`).innerText =
        `${watchedWallets[name].balance.toFixed(4)} SOL`;
      setStatus(name, "Updated", "success");
    });

    await refreshConnectedWallet();
  } catch (err) {
    console.error(err);
    ["A", "B", "C"].forEach((name) => setStatus(name, "Refresh failed", "error"));
  }
}

async function airdropWallet(name) {
  const input = document.getElementById(`amount${name}`);
  const amount = input.value.trim();

  if (!amount) {
    setStatus(name, "Enter an amount first", "error");
    return;
  }

  try {
    setStatus(name, "Running airdrop...");
    const res = await fetch("/api/airdrop", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ walletName: name, amount }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Airdrop failed");

    setStatus(name, `Airdrop OK: ${amount} SOL`, "success");
    watchedWallets = await loadWallets();
    await refreshAllWallets();
  } catch (err) {
    console.error(err);
    setStatus(name, err.message, "error");
  }
}

async function connectPhantom() {
  if (!window.solana || !window.solana.isPhantom) {
    setConnectedStatus("Phantom not found in this browser", "error");
    return;
  }

  try {
    const resp = await window.solana.connect();
    connectedWallet = resp.publicKey;
    await refreshConnectedWallet();
    setConnectedStatus("Phantom connected", "success");
  } catch (err) {
    console.error(err);
    setConnectedStatus("Connection rejected or failed", "error");
  }
}

async function sendMoney() {
  if (!window.solana || !window.solana.isPhantom) {
    setSendStatus("Phantom not found", "error");
    return;
  }

  if (!connectedWallet) {
    setSendStatus("Connect Phantom first", "error");
    return;
  }

  try {
    if (!watchedWallets) watchedWallets = await loadWallets();

    const recipientName = document.getElementById("recipientWallet").value;
    const amount = document.getElementById("sendAmount").value.trim();

    if (!amount || Number(amount) <= 0) {
      setSendStatus("Enter a valid amount", "error");
      return;
    }

    const recipientAddress = watchedWallets[recipientName].address;
    const recipientPubkey = new solanaWeb3.PublicKey(recipientAddress);
    const lamports = Math.round(Number(amount) * solanaWeb3.LAMPORTS_PER_SOL);

    setSendStatus("Preparing transaction...");

    const transaction = new solanaWeb3.Transaction().add(
      solanaWeb3.SystemProgram.transfer({
        fromPubkey: connectedWallet,
        toPubkey: recipientPubkey,
        lamports,
      })
    );

    const { blockhash } = await connection.getLatestBlockhash("confirmed");
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = connectedWallet;

    setSendStatus("Waiting for Phantom approval...");

    const signed = await window.solana.signTransaction(transaction);

    setSendStatus("Sending transaction...");

    const signature = await connection.sendRawTransaction(signed.serialize());
    await connection.confirmTransaction(signature, "confirmed");

    setSendStatus(`Sent successfully. Signature: ${signature}`, "success");

    await refreshConnectedWallet();
    watchedWallets = await loadWallets();
    await refreshAllWallets();
  } catch (err) {
    console.error(err);
    setSendStatus(err.message || "Transaction failed", "error");
  }
}

document.getElementById("connectWallet").onclick = connectPhantom;
document.getElementById("refreshAll").onclick = refreshAllWallets;
document.getElementById("sendButton").onclick = sendMoney;

refreshAllWallets();