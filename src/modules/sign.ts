// SECURITY: CSPRNG만 사용. Math.random() 절대 사용 금지.
import type { QuantumSafe } from '../client';
import type { Attestation, HybridSignOptions } from '../types';
import { signHex, combinedHashHex } from '../crypto/mldsa';

/**
 * 하이브리드 서명 모듈
 *
 * 로컬에서 실 ML-DSA 서명 생성 후, 공개키 + 서명 + 메시지만 서버로 전송.
 * 프라이빗 키는 절대 네트워크로 전송하지 않습니다.
 */
export class SignModule {
  constructor(private readonly client: QuantumSafe) {}

  /**
   * 하이브리드 서명 + 서버 Attestation
   *
   * 1. 로컬에서 실 ML-DSA 서명 생성 (@noble/post-quantum)
   * 2. combined_hash 생성 (PQC 서명 + ECDSA 서명 결합)
   * 3. 서버에 공개키 + 서명 + 메시지 전송 (프라이빗 키 제외)
   *
   * 서버는 PQC 서명을 실제로 검증한 뒤에만 attestation을 기록하므로,
   * publicKey는 keys.generate()에서 받은 실 공개키를 반드시 전달해야 합니다.
   */
  async hybrid(options: HybridSignOptions): Promise<Attestation> {
    const algorithm = options.algorithm ?? 'ml-dsa-65';

    if (!options.publicKey) {
      throw new Error(
        'publicKey는 필수입니다. keys.generate()에서 받은 공개키를 전달하세요.'
      );
    }

    // 로컬에서 실 ML-DSA 서명 생성 (privateKey 사용, 네트워크 미전송)
    const pqcSignature = signHex(algorithm, options.message, options.privateKey);

    // combined_hash 생성 (서버/Python SDK와 동일 규약)
    const combinedHash = combinedHashHex(pqcSignature, options.ecdsaSignature ?? '');

    interface ServerResponse {
      attestation_id: string;
      combined_hash: string;
      verified_at: string;
      chain: string;
    }

    // ★ 서버 요청: 프라이빗 키 제외, 공개키 + 서명 + 메시지만 전송
    const body: Record<string, unknown> = {
      public_key: options.publicKey,
      message: options.message,
      pqc_signature: pqcSignature,
      combined_hash: combinedHash,
      chain: options.chain,
      algorithm,
    };

    if (options.ecdsaSignature) {
      body.ecdsa_signature = options.ecdsaSignature;
    }
    if (options.linkedTxHash) {
      body.linked_tx_hash = options.linkedTxHash;
    }
    if (options.txStatus) {
      body.tx_status = options.txStatus;
    }

    const res = await this.client._request<ServerResponse>('POST', '/v1/sign/hybrid', body);

    return {
      attestationId: res.attestation_id,
      combinedHash: res.combined_hash,
      verifiedAt: res.verified_at,
      chain: res.chain,
    };
  }
}
