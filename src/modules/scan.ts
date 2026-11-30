// SECURITY: CSPRNG만 사용. Math.random() 절대 사용 금지.
import type { QuantumSafe } from '../client';
import type { ChainFactor, PublicKeyStatus, ScanHistoryStatus, ScanWalletOptions, ScanResult } from '../types';

interface ServerResponse {
  address: string;
  chain: string;
  address_risk_score: number | null;
  address_risk_grade: string | null;
  chain_readiness_grade: string;
  methodology_version?: string;
  risk_factors: Array<{
    category: string;
    name: string;
    score: number;
    max_score: number;
    detail: string;
    outbound_tx_count?: number;
    value_range?: string;
    stablecoin_contracts?: Record<string, string>;
  }>;
  chain_factors: ChainFactor[];
  scan_timestamp: string;
  asset_value_usd?: number | null;
  history_status?: ScanHistoryStatus | null;
  history_unavailable?: boolean;
  token_data_unavailable?: boolean;
  public_key_status?: PublicKeyStatus;
  public_key_note?: string;
  account_type?: ScanResult['accountType'];
  account_type_evidence?: string | null;
  scan_id?: string | null;
  exposed_transactions?: Array<{
    hash: string;
    timestamp?: string | null;
    value_eth: string;
    to: string;
    explorer_url?: string | null;
    etherscan_url?: string | null;
  }>;
  exposure_tx_count?: number;
  first_exposure_timestamp?: string | null;
  exposure_days?: number;
  native_balance?: string | null;
  eth_balance?: string;
  token_count?: number | null;
  token_names?: string[];
  stats?: { total_scanned: number; percentile: number; avg_score_similar: number } | null;
  recommended_action?: string;
}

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
      methodologyVersion: res.methodology_version ?? 'v1.0',
      riskFactors: res.risk_factors.map((f) => ({
        category: f.category,
        name: f.name,
        score: f.score,
        maxScore: f.max_score,
        detail: f.detail,
        outboundTxCount: f.outbound_tx_count,
        valueRange: f.value_range,
        stablecoinContracts: f.stablecoin_contracts,
      })),
      chainFactors: res.chain_factors,
      scanTimestamp: res.scan_timestamp,
      assetValueUsd: res.asset_value_usd,
      historyStatus: res.history_status,
      historyUnavailable: res.history_unavailable,
      tokenDataUnavailable: res.token_data_unavailable,
      publicKeyStatus: res.public_key_status,
      publicKeyNote: res.public_key_note,
      accountType: res.account_type,
      accountTypeEvidence: res.account_type_evidence,
      scanId: res.scan_id,
      exposedTransactions: res.exposed_transactions?.map((tx) => ({
        hash: tx.hash,
        timestamp: tx.timestamp ?? null,
        valueEth: tx.value_eth,
        to: tx.to,
        explorerUrl: tx.explorer_url || tx.etherscan_url || null,
      })),
      exposureTxCount: res.exposure_tx_count,
      firstExposureTimestamp: res.first_exposure_timestamp,
      exposureDays: res.exposure_days,
      nativeBalance: res.native_balance,
      ethBalance: res.eth_balance,
      tokenCount: res.token_count,
      tokenNames: res.token_names,
      stats: res.stats == null ? res.stats : {
        totalScanned: res.stats.total_scanned,
        percentile: res.stats.percentile,
        avgScoreSimilar: res.stats.avg_score_similar,
      },
      recommendedAction: res.recommended_action,
    };
  }
}
