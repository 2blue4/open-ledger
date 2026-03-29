# OpenLedger

OpenLedger is a local-first Solana application designed to explore and demonstrate the fundamental mechanics of decentralized financial systems.

It implements a minimal on-chain banking model to study how state, authority, and value transfer are handled within the Solana runtime. The project prioritizes clarity of system design over feature complexity, focusing on correctness, determinism, and explicit control of state.

---

## Overview

OpenLedger models a simplified financial system where users interact with program-owned accounts rather than directly holding application state in their wallets.

Core capabilities:

- Initialize program-owned user accounts
- Maintain application-level balances
- Enforce ownership and authority constraints
- Perform controlled value transfers
- Inspect full program state via an admin interface

All interactions occur on a local validator, enabling deterministic testing and full visibility into system behavior.

---