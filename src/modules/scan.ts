// SECURITY: CSPRNG만 사용. Math.random() 절대 사용 금지.
import type { QuantumSafe } from '../client';
import type { ScanWalletOptions, ScanResult } from '../types';

/**
 * 지갑 양자 위협 스캔 모듈
 */
export class ScanModule {
  constructor(private readonly client: QuantumSafe) {}

  /**
   * 지갑 양자 위협 스캔
   */
  async wallet(options: ScanWalletOptions): Promise<ScanResult> {
    const chain = options.chain ?? 'ethereum';

    interface ServerResponse {
      address: string;
      chain: string;
      address_risk_score: number;
      address_risk_grade: string;
      chain_readiness_grade: string;
      methodology_version: string;
      risk_factors: Array<{
        category: string;
        name: string;
        score: number;
        max_score: number;
        detail: string;
      }>;
      chain_factors: Array<{
        factor: string;
        impact: string;
      }>;
      scan_timestamp: string;
      asset_value_usd?: number;
    }

    const res = await this.client._request<ServerResponse>('POST', '/v1/scan/wallet', {
      address: options.address,
      chain,
    });

    return {
      address: res.address,
      chain: res.chain,
      addressRiskScore: res.address_risk_score,
      addressRiskGrade: res.address_risk_grade,
      chainReadinessGrade: res.chain_readiness_grade,
      methodologyVersion: res.methodology_version,
      riskFactors: res.risk_factors.map((f) => ({
        category: f.category,
        name: f.name,
        score: f.score,
        maxScore: f.max_score,
        detail: f.detail,
      })),
      chainFactors: res.chain_factors.map((f) => ({
        factor: f.factor,
        impact: f.impact,
      })),
      scanTimestamp: res.scan_timestamp,
      assetValueUsd: res.asset_value_usd,
    };
  }
}
