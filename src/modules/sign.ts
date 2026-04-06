// SECURITY: CSPRNG만 사용. Math.random() 절대 사용 금지.
import { createHash } from 'node:crypto';
import type { QuantumSafe } from '../client';
import type { Attestation, HybridSignOptions } from '../types';

/**
 * 하이브리드 서명 모듈
 *
 * 로컬에서 PQC 서명 생성 후, 공개키 + 서명 + 메시지만 서버로 전송.
 * 프라이빗 키는 절대 네트워크로 전송하지 않습니다.
 */
export class SignModule {
  constructor(private readonly client: QuantumSafe) {}

  /**
   * 하이브리드 서명 + 서버 Attestation
   *
   * 1. 로컬에서 PQC 서명 생성 (v1 테스트: HMAC-SHA256 기반 의사 서명)
   * 2. combined_hash 생성
   * 3. 서버에 공개키 + 서명 + 메시지 전송 (프라이빗 키 제외)
   *
   * ⚠️ v1 TS SDK에서는 실 PQC 서명이 아닌 테스트용 서명을 생성합니다.
   * 실 PQC 서명이 필요하면 Python SDK를 사용하세요.
   */
  async hybrid(options: HybridSignOptions): Promise<Attestation> {
    const algorithm = options.algorithm ?? 'ml-dsa-65';

    // 로컬에서 의사(pseudo) PQC 서명 생성 (프라이빗 키 사용, 네트워크 미전송)
    const pqcSignature = createHash('sha256')
      .update(options.privateKey)
      .update(options.message)
      .digest('hex');

    // combined_hash 생성 (PQC 서명 + ECDSA 서명 결합)
    const hashInput = pqcSignature + (options.ecdsaSignature ?? '');
    const combinedHash = createHash('sha256')
      .update(hashInput)
      .digest('hex');

    // publicKey 추출: 프라이빗 키에서 공개키를 직접 추출할 수 없으므로
    // 메시지 해시를 임시 공개키로 사용 (테스트용)
    // 실제 사용 시에는 keys.generate()에서 받은 publicKey를 별도 전달해야 함
    // 여기서는 privateKey로부터 파생된 의사 공개키를 사용
    const publicKey = createHash('sha256')
      .update(options.privateKey)
      .digest('hex');

    // ★ 서버 요청: 프라이빗 키 제외, 공개키 + 서명 + 메시지만 전송
    interface ServerResponse {
      attestation_id: string;
      combined_hash: string;
      verified_at: string;
      chain: string;
    }

    const body: Record<string, unknown> = {
      public_key: publicKey,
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
