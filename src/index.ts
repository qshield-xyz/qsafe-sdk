// QuantumSafe TypeScript SDK
// SECURITY: CSPRNG만 사용. Math.random() 절대 사용 금지.

export { QuantumSafe } from './client';
// 실 PQC 암호 헬퍼 (로컬 키 생성/서명/검증 — 서버 없이 사용 가능)
export {
  generateKeyPairHex,
  signHex,
  verifyHex,
  combinedHashHex,
} from './crypto/mldsa';
export type {
  Algorithm,
  Chain,
  QuantumSafeOptions,
  GenerateKeyOptions,
  KeyPair,
  RegisterKeyOptions,
  RegisteredKey,
  HybridSignOptions,
  Attestation,
  VerifyOptions,
  VerifyResult,
  ScanChain,
  ScanAccountType,
  PublicKeyStatus,
  ScanHistoryStatus,
  ExposedTransaction,
  ComparisonStats,
  ScanWalletOptions,
  ScanResult,
  RiskFactor,
  ChainFactor,
} from './types';
