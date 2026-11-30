import { QuantumSafe } from '../src';
import type { HybridSignOptions, RegisterKeyOptions, ScanChain } from '../src';

const chains = [
  'ethereum', 'base', 'arbitrum', 'polygon', 'linea', 'scroll', 'gnosis',
  'celo', 'mantle', 'blast', 'optimism', 'bsc', 'avalanche', 'sonic', 'zksync',
  'solana', 'bitcoin', 'cosmos', 'tron',
] as const satisfies readonly ScanChain[];

const legacy = {
  address: 'fixture-address', chain: 'ethereum', address_risk_score: 0, address_risk_grade: 'A',
  chain_readiness_grade: 'D', risk_factors: [], chain_factors: [], scan_timestamp: '2026-01-01T00:00:00Z',
};

const client = new QuantumSafe({ apiKey: 'fixture', baseUrl: 'https://sdk.invalid' });

function respond(body: object) {
  return jest.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(body));
}

afterEach(() => jest.restoreAllMocks());

test('returns non-wallet evidence and the stored scan identifier', async () => {
  const scanId = '06793810-1459-4db3-9433-5390d3427393';
  respond({ ...legacy, address_risk_score: null, address_risk_grade: null, public_key_status: 'inapplicable',
    account_type: 'cosmos_module', account_type_evidence: 'bonded_tokens_pool', scan_id: scanId });
  expect(await client.scan.wallet({ address: legacy.address })).toMatchObject({
    accountType: 'cosmos_module', accountTypeEvidence: 'bonded_tokens_pool', publicKeyStatus: 'inapplicable',
    addressRiskGrade: null, scanId,
  });
});

test('v2.1 returns the contracts covered by the asset valuation', async () => {
  const contracts = { '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48': 'USDC' };
  respond({ ...legacy, methodology_version: 'v2.1', risk_factors: [{
    category: 'impact', name: 'Asset impact', score: 20, max_score: 100, detail: 'Tracked balances',
    stablecoin_contracts: contracts,
  }] });
  const result = await client.scan.wallet({ address: legacy.address });
  expect(result.riskFactors[0].stablecoinContracts).toEqual(contracts);
});

test.each(chains)('sends scan chain %s to the wallet endpoint', async (chain) => {
  const fetch = respond({ ...legacy, chain });
  await client.scan.wallet({ address: legacy.address, chain });
  expect(fetch).toHaveBeenCalledWith('https://sdk.invalid/v1/scan/wallet', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ address: legacy.address, chain }),
  }));
});

test('scan-only chains cannot be used to register keys or sign', () => {
  type KeyChain = 'ethereum' | 'base' | 'arbitrum';
  type Extra = Exclude<RegisterKeyOptions['chain'] | HybridSignOptions['chain'], KeyChain>;
  const acceptsExtra: [Extra] extends [never] ? false : true = false;
  expect(acceptsExtra).toBe(false);
});

test('complete results retain amounts, risk factors and available transaction evidence', async () => {
  const timestamp = legacy.scan_timestamp;
  const transaction = { hash: 'tx', value_eth: '0.00000001', to: 'recipient' };
  respond({
    ...legacy, methodology_version: 'v2.0', public_key_status: 'exposed', public_key_note: 'Outbound',
    history_status: 'complete', history_unavailable: false, token_data_unavailable: false,
    exposed_transactions: [
      { ...transaction, timestamp, explorer_url: 'https://current.invalid', etherscan_url: 'https://old.invalid' },
      { ...transaction, timestamp: null, explorer_url: '', etherscan_url: 'https://old.invalid' },
      transaction,
    ],
    first_exposure_timestamp: timestamp, exposure_days: 0, exposure_tx_count: 7,
    asset_value_usd: 1.5, native_balance: '0.00000001', eth_balance: '0.00000001',
    token_count: 0, token_names: [], recommended_action: 'Review exposure',
    stats: { total_scanned: 12, percentile: 15, avg_score_similar: 17.5 },
    risk_factors: [{ category: 'vulnerability', name: 'Exposure', score: 100, max_score: 100,
      detail: 'Outbound', outbound_tx_count: 7 }],
    chain_factors: [{ factor: 'Signatures', impact: 'negative', description: 'ECDSA' }],
  });
  const result = await client.scan.wallet({ address: legacy.address });
  expect(result).toMatchObject({
    methodologyVersion: 'v2.0', publicKeyStatus: 'exposed', publicKeyNote: 'Outbound',
    historyStatus: 'complete', historyUnavailable: false, tokenDataUnavailable: false,
    exposedTransactions: [
      { hash: 'tx', timestamp, valueEth: '0.00000001', to: 'recipient', explorerUrl: 'https://current.invalid' },
      { timestamp: null, explorerUrl: 'https://old.invalid' },
      { timestamp: null, explorerUrl: null },
    ],
    firstExposureTimestamp: timestamp, exposureDays: 0, exposureTxCount: 7,
    addressRiskScore: 0, addressRiskGrade: 'A', assetValueUsd: 1.5, nativeBalance: '0.00000001',
    tokenCount: 0, tokenNames: [], recommendedAction: 'Review exposure',
    stats: { totalScanned: 12, percentile: 15, avgScoreSimilar: 17.5 },
    riskFactors: [{ maxScore: 100, outboundTxCount: 7 }], chainFactors: [{ description: 'ECDSA' }],
  });
});

test.each([
  ['limited', false, false], ['unavailable', true, false], ['complete', false, true],
])('keeps %s history separate from token availability', async (history, historyUnavailable, tokensUnavailable) => {
  respond({
    ...legacy, methodology_version: 'v2.0', address_risk_score: null, address_risk_grade: null,
    public_key_status: 'unknown', history_status: history, history_unavailable: historyUnavailable,
    token_data_unavailable: tokensUnavailable, token_count: tokensUnavailable ? null : 0,
    first_exposure_timestamp: null, asset_value_usd: null, stats: null,
  });
  expect(await client.scan.wallet({ address: legacy.address })).toMatchObject({
    methodologyVersion: 'v2.0', addressRiskScore: null, addressRiskGrade: null, publicKeyStatus: 'unknown',
    historyStatus: history, historyUnavailable, tokenDataUnavailable: tokensUnavailable,
    tokenCount: tokensUnavailable ? null : 0, firstExposureTimestamp: null, assetValueUsd: null, stats: null,
  });
});

test('legacy responses preserve scores and leave missing coverage unspecified', async () => {
  const fetch = respond(legacy);
  const result = await client.scan.wallet({ address: legacy.address });
  expect(fetch.mock.calls[0][1]?.body).toBe(JSON.stringify({ address: legacy.address, chain: 'ethereum' }));
  expect(result).toMatchObject({ methodologyVersion: 'v1.0', addressRiskScore: 0, addressRiskGrade: 'A' });
  expect(result.historyStatus).toBeUndefined();
  expect(result.historyUnavailable).toBeUndefined();
  expect(result.publicKeyStatus).toBeUndefined();
  expect(result.tokenDataUnavailable).toBeUndefined();
});
