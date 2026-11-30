// QuantumSafe SDK 타입 정의

/** 지원 PQC 알고리즘 (NIST 표준명만 사용) */
export type Algorithm = 'ml-dsa-44' | 'ml-dsa-65' | 'ml-dsa-87' | 'slh-dsa-128s';

/** 키 등록과 하이브리드 서명이 지원하는 체인 */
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
  /** 실 PQC 키 여부. v1.1+에서는 @noble/post-quantum 기반 실 키이므로 항상 false */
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
  /** hex 인코딩된 메시지 (서버가 bytes.fromhex로 디코드 후 검증) */
  message: string;
  /** hex 인코딩된 PQC 프라이빗 키 (로컬 전용, 서버 미전송) */
  privateKey: string;
  /** hex 인코딩된 공개키 — keys.generate()에서 받은 값 (필수) */
  publicKey: string;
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

export type ScanChain =
  | Chain
  | 'polygon' | 'linea' | 'scroll' | 'gnosis' | 'celo' | 'mantle' | 'blast'
  | 'optimism' | 'bsc' | 'avalanche' | 'sonic' | 'zksync'
  | 'solana' | 'bitcoin' | 'cosmos' | 'tron';

export type PublicKeyStatus = 'exposed' | 'safe' | 'unknown' | 'inapplicable';
export type ScanAccountType = 'wallet' | 'unallocated' | 'cosmos_module' | 'solana_off_curve' | 'solana_program' | 'unclassified';
export type ScanHistoryStatus = 'complete' | 'limited' | 'unavailable';

export interface ScanWalletOptions {
  address: string;
  chain?: ScanChain;
}

export interface RiskFactor {
  category: string;
  name: string;
  score: number;
  maxScore: number;
  detail: string;
  outboundTxCount?: number;
  valueRange?: string;
  stablecoinContracts?: Record<string, string>;
}

export interface ChainFactor {
  factor: string;
  impact: string;
  description?: string | null;
}

export interface ExposedTransaction {
  hash: string;
  timestamp: string | null;
  /** Native currency amount as returned by the API. */
  valueEth: string;
  to: string;
  explorerUrl: string | null;
}

export interface ComparisonStats {
  totalScanned: number;
  percentile: number;
  avgScoreSimilar: number;
}

export interface ScanResult {
  address: string;
  chain: string;
  addressRiskScore: number | null;
  addressRiskGrade: string | null;
  chainReadinessGrade: string;
  methodologyVersion: string;
  riskFactors: RiskFactor[];
  chainFactors: ChainFactor[];
  scanTimestamp: string;
  assetValueUsd?: number | null;
  historyStatus?: ScanHistoryStatus | null;
  historyUnavailable?: boolean;
  tokenDataUnavailable?: boolean;
  publicKeyStatus?: PublicKeyStatus;
  publicKeyNote?: string;
  accountType?: ScanAccountType | null;
  accountTypeEvidence?: string | null;
  scanId?: string | null;
  exposedTransactions?: ExposedTransaction[];
  exposureTxCount?: number;
  firstExposureTimestamp?: string | null;
  exposureDays?: number;
  nativeBalance?: string | null;
  /** @deprecated Use nativeBalance. */
  ethBalance?: string;
  tokenCount?: number | null;
  tokenNames?: string[];
  stats?: ComparisonStats | null;
  recommendedAction?: string;
}

// ── 내부 타입 ──

/** 알고리즘 메타정보 */
export interface AlgorithmInfo {
  nistLevel: number;
  publicKeySize: number;
  secretKeySize: number;
  signatureSize: number;
}
