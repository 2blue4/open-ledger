async function loadWallets() {
  const res = await fetch("/api/wallets");
  if (!res.ok) {
    throw new Error("Failed to load wallets");
  }
  return res.json();
}

function setStatus(name, message, type = "") {
  const el = document.getElementById(`status${name}`);
  el.innerText = message;
  el.className = `status ${type}`.trim();
}

async function refreshWallet(name) {
  try {
    setStatus(name, "Loading...");
    const wallets = await loadWallets();
    const wallet = wallets[name];

    document.getElementById(`address${name}`).innerText = wallet.address;
    document.getElementById(`balance${name}`).innerText = `${wallet.balance.toFixed(4)} SOL`;

    setStatus(name, "Updated", "success");
  } catch (err) {
    console.error(err);
    setStatus(name, "Refresh failed", "error");
  }
}

async function refreshAllWallets() {
  await Promise.all([
    refreshWallet("A"),
    refreshWallet("B"),
    refreshWallet("C"),
  ]);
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
      body: JSON.stringify({
        walletName: name,
        amount,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Airdrop failed");
    }

    setStatus(name, `Airdrop OK: ${data.amount} SOL`, "success");
    await refreshWallet(name);
  } catch (err) {
    console.error(err);
    setStatus(name, err.message, "error");
  }
}

document.getElementById("refreshAll").onclick = refreshAllWallets;

refreshAllWallets();