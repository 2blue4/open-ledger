use anchor_lang::prelude::*;
use anchor_lang::system_program::{self, Transfer};

declare_id!("95imy5UQWxMWZoeXjEwDBhxNetUAGJCGkPko4sArvcc3");

#[program]
pub mod bank {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let bank = &mut ctx.accounts.bank_account;
        bank.owner = ctx.accounts.user.key();
        bank.balance = 0;
        Ok(())
    }

    pub fn deposit(ctx : Context<Deposit>, amount: u64) -> Result<()> {
        require!(amount > 0, BankError::InvalidAmount);
        require!(
            ctx.accounts.bank_account.owner == ctx.accounts.user.key(),
            BankError::Unauthorized
        );
        
        let cpi_accounts = Transfer {
            from: ctx.accounts.user.to_account_info(),
            to: ctx.accounts.bank_account.to_account_info(),
        };

        let cpi_ctx = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            cpi_accounts
        );

        system_program::transfer(cpi_ctx, amount)?;

        let bank = &mut ctx.accounts.bank_account;
        bank.balance = bank
            .balance
            .checked_add(amount)
            .ok_or(BankError::Overflow)?;
        
        Ok(())
    }

     pub fn withdraw(ctx: Context<Withdraw>, amount: u64) -> Result<()> {
        require!(amount > 0, BankError::InvalidAmount);

        let bank = &mut ctx.accounts.bank_account;

        require!(bank.owner == ctx.accounts.user.key(), BankError::Unauthorized);
        require!(bank.balance >= amount, BankError::InsufficientFunds);

        bank.balance = bank
            .balance
            .checked_sub(amount)
            .ok_or(BankError::Overflow)?;

        // Move real lamports from the program-owned bank account back to the user
        **bank.to_account_info().try_borrow_mut_lamports()? -= amount;
        **ctx.accounts.user.to_account_info().try_borrow_mut_lamports()? += amount;

        Ok(())
    }
    
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(init, payer=user, space= 8 + 32 +8)]
    pub bank_account: Account<'info, BankAccount>,

    #[account(mut)]
    pub user : Signer<'info>,

    pub system_program: Program<'info, System>,    
}

#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(mut)]
    pub bank_account: Account<'info, BankAccount>,

    #[account(mut)]
    pub user: Signer<'info>,

    pub system_program : Program<'info, System>,
}

#[derive(Accounts)]
pub struct Withdraw<'info> {
    #[account(mut)]
    pub bank_account: Account<'info, BankAccount>,

    #[account(mut)]
    pub user: Signer<'info>,
}

#[account]
pub struct BankAccount {
    pub owner: Pubkey,
    pub balance: u64,
}

#[error_code]
pub enum BankError {
    #[msg("You are not the owner of this bank account.")]
    Unauthorized,
    #[msg("Insufficient funds.")]
    InsufficientFunds,
    #[msg("Amount must be greater than zero.")]
    InvalidAmount,
    #[msg("Arithmetic overflow.")]
    Overflow,
}

