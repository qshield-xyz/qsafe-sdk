# Changelog

## 2.0.0 — 2026-11-30

### Breaking changes
- **Real ML-DSA / SLH-DSA cryptography.** `keys.generate()` now returns real key pairs and `sign.hybrid()` produces real PQC signatures (FIPS 204/205 via `@noble/post-quantum`). Version 1.0.0 returned placeholder keys (`isTestKey: true`) and a SHA-256 digest instead of a PQC signature. Keys and signatures created with 1.0.0 are not valid ML-DSA material and must be regenerated.
- `sign.hybrid()` now requires `publicKey` (the public key returned by `keys.generate()`).
- `ScanResult.addressRiskScore` and `addressRiskGrade` are `null` when an address cannot be scored (for example non-wallet accounts).

### Added
- Local helpers `generateKeyPairHex`, `signHex`, `verifyHex`, `combinedHashHex`.
- `scan.wallet()` accepts all 19 supported chains (`ScanChain`) and returns public key status, history coverage, token availability, account type, exposed transactions and comparison stats.

## 1.0.0 — 2026-04-06
- Initial release.
