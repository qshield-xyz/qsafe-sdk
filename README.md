# @quantumsafe/sdk

Post-quantum cryptography SDK for blockchain. Scan wallets for quantum risk, generate PQC keys, and verify PQC signatures.

Docs: [docs.qsafe.dev](https://docs.qsafe.dev) · Issues: [GitHub](https://github.com/qshield-xyz/quantumsafe-js-sdk/issues) · [Changelog](CHANGELOG.md)

## Install

```bash
npm install @quantumsafe/sdk
```

## Quick Start

Set `QSAFE_API_KEY` to your server-side secret API key. Generate a local key pair, register the public key and verify a PQC signature over a message.

```typescript
import { QuantumSafe, signHex } from '@quantumsafe/sdk';

const qs = new QuantumSafe({ apiKey: process.env.QSAFE_API_KEY! });
const keypair = await qs.keys.generate({ algorithm: 'ml-dsa-65' });
await qs.keys.register({ publicKey: keypair.publicKey, chain: 'ethereum' });

const message = 'deadbeef';
const signature = signHex('ml-dsa-65', message, keypair.privateKey);
const result = await qs.verify({ publicKey: keypair.publicKey, message, signature });
console.log(result.valid);
```

To scan a Bitcoin wallet, set `QSAFE_ADDRESS` to its Bitcoin address. The API can return a null score and grade when it has insufficient data.

```typescript
const scan = await qs.scan.wallet({ chain: 'bitcoin', address: process.env.QSAFE_ADDRESS! });
console.log(scan.methodologyVersion, scan.addressRiskScore, scan.addressRiskGrade);
console.log(scan.publicKeyStatus, scan.historyStatus, scan.tokenDataUnavailable);
for (const tx of scan.exposedTransactions ?? []) {
  console.log(tx.hash, tx.timestamp, tx.explorerUrl);
}
```

## Supported Chains

Wallet scans accept `ethereum`, `base`, `arbitrum`, `polygon`, `linea`, `scroll`, `gnosis`, `celo`, `mantle`, `blast`, `optimism`, `bsc`, `avalanche`, `sonic`, `zksync`, `solana`, `bitcoin`, `cosmos`, and `tron`. Key registration and hybrid signing accept `ethereum`, `base`, and `arbitrum`.

When supplied, `historyStatus` is `complete`, `limited`, or `unavailable`. A null or omitted status means the server did not specify history coverage. `publicKeyStatus` and `tokenDataUnavailable` describe exposure and token availability independently. Transactions may have a null timestamp or explorer URL.

## Documentation

Full API docs: [https://docs.qsafe.dev](https://docs.qsafe.dev)

## License

MIT — see [LICENSE](./LICENSE)
