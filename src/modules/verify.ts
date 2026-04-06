// SECURITY: CSPRNG만 사용. Math.random() 절대 사용 금지.
import type { QuantumSafe } from '../client';
import type { VerifyOptions, VerifyResult } from '../types';

/**
 * 서명 검증 모듈
 *
 * 서버에서 PQC 서명을 검증합니다.
 * 프라이빗 키는 요청에 포함되지 않습니다.
 */
export class VerifyModule {
  constructor(private readonly client: QuantumSafe) {}

  /**
   * PQC 서명 검증
   */
  async verify(options: VerifyOptions): Promise<VerifyResult> {
    const algorithm = options.algorithm ?? 'ml-dsa-65';

    interface ServerResponse {
      valid: boolean;
      algorithm: string;
      nist_level: number;
      verified_at: string;
    }

    const res = await this.client._request<ServerResponse>('POST', '/v1/verify', {
      public_key: options.publicKey,
      message: options.message,
      signature: options.signature,
      algorithm,
    });

    return {
      valid: res.valid,
      algorithm: res.algorithm,
      nistLevel: res.nist_level,
      verifiedAt: res.verified_at,
    };
  }
}
