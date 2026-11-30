// SECURITY: CSPRNG만 사용. Math.random() 절대 사용 금지.
import type { QuantumSafe } from '../client';
import type {
  Algorithm,
  AlgorithmInfo,
  GenerateKeyOptions,
  KeyPair,
  RegisterKeyOptions,
  RegisteredKey,
} from '../types';
import { generateKeyPairHex } from '../crypto/mldsa';

/** 알고리즘별 메타정보 (키/서명 크기 — NIST 표준 기준) */
const ALGORITHM_INFO: Record<Algorithm, AlgorithmInfo> = {
  'ml-dsa-44': { nistLevel: 2, publicKeySize: 1312, secretKeySize: 2560, signatureSize: 2420 },
  'ml-dsa-65': { nistLevel: 3, publicKeySize: 1952, secretKeySize: 4032, signatureSize: 3309 },
  'ml-dsa-87': { nistLevel: 5, publicKeySize: 2592, secretKeySize: 4896, signatureSize: 4627 },
  'slh-dsa-128s': { nistLevel: 1, publicKeySize: 32, secretKeySize: 64, signatureSize: 7856 },
};

/**
 * 키 생성/등록 모듈
 *
 * - generate(): 로컬에서 실 PQC 키 쌍 생성 (@noble/post-quantum, 네트워크 미사용)
 * - register(): 공개키를 서버에 등록 (프라이빗 키 전송 안 함)
 */
export class KeysModule {
  constructor(private readonly client: QuantumSafe) {}

  /**
   * 로컬 실 PQC 키 쌍 생성 (@noble/post-quantum)
   *
   * FIPS 204(ML-DSA) / FIPS 205(SLH-DSA) 표준 구현. 브라우저/Node 모두 동작하며
   * 서버(pqcrypto/liboqs) 및 AWS KMS와 상호운용됩니다.
   * 프라이빗 키는 절대 서버로 전송되지 않습니다.
   */
  async generate(options: GenerateKeyOptions = {}): Promise<KeyPair> {
    const algorithm = options.algorithm ?? 'ml-dsa-65';
    const info = ALGORITHM_INFO[algorithm];

    if (!info) {
      throw new Error(`지원하지 않는 알고리즘: ${algorithm}`);
    }

    // SLH-DSA KMS 비호환 경고
    if (algorithm === 'slh-dsa-128s') {
      console.warn(
        '⚠️ QuantumSafe: SLH-DSA does not support Managed (KMS) mode upgrade. ' +
        'Consider ML-DSA-65 for future KMS compatibility.'
      );
    }

    // @noble/post-quantum으로 실 PQC 키 생성 (CSPRNG)
    const { publicKey, privateKey } = generateKeyPairHex(algorithm);

    return {
      publicKey,
      privateKey,
      algorithm,
      nistLevel: info.nistLevel,
      isTestKey: false,
    };
  }

  /**
   * 공개키를 서버에 등록 (BYOK)
   *
   * 프라이빗 키는 전송하지 않습니다.
   */
  async register(options: RegisterKeyOptions): Promise<RegisteredKey> {
    const algorithm = options.algorithm ?? 'ml-dsa-65';

    // SLH-DSA KMS 비호환 경고
    if (algorithm === 'slh-dsa-128s') {
      console.warn(
        '⚠️ QuantumSafe: SLH-DSA does not support Managed (KMS) mode upgrade. ' +
        'Consider ML-DSA-65 for future KMS compatibility.'
      );
    }

    interface ServerResponse {
      public_key: string;
      algorithm: string;
      nist_level: number;
      chain: string;
      key_id: string;
      custody: string;
    }

    const res = await this.client._request<ServerResponse>('POST', '/v1/keys/generate', {
      algorithm,
      chain: options.chain,
      format: 'hex',
      public_key: options.publicKey,
    });

    return {
      keyId: res.key_id,
      algorithm: res.algorithm,
      nistLevel: res.nist_level,
      chain: res.chain,
      custody: res.custody,
    };
  }
}
