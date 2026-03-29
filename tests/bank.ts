import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Bank } from "../target/types/bank";

describe("bank", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Bank as Program<Bank>;
  const bankAccount = anchor.web3.Keypair.generate();

  it("Initializes a bank account", async () => {
    const tx = await program.methods
      .initialize()
      .accounts({
        bankAccount: bankAccount.publicKey,
        user: provider.wallet.publicKey,
      })
      .signers([bankAccount])
      .rpc();

    console.log("tx:", tx);

    const account = await program.account.bankAccount.fetch(bankAccount.publicKey);
    console.log("owner:", account.owner.toBase58());
    console.log("balance:", account.balance.toString());
  });
});