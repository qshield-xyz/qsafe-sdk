// QuantumSafe SDK 타입 정의

/** 지원 PQC 알고리즘 (NIST 표준명만 사용) */
export type Algorithm = 'ml-dsa-44' | 'ml-dsa-65' | 'ml-dsa-87' | 'slh-dsa-128s';

/** 지원 체인 */
export type Chain = 'ethereum' | 'base' | 'arbitrum';

/** SDK 초기화 옵션 */
export interface QuantumSafeOptions {
  apiKey: string;
  baseUrl?: string;
  /** 요청 타임아웃 (밀리초) */
  timeout?: number;
}

// ── Keys 모듈 ──

export interface GenerateKeyOptions {
  algorithm?: Algorithm;
}

export interface KeyPair {
  publicKey: string;
  privateKey: string;
  algorithm: Algorithm;
  nistLevel: number;
  /** true이면 테스트용 임시 키 (실 PQC 키 아님) */
  isTestKey: boolean;
}

export interface RegisterKeyOptions {
  publicKey: string;
  algorithm?: Algorithm;
  chain: Chain;
}

export interface RegisteredKey {
  keyId: string;
  algorithm: string;
  nistLevel: number;
  chain: string;
  custody: string;
}

// ── Sign 모듈 ──

export interface HybridSignOptions {
  message: string;
  privateKey: string;
  ecdsaSignature?: string;
  chain: Chain;
  algorithm?: Algorithm;
  linkedTxHash?: string;
  txStatus?: string;
}

export interface Attestation {
  attestationId: string;
  combinedHash: string;
  verifiedAt: string;
  chain: string;
}

// ── Verify 모듈 ──

export interface VerifyOptions {
  publicKey: string;
  message: string;
  signature: string;
  algorithm?: Algorithm;
}

export interface VerifyResult {
  valid: boolean;
  algorithm: string;
  nistLevel: number;
  verifiedAt: string;
}

// ── Scan 모듈 ──

export interface ScanWalletOptions {
  address: string;
  chain?: Chain;
}

export interface RiskFactor {
  category: string;
  name: string;
  score: number;
  maxScore: number;
  detail: string;
}

export interface ChainFactor {
  factor: string;
  impact: string;
}

export interface ScanResult {
  address: string;
  chain: string;
  addressRiskScore: number;
  addressRiskGrade: string;
  chainReadinessGrade: string;
  methodologyVersion: string;
  riskFactors: RiskFactor[];
  chainFactors: ChainFactor[];
  scanTimestamp: string;
  assetValueUsd?: number;
}

// ── 내부 타입 ──

/** 알고리즘 메타정보 */
export interface AlgorithmInfo {
  nistLevel: number;
  publicKeySize: number;
  secretKeySize: number;
  signatureSize: number;
}
