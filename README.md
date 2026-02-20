# Tessera — Verifiable Trade Reputation Protocol on IOTA

> *Trust, earned on-chain.*

Tessera computes verifiable trust scores from real on-chain trade data on IOTA. Every completed trade cycle (payment confirmed + goods delivered + documents verified) generates a **Tessera Score** for each participating entity.

## Architecture

```
Entity Registry  ──>  Trade Recorder  ──>  Score Engine
  (identity)           (events)            (calculation)
       │                    │                    │
       └────────────────────┴────────────────────┘
                  IOTA Move Smart Contracts
                         │
                   IOTA Testnet
                         │
              React dApp (dApp Kit)
```

**Smart Contracts** (Move):
- `entity_registry` — Entity profiles with LEI, type, country
- `trade_record` — Trade lifecycle (initiate → payment → delivery → complete)
- `trust_score` — Score formula (0–1000) with NFT attestation
- `notarization` — Document hash anchoring with verification

**Frontend** (React + TypeScript + Tailwind):
- Dashboard — Register entities, view trust score
- Record Trade — Initiate and manage trade lifecycle
- Verify Score — Public score verification with tamper check
- Trade Finance — Score-based credit decision demo

## Deployed Contracts (Testnet)

| Resource | ID |
|---|---|
| Package | `0x277ad2c74499fbc0d10dfcb1c693d32a776fefda6b781aafb115713c7a3ef2dd` |
| TradeRegistry | `0x34cdfec787cf7a21cae9387bd3dbc4289584673a846724a17fb90c653de6279b` |
| ScoreRegistry | `0x780ac1c6d2b13edcdbdda7471b3bcdc4f5ce176f3bff171fb7a1b715234698dd` |

## Quick Start

### Prerequisites

- [IOTA CLI](https://docs.iota.org/developer/references/cli) configured for testnet
- Node.js 20+
- Rust / Cargo (for building Move from source if needed)

### Build & Test Contracts

```bash
cd contracts
iota move build
iota move test
```

### Deploy to Testnet

```bash
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

### Run Frontend

```bash
cd frontend
npm install
npm run dev
```

### Run E2E Tests

```bash
cd scripts
npm install
npx tsx e2e-test.ts
```

## Score Formula

```
base_score       = min(trades_completed * 100, 400)
volume_score     = min(total_volume_usd / 100_000, 200)
speed_score      = max(200 - avg_completion_time_hours, 0)
reliability_score = max(200 - dispute_rate_bps * 2, 0)
final_score      = min(sum, 1000)
```

| Range | Rating |
|---|---|
| 0–300 | High Risk |
| 301–600 | Moderate |
| 601–1000 | Trusted |

## Project Structure

```
tessera/
├── contracts/
│   ├── Move.toml
│   ├── sources/          # 4 contract modules
│   └── tests/            # 4 test modules (19 tests)
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   └── logo.svg
│   ├── src/
│   │   ├── components/   # ScoreGauge, TradeTimeline, etc.
│   │   ├── config/       # Package IDs, network config
│   │   ├── hooks/        # IOTA SDK hooks
│   │   └── pages/        # 4 pages
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── vercel.json
│   └── .env.example
├── scripts/
│   ├── deploy.sh         # Build + publish to testnet
│   └── e2e-test.ts       # End-to-end test (11 steps)
├── .gitignore
└── README.md
```

## License

Apache-2.0
