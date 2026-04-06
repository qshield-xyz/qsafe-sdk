// SECURITY: CSPRNG만 사용. Math.random() 절대 사용 금지.
import { KeysModule } from './modules/keys';
import { SignModule } from './modules/sign';
import { VerifyModule } from './modules/verify';
import { ScanModule } from './modules/scan';
import type { QuantumSafeOptions, VerifyOptions, VerifyResult } from './types';

/**
 * QuantumSafe SDK 메인 클라이언트
 *
 * @example
 * ```ts
 * const qs = new QuantumSafe({ apiKey: 'qs_sec_live_...', baseUrl: 'https://api.qsafe.dev' });
 * const keyPair = await qs.keys.generate({ algorithm: 'ml-dsa-65' });
 * ```
 */
export class QuantumSafe {
  /** API 키 (X-API-Key 헤더로 전송) */
  readonly apiKey: string;
  /** 백엔드 API 기본 URL */
  readonly baseUrl: string;
  /** 요청 타임아웃 (밀리초) */
  readonly timeout: number;

  /** 키 생성/등록 모듈 */
  readonly keys: KeysModule;
  /** 하이브리드 서명 모듈 */
  readonly sign: SignModule;
  /** 스캔 모듈 */
  readonly scan: ScanModule;

  private readonly _verifyModule: VerifyModule;

  constructor(options: QuantumSafeOptions) {
    if (!options.apiKey) {
      throw new Error('QuantumSafe: apiKey는 필수입니다.');
    }
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? 'https://api.qsafe.dev').replace(/\/+$/, '');
    this.timeout = options.timeout ?? 30_000;

    this.keys = new KeysModule(this);
    this.sign = new SignModule(this);
    this._verifyModule = new VerifyModule(this);
    this.scan = new ScanModule(this);
  }

  /**
   * PQC 서명 검증 (최상위 메서드)
   */
  async verify(options: VerifyOptions): Promise<VerifyResult> {
    return this._verifyModule.verify(options);
  }

  /**
   * 내부 HTTP 요청 헬퍼 — 모든 네트워크 요청에 사용
   *
   * CRITICAL: body에 privateKey / private_key가 포함되면 즉시 에러
   */
  async _request<T>(method: string, path: string, body?: Record<string, unknown>): Promise<T> {
    // ★ 프라이빗 키 유출 방지 런타임 체크
    if (body) {
      const bodyStr = JSON.stringify(body);
      if (bodyStr.includes('"privateKey"') || bodyStr.includes('"private_key"')) {
        throw new Error(
          'SECURITY: privateKey가 네트워크 요청 body에 포함되었습니다. ' +
          '프라이빗 키는 절대 서버로 전송되면 안 됩니다.'
        );
      }
    }

    const url = `${this.baseUrl}${path}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.apiKey,
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(
          `QuantumSafe API error (${response.status}): ${errorBody}`
        );
      }

      return (await response.json()) as T;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
